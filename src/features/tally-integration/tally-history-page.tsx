import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  History,
  ListFilter,
  Search,
  Server,
  XCircle,
} from "lucide-react";
import { tallyApi } from "@/api/tally.api";
import { getCompanies } from "@/api/organisation.api";
import type { TallyRecord, TallySyncStatus } from "@/types";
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

export function TallyHistoryPage() {
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [selectedStatus, setSelectedStatus] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewRecord, setViewRecord] = React.useState<TallyRecord | null>(null);

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["tally-history-records"],
    queryFn: () => tallyApi.getRecords(),
  });
  const companiesQuery = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  const filteredRecords = React.useMemo(() => {
    return records.filter((r) => {
      if (selectedCompany !== "all" && r.companyId !== selectedCompany) return false;
      if (selectedStatus !== "all" && r.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mSync = r.syncId.toLowerCase().includes(q);
        const mVch = r.voucherNumber.toLowerCase().includes(q);
        const mTitle = r.title.toLowerCase().includes(q);
        const mTally = r.tallyVoucherId?.toLowerCase().includes(q) ?? false;
        if (!mSync && !mVch && !mTitle && !mTally) return false;
      }
      return true;
    });
  }, [records, selectedCompany, selectedStatus, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Sync Audit History
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Full Ledger Logs
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Historical trace of all requests dispatched to TallyPrime across all 3 accounting
            companies.
          </p>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search sync ref, voucher #..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by sync status"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="pending">Pending Queue</option>
            <option value="failed">Failed / Error</option>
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

      {/* History Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading audit logs...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-16 text-center">
              <History className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No matching sync logs found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try resetting your filters or search keywords.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Sync Ref</TableHead>
                  <TableHead className="font-semibold text-xs">Target Company</TableHead>
                  <TableHead className="font-semibold text-xs">Voucher / Transaction</TableHead>
                  <TableHead className="font-semibold text-xs">Tally Reference</TableHead>
                  <TableHead className="font-semibold text-xs">Amount</TableHead>
                  <TableHead className="font-semibold text-xs">Timestamp</TableHead>
                  <TableHead className="font-semibold text-xs">Status</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((rec) => (
                  <TableRow
                    key={rec.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <TableCell className="font-mono text-xs font-semibold text-primary">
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
                        Ref: {rec.voucherNumber} ({rec.triggeredBy})
                      </div>
                    </TableCell>
                    <TableCell>
                      {rec.tallyVoucherId ? (
                        <span className="font-mono text-xs text-emerald-600 font-semibold">
                          {rec.tallyVoucherId}
                        </span>
                      ) : rec.errorMessage ? (
                        <span className="text-xs text-rose-500 font-medium">Rejection</span>
                      ) : (
                        <span className="text-xs text-amber-500">Queued</span>
                      )}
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
                    <TableCell>
                      {rec.status === "success" && (
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 text-[11px]">
                          Success
                        </Badge>
                      )}
                      {rec.status === "pending" && (
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 text-[11px]">
                          Queued
                        </Badge>
                      )}
                      {rec.status === "failed" && (
                        <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 text-[11px]">
                          Failed
                        </Badge>
                      )}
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
            <DialogTitle className="flex items-center gap-2">
              <Server className="h-5 w-5 text-primary" />
              Sync Payload Audit · {viewRecord?.syncId}
            </DialogTitle>
            <DialogDescription>
              Transmission packet sent to {viewRecord?.companyName}.
            </DialogDescription>
          </DialogHeader>

          {viewRecord && (
            <div className="space-y-3 py-2">
              {viewRecord.errorMessage && (
                <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
                  {viewRecord.errorMessage}
                </div>
              )}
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
