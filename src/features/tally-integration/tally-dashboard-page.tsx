import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Layers,
  Play,
  RefreshCw,
  Server,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { tallyApi } from "@/api/tally.api";
import { mockCompanies } from "@/api/mock/organisation";
import { Button } from "@/components/ui/button";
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
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

export function TallyDashboardPage() {
  const queryClient = useQueryClient();

  const { data: healthList = [], isLoading: isHealthLoading } = useQuery({
    queryKey: ["tally-health"],
    queryFn: () => tallyApi.getHealth(),
  });

  const { data: recentRecords = [] } = useQuery({
    queryKey: ["tally-records"],
    queryFn: () => tallyApi.getRecords(),
  });

  const syncCompanyMutation = useMutation({
    mutationFn: (companyId: string) => tallyApi.triggerCompanySync(companyId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["tally-health"] });
      queryClient.invalidateQueries({ queryKey: ["tally-records"] });
      toast.success(`Tally sync triggered: ${res.processedCount} pending records synced.`);
    },
    onError: (err: Error) => {
      toast.error(`Sync Trigger Failed: ${err.message}`);
    },
  });

  const totalPending = React.useMemo(
    () => healthList.reduce((acc, h) => acc + h.pendingCount, 0),
    [healthList],
  );
  const totalFailed = React.useMemo(
    () => healthList.reduce((acc, h) => acc + h.failedCount, 0),
    [healthList],
  );
  const totalSuccess = React.useMemo(
    () => healthList.reduce((acc, h) => acc + h.successCount, 0),
    [healthList],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              TallyPrime Integration Hub
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              XML Service Port 9000
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time voucher synchronization and master data replication across the 3 TallyPrime
            companies.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-1.5"
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: ["tally-health"] });
              queryClient.invalidateQueries({ queryKey: ["tally-records"] });
              toast.info("Refreshed TallyPrime connectivity statuses.");
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh Status
          </Button>
          <Button
            size="sm"
            className="flex items-center gap-1.5"
            onClick={() => {
              healthList.forEach((h) => syncCompanyMutation.mutate(h.companyId));
            }}
            disabled={syncCompanyMutation.isPending}
          >
            <Play className="h-4 w-4" />
            {syncCompanyMutation.isPending ? "Syncing..." : "Sync All Companies"}
          </Button>
        </div>
      </div>

      {/* Global Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Connected Companies
              </p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">3 / 3</h3>
              <p className="text-xs text-emerald-600 mt-0.5 font-medium">All Endpoints Active</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Server className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Successful Vouchers
              </p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{totalSuccess}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Posted to Tally Daybook</p>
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
                Pending in Queue
              </p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{totalPending}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Waiting for scheduler</p>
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
                Sync Errors
              </p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{totalFailed}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Requires payload inspection</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-600">
              <XCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3 Companies Status Cards */}
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          TallyPrime Company Pipelines
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {healthList.map((company) => (
            <Card
              key={company.companyId}
              className="border-border/60 shadow-xs hover:border-primary/40 transition-colors"
            >
              <CardHeader className="pb-3 pt-4 px-4">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {company.companyName}
                    </CardTitle>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">{company.endpointUrl}</p>
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 text-[10px]">
                    ONLINE
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-3">
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5 text-center border">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400">
                      Synced
                    </span>
                    <p className="text-sm font-bold text-emerald-600">{company.successCount}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400">
                      Queue
                    </span>
                    <p className="text-sm font-bold text-amber-600">{company.pendingCount}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400">
                      Errors
                    </span>
                    <p className="text-sm font-bold text-rose-600">{company.failedCount}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <span>Last Sync: {company.lastSyncTimestamp}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-primary hover:text-primary/80"
                    onClick={() => syncCompanyMutation.mutate(company.companyId)}
                    disabled={syncCompanyMutation.isPending}
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Sync Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Link
          to="/tally/pending"
          className="rounded-lg border border-border/70 bg-card p-4 hover:border-primary/50 transition-colors flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-50 dark:bg-amber-950 flex items-center justify-center text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Pending Sync Queue
              </h4>
              <p className="text-[11px] text-slate-500">{totalPending} awaiting transmission</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-primary transition-colors" />
        </Link>

        <Link
          to="/tally/successful"
          className="rounded-lg border border-border/70 bg-card p-4 hover:border-primary/50 transition-colors flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Successful Vouchers
              </h4>
              <p className="text-[11px] text-slate-500">{totalSuccess} verified vouchers</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-primary transition-colors" />
        </Link>

        <Link
          to="/tally/failed"
          className="rounded-lg border border-border/70 bg-card p-4 hover:border-primary/50 transition-colors flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-rose-50 dark:bg-rose-950 flex items-center justify-center text-rose-600">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Failed Sync Logs
              </h4>
              <p className="text-[11px] text-slate-500">{totalFailed} retryable entries</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-primary transition-colors" />
        </Link>

        <Link
          to="/tally/history"
          className="rounded-lg border border-border/70 bg-card p-4 hover:border-primary/50 transition-colors flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Sync Audit History
              </h4>
              <p className="text-[11px] text-slate-500">Complete pipeline logs</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-primary transition-colors" />
        </Link>
      </div>

      {/* Recent Activity Table */}
      <Card className="border-border/60">
        <CardHeader className="py-4 px-5">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                Recent Synchronization Events
              </CardTitle>
              <CardDescription className="text-xs">
                Live stream of voucher posts and master replications to TallyPrime ODBC/XML service.
              </CardDescription>
            </div>
            <Link to="/tally/history">
              <Button variant="ghost" size="sm" className="text-xs text-primary">
                View All Activity
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                <TableHead className="font-semibold text-xs">Sync Ref</TableHead>
                <TableHead className="font-semibold text-xs">Company</TableHead>
                <TableHead className="font-semibold text-xs">Transaction / Master</TableHead>
                <TableHead className="font-semibold text-xs">Voucher #</TableHead>
                <TableHead className="font-semibold text-xs">Triggered By</TableHead>
                <TableHead className="font-semibold text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentRecords.slice(0, 6).map((rec) => (
                <TableRow key={rec.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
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
                    <div className="text-[10px] text-slate-400 capitalize">
                      {rec.type.replace("-", " ")}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-300">
                    {rec.voucherNumber}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                    {rec.triggeredBy}
                  </TableCell>
                  <TableCell>
                    {rec.status === "success" && (
                      <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 text-[11px]">
                        Success
                      </Badge>
                    )}
                    {rec.status === "pending" && (
                      <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 text-[11px]">
                        Queue
                      </Badge>
                    )}
                    {rec.status === "failed" && (
                      <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 text-[11px]">
                        Error
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
