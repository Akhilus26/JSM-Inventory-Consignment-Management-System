import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  ClipboardList,
  History,
  Search,
  ShieldAlert,
  Truck,
  Undo2,
} from "lucide-react";
import { getStockMovements } from "@/api/inventory.api";
import type { StockMovement } from "@/types";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

const movementTypeMeta: Record<StockMovement["type"], { label: string; className: string }> = {
  receipt: {
    label: "Receipt",
    className: "bg-success/10 text-success border-success/30",
  },
  transfer: {
    label: "Transfer",
    className: "bg-accent text-accent-foreground border-border",
  },
  delivery: {
    label: "Delivery",
    className: "bg-primary/10 text-primary border-primary/30",
  },
  return: {
    label: "Return",
    className: "bg-warning/10 text-warning border-warning/30",
  },
  adjustment: {
    label: "Adjustment",
    className: "bg-muted text-muted-foreground border-border",
  },
};

export function MovementsPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const movementsQuery = useQuery({
    queryKey: ["stock-movements", typeFilter, search],
    queryFn: () => getStockMovements({ type: typeFilter, search }),
  });

  if (!hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view stock movement history.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Stock Movement Audit Log</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete transaction history across receipts, transfers, hospital deliveries, returns
            and adjustments
          </p>
        </div>
      </div>

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Transaction Log</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference, product, user…"
                className="pl-9 text-xs"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40 text-xs">
                <SelectValue placeholder="Movement Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Movements</SelectItem>
                <SelectItem value="receipt">Receipts (Inward)</SelectItem>
                <SelectItem value="delivery">Deliveries (Outward)</SelectItem>
                <SelectItem value="transfer">Transfers</SelectItem>
                <SelectItem value="return">Returns</SelectItem>
                <SelectItem value="adjustment">Adjustments</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {movementsQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading movement log…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date &amp; Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Reference #</TableHead>
                  <TableHead className="min-w-48">Product</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="min-w-44">From → To</TableHead>
                  <TableHead>Staff Member</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(movementsQuery.data ?? []).map((m) => {
                  const meta = movementTypeMeta[m.type];
                  return (
                    <TableRow key={m.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {m.dateTime}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={meta.className}>
                          {meta.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-foreground">
                        {m.reference}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{m.productName}</TableCell>
                      <TableCell
                        className={`text-right font-mono font-bold ${
                          m.quantity > 0 ? "text-success" : "text-destructive"
                        }`}
                      >
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{m.from}</span> →{" "}
                        <span className="font-medium text-foreground">{m.to}</span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{m.user}</TableCell>
                    </TableRow>
                  );
                })}
                {(movementsQuery.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No stock movements recorded matching your criteria.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
