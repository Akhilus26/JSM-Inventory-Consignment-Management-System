import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeftRight,
  CirclePlus,
  Clock,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
} from "lucide-react";
import { getTransfers, createTransfer, getStockOverview } from "@/api/inventory.api";
import { getStockLocations } from "@/api/organisation.api";
import { mockCompanies } from "@/api/mock/organisation";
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

const transferSchema = z
  .object({
    sourceLocationId: z.string().min(1, "Select source location."),
    destinationLocationId: z.string().min(1, "Select destination location."),
    stockItemId: z.string().min(1, "Select stock batch to transfer."),
    quantity: z.coerce.number().min(1, "Quantity must be at least 1."),
    notes: z.string().optional(),
  })
  .refine((data) => data.sourceLocationId !== data.destinationLocationId, {
    message: "Source and destination locations cannot be the same.",
    path: ["destinationLocationId"],
  });

type TransferFormValues = z.infer<typeof transferSchema>;

export function TransfersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("inventory", "create");
  const currentUser = getAuthUser();

  const transfersQuery = useQuery({ queryKey: ["transfers"], queryFn: getTransfers });
  const stockQuery = useQuery({ queryKey: ["stock-overview"], queryFn: () => getStockOverview() });
  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });

  const form = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      sourceLocationId: "",
      destinationLocationId: "",
      stockItemId: "",
      quantity: 1,
      notes: "",
    },
  });

  const selectedSourceId = form.watch("sourceLocationId");
  const availableItemsAtSource = (stockQuery.data ?? []).filter(
    (i) => i.locationId === selectedSourceId && i.quantity > 0 && i.status !== "expired",
  );

  const selectedStockItemId = form.watch("stockItemId");
  const currentSelectedItem = availableItemsAtSource.find((i) => i.id === selectedStockItemId);

  const saveMutation = useMutation({
    mutationFn: async (values: TransferFormValues) => {
      const sourceLoc = locationsQuery.data?.find((l) => l.id === values.sourceLocationId);
      const destLoc = locationsQuery.data?.find((l) => l.id === values.destinationLocationId);
      const item = stockQuery.data?.find((i) => i.id === values.stockItemId);

      if (!item) throw new Error("Selected stock item not found.");
      if (values.quantity > item.quantity) {
        throw new Error(
          `Cannot transfer ${values.quantity} units; only ${item.quantity} available.`,
        );
      }

      return createTransfer({
        companyId: item.companyId,
        companyName: item.companyName,
        sourceLocationId: values.sourceLocationId,
        sourceLocationName: sourceLoc?.name ?? "Source Location",
        destinationLocationId: values.destinationLocationId,
        destinationLocationName: destLoc?.name ?? "Destination Location",
        transferDate: new Date().toISOString().slice(0, 10),
        transferredBy: currentUser?.name ?? "Staff",
        status: "completed",
        notes: values.notes,
        items: [
          {
            productId: item.productId,
            productName: item.productName,
            batchNumber: item.batchNumber,
            quantity: values.quantity,
          },
        ],
      });
    },
    onSuccess: (res) => {
      setModalOpen(false);
      setFeedback(`Transfer ${res.transferNumber} completed successfully.`);
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
    },
  });

  const openCreate = () => {
    form.reset({
      sourceLocationId: locationsQuery.data?.[0]?.id ?? "",
      destinationLocationId: locationsQuery.data?.[1]?.id ?? "",
      stockItemId: "",
      quantity: 1,
      notes: "",
    });
    setModalOpen(true);
  };

  if (!hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view stock transfers.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Stock Transfers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Inter-godown movements and replenishment transfers to hospital consignment locations
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Initiate Stock Transfer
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
          <h2 className="text-base font-semibold text-foreground">Transfer History</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transfer # or location…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {transfersQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading transfers…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transfer #</TableHead>
                  <TableHead>Items Transferred</TableHead>
                  <TableHead>Source Godown</TableHead>
                  <TableHead>Destination Location</TableHead>
                  <TableHead>Date &amp; Initiator</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(transfersQuery.data ?? [])
                  .filter(
                    (t) =>
                      !search ||
                      t.transferNumber.toLowerCase().includes(search.toLowerCase()) ||
                      t.sourceLocationName.toLowerCase().includes(search.toLowerCase()) ||
                      t.destinationLocationName.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((trf) => (
                    <TableRow key={trf.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {trf.transferNumber}
                      </TableCell>
                      <TableCell>
                        {trf.items.map((i, idx) => (
                          <div key={idx}>
                            <span className="font-semibold text-foreground">{i.productName}</span>
                            <span className="block font-mono text-xs text-muted-foreground">
                              Batch: {i.batchNumber} · {i.quantity} units
                            </span>
                          </div>
                        ))}
                      </TableCell>
                      <TableCell className="text-sm font-medium text-foreground">
                        {trf.sourceLocationName}
                      </TableCell>
                      <TableCell className="text-sm font-medium text-foreground">
                        {trf.destinationLocationName}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs text-foreground">
                          {trf.transferDate}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          By: {trf.transferredBy}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {trf.companyName}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/10 text-success"
                        >
                          Completed
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                {(transfersQuery.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No stock transfers recorded yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Transfer Modal Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Transfer Stock Between Locations</DialogTitle>
            <DialogDescription>
              Relocate surgical implants between central warehouses, branch godowns or hospital
              consignment shelves.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="trf-src">Source Godown</Label>
                <Select
                  value={form.watch("sourceLocationId")}
                  onValueChange={(val) => {
                    form.setValue("sourceLocationId", val, { shouldValidate: true });
                    form.setValue("stockItemId", "");
                  }}
                >
                  <SelectTrigger id="trf-src">
                    <SelectValue placeholder="Source Godown" />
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
                <Label htmlFor="trf-dest">Destination Godown</Label>
                <Select
                  value={form.watch("destinationLocationId")}
                  onValueChange={(val) =>
                    form.setValue("destinationLocationId", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="trf-dest">
                    <SelectValue placeholder="Destination Location" />
                  </SelectTrigger>
                  <SelectContent>
                    {(locationsQuery.data ?? []).map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.destinationLocationId && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.destinationLocationId.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trf-item">Select Batch at Source</Label>
              <Select
                value={form.watch("stockItemId")}
                onValueChange={(val) => form.setValue("stockItemId", val, { shouldValidate: true })}
                disabled={!selectedSourceId || availableItemsAtSource.length === 0}
              >
                <SelectTrigger id="trf-item">
                  <SelectValue
                    placeholder={
                      availableItemsAtSource.length > 0
                        ? "Choose product batch to transfer"
                        : "No available batches at source"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {availableItemsAtSource.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.productName} · Lot {i.batchNumber} ({i.quantity} {i.unit} available)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.stockItemId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.stockItemId.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="trf-qty">Transfer Quantity</Label>
                {currentSelectedItem && (
                  <span className="text-xs text-muted-foreground">
                    Max: {currentSelectedItem.quantity} {currentSelectedItem.unit}
                  </span>
                )}
              </div>
              <Input
                id="trf-qty"
                type="number"
                min="1"
                max={currentSelectedItem?.quantity}
                {...form.register("quantity")}
              />
              {form.formState.errors.quantity && (
                <p className="text-xs text-destructive">{form.formState.errors.quantity.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="trf-notes">Transfer Note / Transporter (Optional)</Label>
              <Input
                id="trf-notes"
                placeholder="Reason or courier details"
                {...form.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Executing Transfer…" : "Confirm & Transfer Stock"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
