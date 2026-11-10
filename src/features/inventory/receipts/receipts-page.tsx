import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar,
  CirclePlus,
  ClipboardList,
  Eye,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Truck,
} from "lucide-react";
import { getReceipts, createReceipt } from "@/api/inventory.api";
import { getSuppliers, getProducts } from "@/api/masters.api";
import { getCompanies, getStockLocations } from "@/api/organisation.api";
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
import type { StockReceipt } from "@/types";

const receiptItemSchema = z.object({
  productId: z.string().min(1, "Select product."),
  batchNumber: z.string().trim().min(2, "Enter supplier batch #."),
  expiryDate: z.string().min(1, "Enter expiry date."),
  quantity: z.coerce.number().min(1, "Qty must be >= 1."),
});

const receiptSchema = z.object({
  supplierId: z.string().min(1, "Select supplier."),
  companyId: z.string().min(1, "Select company."),
  destinationLocationId: z.string().min(1, "Select destination godown."),
  receivedDate: z.string().min(1, "Enter receipt date."),
  notes: z.string().optional(),
  items: z.array(receiptItemSchema).min(1, "Add at least one item."),
});

type ReceiptFormValues = z.infer<typeof receiptSchema>;

export function ReceiptsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsModal, setDetailsModal] = useState<StockReceipt | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("inventory", "create");
  const currentUser = getAuthUser();

  const receiptsQuery = useQuery({ queryKey: ["receipts"], queryFn: getReceipts });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: () => getSuppliers() });
  const productsQuery = useQuery({ queryKey: ["products"], queryFn: () => getProducts() });
  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });

  const form = useForm<ReceiptFormValues>({
    resolver: zodResolver(receiptSchema),
    defaultValues: {
      supplierId: "",
      companyId: "",
      destinationLocationId: "",
      receivedDate: new Date().toISOString().slice(0, 10),
      notes: "",
      items: [{ productId: "", batchNumber: "", expiryDate: "", quantity: 10 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const saveMutation = useMutation({
    mutationFn: async (values: ReceiptFormValues) => {
      const supplier = suppliersQuery.data?.find((s) => s.id === values.supplierId);
      const company = companiesQuery.data?.find((c) => c.id === values.companyId);
      const loc = locationsQuery.data?.find((l) => l.id === values.destinationLocationId);

      const items = values.items.map((item) => {
        const prod = productsQuery.data?.find((p) => p.id === item.productId);
        return {
          productId: item.productId,
          productName: prod?.name ?? "Product",
          productCode: prod?.code ?? "CODE",
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
          quantity: item.quantity,
          unit: prod?.unit ?? "PCS",
        };
      });

      return createReceipt({
        supplierId: values.supplierId,
        supplierName: supplier?.name ?? "Supplier",
        companyId: values.companyId,
        companyName: company?.name ?? "",
        destinationLocationId: values.destinationLocationId,
        destinationLocationName: loc?.name ?? "Main Godown",
        receivedDate: values.receivedDate,
        receivedBy: currentUser?.name ?? "Staff",
        status: "verified",
        notes: values.notes,
        items,
      });
    },
    onSuccess: (res) => {
      setModalOpen(false);
      setFeedback(`GRN ${res.grnNumber} generated successfully. Stock updated.`);
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
    },
  });

  const openCreate = () => {
    form.reset({
      supplierId: suppliersQuery.data?.[0]?.id ?? "",
      companyId: companiesQuery.data?.[0]?.id ?? "",
      destinationLocationId: locationsQuery.data?.[0]?.id ?? "",
      receivedDate: new Date().toISOString().slice(0, 10),
      notes: "",
      items: [
        {
          productId: productsQuery.data?.[0]?.id ?? "",
          batchNumber: "",
          expiryDate: "",
          quantity: 10,
        },
      ],
    });
    setModalOpen(true);
  };

  if (!hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view stock receipts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Inventory Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Stock Receipts (GRN)</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Inward supplier consignments, goods receipt notes and batch allocations
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Create GRN Receipt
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
          <h2 className="text-base font-semibold text-foreground">Inward Consignments</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search GRN # or supplier…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {receiptsQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading receipts…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GRN Number</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Destination Godown</TableHead>
                  <TableHead>Received Date</TableHead>
                  <TableHead>Items Received</TableHead>
                  <TableHead>Received By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(receiptsQuery.data ?? [])
                  .filter(
                    (r) =>
                      !search ||
                      r.grnNumber.toLowerCase().includes(search.toLowerCase()) ||
                      r.supplierName.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((rec) => (
                    <TableRow key={rec.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {rec.grnNumber}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-foreground">{rec.supplierName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {rec.companyName}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {rec.destinationLocationName}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {rec.receivedDate}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {rec.items.length} product(s) (
                        {rec.items.reduce((acc, i) => acc + i.quantity, 0)} units)
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {rec.receivedBy}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/10 text-success"
                        >
                          Verified Inward
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailsModal(rec)}
                          title="View GRN Details"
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

      {/* Create GRN Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>New Goods Receipt Note (GRN)</DialogTitle>
            <DialogDescription>
              Record arriving surgical supplies, capture manufacturer batch numbers and store in
              godown.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values: ReceiptFormValues) => saveMutation.mutate(values))}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="rec-sup">Supplier / Manufacturer</Label>
                <Select
                  value={form.watch("supplierId")}
                  onValueChange={(val) =>
                    form.setValue("supplierId", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="rec-sup">
                    <SelectValue placeholder="Select Supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {(suppliersQuery.data ?? []).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rec-comp">Receiving Tally Company</Label>
                <Select
                  value={form.watch("companyId")}
                  onValueChange={(val) => form.setValue("companyId", val)}
                >
                  <SelectTrigger id="rec-comp">
                    <SelectValue placeholder="Select Company" />
                  </SelectTrigger>
                  <SelectContent>
                    {(companiesQuery.data ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="rec-loc">Destination Godown</Label>
                <Select
                  value={form.watch("destinationLocationId")}
                  onValueChange={(val) =>
                    form.setValue("destinationLocationId", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="rec-loc">
                    <SelectValue placeholder="Select Godown" />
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

              <div className="space-y-2">
                <Label htmlFor="rec-date">Received Date</Label>
                <Input type="date" id="rec-date" {...form.register("receivedDate")} />
              </div>
            </div>

            {/* Line items */}
            <div className="space-y-3 rounded-xl border border-border p-3.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Received Line Items
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      productId: productsQuery.data?.[0]?.id ?? "",
                      batchNumber: "",
                      expiryDate: "",
                      quantity: 1,
                    })
                  }
                >
                  <Plus className="mr-1 size-3" /> Add Item
                </Button>
              </div>

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-2 sm:grid-cols-12 items-end rounded-lg border border-border/70 p-2.5 bg-muted/20"
                >
                  <div className="sm:col-span-4 space-y-1">
                    <Label className="text-[11px]">Product</Label>
                    <Select
                      value={form.watch(`items.${index}.productId`)}
                      onValueChange={(val) => form.setValue(`items.${index}.productId`, val)}
                    >
                      <SelectTrigger className="text-xs h-8">
                        <SelectValue placeholder="Select Product" />
                      </SelectTrigger>
                      <SelectContent>
                        {(productsQuery.data ?? []).map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <Label className="text-[11px]">Batch #</Label>
                    <Input
                      placeholder="LOT / Batch"
                      className="text-xs h-8"
                      {...form.register(`items.${index}.batchNumber`)}
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <Label className="text-[11px]">Expiry Date</Label>
                    <Input
                      type="date"
                      className="text-xs h-8"
                      {...form.register(`items.${index}.expiryDate`)}
                    />
                  </div>

                  <div className="sm:col-span-1 space-y-1">
                    <Label className="text-[11px]">Qty</Label>
                    <Input
                      type="number"
                      min="1"
                      className="text-xs h-8"
                      {...form.register(`items.${index}.quantity`)}
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-center">
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="rec-notes">Remarks / Courier Tracking</Label>
              <Input
                id="rec-notes"
                placeholder="Consignment LR number or inspection notes"
                {...form.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Generating GRN…" : "Confirm Receipt & Restock"}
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
              <DialogTitle>GRN Summary · {detailsModal.grnNumber}</DialogTitle>
              <DialogDescription>
                Received from {detailsModal.supplierName} on {detailsModal.receivedDate}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Tally Company:</span>
                  <p className="font-semibold text-foreground">{detailsModal.companyName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Stored In:</span>
                  <p className="font-semibold text-foreground">
                    {detailsModal.destinationLocationName}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Received By:</span>
                  <p className="font-semibold text-foreground">{detailsModal.receivedBy}</p>
                </div>
              </div>
              {detailsModal.notes && (
                <div className="rounded-lg bg-muted/40 p-2.5 text-xs text-muted-foreground">
                  {detailsModal.notes}
                </div>
              )}
              <div className="border-t border-border pt-2">
                <p className="font-semibold text-xs text-foreground mb-2">Itemised Breakdown:</p>
                <div className="space-y-1.5">
                  {detailsModal.items.map((i, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded border border-border/60 p-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-foreground">{i.productName}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground">
                          Batch: {i.batchNumber} · Exp: {i.expiryDate}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-foreground">
                        {i.quantity} {i.unit}
                      </span>
                    </div>
                  ))}
                </div>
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
