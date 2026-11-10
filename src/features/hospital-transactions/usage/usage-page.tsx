import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar,
  CheckCircle2,
  CirclePlus,
  Eye,
  FileText,
  Receipt,
  Search,
  ShieldAlert,
  SquareCheckBig,
} from "lucide-react";
import {
  getUsageConfirmations,
  createUsageConfirmation,
  getDeliveries,
  createBillingRecord,
} from "@/api/hospital-transactions.api";
import { hasPermission, getAuthUser } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { UsageConfirmationRecord } from "@/api/mock/hospital-transactions";

const usageItemSchema = z.object({
  productId: z.string(),
  productName: z.string(),
  batchNumber: z.string(),
  deliveredQty: z.number(),
  quantityUsed: z.coerce.number().min(0),
  quantityReturned: z.coerce.number().min(0),
});

const usageSchema = z.object({
  challanNumber: z.string().min(1, "Select delivery challan."),
  surgeryDate: z.string().min(1, "Enter surgery date."),
  patientReference: z.string().optional(), // Minimal reference only, as per business rules
  confirmedBy: z.string().trim().min(2, "Enter verifying authority."),
  notes: z.string().optional(),
  items: z.array(usageItemSchema).min(1, "Select at least one delivered item."),
});

type UsageFormValues = z.infer<typeof usageSchema>;

