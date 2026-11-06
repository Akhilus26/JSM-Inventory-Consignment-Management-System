import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  CalendarX,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
  Trash2,
  Undo2,
} from "lucide-react";
import { getExpiredStock } from "@/api/inventory.api";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ExpiredStockPage() {
  const [search, setSearch] = useState("");
  const expiredQuery = useQuery({ queryKey: ["expired-stock"], queryFn: getExpiredStock });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (expiredQuery.data ?? []).filter(
      (item) =>
        !q ||
        item.productName.toLowerCase().includes(q) ||
        item.batchNumber.toLowerCase().includes(q) ||
        item.godown.toLowerCase().includes(q),
    );
  }, [search, expiredQuery.data]);

  if (!hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view expired stock.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Expired Stock Quarantine</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Non-issuable stock lots past manufacturer shelf-life quarantined to prevent hospital
            delivery
          </p>
        </div>
      </div>

      {/* Safety Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
        <AlertTriangle className="size-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-sm">Regulatory Compliance &amp; Patient Safety Rule</p>
          <p className="mt-1">
            Any product batch listed here is blocked by the system from inclusion in hospital
            requisitions and delivery challans. Review items below for authorized write-off or
            return to supplier.
          </p>
        </div>
      </div>

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Quarantined Expired Batches</h2>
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

        {expiredQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Checking expiry status…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product Specification</TableHead>
                  <TableHead>Batch Number</TableHead>
                  <TableHead>Location Godown</TableHead>
                  <TableHead>Tally Company</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead className="text-right">Quarantined Qty</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
                          <CalendarX className="size-4" />
                        </span>
                        <div>
                          <span className="font-semibold text-foreground">{item.productName}</span>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {item.productCode}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">
                      {item.batchNumber}
                    </TableCell>
                    <TableCell className="text-sm font-medium">{item.godown}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.companyName}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-destructive">
                        <Calendar className="size-3" />
                        {item.expiryDate}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-base text-destructive">
                      {item.quantity} {item.unit}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="border-destructive/30 bg-destructive/10 text-destructive"
                      >
                        Non-issuable
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No expired stock lots found.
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
