import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, CirclePlus, Eye, Plus, Search, ShieldAlert, Trash2, Undo2 } from "lucide-react";
import { getReturns, createReturn, getDeliveries } from "@/api/hospital-transactions.api";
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
        status: "verified",
        notes: values.notes,
        items: values.items,
      });
    },
    onSuccess: (res) => {
      setModalOpen(false);
      setFeedback(`Return receipt ${res.returnNumber} verified and restocked.`);
      queryClient.invalidateQueries({ queryKey: ["returns"] });
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] });
    },
  });

  const openCreate = () => {
    const firstChallan = deliveriesQuery.data?.[0];
    form.reset({
      challanNumber: firstChallan?.challanNumber ?? "",
      destinationLocationId: locationsQuery.data?.[0]?.id ?? "",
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
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/10 text-success"
                        >
                          Verified &amp; Restocked
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailsModal(ret)}
                          title="View Return Details"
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
                    {(locationsQuery.data ?? []).map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.name}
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
                    <Label className="text-[11px]">Condition</Label>
                    <Select
                      value={form.watch(`items.${index}.condition`)}
                      onValueChange={(val: any) => form.setValue(`items.${index}.condition`, val)}
                    >
                      <SelectTrigger className="text-xs h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="good">Good (Restock)</SelectItem>
                        <SelectItem value="damaged">Damaged Seal</SelectItem>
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
              <Label htmlFor="ret-notes">Inspection Notes</Label>
              <Input
                id="ret-notes"
                placeholder="Remarks on sterile blister condition or return reason"
                {...form.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending || fields.length === 0}>
                {saveMutation.isPending ? "Restocking…" : "Confirm & Restock Items"}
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
