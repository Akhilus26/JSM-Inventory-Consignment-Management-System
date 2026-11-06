import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, CirclePlus, PackageX, Search, ShieldAlert } from "lucide-react";
import { getDamagedStock, reportDamagedStock, getStockOverview } from "@/api/inventory.api";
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

const damagedSchema = z.object({
  stockItemId: z.string().min(1, "Select product batch to report."),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1."),
  reason: z.enum([
    "Package Seal Broken",
    "Sterility Compromised",
    "Dropped / Dent",
    "Supplier Defect",
    "Other",
  ]),
});

type DamagedFormValues = z.infer<typeof damagedSchema>;

export function DamagedStockPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("inventory", "create");
  const currentUser = getAuthUser();

  const damagedQuery = useQuery({ queryKey: ["damaged-stock"], queryFn: getDamagedStock });
  const stockQuery = useQuery({ queryKey: ["stock-overview"], queryFn: () => getStockOverview() });

  const form = useForm<DamagedFormValues>({
    resolver: zodResolver(damagedSchema),
    defaultValues: {
      stockItemId: "",
      quantity: 1,
      reason: "Package Seal Broken",
    },
  });

  const selectedStockItemId = form.watch("stockItemId");
  const selectedItem = (stockQuery.data ?? []).find((i) => i.id === selectedStockItemId);

  const saveMutation = useMutation({
    mutationFn: async (values: DamagedFormValues) => {
      if (!selectedItem) throw new Error("Select an existing stock batch.");
      if (values.quantity > selectedItem.quantity) {
        throw new Error(
          `Cannot flag ${values.quantity} units; only ${selectedItem.quantity} currently available.`,
        );
      }

      return reportDamagedStock({
        productId: selectedItem.productId,
        productName: selectedItem.productName,
        productCode: selectedItem.productCode,
        batchNumber: selectedItem.batchNumber,
        locationId: selectedItem.locationId,
        locationName: selectedItem.godown,
        companyId: selectedItem.companyId,
        quantity: values.quantity,
        reportedDate: new Date().toISOString().slice(0, 10),
        reportedBy: currentUser?.name ?? "Staff",
        reason: values.reason,
        status: "quarantined",
      });
    },
    onSuccess: () => {
      setModalOpen(false);
      setFeedback("Damaged stock logged and moved to quarantine.");
      queryClient.invalidateQueries({ queryKey: ["damaged-stock"] });
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] });
    },
  });

  const openCreate = () => {
    form.reset({
      stockItemId: stockQuery.data?.[0]?.id ?? "",
      quantity: 1,
      reason: "Package Seal Broken",
    });
    setModalOpen(true);
  };

  if (!hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view damaged stock.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Damaged Stock Quarantine</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Non-issuable stock with breached packaging or physical damage pending write-off or
            supplier return
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate} variant="destructive">
            <CirclePlus className="size-4" /> Log Damaged Item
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
          <h2 className="text-base font-semibold text-foreground">Quarantined Stock List</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or batch…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {damagedQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Loading quarantined items…
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Batch #</TableHead>
                  <TableHead>Reported Reason</TableHead>
                  <TableHead>Origin Location</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>Reported Date &amp; By</TableHead>
                  <TableHead>Quarantine Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(damagedQuery.data ?? [])
                  .filter(
                    (d) =>
                      !search ||
                      d.productName.toLowerCase().includes(search.toLowerCase()) ||
                      d.batchNumber.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                            <PackageX className="size-4" />
                          </span>
                          <div>
                            <span className="font-semibold text-foreground">{d.productName}</span>
                            <span className="block font-mono text-xs text-muted-foreground">
                              {d.productCode}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold">
                        {d.batchNumber}
                      </TableCell>
                      <TableCell className="text-sm font-medium text-foreground">
                        {d.reason}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {d.locationName}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-destructive">
                        {d.quantity}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs text-foreground">{d.reportedDate}</span>
                        <span className="block text-xs text-muted-foreground">
                          By: {d.reportedBy}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            d.status === "quarantined"
                              ? "border-warning/30 bg-warning/10 text-warning"
                              : d.status === "written-off"
                                ? "border-muted bg-muted text-muted-foreground"
                                : "border-primary/30 bg-primary/10 text-primary"
                          }
                        >
                          {d.status === "quarantined"
                            ? "In Quarantine"
                            : d.status === "written-off"
                              ? "Written Off"
                              : "Returned to Vendor"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                {(damagedQuery.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No damaged items in quarantine.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Log Damaged Stock Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Damaged Surgical Item</DialogTitle>
            <DialogDescription>
              Isolate compromised packaging or broken items into the damaged stock quarantine.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="dmg-item">Stock Batch to Isolate</Label>
              <Select
                value={form.watch("stockItemId")}
                onValueChange={(val) => form.setValue("stockItemId", val, { shouldValidate: true })}
              >
                <SelectTrigger id="dmg-item">
                  <SelectValue placeholder="Choose product batch" />
                </SelectTrigger>
                <SelectContent>
                  {(stockQuery.data ?? []).map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.productName} · Lot: {i.batchNumber} ({i.quantity} available)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dmg-reason">Damage Reason</Label>
              <Select
                value={form.watch("reason")}
                onValueChange={(val: any) => form.setValue("reason", val)}
              >
                <SelectTrigger id="dmg-reason">
                  <SelectValue placeholder="Select Reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Package Seal Broken">Package Seal Broken</SelectItem>
                  <SelectItem value="Sterility Compromised">Sterility Compromised</SelectItem>
                  <SelectItem value="Dropped / Dent">Dropped / Physical Dent</SelectItem>
                  <SelectItem value="Supplier Defect">Supplier Manufacturing Defect</SelectItem>
                  <SelectItem value="Other">Other Operational Damage</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dmg-qty">Damaged Quantity</Label>
              <Input
                id="dmg-qty"
                type="number"
                min="1"
                max={selectedItem?.quantity}
                {...form.register("quantity")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Quarantining…" : "Move to Quarantine"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