export function UsagePage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsModal, setDetailsModal] = useState<UsageConfirmationRecord | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("hospital-transactions", "create");
  const currentUser = getAuthUser();

  const usageQuery = useQuery({
    queryKey: ["usage-confirmations"],
    queryFn: getUsageConfirmations,
  });
  const deliveriesQuery = useQuery({ queryKey: ["deliveries"], queryFn: getDeliveries });

  const form = useForm<UsageFormValues>({
    resolver: zodResolver(usageSchema),
    defaultValues: {
      challanNumber: "",
      surgeryDate: new Date().toISOString().slice(0, 10),
      patientReference: "",
      confirmedBy: "Sister In-Charge / JSM Coordinator",
      notes: "",
      items: [],
    },
  });

  const { fields } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const selectedChallanNumber = form.watch("challanNumber");
  const selectedChallan = deliveriesQuery.data?.find(
    (d) => d.challanNumber === selectedChallanNumber,
  );

  const handleChallanChange = (challanNo: string) => {
    form.setValue("challanNumber", challanNo, { shouldValidate: true });
    const challan = deliveriesQuery.data?.find((d) => d.challanNumber === challanNo);
    if (challan) {
      form.setValue(
        "items",
        challan.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          batchNumber: i.batchNumber,
          deliveredQty: i.quantity,
          quantityUsed: i.quantity,
          quantityReturned: 0,
        })),
      );
    }
  };

  const saveMutation = useMutation({
    mutationFn: async (values: UsageFormValues) => {
      if (!selectedChallan) throw new Error("Challan not found.");

      const record = await createUsageConfirmation({
        challanNumber: values.challanNumber,
        hospitalId: selectedChallan.hospitalId,
        hospitalName: selectedChallan.hospitalName,
        doctorName: selectedChallan.doctorName,
        surgeryDate: values.surgeryDate,
        patientName: selectedChallan.patientName,
        hospitalReferenceNumber: selectedChallan.hospitalReferenceNumber,
        companyId: selectedChallan.companyId,
        companyName: selectedChallan.companyName,
        confirmedBy: values.confirmedBy,
        status: "confirmed",
        notes: values.notes,
        items: values.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          batchNumber: i.batchNumber,
          quantityUsed: i.quantityUsed,
          quantityReturned: i.quantityReturned,
        })),
      });

      // Automatically queue billing record for consumed implants
      const totalUsed = values.items.reduce((acc, i) => acc + i.quantityUsed, 0);
      if (totalUsed > 0) {
        await createBillingRecord({
          usageConfirmationNumber: record.confirmationNumber,
          challanNumber: values.challanNumber,
          hospitalId: selectedChallan.hospitalId,
          hospitalName: selectedChallan.hospitalName,
          companyId: selectedChallan.companyId,
          companyName: selectedChallan.companyName,
          date: new Date().toISOString().slice(0, 10),
          itemCount: totalUsed,
          totalAmountEstimate: totalUsed * 6500,
          status: "queued-for-tally",
        });
      }

      return record;
    },
    onSuccess: (res) => {
      setModalOpen(false);
      setFeedback(`Usage confirmation ${res.confirmationNumber} signed. Billing record queued.`);
      queryClient.invalidateQueries({ queryKey: ["usage-confirmations"] });
      queryClient.invalidateQueries({ queryKey: ["billing-records"] });
    },
  });

  const openCreate = () => {
    const firstChallan = deliveriesQuery.data?.[0];
    form.reset({
      challanNumber: firstChallan?.challanNumber ?? "",
      surgeryDate: new Date().toISOString().slice(0, 10),
      patientReference: "IP-2026-",
      confirmedBy: "Sister In-Charge / JSM Staff",
      notes: "",
      items:
        firstChallan?.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          batchNumber: i.batchNumber,
          deliveredQty: i.quantity,
          quantityUsed: i.quantity,
          quantityReturned: 0,
        })) ?? [],
    });
    setModalOpen(true);
  };

  if (!hasPermission("hospital-transactions", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view surgery usage confirmations.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Hospital Transactions</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Surgery Usage Confirmation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Post-operative reconciliation of implants consumed vs unused, with minimal patient /
            Tally reference
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Confirm Surgery Usage
          </Button>
        )}
      </div>

      {feedback && (
        <p role="status" className="text-sm font-medium text-success">
          {feedback}
        </p>
      )}

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Confirmed Usage Records</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search confirmation # or hospital…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {usageQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading confirmations…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Confirmation #</TableHead>
                  <TableHead>Challan Ref</TableHead>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Operating Surgeon</TableHead>
                  <TableHead>Patient &amp; MRN/GRN</TableHead>
                  <TableHead>Items Consumed</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(usageQuery.data ?? [])
                  .filter(
                    (u) =>
                      !search ||
                      u.confirmationNumber.toLowerCase().includes(search.toLowerCase()) ||
                      u.hospitalName.toLowerCase().includes(search.toLowerCase()) ||
                      u.challanNumber.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((rec) => (
                    <TableRow key={rec.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {rec.confirmationNumber}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{rec.challanNumber}</TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {rec.hospitalName}
                      </TableCell>
                      <TableCell className="text-sm text-foreground">{rec.doctorName}</TableCell>
                      <TableCell>
                        <span className="font-semibold text-foreground text-xs">{rec.patientName || "—"}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground">
                          {rec.hospitalReferenceNumber || "Ref: —"}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium text-xs">
                        {rec.items.reduce((acc, i) => acc + i.quantityUsed, 0)} used /{" "}
                        {rec.items.reduce((acc, i) => acc + i.quantityReturned, 0)} returned
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            rec.status === "billed"
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-primary/30 bg-primary/10 text-primary"
                          }
                        >
                          {rec.status === "billed" ? "Billed" : "Confirmed"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailsModal(rec)}
                          title="View Usage Breakdown"
                        >
                          <Eye className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Confirm Surgery Implant Usage</DialogTitle>
            <DialogDescription>
              Mark consumed implants for billing and quantify unused products to return.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values: UsageFormValues) => saveMutation.mutate(values))}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="usg-ch">Delivery Challan</Label>
                <Select
                  value={form.watch("challanNumber")}
                  onValueChange={(val) => handleChallanChange(val)}
                >
                  <SelectTrigger id="usg-ch">
                    <SelectValue placeholder="Select Delivery Challan" />
                  </SelectTrigger>
                  <SelectContent>
                    {(deliveriesQuery.data ?? []).map((d) => (
                      <SelectItem key={d.id} value={d.challanNumber}>
                        {d.challanNumber} ({d.hospitalName})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="usg-date">Surgery Execution Date</Label>
                <Input type="date" id="usg-date" {...form.register("surgeryDate")} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="usg-pref">Minimal Patient Reference / IP # (Optional)</Label>
                <Input
                  id="usg-pref"
                  placeholder="e.g. IP-2026-8812 (no sensitive details)"
                  {...form.register("patientReference")}
                />
                <p className="text-[11px] text-muted-foreground">
                  Configurable reference for hospital billing reconciliation.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="usg-by">Confirmed By (Nurse / Coordinator)</Label>
                <Input id="usg-by" {...form.register("confirmedBy")} />
              </div>
            </div>

            {/* Reconciliation matrix */}
            <div className="space-y-3 rounded-xl border border-border p-3.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Delivered Items Reconciliation
              </Label>
              {fields.map((field, index) => {
                const item = form.watch(`items.${index}`);
                return (
                  <div
                    key={field.id}
                    className="grid gap-2 sm:grid-cols-12 items-end rounded-lg border border-border/70 p-2.5 bg-muted/20"
                  >
                    <div className="sm:col-span-6 space-y-1">
                      <p className="text-xs font-semibold text-foreground">{item.productName}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        Batch: {item.batchNumber} · Delivered: {item.deliveredQty} pcs
                      </p>
                    </div>

                    <div className="sm:col-span-3 space-y-1">
                      <Label className="text-[11px] text-primary font-bold">Qty Consumed</Label>
                      <Input
                        type="number"
                        min="0"
                        max={item.deliveredQty}
                        className="text-xs h-8"
                        {...form.register(`items.${index}.quantityUsed`)}
                      />
                    </div>

                    <div className="sm:col-span-3 space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Qty Unused</Label>
                      <Input
                        type="number"
                        min="0"
                        max={item.deliveredQty}
                        className="text-xs h-8"
                        {...form.register(`items.${index}.quantityReturned`)}
                      />
                    </div>
                  </div>
                );
              })}
              {fields.length === 0 && (
                <p className="text-xs text-muted-foreground italic py-2">
                  Select a delivery challan above to populate delivered products.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending || fields.length === 0}>
                {saveMutation.isPending ? "Confirming…" : "Sign & Confirm Usage"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Details View Modal */}
      {detailsModal && (
        <Dialog open={!!detailsModal} onOpenChange={() => setDetailsModal(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Usage Summary · {detailsModal.confirmationNumber}</DialogTitle>
              <DialogDescription>
                Surgery on {detailsModal.surgeryDate} at {detailsModal.hospitalName}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Patient Name:</span>
                  <p className="font-semibold text-foreground">{detailsModal.patientName || "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Hospital Record (MRN/GRN):</span>
                  <p className="font-mono text-foreground">
                    {detailsModal.hospitalReferenceNumber || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Confirmed By:</span>
                  <p className="font-semibold text-foreground">{detailsModal.confirmedBy}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Confirmed At:</span>
                  <p className="font-mono text-foreground">{detailsModal.confirmedAt}</p>
                </div>
              </div>
              <div className="border-t border-border pt-2 space-y-1.5">
                <p className="font-semibold text-xs text-foreground">Reconciled Implants:</p>
                {detailsModal.items.map((i, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded border border-border/60 p-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{i.productName}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">
                        Batch: {i.batchNumber}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-success block">
                        {i.quantityUsed} consumed
                      </span>
                      {i.quantityReturned > 0 && (
                        <span className="text-[11px] text-muted-foreground">
                          {i.quantityReturned} returned
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setDetailsModal(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
