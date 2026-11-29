import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Eye,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  getFailedDCRequests,
  refreshFailedDCStatus,
  verifyAndRetryFailedDC,
} from "@/api/dcms.api";
import type { FailedDCRequest } from "@/shared/types/dcms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const verificationMeta: Record<
  FailedDCRequest["tallyVerificationStatus"],
  { label: string; className: string }
> = {
  "confirmed-not-posted": {
    label: "Confirmed Not Posted (Safe to Retry)",
    className: "border-success/40 bg-success/10 text-success",
  },
  "already-posted": {
    label: "Already Posted in Tally (Reconcile Only)",
    className: "border-warning/40 bg-warning/10 text-warning",
  },
  unverified: {
    label: "Unverified (Unsafe to Retry)",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  unsupported: {
    label: "Verification Unsupported (Manual Check)",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
};

export function FailedRequestsPage() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<FailedDCRequest | null>(null);

  const failedQuery = useQuery({
    queryKey: ["failed-dc-requests"],
    queryFn: ({ signal }) => getFailedDCRequests(signal),
  });

  const retryMutation = useMutation({
    mutationFn: (requestId: string) => verifyAndRetryFailedDC(requestId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["failed-dc-requests"] });
      queryClient.invalidateQueries({ queryKey: ["dc-history"] });
      queryClient.invalidateQueries({ queryKey: ["dc-dashboard-summary"] });
      if (res.outcome === "blocked-unsafe") {
        toast.error(res.message);
      } else {
        toast.success(res.message);
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const refreshMutation = useMutation({
    mutationFn: (requestId: string) => refreshFailedDCStatus(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["failed-dc-requests"] });
      toast.info("Transaction verification status refreshed.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Delivery Challans · Recovery
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
          Failed DC Requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Safe transaction recovery: retries verify TallyPrime posting state first to prevent
          duplicate Delivery Challans.
        </p>
      </div>

      {/* Safety rule banner */}
      <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs text-warning">
        <ShieldAlert className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-bold text-sm">Duplicate-Prevention Safeguard</p>
          <p className="mt-0.5">
            Retry never blindly creates a second DC. The middleware first verifies whether the
            original transaction was already posted to TallyPrime; if verification is unsupported or
            ambiguous, unsafe retry is blocked.
          </p>
        </div>
      </div>

      <Card className="soft-shadow">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request ID</TableHead>
                <TableHead>DC Summary</TableHead>
                <TableHead>Failure &amp; Tally Verification</TableHead>
                <TableHead>Error Message</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(failedQuery.data ?? []).map((req) => {
                const ver = verificationMeta[req.tallyVerificationStatus];
                const isBlocked =
                  req.tallyVerificationStatus === "unsupported" ||
                  req.tallyVerificationStatus === "unverified";

                return (
                  <TableRow key={req.requestId}>
                    <TableCell className="font-mono text-xs font-bold">{req.requestId}</TableCell>
                    <TableCell>
                      <p className="font-medium text-foreground">{req.hospitalName}</p>
                      <p className="text-xs text-muted-foreground">
                        {req.deliveryPersonName} · {req.productCount} products ({req.totalQuantity}{" "}
                        qty)
                      </p>
                    </TableCell>
                    <TableCell className="space-y-1">
                      <Badge variant="outline" className="border-destructive/30 text-destructive">
                        {req.failureStatus}
                      </Badge>
                      <div>
                        <Badge variant="outline" className={ver.className}>
                          {ver.label}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs text-xs text-muted-foreground">
                      {req.errorMessage}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                      {req.timestamp}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-9 gap-1"
                          onClick={() => setSelected(req)}
                        >
                          <Eye className="size-3.5" /> Details
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-9 gap-1"
                          disabled={refreshMutation.isPending}
                          onClick={() => refreshMutation.mutate(req.requestId)}
                        >
                          <RefreshCw className="size-3.5" /> Refresh
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={isBlocked ? "outline" : "default"}
                          className="h-9 gap-1"
                          disabled={retryMutation.isPending}
                          onClick={() => retryMutation.mutate(req.requestId)}
                        >
                          {req.tallyVerificationStatus === "already-posted" ? (
                            <ShieldCheck className="size-3.5" />
                          ) : (
                            <RotateCw className="size-3.5" />
                          )}
                          {req.tallyVerificationStatus === "already-posted"
                            ? "Reconcile"
                            : "Verify & Retry"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {!failedQuery.isPending && (failedQuery.data ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                    No failed Delivery Challan requests pending recovery.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Details Modal */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-destructive" />
              Failed Request {selected?.requestId}
            </DialogTitle>
            <DialogDescription>
              Idempotency Key: {selected?.idempotencyKey}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-xs">
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
                {selected.errorMessage}
              </p>
              <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-[11px]">
                {JSON.stringify(selected.payloadSnapshot, null, 2)}
              </pre>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
