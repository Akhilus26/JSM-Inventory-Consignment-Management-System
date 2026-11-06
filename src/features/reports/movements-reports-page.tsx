import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Download, History, Search, Warehouse } from "lucide-react";
import { getStockMovements } from "@/api/inventory.api";
import type { StockMovement } from "@/types";
import { exportToCsv } from "@/lib/export-csv";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function MovementsReportsPage() {
  const [selectedType, setSelectedType] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const { data: movements = [], isLoading } = useQuery<StockMovement[]>({
    queryKey: ["report-movements"],
    queryFn: () => getStockMovements(),
  });

  const filteredMovements = React.useMemo(() => {
    return movements.filter((m: StockMovement) => {
      if (selectedType !== "all" && m.type !== selectedType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mProd = m.productName.toLowerCase().includes(q);
        const mRef = m.reference.toLowerCase().includes(q);
        const mFrom = m.from.toLowerCase().includes(q);
        const mTo = m.to.toLowerCase().includes(q);
        const mUser = m.user.toLowerCase().includes(q);
        if (!mProd && !mRef && !mFrom && !mTo && !mUser) return false;
      }
      return true;
    });
  }, [movements, selectedType, searchQuery]);

  const handleExport = () => {
    exportToCsv(
      "jsm_stock_movement_audit_report",
      filteredMovements.map((m: StockMovement) => ({ ...m })),
      [
        { key: "reference", label: "Reference #" },
        { key: "type", label: "Movement Type" },
        { key: "productName", label: "Product Name" },
        { key: "from", label: "From Location" },
        { key: "to", label: "To Destination" },
        { key: "quantity", label: "Quantity" },
        { key: "user", label: "Performed By" },
        { key: "dateTime", label: "Timestamp" },
      ],
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Product Movement & Traceability Report
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Custody Chain Audit
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Immutable custody trail tracing implants, surgical sets and biologics across godowns,
            vehicles and hospitals.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-1.5"
          onClick={handleExport}
          disabled={filteredMovements.length === 0}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search product, reference, location, user..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by movement type"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="all">All Movement Types</option>
            <option value="receipt">Receipt (GRN)</option>
            <option value="transfer">Transfer</option>
            <option value="delivery">Hospital Delivery</option>
            <option value="return">Item Return</option>
            <option value="adjustment">Stock Adjustment</option>
          </select>
        </div>
      </div>

      {/* Report Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading movement logs...</div>
          ) : filteredMovements.length === 0 ? (
            <div className="py-16 text-center">
              <History className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No movement records found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try resetting your filters or search keywords.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Reference #</TableHead>
                  <TableHead className="font-semibold text-xs">Movement Type</TableHead>
                  <TableHead className="font-semibold text-xs">Product</TableHead>
                  <TableHead className="font-semibold text-xs">From Location</TableHead>
                  <TableHead className="font-semibold text-xs">To Destination</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Quantity</TableHead>
                  <TableHead className="font-semibold text-xs">Logged By</TableHead>
                  <TableHead className="font-semibold text-xs">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMovements.map((m: StockMovement) => (
                  <TableRow key={m.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <TableCell className="font-mono text-xs font-semibold text-primary">
                      {m.reference}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px] capitalize">
                        {m.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {m.productName}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                      {m.from}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                      {m.to}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-right">
                      {m.quantity}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                      {m.user}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">{m.dateTime}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
