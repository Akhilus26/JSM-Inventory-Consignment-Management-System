import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar,
  CirclePlus,
  Eye,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Undo2,
  CheckCircle2,
  Clock,
  Truck,
  AlertTriangle,
  PackageCheck,
  PackageX,
} from "lucide-react";
import { getReturns, createReturn, updateReturnStatus, getDeliveries } from "@/api/hospital-transactions.api";
import { getStockLocations } from "@/api/organisation.api";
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
import type { HospitalReturn } from "@/api/mock/hospital-transactions";

const returnItemSchema = z.object({
  productId: z.string().min(1, "Select product."),
  productName: z.string().min(1, "Product name required."),
  batchNumber: z.string().min(1, "Batch number required."),
  quantity: z.coerce.number().min(1, "Qty must be >= 1."),
  condition: z.enum(["good", "damaged"]),
});

const returnSchema = z.object({
  challanNumber: z.string().min(1, "Select source delivery challan."),
  destinationLocationId: z.string().min(1, "Select destination godown."),
  returnDate: z.string().min(1, "Enter return date."),
  notes: z.string().optional(),
  items: z.array(returnItemSchema).min(1, "Add at least one returned item."),
});

type ReturnFormValues = z.infer<typeof returnSchema>;

export function ReturnsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [inspectModal, setInspectModal] = useState<HospitalReturn | null>(null);
  const [packagingCondition, setPackagingCondition] = useState<"intact" | "compromised" | "opened">("intact");
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [detailsModal, setDetailsModal] = useState<HospitalReturn | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("hospital-transactions", "create");
  const currentUser = getAuthUser();

  const returnsQuery = useQuery({ queryKey: ["returns"], queryFn: getReturns });
  const deliveriesQuery = useQuery({ queryKey: ["deliveries"], queryFn: getDeliveries });
  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });

  const form = useForm<ReturnFormValues>({
    resolver: zodResolver(returnSchema),
    defaultValues: {
      challanNumber: "",
      destinationLocationId: "",
      returnDate: new Date().toISOString().slice(0, 10),
      notes: "",
      items: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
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
          quantity: 1,
          condition: "good",
        })),
      );
    }
  };

  const saveMutation = useMutation({
    mutationFn: async (values: ReturnFormValues) => {
      if (!selectedChallan) throw new Error("Challan not found.");
      const loc = locationsQuery.data?.find((l) => l.id === values.destinationLocationId);

      if (loc?.type === "hospital-consignment") {
        throw new Error(
          "Direct hospital-to-hospital return is prohibited. Unused stock must be returned to a company godown.",
        );
      }

      return createReturn({
        challanNumber: values.challanNumber,
        hospitalId: selectedChallan.hospitalId,
        hospitalName: selectedChallan.hospitalName,
        destinationLocationId: values.destinationLocationId,
        destinationLocationName: loc?.name ?? "Main Godown",
        companyId: selectedChallan.companyId,
        companyName: selectedChallan.companyName,
        returnDate: values.returnDate,
        receivedBy: currentUser?.name ?? "Staff",
        status: "pending-pickup",
        notes: values.notes,
        items: values.items,
      });
    },
    onSuccess: (res) => {
      setModalOpen(false);
      setFeedback(`Return request ${res.returnNumber} created (Pending Pickup). Quality inspection required upon godown arrival before restock.`);
      queryClient.invalidateQueries({ queryKey: ["returns"] });
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      details,
    }: {
      id: string;
      status: HospitalReturn["status"];
      details?: {
        packagingCondition?: HospitalReturn["packagingCondition"];
        inspectionNotes?: string;
        inspectedBy?: string;
      };
    }) => {
      return updateReturnStatus(id, status, details);
    },
    onSuccess: (updated) => {
      setFeedback(`Return ${updated.returnNumber} updated to status "${updated.status}".`);
      setInspectModal(null);
      setInspectionNotes("");
      queryClient.invalidateQueries({ queryKey: ["returns"] });
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] });
    },
    onError: (err: Error) => {
      setFeedback(`Status update error: ${err.message}`);
    },
  });

  const openCreate = () => {
    const firstChallan = deliveriesQuery.data?.[0];
    const defaultGodown = locationsQuery.data?.find((l) => l.active && l.type !== "hospital-consignment");
    form.reset({
      challanNumber: firstChallan?.challanNumber ?? "",
      destinationLocationId: defaultGodown?.id ?? "",
      returnDate: new Date().toISOString().slice(0, 10),
      notes: "",
      items:
        firstChallan?.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          batchNumber: i.batchNumber,
          quantity: 1,
          condition: "good",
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
          Your role does not include permission to view item returns.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Item Returns &amp; Restock</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Intake of unused implants returned after surgery, batch inspection and warehouse restock
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Record Hospital Return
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
          <h2 className="text-base font-semibold text-foreground">Return Receipts</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search return # or hospital…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {returnsQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading returns…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Return #</TableHead>
                  <TableHead>Challan Ref</TableHead>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Restocked Location</TableHead>
                  <TableHead>Return Date</TableHead>
                  <TableHead>Items Returned</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(returnsQuery.data ?? [])
                  .filter(
                    (r) =>
                      !search ||
                      r.returnNumber.toLowerCase().includes(search.toLowerCase()) ||
                      r.hospitalName.toLowerCase().includes(search.toLowerCase()) ||
                      r.challanNumber.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((ret) => (
                    <TableRow key={ret.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {ret.returnNumber}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{ret.challanNumber}</TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {ret.hospitalName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {ret.destinationLocationName}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{ret.returnDate}</TableCell>
                      <TableCell className="font-medium text-xs">
                        {ret.items.length} item(s) (
                        {ret.items.reduce((acc, i) => acc + i.quantity, 0)} units)
                      </TableCell>
                      <TableCell>
                        {ret.status === "pending-pickup" && (
                          <Badge variant="outline" className="border-warning/30 bg-warning/10 text-warning gap-1">
                            <Clock className="size-3" /> Pending Pickup
                          </Badge>
                        )}
                        {ret.status === "received-at-godown" && (
                          <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary gap-1">
                            <Truck className="size-3" /> Received · Awaiting Inspection
                          </Badge>
                        )}
                        {ret.status === "inspected-and-approved" && (
                          <Badge variant="outline" className="border-success/30 bg-success/10 text-success gap-1">
                            <CheckCircle2 className="size-3" /> Restocked &amp; Approved
                          </Badge>
                        )}
                        {ret.status === "quarantined" && (
                          <Badge variant="outline" className="border-destructive/30 bg-destructive/10 text-destructive gap-1" title={ret.inspectionNotes}>
                            <AlertTriangle className="size-3" /> Quarantined
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDetailsModal(ret)}
                            title="View Return Details"
                          >
                            <Eye className="size-4" />
                          </Button>
                          {ret.status === "pending-pickup" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 border-primary/30 text-primary"
                              onClick={() => statusMutation.mutate({ id: ret.id, status: "received-at-godown" })}
                              disabled={statusMutation.isPending}
                            >
                              <Truck className="size-3" /> Receive at Godown
                            </Button>
                          )}
                          {ret.status === "received-at-godown" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 border-warning/40 bg-warning/5 text-warning hover:bg-warning/15"
                              onClick={() => {
                                setInspectModal(ret);
                                setPackagingCondition("intact");
                                setInspectionNotes("");
                              }}
                              disabled={statusMutation.isPending}
                            >
                              <PackageCheck className="size-3" /> Inspect &amp; Verify
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Return Modal Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Record Hospital Return of Unused Items</DialogTitle>
            <DialogDescription>
              Select the original delivery challan, inspect sterile seals and restock into godown.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values: ReturnFormValues) => saveMutation.mutate(values))}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ret-ch">Delivery Challan</Label>
                <Select
                  value={form.watch("challanNumber")}
                  onValueChange={(val) => handleChallanChange(val)}
                >
                  <SelectTrigger id="ret-ch">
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
                <Label htmlFor="ret-dest">Restock Godown</Label>
                <Select
                  value={form.watch("destinationLocationId")}
                  onValueChange={(val) =>
                    form.setValue("destinationLocationId", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="ret-dest">
                    <SelectValue placeholder="Select Destination Godown" />
                  </SelectTrigger>
                  <SelectContent>
                    {(locationsQuery.data ?? [])
                      .filter((l) => l.active && l.type !== "hospital-consignment")
                      .map((l) => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.name} ({l.code})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ret-date">Return Date</Label>
              <Input type="date" id="ret-date" {...form.register("returnDate")} />
            </div>

            {/* Returned items */}
            <div className="space-y-3 rounded-xl border border-border p-3.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Items Being Returned
              </Label>
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-2 sm:grid-cols-12 items-end rounded-lg border border-border/70 p-2.5 bg-muted/20"
                >
                  <div className="sm:col-span-5 space-y-1">
                    <Label className="text-[11px]">Product</Label>
                    <p className="text-xs font-semibold text-foreground">
                      {form.watch(`items.${index}.productName`)}
                    </p>
                    <p className="text-[11px] font-mono text-muted-foreground">
                      Batch: {form.watch(`items.${index}.batchNumber`)}
                    </p>
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <Label className="text-[11px]">Condition Reported</Label>
                    <Select
                      value={form.watch(`items.${index}.condition`)}
                      onValueChange={(val: any) => form.setValue(`items.${index}.condition`, val)}
                    >
                      <SelectTrigger className="text-xs h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="good">Intact Sterile Blister</SelectItem>
                        <SelectItem value="damaged">Damaged / Unsealed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <Label className="text-[11px]">Return Qty</Label>
                    <Input
                      type="number"
                      min="1"
                      className="text-xs h-8"
                      {...form.register(`items.${index}.quantity`)}
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
              {fields.length === 0 && (
                <p className="text-xs text-muted-foreground italic py-2">
                  Select a delivery challan above to populate return items.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ret-notes">Return Notes</Label>
              <Input
                id="ret-notes"
                placeholder="Remarks on courier, reason for standby return, or initial packaging observations"
                {...form.register("notes")}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Note: Unused products will be recorded as <strong>Pending Pickup</strong>. Items are only restored to available godown inventory after physical arrival and quality inspection clearance.
            </p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending || fields.length === 0}>
                {saveMutation.isPending ? "Creating Return…" : "Create Return Request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sterile Packaging & Quality Inspection Dialog */}
      {inspectModal && (
        <Dialog open={!!inspectModal} onOpenChange={() => setInspectModal(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <PackageCheck className="size-5 text-primary" /> Physical Inspection &amp; Restock
              </DialogTitle>
              <DialogDescription>
                Examine sterile barrier for return {inspectModal.returnNumber} from{" "}
                {inspectModal.hospitalName}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2 text-sm">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Sterile Packaging Condition
                </Label>
                <div className="space-y-2 rounded-xl border border-border p-3">
                  <label className="flex cursor-pointer items-start gap-2 text-xs">
                    <input
                      type="radio"
                      name="packagingCondition"
                      value="intact"
                      checked={packagingCondition === "intact"}
                      onChange={() => setPackagingCondition("intact")}
                      className="mt-0.5"
                    />
                    <div>
                      <strong className="text-foreground">Intact &amp; Sealed (Approved for Restock)</strong>
                      <p className="text-muted-foreground">
                        Sterile barrier is fully intact, un-punctured, and barcode verified.
                      </p>
                    </div>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 text-xs">
                    <input
                      type="radio"
                      name="packagingCondition"
                      value="compromised"
                      checked={packagingCondition === "compromised"}
                      onChange={() => setPackagingCondition("compromised")}
                      className="mt-0.5"
                    />
                    <div>
                      <strong className="text-destructive">Compromised / Damaged (Route to Quarantine)</strong>
                      <p className="text-muted-foreground">
                        Packaging punctured, dented, or contaminated. Must not be returned to active inventory.
                      </p>
                    </div>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 text-xs">
                    <input
                      type="radio"
                      name="packagingCondition"
                      value="opened"
                      checked={packagingCondition === "opened"}
                      onChange={() => setPackagingCondition("opened")}
                      className="mt-0.5"
                    />
                    <div>
                      <strong className="text-warning">Tamper Seal Opened (Route to Quarantine)</strong>
                      <p className="text-muted-foreground">
                        Outer packaging opened or unsealed intraoperatively. Requires management review.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="insp-notes">Inspection Remarks</Label>
                <Input
                  id="insp-notes"
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="e.g. Blister integrity verified; lot matches DC"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setInspectModal(null)}>
                Cancel
              </Button>
              <Button
                disabled={statusMutation.isPending}
                onClick={() => {
                  const targetStatus: HospitalReturn["status"] =
                    packagingCondition === "intact" ? "inspected-and-approved" : "quarantined";
                  statusMutation.mutate({
                    id: inspectModal.id,
                    status: targetStatus,
                    details: {
                      packagingCondition,
                      inspectionNotes:
                        inspectionNotes ||
                        (packagingCondition === "intact"
                          ? "Sterile blister verified intact"
                          : "Packaging compromised; routed to quarantine"),
                      inspectedBy: currentUser?.name ?? "Quality Inspector",
                    },
                  });
                }}
              >
                {statusMutation.isPending
                  ? "Updating…"
                  : packagingCondition === "intact"
                    ? "Approve & Restock to Godown"
                    : "Confirm & Move to Quarantine"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Details View Modal */}
      {detailsModal && (
        <Dialog open={!!detailsModal} onOpenChange={() => setDetailsModal(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Return Receipt · {detailsModal.returnNumber}</DialogTitle>
              <DialogDescription>
                Returned from {detailsModal.hospitalName} against DC {detailsModal.challanNumber}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Return Date:</span>
                  <p className="font-semibold text-foreground">{detailsModal.returnDate}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Received By:</span>
                  <p className="font-semibold text-foreground">{detailsModal.receivedBy}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Restocked In:</span>
                  <p className="font-semibold text-foreground">
                    {detailsModal.destinationLocationName}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Current Status:</span>
                  <p className="font-semibold uppercase tracking-wider text-primary">
                    {detailsModal.status}
                  </p>
                </div>
                {detailsModal.packagingCondition && (
                  <div className="col-span-2 rounded border border-border p-2">
                    <span className="text-muted-foreground">Packaging Inspection: </span>
                    <strong className="text-foreground capitalize">{detailsModal.packagingCondition}</strong>
                    {detailsModal.inspectedBy && (
                      <span className="text-muted-foreground">
                        {" "}· Inspected by {detailsModal.inspectedBy} ({detailsModal.inspectedAt})
                      </span>
                    )}
                    {detailsModal.inspectionNotes && (
                      <p className="mt-1 text-muted-foreground">{detailsModal.inspectionNotes}</p>
                    )}
                  </div>
                )}
              </div>
              <div className="border-t border-border pt-2 space-y-1.5">
                <p className="font-semibold text-xs text-foreground">Items Returned:</p>
                {detailsModal.items.map((i, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded border border-border/60 p-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{i.productName}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">
                        Batch: {i.batchNumber} · Condition: {i.condition}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-foreground">{i.quantity} pcs</span>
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
