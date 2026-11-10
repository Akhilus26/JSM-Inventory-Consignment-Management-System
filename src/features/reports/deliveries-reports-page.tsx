import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  DollarSign,
  Download,
  Package,
  Search,
  Stethoscope,
  Truck,
  Undo2,
} from "lucide-react";
import { reportsApi, type DeliveryConsignmentReportItem } from "@/api/reports.api";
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

export function DeliveriesReportsPage() {
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [selectedHospital, setSelectedHospital] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const { data: deliveryItems = [], isLoading } = useQuery({
    queryKey: ["report-deliveries", selectedCompany, selectedHospital],
    queryFn: () =>
      reportsApi.getDeliveryReport({
        companyId: selectedCompany,
        hospitalId: selectedHospital,
      }),
  });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: () => getCompanies() });
  const hospitalsQuery = useQuery({ queryKey: ["hospitals"], queryFn: () => getHospitals() });

  const filteredItems = React.useMemo(() => {
    return deliveryItems.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mHosp = item.hospitalName.toLowerCase().includes(q);
        const mDoc = item.doctorName.toLowerCase().includes(q);
        if (!mHosp && !mDoc) return false;
      }
      return true;
    });
  }, [deliveryItems, searchQuery]);

  const totalDispatched = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.dispatchedQty, 0),
    [filteredItems],
  );
  const totalConsumed = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.consumedQty, 0),
    [filteredItems],
  );
  const totalReturned = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.returnedQty, 0),
    [filteredItems],
  );
  const totalConsignmentBalance = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.retainedBalance, 0),
    [filteredItems],
  );
  const totalBilled = React.useMemo(
    () => filteredItems.reduce((acc, i) => acc + i.billedAmount, 0),
    [filteredItems],
  );

  const handleExport = () => {
    exportToCsv(
      "jsm_hospital_delivery_consignment_report",
      filteredItems.map((i) => ({ ...i })),
      [
        { key: "hospitalName", label: "Hospital Name" },
        { key: "doctorName", label: "Surgeon / Doctor" },
        { key: "companyName", label: "Company" },
        { key: "dispatchedQty", label: "Dispatched Units" },
        { key: "consumedQty", label: "Consumed Units" },
        { key: "returnedQty", label: "Returned Units" },
        { key: "retainedBalance", label: "Consignment Balance" },
        { key: "billedAmount", label: "Billed Total (INR)" },
        { key: "lastDeliveryDate", label: "Last Delivery Date" },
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
              Hospital Delivery & Consignment Report
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Surgery Reconciliation
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Compare outward dispatches vs returned standby implants vs billed consumption across
            partner hospitals.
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Dispatched
              </p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {totalDispatched} units
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Outward challans</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Truck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Surgery Consumed
              </p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{totalConsumed} units</h3>
              <p className="text-xs text-slate-500 mt-0.5">Implants billed</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600">
              <Package className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Unused Returned
              </p>
              <h3 className="text-2xl font-bold text-blue-600 mt-1">{totalReturned} units</h3>
              <p className="text-xs text-slate-500 mt-0.5">Returned to stock</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600">
              <Undo2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Billed Realization
              </p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                ₹{totalBilled.toLocaleString("en-IN")}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Total surgical invoices</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search hospital or surgeon..."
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
              Compiling delivery report...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center">
              <Truck className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No delivery reconciliation records
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try clearing hospital or company filters.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Hospital / Account</TableHead>
                  <TableHead className="font-semibold text-xs">Doctor / Surgeon</TableHead>
                  <TableHead className="font-semibold text-xs">Company</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Dispatched</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Consumed</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Returned</TableHead>
                  <TableHead className="font-semibold text-xs text-right">
                    Hospital Balance
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-right">Billed Total</TableHead>
                  <TableHead className="font-semibold text-xs">Last Activity</TableHead>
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
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                      {item.doctorName}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{item.companyName}</TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-right">
                      {item.dispatchedQty}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-emerald-600 font-bold text-right">
                      {item.consumedQty}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-blue-600 text-right">
                      {item.returnedQty}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-amber-600 text-right">
                      {item.retainedBalance}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 text-right">
                      ₹{item.billedAmount.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">
                      {item.lastDeliveryDate}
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
