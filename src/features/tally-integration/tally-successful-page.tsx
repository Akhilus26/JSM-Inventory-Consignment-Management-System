import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, Eye, FileCheck, Search, Server } from "lucide-react";
import { tallyApi } from "@/api/tally.api";
import { getCompanies } from "@/api/organisation.api";
import type { TallyRecord } from "@/types";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function TallySuccessfulPage() {
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [selectedType, setSelectedType] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewRecord, setViewRecord] = React.useState<TallyRecord | null>(null);

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["tally-successful-records"],
    queryFn: () => tallyApi.getRecords({ status: "success" }),
  });
  const companiesQuery = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  const filteredRecords = React.useMemo(() => {
    return records.filter((r) => {
      if (selectedCompany !== "all" && r.companyId !== selectedCompany) return false;
      if (selectedType !== "all" && r.type !== selectedType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mSync = r.syncId.toLowerCase().includes(q);
        const mVch = r.voucherNumber.toLowerCase().includes(q);
        const mTally = r.tallyVoucherId?.toLowerCase().includes(q) ?? false;
        const mTitle = r.title.toLowerCase().includes(q);
        if (!mSync && !mVch && !mTally && !mTitle) return false;
      }
      return true;
    });
  }, [records, selectedCompany, selectedType, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Synchronized Vouchers
            </h1>
            <Badge
              variant="outline"
              className="border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-medium"
            >
              Verified in Tally: {records.length}
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Audit register of transactions and masters confirmed committed to TallyPrime Daybook.
          </p>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search Tally ref, voucher #..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by voucher type"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="all">All Voucher Types</option>
            <option value="txn-usage-invoice">Sales / Usage Invoices</option>
            <option value="txn-delivery">Delivery Notes</option>
            <option value="txn-receipt">Purchase Receipts</option>
            <option value="txn-return">Return Vouchers</option>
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

      {/* Successful Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading confirmed vouchers...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-16 text-center">
              <FileCheck className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No synced vouchers found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try clearing search filters or check the pending queue.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Tally Voucher ID</TableHead>
                  <TableHead className="font-semibold text-xs">JSM Sync Ref</TableHead>
                  <TableHead className="font-semibold text-xs">Target Company</TableHead>
                  <TableHead className="font-semibold text-xs">Transaction Details</TableHead>
                  <TableHead className="font-semibold text-xs">Amount</TableHead>
                  <TableHead className="font-semibold text-xs">Sync Timestamp</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((rec) => (
                  <TableRow
                    key={rec.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <TableCell className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {rec.tallyVoucherId}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400">
                      {rec.syncId}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {rec.companyName}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {rec.title}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Ref: {rec.voucherNumber} · Date: {rec.voucherDate}
                      </div>
                    </TableCell>
                    <TableCell>
                      {rec.amount !== undefined ? (
                        <span className="font-mono text-xs font-semibold">
                          ₹{rec.amount.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                      {rec.lastAttempt || rec.voucherDate}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => setViewRecord(rec)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Payload
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Inspect Dialog */}
      <Dialog open={!!viewRecord} onOpenChange={(open) => !open && setViewRecord(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
              Tally Voucher Payload · {viewRecord?.tallyVoucherId}
            </DialogTitle>
            <DialogDescription>
              Confirmed payload recorded in {viewRecord?.companyName} Daybook.
            </DialogDescription>
          </DialogHeader>

          {viewRecord && (
            <div className="space-y-3 py-2">
              <div className="rounded-lg bg-slate-900 p-3 text-emerald-400 font-mono text-xs overflow-auto max-h-72">
                <pre>{JSON.stringify(viewRecord.payload, null, 2)}</pre>
              </div>
              <div className="text-xs text-slate-500 flex justify-between">
                <span>Voucher #: {viewRecord.voucherNumber}</span>
                <span>Triggered By: {viewRecord.triggeredBy}</span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewRecord(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
