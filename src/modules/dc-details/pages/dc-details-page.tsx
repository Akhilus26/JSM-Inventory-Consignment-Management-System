import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Printer,
  ShieldAlert,
  Truck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { confirmDCDelivery, getDCDetails, markDCDelivered } from "@/api/dcms.api";
import { getAppRole, hasPermission, useAuthSession } from "@/infrastructure/auth/auth-store";
import { dcStatusBadge } from "@/shared/constants/dc-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export function DCDetailsPage() {
  const { dcId = "" } = useParams<{ dcId: string }>();
  const queryClient = useQueryClient();
  const session = useAuthSession();
  const appRole = getAppRole(session?.user ?? null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [acknowledgedBy, setAcknowledgedBy] = useState("");
  const [ackNotes, setAckNotes] = useState("");

  const detailsQuery = useQuery({
    queryKey: ["dc-details", dcId],
    queryFn: ({ signal }) => getDCDetails(dcId, signal),
    enabled: Boolean(dcId),
  });

  const markDeliveredMutation = useMutation({
    mutationFn: () => markDCDelivered(dcId, session?.user?.name),
    onSuccess: (updated) => {
      queryClient.setQueryData(["dc-details", dcId], updated);
      queryClient.invalidateQueries({ queryKey: ["dc-history"] });
      toast.success("Delivery marked as delivered.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const confirmMutation = useMutation({
    mutationFn: () =>
      confirmDCDelivery(dcId, {
        acknowledgedBy: acknowledgedBy.trim(),
        notes: ackNotes.trim() || undefined,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["dc-details", dcId], updated);
      queryClient.invalidateQueries({ queryKey: ["dc-history"] });
      setConfirmOpen(false);
      toast.success("Hospital delivery acknowledgement confirmed.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (detailsQuery.isPending) {
    return (
      <div className="space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (detailsQuery.isError || !detailsQuery.data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold">Delivery Challan Not Found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {detailsQuery.error instanceof Error
            ? detailsQuery.error.message
            : "The requested challan could not be loaded."}
        </p>
        <Button asChild className="mt-6">
          <Link to="/challans">Back to DC History</Link>
        </Button>
      </div>
    );
  }

  const dc = detailsQuery.data;
  const badge = dcStatusBadge[dc.status];
  const canEdit = hasPermission("hospital-transactions", "edit");
  const canMarkDelivered =
    canEdit &&
    (dc.capabilities?.canMarkDelivered ?? dc.status === "generated") &&
    (appRole === "ADMIN" || appRole === "DELIVERY_PERSONNEL");
  const canConfirmDelivery =
    canEdit &&
    (dc.capabilities?.canConfirmDelivery ?? dc.status === "delivered") &&
    (appRole === "ADMIN" || appRole === "DELIVERY_PERSONNEL");

  const handleDownloadJsonSummary = () => {
    const blob = new Blob([JSON.stringify(dc, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(dc.dcNumber ?? dc.requestId).replace(/\//g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon" className="size-10">
            <Link to="/challans" aria-label="Back to DC History">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-bold text-foreground sm:text-2xl">
                {dc.dcNumber ?? `${dc.requestId} (Draft)`}
              </h1>
              <Badge variant="outline" className={badge.className}>
                {badge.label}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {dc.hospitalName} · {dc.companyName}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          {(dc.capabilities?.canPrint ?? Boolean(dc.dcNumber)) && (
            <>
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-2"
                onClick={() => window.print()}
              >
                <Printer className="size-4" /> Print
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-2"
                onClick={handleDownloadJsonSummary}
              >
                <Download className="size-4" /> Export
              </Button>
            </>
          )}

          {canMarkDelivered && (
            <Button
              type="button"
              className="h-11 gap-2"
              disabled={markDeliveredMutation.isPending}
              onClick={() => markDeliveredMutation.mutate()}
            >
              <Truck className="size-4" />
              {markDeliveredMutation.isPending ? "Updating…" : "Mark Delivered"}
            </Button>
          )}

          {canConfirmDelivery && (
            <Button
              type="button"
              className="h-11 gap-2 bg-success text-success-foreground hover:bg-success/90"
              onClick={() => setConfirmOpen(true)}
            >
              <UserCheck className="size-4" /> Confirm Delivery
            </Button>
          )}
        </div>
      </div>

      {/* Metadata Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Hospital</p>
            <p className="mt-1 font-semibold text-foreground">{dc.hospitalName}</p>
            {dc.hospitalReferenceNumber && (
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                Ref: {dc.hospitalReferenceNumber}
              </p>
            )}
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Delivery Person</p>
            <p className="mt-1 font-semibold text-foreground">{dc.deliveryPersonName}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Date: {dc.dcDate}</p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">TallyPrime Sync</p>
            <p className="mt-1 font-mono text-sm font-bold uppercase text-foreground">
              {dc.tallyStatus}
            </p>
            {dc.tallyVoucherId && (
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                Voucher: {dc.tallyVoucherId}
              </p>
            )}
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Totals &amp; Traceability</p>
            <p className="mt-1 text-lg font-bold text-primary">
              {dc.productCount} products · {dc.totalQuantity} units
            </p>
            {dc.patientName && (
              <p className="mt-0.5 text-xs text-muted-foreground">Patient: {dc.patientName}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Acknowledgement Banner if completed */}
      {dc.acknowledgedBy && (
        <div className="flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-success">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
          <div className="text-sm">
            <p className="font-bold">Delivery Confirmed &amp; Acknowledged</p>
            <p className="text-xs">
              Acknowledged by {dc.acknowledgedBy} on {dc.acknowledgedAt}
            </p>
          </div>
        </div>
      )}

      {/* Line Items */}
      <Card className="soft-shadow">
        <CardHeader>
          <CardTitle className="text-base">Challan Line Items</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Batch Number</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead>Unit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dc.items.map((item) => (
                <TableRow key={`${item.productId}-${item.batchNumber}`}>
                  <TableCell className="font-medium text-foreground">{item.productName}</TableCell>
                  <TableCell className="font-mono text-xs">{item.productCode}</TableCell>
                  <TableCell className="font-mono text-xs font-semibold">
                    {item.batchNumber}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{item.expiryDate}</TableCell>
                  <TableCell className="text-right font-bold">{item.quantity}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{item.unit}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Confirm Delivery Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Hospital Delivery Acknowledgement</DialogTitle>
            <DialogDescription>
              Record who received the implants at {dc.hospitalName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="ack-by">Hospital Receiver / OT Staff Name *</Label>
              <Input
                id="ack-by"
                value={acknowledgedBy}
                onChange={(e) => setAcknowledgedBy(e.target.value)}
                placeholder="e.g. Sr. Minimol (OT Supervisor)"
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ack-notes">Notes (Optional)</Label>
              <Textarea
                id="ack-notes"
                value={ackNotes}
                onChange={(e) => setAckNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!acknowledgedBy.trim() || confirmMutation.isPending}
              onClick={() => confirmMutation.mutate()}
            >
              {confirmMutation.isPending ? "Saving…" : "Confirm Delivery"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
