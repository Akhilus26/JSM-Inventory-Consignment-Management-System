import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  Calendar,
  CirclePlus,
  Clock,
  Edit2,
  Layers,
  Search,
  ShieldAlert,
} from "lucide-react";
import { getBatches, getProducts, createBatch, updateBatch } from "@/api/masters.api";
import { getStockLocations, getCompanies } from "@/api/organisation.api";
import type { Batch, StockStatus } from "@/types";
import { hasPermission } from "@/lib/auth-store";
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

const batchSchema = z.object({
  productId: z.string().min(1, "Select product."),
  batchNumber: z.string().trim().min(2, "Enter supplier batch number."),
  expiryDate: z.string().min(1, "Enter expiry date (YYYY-MM-DD)."),
  quantity: z.coerce.number().min(0, "Quantity must be 0 or greater."),
  stockLocationId: z.string().min(1, "Select godown or shelf location."),
  status: z.enum(["available", "near-expiry", "expired", "damaged", "reserved"]),
});

type BatchFormValues = z.infer<typeof batchSchema>;

export function BatchesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [editing, setEditing] = useState<Batch | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("batches", "create") || hasPermission("inventory", "create");
  const canEdit = hasPermission("batches", "edit") || hasPermission("inventory", "edit");

  const batchesQuery = useQuery({ queryKey: ["batches"], queryFn: () => getBatches() });
  const productsQuery = useQuery({ queryKey: ["products"], queryFn: () => getProducts() });
  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });
  const companiesQuery = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  const form = useForm<BatchFormValues>({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      productId: "",
      batchNumber: "",
      expiryDate: "",
      quantity: 1,
      stockLocationId: "",
      status: "available",
    },
  });

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (batchesQuery.data ?? []).filter((b) => {
      const matchSearch =
        !q ||
        b.batchNumber.toLowerCase().includes(q) ||
        b.productName.toLowerCase().includes(q) ||
        (b.productCode && b.productCode.toLowerCase().includes(q)) ||
        b.stockLocation.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || b.status === statusFilter;
      const matchComp = companyFilter === "all" || b.companyId === companyFilter;
      return matchSearch && matchStatus && matchComp;
    });
  }, [search, statusFilter, companyFilter, batchesQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (values: BatchFormValues) => {
      const prod = productsQuery.data?.find((p) => p.id === values.productId);
      const loc = locationsQuery.data?.find((l) => l.id === values.stockLocationId);
      const comp = companiesQuery.data?.find((c) => c.id === loc?.companyId);

      if (editing) {
        return updateBatch(editing.id, {
          ...values,
          productName: prod?.name ?? editing.productName,
          productCode: prod?.code ?? editing.productCode,
          stockLocation: loc?.name ?? editing.stockLocation,
          companyId: loc?.companyId ?? editing.companyId,
          companyName: comp?.name ?? editing.companyName,
        });
      }

      return createBatch({
        productId: values.productId,
        productName: prod?.name ?? "Unknown Product",
        productCode: prod?.code,
        batchNumber: values.batchNumber,
        expiryDate: values.expiryDate,
        quantity: values.quantity,
        stockLocationId: values.stockLocationId,
        stockLocation: loc?.name ?? "",
        companyId: loc?.companyId ?? "",
        companyName: comp?.name ?? "",
        status: values.status,
      });
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditing(null);
      setFeedback(editing ? "Batch updated." : "New batch recorded.");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset({
      productId: productsQuery.data?.[0]?.id ?? "",
      batchNumber: "",
      expiryDate: "",
      quantity: 10,
      stockLocationId: locationsQuery.data?.[0]?.id ?? "",
      status: "available",
    });
    setFormOpen(true);
  };

  const openEdit = (b: Batch) => {
    setEditing(b);
    form.reset({
      productId: b.productId,
      batchNumber: b.batchNumber,
      expiryDate: b.expiryDate,
      quantity: b.quantity,
      stockLocationId: b.stockLocationId,
      status: b.status,
    });
    setFormOpen(true);
  };

  const getStatusBadge = (status: StockStatus) => {
    switch (status) {
      case "available":
        return (
          <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
            Available
          </Badge>
        );
      case "near-expiry":
        return (
          <Badge variant="outline" className="border-warning/30 bg-warning/10 text-warning">
            <Clock className="mr-1 size-3" /> Near Expiry
          </Badge>
        );
      case "expired":
        return (
          <Badge
            variant="outline"
            className="border-destructive/30 bg-destructive/10 text-destructive"
          >
            <AlertTriangle className="mr-1 size-3" /> Expired (Quarantined)
          </Badge>
        );
      case "damaged":
        return (
          <Badge
            variant="outline"
            className="border-destructive/30 bg-destructive/10 text-destructive"
          >
            Damaged
          </Badge>
        );
      case "reserved":
        return (
          <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
            Reserved / Hospital Shelf
          </Badge>
        );
    }
  };

  if (!hasPermission("batches", "view") && !hasPermission("products", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view batches.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Master Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Batch &amp; Lot Tracking</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Supplier batch numbers, expiry dates, godown location and issuance status
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Record New Batch
          </Button>
        )}
      </div>

      {feedback && (
        <p role="status" className="text-sm font-medium text-success">
          {feedback}
        </p>
      )}

      {/* KPI Overview */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Active Batches</p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              {batchesQuery.data?.length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Available Units</p>
            <p className="mt-1 text-2xl font-bold text-success">
              {batchesQuery.data
                ?.filter((b) => b.status === "available")
                .reduce((acc, curr) => acc + curr.quantity, 0) ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Near Expiry (&lt;90 days)</p>
            <p className="mt-1 text-2xl font-bold text-warning">
              {batchesQuery.data?.filter((b) => b.status === "near-expiry").length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Expired (Non-issuable)</p>
            <p className="mt-1 text-2xl font-bold text-destructive">
              {batchesQuery.data?.filter((b) => b.status === "expired").length ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Registered Batches</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search batch # or product…"
                className="pl-9 text-xs"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="near-expiry">Near Expiry</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="reserved">Reserved / Shelf</SelectItem>
                <SelectItem value="damaged">Damaged</SelectItem>
              </SelectContent>
            </Select>
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger className="w-44 text-xs">
                <SelectValue placeholder="Company" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Companies</SelectItem>
                {(companiesQuery.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {batchesQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading batches…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch Number</TableHead>
                  <TableHead>Product Specification</TableHead>
                  <TableHead>Location / Godown</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBatches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="flex size-7 items-center justify-center rounded-md bg-accent text-primary">
                          <Layers className="size-3.5" />
                        </span>
                        <span className="font-mono font-bold text-foreground">{b.batchNumber}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <span className="font-semibold text-foreground">{b.productName}</span>
                        {b.productCode && (
                          <span className="block font-mono text-xs text-muted-foreground">
                            {b.productCode}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-foreground">{b.stockLocation}</span>
                      <span className="block text-xs text-muted-foreground">{b.companyName}</span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-foreground">
                        <Calendar className="size-3 text-muted-foreground" />
                        {b.expiryDate}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-base">
                      {b.quantity}
                    </TableCell>
                    <TableCell>{getStatusBadge(b.status)}</TableCell>
                    <TableCell className="text-right">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(b)}
                          title="Edit Batch"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredBatches.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No batches match your filter.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Batch Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Batch Record" : "Record New Batch"}</DialogTitle>
            <DialogDescription>
              Preserve exact supplier batch numbers and capture expiry dates accurately.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="batch-prod">Product</Label>
              <Select
                value={form.watch("productId")}
                onValueChange={(val) => form.setValue("productId", val, { shouldValidate: true })}
              >
                <SelectTrigger id="batch-prod">
                  <SelectValue placeholder="Select Product" />
                </SelectTrigger>
                <SelectContent>
                  {(productsQuery.data ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.productId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.productId.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="batch-no">Supplier Batch Number</Label>
              <Input
                id="batch-no"
                placeholder="e.g. LOT-2025-1049"
                {...form.register("batchNumber")}
              />
              {form.formState.errors.batchNumber && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.batchNumber.message}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="batch-exp">Expiry Date</Label>
                <Input id="batch-exp" type="date" {...form.register("expiryDate")} />
                {form.formState.errors.expiryDate && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.expiryDate.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="batch-qty">Quantity</Label>
                <Input id="batch-qty" type="number" min="0" {...form.register("quantity")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="batch-loc">Stock Godown / Consignment Shelf</Label>
              <Select
                value={form.watch("stockLocationId")}
                onValueChange={(val) =>
                  form.setValue("stockLocationId", val, { shouldValidate: true })
                }
              >
                <SelectTrigger id="batch-loc">
                  <SelectValue placeholder="Select Location" />
                </SelectTrigger>
                <SelectContent>
                  {(locationsQuery.data ?? []).map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name} ({l.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="batch-status">Status</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(val: any) => form.setValue("status", val)}
              >
                <SelectTrigger id="batch-status">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available for Issuance</SelectItem>
                  <SelectItem value="near-expiry">Near Expiry (&lt;90 days)</SelectItem>
                  <SelectItem value="expired">Expired (Quarantine)</SelectItem>
                  <SelectItem value="reserved">Reserved at Consignment</SelectItem>
                  <SelectItem value="damaged">Damaged / Non-issuable</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Record batch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
