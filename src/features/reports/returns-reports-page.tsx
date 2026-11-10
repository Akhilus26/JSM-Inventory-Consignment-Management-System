import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Building2, Download, Percent, Search, Undo2 } from "lucide-react";
import { reportsApi, type ReturnAnalysisReportItem } from "@/api/reports.api";
import { getCompanies } from "@/api/organisation.api";
import { getHospitals } from "@/api/masters.api";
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

export function ReturnsReportsPage() {
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [selectedHospital, setSelectedHospital] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const { data: returnItems = [], isLoading } = useQuery({
    queryKey: ["report-returns", selectedCompany, selectedHospital],
    queryFn: () =>
      reportsApi.getReturnsReport({
        companyId: selectedCompany,
        hospitalId: selectedHospital,
      }),
  });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: () => getCompanies() });
  const hospitalsQuery = useQuery({ queryKey: ["hospitals"], queryFn: () => getHospitals() });

  const filteredItems = React.useMemo(() => {
    return returnItems.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mHosp = item.hospitalName.toLowerCase().includes(q);
        if (!mHosp) return false;
      }
      return true;
    });
  }, [returnItems, searchQuery]);

  const totalDispatched = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.totalDispatched, 0),
    [filteredItems],
  );
  const totalReturned = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.totalReturned, 0),
    [filteredItems],
  );
  const averageReturnRate = React.useMemo(
    () => (totalDispatched > 0 ? ((totalReturned / totalDispatched) * 100).toFixed(1) : "0.0"),
    [totalDispatched, totalReturned],
  );

  const handleExport = () => {
    exportToCsv(
      "jsm_return_analysis_report",
      filteredItems.map((i) => ({ ...i })),
      [
        { key: "hospitalName", label: "Hospital Name" },
        { key: "companyName", label: "Company" },
        { key: "totalDispatched", label: "Total Dispatched" },
        { key: "totalReturned", label: "Total Returned" },
        { key: "returnRate", label: "Return Rate (%)" },
        { key: "unusedStandbyCount", label: "Unused Standby Sizes" },
        { key: "defectivePackagingCount", label: "Defective Packaging" },
        { key: "cancelledCaseCount", label: "Cancelled Surgery" },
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
              Return Rate & Root Cause Analysis
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Implant Sizing Efficiency
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Analyze return rates across hospitals and inspect primary drivers (standby sizes,
            sterile breaches, cancellations).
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
                Average Return Rate
              </p>
              <h3 className="text-2xl font-bold text-primary mt-1">{averageReturnRate}%</h3>
              <p className="text-xs text-slate-500 mt-0.5">Normal orthopaedic range: 15 - 25%</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Percent className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Items Dispatched
              </p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {totalDispatched} units
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Across analyzed accounts</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600">
              <Building2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Returned Items
              </p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{totalReturned} units</h3>
              <p className="text-xs text-slate-500 mt-0.5">Returned to stock intact</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600">
              <Undo2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search hospital..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by hospital"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedHospital}
            onChange={(e) => setSelectedHospital(e.target.value)}
          >
            <option value="all">All Hospitals</option>
            {(hospitalsQuery.data ?? []).map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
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
              Evaluating returns data...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center">
              <Undo2 className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No return records found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try broadening your filter criteria.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Hospital</TableHead>
                  <TableHead className="font-semibold text-xs">Company</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Dispatched</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Returned</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Return Rate</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Unused Standby</TableHead>
                  <TableHead className="font-semibold text-xs text-right">
                    Packaging Issues
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-right">
                    Cancelled Cases
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <TableCell className="font-medium text-xs text-slate-900 dark:text-slate-100">
                      {item.hospitalName}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{item.companyName}</TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-right">
                      {item.totalDispatched}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-amber-600 text-right">
                      {item.totalReturned}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-primary text-right">
                      {item.returnRate}%
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400 text-right">
                      {item.unusedStandbyCount}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-rose-600 text-right">
                      {item.defectivePackagingCount}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400 text-right">
                      {item.cancelledCaseCount}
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
