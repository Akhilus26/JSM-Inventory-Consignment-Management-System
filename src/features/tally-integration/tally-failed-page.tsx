import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Play,
  RefreshCw,
  Search,
  Server,
  XCircle,
} from "lucide-react";
import { tallyApi } from "@/api/tally.api";
import { getCompanies } from "@/api/organisation.api";
import type { TallyRecord } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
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

export function TallyFailedPage() {
  const queryClient = useQueryClient();
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  // Edit / Payload inspection state
  const [editRecord, setEditRecord] = React.useState<TallyRecord | null>(null);
  const [payloadText, setPayloadText] = React.useState("");
  const [jsonError, setJsonError] = React.useState<string | null>(null);

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["tally-failed-records"],
    queryFn: () => tallyApi.getRecords({ status: "failed" }),
  });
  const companiesQuery = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  const retrySingleMutation = useMutation({
    mutationFn: (id: string) => tallyApi.retryRecord(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["tally-failed-records"] });
      queryClient.invalidateQueries({ queryKey: ["tally-health"] });
      queryClient.invalidateQueries({ queryKey: ["tally-records"] });
      toast.success(`Record ${updated.voucherNumber} successfully retried & posted to Tally!`);
    },
    onError: (err: Error) => {
      toast.error(`Retry Failed: ${err.message}`);
    },
  });

  const bulkRetryMutation = useMutation({
    mutationFn: () => tallyApi.bulkRetryFailed(selectedCompany),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["tally-failed-records"] });
      queryClient.invalidateQueries({ queryKey: ["tally-health"] });
      queryClient.invalidateQueries({ queryKey: ["tally-records"] });
      toast.success(`Bulk Retry: ${res.retriedCount} records resolved and synchronized.`);
    },
    onError: (err: Error) => {
      toast.error(`Bulk Retry Failed: ${err.message}`);
    },
  });

  const updateAndRetryMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      tallyApi.updatePayloadAndRetry(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["tally-failed-records"] });
      queryClient.invalidateQueries({ queryKey: ["tally-health"] });
      queryClient.invalidateQueries({ queryKey: ["tally-records"] });
      setEditRecord(null);
      toast.success(`Updated payload for ${updated.voucherNumber} posted successfully.`);
    },
    onError: (err: Error) => {
      toast.error(`Resubmission Error: ${err.message}`);
    },
  });

  const filteredRecords = React.useMemo(() => {
    return records.filter((r) => {
      if (selectedCompany !== "all" && r.companyId !== selectedCompany) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mSync = r.syncId.toLowerCase().includes(q);
        const mVch = r.voucherNumber.toLowerCase().includes(q);
        const mTitle = r.title.toLowerCase().includes(q);
        const mErr = r.errorMessage?.toLowerCase().includes(q) ?? false;
        if (!mSync && !mVch && !mTitle && !mErr) return false;
      }
      return true;
    });
  }, [records, selectedCompany, searchQuery]);

  const handleOpenEdit = (rec: TallyRecord) => {
    setEditRecord(rec);
    setPayloadText(JSON.stringify(rec.payload, null, 2));
    setJsonError(null);
  };

  const handleSaveAndRetry = () => {
    if (!editRecord) return;
    try {
      const parsed = JSON.parse(payloadText) as Record<string, unknown>;
      updateAndRetryMutation.mutate({ id: editRecord.id, payload: parsed });
    } catch (err: unknown) {
      setJsonError("Invalid JSON syntax: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Failed Sync Inspector
            </h1>
            <Badge
              variant="outline"
              className="border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-medium"
            >
              Failed: {records.length}
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Inspect rejection responses from TallyPrime, modify invalid parameters and resubmit
            vouchers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-50"
            onClick={() => bulkRetryMutation.mutate()}
            disabled={filteredRecords.length === 0 || bulkRetryMutation.isPending}
          >
            <RefreshCw className="h-4 w-4" />
            {bulkRetryMutation.isPending ? "Retrying..." : "Retry All Failed"}
          </Button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search error message, voucher #..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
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

      {/* Errors Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading error records...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-16 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500/50 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No sync errors recorded
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                All Tally companies are communicating properly without rejection exceptions.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Sync Ref & Company</TableHead>
                  <TableHead className="font-semibold text-xs">Transaction / Voucher</TableHead>
                  <TableHead className="font-semibold text-xs">Tally Error Reason</TableHead>
                  <TableHead className="font-semibold text-xs">Attempts</TableHead>
                  <TableHead className="font-semibold text-xs">Last Attempt</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((rec) => (
                  <TableRow
                    key={rec.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <TableCell>
                      <div className="font-mono text-xs font-semibold text-primary">
                        {rec.syncId}
                      </div>
                      <div className="text-[11px] text-slate-500">{rec.companyName}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {rec.title}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Voucher: {rec.voucherNumber}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-mono bg-rose-50/80 dark:bg-rose-950/30 p-2 rounded border border-rose-200 dark:border-rose-900">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{rec.errorMessage}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs font-mono">
                        {rec.retryCount} retries
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500 font-mono">
                      {rec.lastAttempt || "N/A"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => handleOpenEdit(rec)}
                        >
                          <Edit3 className="h-3 w-3 mr-1" />
                          Fix Payload
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs border-primary/40 text-primary hover:bg-primary/10"
                          onClick={() => retrySingleMutation.mutate(rec.id)}
                          disabled={retrySingleMutation.isPending}
                        >
                          <RefreshCw className="h-3 w-3 mr-1" />
                          Retry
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

      {/* Edit & Resubmit Payload Dialog */}
      <Dialog open={!!editRecord} onOpenChange={(open) => !open && setEditRecord(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit3 className="h-5 w-5 text-primary" />
              Edit Payload & Resubmit · {editRecord?.voucherNumber}
            </DialogTitle>
            <DialogDescription>
              Fix invalid fields (e.g. State code, ledger mapping, date format) and re-dispatch to{" "}
              {editRecord?.companyName}.
            </DialogDescription>
          </DialogHeader>

          {editRecord && (
            <div className="space-y-3 py-2">
              <div className="rounded-md bg-rose-50 dark:bg-rose-950/40 p-2.5 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                <span className="font-semibold">Rejection Cause:</span> {editRecord.errorMessage}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  JSON Request Payload
                </label>
                <Textarea
                  value={payloadText}
                  onChange={(e) => {
                    setPayloadText(e.target.value);
                    setJsonError(null);
                  }}
                  rows={10}
                  className="mt-1 font-mono text-xs bg-slate-900 text-emerald-400"
                />
                {jsonError && <p className="text-xs text-rose-500 mt-1 font-mono">{jsonError}</p>}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRecord(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAndRetry} disabled={updateAndRetryMutation.isPending}>
              {updateAndRetryMutation.isPending ? "Validating..." : "Save & Retry Sync"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
