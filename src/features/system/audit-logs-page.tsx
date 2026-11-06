import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  Eye,
  Filter,
  History,
  ScrollText,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import { systemApi } from "@/api/system.api";
import type { AuditLogEntry } from "@/api/mock/system";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const actionColors: Record<string, string> = {
  CREATE: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300",
  UPDATE: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300",
  DELETE: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300",
  APPROVE:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300",
  SYNC: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-300",
  LOGIN: "bg-slate-100 text-slate-800 dark:bg-slate-950 dark:text-slate-300 border-slate-300",
};

export function AuditLogsPage() {
  const [selectedModule, setSelectedModule] = React.useState("all");
  const [selectedAction, setSelectedAction] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewLog, setViewLog] = React.useState<AuditLogEntry | null>(null);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["system-audit-logs", selectedModule, selectedAction],
    queryFn: () =>
      systemApi.getAuditLogs({
        module: selectedModule,
        action: selectedAction,
      }),
  });

  const filteredLogs = React.useMemo(() => {
    return logs.filter((log) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mUser = log.userName.toLowerCase().includes(q);
        const mDesc = log.description.toLowerCase().includes(q);
        const mEntity = log.entityId.toLowerCase().includes(q);
        const mIp = log.ipAddress.includes(q);
        if (!mUser && !mDesc && !mEntity && !mIp) return false;
      }
      return true;
    });
  }, [logs, searchQuery]);

  const handleExport = () => {
    exportToCsv(
      "jsm_system_audit_trail",
      filteredLogs.map((l) => ({ ...l })),
      [
        { key: "timestamp", label: "Timestamp" },
        { key: "userName", label: "User Name" },
        { key: "userEmail", label: "User Email" },
        { key: "module", label: "Module" },
        { key: "action", label: "Action" },
        { key: "ipAddress", label: "IP Address" },
        { key: "entityType", label: "Entity Type" },
        { key: "entityId", label: "Entity ID" },
        { key: "description", label: "Description" },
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
              System Audit Logs
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Immutable Compliance Log
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Immutable log of all user actions, security authorizations, master alterations and Tally
            synchronizations.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-1.5"
          onClick={handleExport}
          disabled={filteredLogs.length === 0}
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
            placeholder="Search user, entity, IP, description..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by action"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
          >
            <option value="all">All Actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="APPROVE">APPROVE</option>
            <option value="SYNC">SYNC</option>
            <option value="LOGIN">LOGIN</option>
          </select>

          <select
            aria-label="Filter by module"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
          >
            <option value="all">All Modules</option>
            <option value="Approvals">Approvals</option>
            <option value="Inventory">Inventory</option>
            <option value="Access Control">Access Control</option>
            <option value="Cash Collection">Cash Collection</option>
            <option value="TallyPrime">TallyPrime</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Reading audit register...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-16 text-center">
              <ScrollText className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No audit entries found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try clearing module or action filters.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Timestamp</TableHead>
                  <TableHead className="font-semibold text-xs">User & IP Address</TableHead>
                  <TableHead className="font-semibold text-xs">Module</TableHead>
                  <TableHead className="font-semibold text-xs">Action</TableHead>
                  <TableHead className="font-semibold text-xs">Entity Ref</TableHead>
                  <TableHead className="font-semibold text-xs">Event Summary</TableHead>
                  <TableHead className="font-semibold text-xs text-right">State Diff</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow
                    key={log.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {log.timestamp}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {log.userName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">{log.ipAddress}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                      {log.module}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={`text-[10px] font-mono font-semibold ${
                          actionColors[log.action] || "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-primary">
                      {log.entityId}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300 max-w-md">
                      {log.description}
                    </TableCell>
                    <TableCell className="text-right">
                      {log.beforeState || log.afterState ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setViewLog(log)}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Inspect
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* State Diff Inspector Dialog */}
      <Dialog open={!!viewLog} onOpenChange={(open) => !open && setViewLog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-primary" />
              Audit State Diff · {viewLog?.entityId}
            </DialogTitle>
            <DialogDescription>
              {viewLog?.description} (Performed by {viewLog?.userName} at {viewLog?.timestamp})
            </DialogDescription>
          </DialogHeader>

          {viewLog && (
            <div className="grid grid-cols-2 gap-4 py-2">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  State Before
                </label>
                <div className="mt-1 rounded-md bg-slate-900 p-3 text-amber-400 font-mono text-xs overflow-auto max-h-60">
                  {viewLog.beforeState ? (
                    <pre>{JSON.stringify(viewLog.beforeState, null, 2)}</pre>
                  ) : (
                    <span className="text-slate-500 italic">None (Newly Created Entity)</span>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  State After
                </label>
                <div className="mt-1 rounded-md bg-slate-900 p-3 text-emerald-400 font-mono text-xs overflow-auto max-h-60">
                  {viewLog.afterState ? (
                    <pre>{JSON.stringify(viewLog.afterState, null, 2)}</pre>
                  ) : (
                    <span className="text-slate-500 italic">None (Entity Deleted)</span>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewLog(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
