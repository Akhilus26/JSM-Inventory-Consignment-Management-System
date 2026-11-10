import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  Layers,
  Search,
} from "lucide-react";
import { reportsApi, type BatchExpiryReportItem } from "@/api/reports.api";
import { getCompanies } from "@/api/organisation.api";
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

export function BatchesReportsPage() {
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [rangeFilter, setRangeFilter] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const { data: batchItems = [], isLoading } = useQuery({
    queryKey: ["report-batches", selectedCompany, rangeFilter],
    queryFn: () =>
      reportsApi.getBatchExpiryReport({
        companyId: selectedCompany,
        rangeFilter,
      }),
  });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });

  const filteredItems = React.useMemo(() => {
    return batchItems.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mBat = item.batchNumber.toLowerCase().includes(q);
        const mName = item.productName.toLowerCase().includes(q);
        const mCode = item.productCode.toLowerCase().includes(q);
        if (!mBat && !mName && !mCode) return false;
      }
      return true;
    });
  }, [batchItems, searchQuery]);

  const expiringCount = React.useMemo(
    () => filteredItems.filter((b) => b.status === "expiring-soon").length,
    [filteredItems],
  );
  const expiredCount = React.useMemo(
    () => filteredItems.filter((b) => b.status === "expired").length,
    [filteredItems],
  );
  const safeCount = React.useMemo(
    () => filteredItems.filter((b) => b.status === "safe").length,
    [filteredItems],
  );

  const handleExport = () => {
    exportToCsv(
      "jsm_batch_expiry_report",
      filteredItems.map((b) => ({ ...b })),
      [
        { key: "batchNumber", label: "Batch Number" },
        { key: "productName", label: "Product Name" },
        { key: "productCode", label: "Product Code" },
        { key: "companyName", label: "Company" },
        { key: "godownName", label: "Stock Location" },
        { key: "expiryDate", label: "Expiry Date" },
        { key: "daysRemaining", label: "Days Until Expiry" },
        { key: "quantity", label: "Quantity" },
        { key: "status", label: "Risk Status" },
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
              Batch & Expiry Surveillance Report
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Sterility & Shelf-Life Risk
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Identify implant and biologics batches approaching sterility expiry (30, 60, 90 days) or
            quarantined items.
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

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Safe Batches
              </p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{safeCount}</h3>
              <p className="text-xs text-slate-500 mt-0.5">&gt; 90 days remaining</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Expiring Soon (&lt; 30 Days)
              </p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{expiringCount}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Priority dispatch or return</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Expired (Quarantined)
              </p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{expiredCount}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Blocked from hospital dispatch</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-600">
              <CalendarX className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search batch #, product code..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by expiry threshold"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={rangeFilter}
            onChange={(e) => setRangeFilter(e.target.value)}
          >
            <option value="all">All Expiry Windows</option>
            <option value="30">Expiring in 30 Days</option>
            <option value="60">Expiring in 60 Days</option>
            <option value="90">Expiring in 90 Days</option>
            <option value="expired">Already Expired</option>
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

      {/* Batches Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">Analyzing batches...</div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center">
              <Layers className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No batches found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                No items match your expiry or company filter range.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Batch Number</TableHead>
                  <TableHead className="font-semibold text-xs">Product</TableHead>
                  <TableHead className="font-semibold text-xs">Stock Location</TableHead>
                  <TableHead className="font-semibold text-xs">Company</TableHead>
                  <TableHead className="font-semibold text-xs">Expiry Date</TableHead>
                  <TableHead className="font-semibold text-xs">Days Remaining</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Quantity</TableHead>
                  <TableHead className="font-semibold text-xs">Risk Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((b) => (
                  <TableRow key={b.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <TableCell className="font-mono text-xs font-bold text-primary">
                      {b.batchNumber}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {b.productName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">{b.productCode}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                      {b.godownName}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{b.companyName}</TableCell>
                    <TableCell className="font-mono text-xs">{b.expiryDate}</TableCell>
                    <TableCell>
                      {b.daysRemaining < 0 ? (
                        <span className="text-xs font-mono font-bold text-rose-600">
                          {Math.abs(b.daysRemaining)} days overdue
                        </span>
                      ) : b.daysRemaining <= 30 ? (
                        <span className="text-xs font-mono font-bold text-amber-600">
                          {b.daysRemaining} days
                        </span>
                      ) : (
                        <span className="text-xs font-mono text-slate-600">
                          {b.daysRemaining} days
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-right">
                      {b.quantity}
                    </TableCell>
                    <TableCell>
                      {b.status === "safe" && (
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 text-[10px]">
                          Safe
                        </Badge>
                      )}
                      {b.status === "expiring-soon" && (
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 text-[10px]">
                          Critical (&lt; 30d)
                        </Badge>
                      )}
                      {b.status === "expired" && (
                        <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 text-[10px]">
                          Expired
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
