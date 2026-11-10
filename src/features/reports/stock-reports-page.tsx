import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Building2,
  DollarSign,
  Download,
  Filter,
  Search,
  Warehouse,
} from "lucide-react";
import { reportsApi, type StockReportItem } from "@/api/reports.api";
import { getCompanies, getStockLocations } from "@/api/organisation.api";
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

export function StockReportsPage() {
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [selectedGodown, setSelectedGodown] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const { data: stockItems = [], isLoading } = useQuery({
    queryKey: ["report-stock", selectedCompany, selectedGodown],
    queryFn: () =>
      reportsApi.getStockReport({
        companyId: selectedCompany,
        godownId: selectedGodown,
      }),
  });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const locationsQuery = useQuery({ queryKey: ["stock-locations"], queryFn: getStockLocations });

  const filteredItems = React.useMemo(() => {
    return stockItems.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mCode = item.productCode.toLowerCase().includes(q);
        const mName = item.productName.toLowerCase().includes(q);
        const mCat = item.category.toLowerCase().includes(q);
        if (!mCode && !mName && !mCat) return false;
      }
      return true;
    });
  }, [stockItems, searchQuery]);

  // Aggregate Metrics
  const totalValuation = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.valuation, 0),
    [filteredItems],
  );
  const totalOnHand = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.onHand, 0),
    [filteredItems],
  );
  const totalAllocated = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.allocated, 0),
    [filteredItems],
  );
  const totalAvailable = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.available, 0),
    [filteredItems],
  );

  const handleExport = () => {
    exportToCsv(
      "jsm_stock_valuation_report",
      filteredItems.map((i) => ({
        ...i,
      })),
      [
        { key: "productCode", label: "Product Code" },
        { key: "productName", label: "Product Name" },
        { key: "category", label: "Category" },
        { key: "companyName", label: "Company" },
        { key: "godownName", label: "Stock Location" },
        { key: "onHand", label: "On Hand Qty" },
        { key: "allocated", label: "Allocated Qty" },
        { key: "available", label: "Available Qty" },
        { key: "unitPrice", label: "Unit Rate (INR)" },
        { key: "valuation", label: "Total Valuation (INR)" },
        { key: "status", label: "Inventory Health" },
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
              Stock Valuation & Position Report
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Multi-Godown Audit
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time inventory levels, allocation reservations and financial valuations by
            accounting entity and godown.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-1.5"
          onClick={handleExport}
          disabled={filteredItems.length === 0}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Stock Valuation
              </p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                ₹{totalValuation.toLocaleString("en-IN")}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{filteredItems.length} distinct SKUs</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Physical On-Hand
              </p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {totalOnHand} units
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Across all selected godowns</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600">
              <Boxes className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Allocated to Hospitals
              </p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{totalAllocated} units</h3>
              <p className="text-xs text-slate-500 mt-0.5">Active delivery challans</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600">
              <Warehouse className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Available Free Stock
              </p>
              <h3 className="text-2xl font-bold text-primary mt-1">{totalAvailable} units</h3>
              <p className="text-xs text-slate-500 mt-0.5">Ready for immediate issue</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600">
              <BarChart3 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search SKU code, product, category..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by godown"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedGodown}
            onChange={(e) => setSelectedGodown(e.target.value)}
          >
            <option value="all">All Godowns</option>
            {(locationsQuery.data ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by company"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
          >
            <option value="all">All Companies</option>
            {(companiesQuery.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Report Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Generating stock report...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center">
              <Boxes className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No matching stock items
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try selecting different godown or company filters.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">SKU Code</TableHead>
                  <TableHead className="font-semibold text-xs">Product & Category</TableHead>
                  <TableHead className="font-semibold text-xs">Company & Godown</TableHead>
                  <TableHead className="font-semibold text-xs text-right">On Hand</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Allocated</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Available</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Unit Rate</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Valuation</TableHead>
                  <TableHead className="font-semibold text-xs">Health</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <TableCell className="font-mono text-xs font-semibold text-primary">
                      {item.productCode}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {item.productName}
                      </div>
                      <div className="text-[11px] text-slate-500">{item.category}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {item.godownName}
                      </div>
                      <div className="text-[11px] text-slate-500">{item.companyName}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-right">
                      {item.onHand}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500 text-right">
                      {item.allocated}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-emerald-600 text-right">
                      {item.available}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400 text-right">
                      ₹{item.unitPrice.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 text-right">
                      ₹{item.valuation.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell>
                      {item.status === "healthy" && (
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 text-[10px]">
                          Healthy
                        </Badge>
                      )}
                      {item.status === "slow-moving" && (
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 text-[10px]">
                          Slow-Moving
                        </Badge>
                      )}
                      {item.status === "negative-warning" && (
                        <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 text-[10px]">
                          Negative Warning
                        </Badge>
                      )}
                    </TableCell>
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
