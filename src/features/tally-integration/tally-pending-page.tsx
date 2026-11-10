import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  RefreshCw,
  Search,
  Server,
} from "lucide-react";
import { tallyApi } from "@/api/tally.api";
import { getCompanies } from "@/api/organisation.api";
import type { TallyRecord, TallySyncType } from "@/types";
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
import { toast } from "sonner";

export function TallyPendingPage() {
  const queryClient = useQueryClient();
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [selectedType, setSelectedType] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewRecord, setViewRecord] = React.useState<TallyRecord | null>(null);

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["tally-pending-records"],
    queryFn: () => tallyApi.getRecords({ status: "pending" }),
  });
  const companiesQuery = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  const syncSingleMutation = useMutation({
    mutationFn: (id: string) => tallyApi.retryRecord(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["tally-pending-records"] });
      queryClient.invalidateQueries({ queryKey: ["tally-health"] });
      queryClient.invalidateQueries({ queryKey: ["tally-records"] });
      toast.success(
        `Record ${updated.voucherNumber} synchronized to Tally (${updated.tallyVoucherId}).`,
      );
    },
    onError: (err: Error) => {
      toast.error(`Sync Failed: ${err.message}`);
    },
  });

  const syncAllMutation = useMutation({
    mutationFn: async () => {
      for (const rec of filteredRecords) {
        await tallyApi.retryRecord(rec.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tally-pending-records"] });
      queryClient.invalidateQueries({ queryKey: ["tally-health"] });
      queryClient.invalidateQueries({ queryKey: ["tally-records"] });
      toast.success("All pending records in queue have been transmitted to Tally.");
    },
  });

  const filteredRecords = React.useMemo(() => {
    return records.filter((r) => {
      if (selectedCompany !== "all" && r.companyId !== selectedCompany) return false;
      if (selectedType !== "all" && r.type !== selectedType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mSync = r.syncId.toLowerCase().includes(q);
        const mVch = r.voucherNumber.toLowerCase().includes(q);
        const mTitle = r.title.toLowerCase().includes(q);
        if (!mSync && !mVch && !mTitle) return false;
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
              Pending Sync Queue
            </h1>
            <Badge
              variant="outline"
              className="border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 font-medium"
            >
              Queue Backlog: {records.length}
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Vouchers and master updates prepared in JSM staged for transmission to TallyPrime XML
            port.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="flex items-center gap-1.5"
            onClick={() => syncAllMutation.mutate()}
            disabled={filteredRecords.length === 0 || syncAllMutation.isPending}
          >
            <Play className="h-4 w-4" />
            {syncAllMutation.isPending ? "Transmitting..." : "Sync Entire Queue"}
          </Button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search sync id, voucher #..."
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
            <option value="master-product">Product Master</option>
            <option value="master-hospital">Hospital Master</option>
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

      {/* Queue Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading sync queue...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-16 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500/50 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Queue is completely clear
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                All confirmed vouchers and transactions have been synchronized to their respective
                TallyPrime company.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Sync ID</TableHead>
                  <TableHead className="font-semibold text-xs">Target Company</TableHead>
                  <TableHead className="font-semibold text-xs">Voucher Type</TableHead>
                  <TableHead className="font-semibold text-xs">Voucher Details</TableHead>
                  <TableHead className="font-semibold text-xs">Amount</TableHead>
                  <TableHead className="font-semibold text-xs">Triggered By</TableHead>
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
                      <Badge variant="outline" className="text-[11px] capitalize">
                        {rec.type.replace("txn-", "").replace("master-", "")}
                      </Badge>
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
                      {rec.triggeredBy}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setViewRecord(rec)}
                        >
                          Inspect
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs border-primary/40 text-primary hover:bg-primary/10"
                          onClick={() => syncSingleMutation.mutate(rec.id)}
                          disabled={syncSingleMutation.isPending}
                        >
                          <Play className="h-3 w-3 mr-1" />
                          Push Now
                        </Button>
                      </div>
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
              Tally XML Payload Inspector
            </DialogTitle>
            <DialogDescription>
              Raw structured payload waiting to be posted to {viewRecord?.companyName}.
            </DialogDescription>
          </DialogHeader>

          {viewRecord && (
            <div className="space-y-3 py-2">
              <div className="rounded-lg bg-slate-900 p-3 text-emerald-400 font-mono text-xs overflow-auto max-h-72">
                <pre>{JSON.stringify(viewRecord.payload, null, 2)}</pre>
              </div>
              <div className="text-xs text-slate-500 flex justify-between">
                <span>Voucher: {viewRecord.voucherNumber}</span>
                <span>Type: {viewRecord.type}</span>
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
