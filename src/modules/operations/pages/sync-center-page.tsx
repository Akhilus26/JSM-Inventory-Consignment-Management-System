import { RefreshCw, Trash2, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { processOfflineQueue } from "@/infrastructure/offline-sync/sync-engine";
import { useOfflineSyncStore } from "@/shared/store/offline-sync-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function SyncCenterPage() {
  const isOnline = useOfflineSyncStore((s) => s.isOnline);
  const isSyncing = useOfflineSyncStore((s) => s.isSyncing);
  const lastSyncedAt = useOfflineSyncStore((s) => s.lastSyncedAt);
  const queue = useOfflineSyncStore((s) => s.queue);
  const setOnline = useOfflineSyncStore((s) => s.setOnline);
  const clearSynced = useOfflineSyncStore((s) => s.clearSynced);
  const removeQueueItem = useOfflineSyncStore((s) => s.removeQueueItem);

  const pendingCount = queue.filter((q) => q.status === "queued" || q.status === "failed").length;

  const handleSyncNow = async () => {
    const res = await processOfflineQueue();
    if (res.failedCount > 0) {
      toast.error(`Sync completed with ${res.failedCount} failure(s).`);
    } else if (res.syncedCount > 0) {
      toast.success(`Synchronized ${res.syncedCount} queued transaction(s) in order.`);
    } else {
      toast.info("No pending offline transactions to synchronize.");
    }
  };

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Operations · Offline &amp; Sync
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Offline Synchronization Center
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ordered, idempotent synchronization of tablet scans and offline drafts with the backend
            middleware.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {import.meta.env["VITE_USE_MOCK_API"] !== "false" && (
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-2"
              onClick={() => {
                setOnline(!isOnline);
                toast.info(isOnline ? "Simulated Offline Mode" : "Restored Online Mode");
              }}
            >
              {isOnline ? <WifiOff className="size-4" /> : <Wifi className="size-4" />}
              {isOnline ? "Simulate Offline" : "Go Online"}
            </Button>
          )}

          <Button
            type="button"
            className="h-11 gap-2"
            disabled={!isOnline || isSyncing || pendingCount === 0}
            onClick={() => void handleSyncNow()}
          >
            <RefreshCw className={`size-4 ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? "Synchronizing…" : `Sync Now (${pendingCount})`}
          </Button>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="soft-shadow">
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Connectivity</p>
            <p className="mt-2 flex items-center gap-2 text-xl font-bold">
              {isOnline ? (
                <>
                  <Wifi className="size-5 text-success" /> Online
                </>
              ) : (
                <>
                  <WifiOff className="size-5 text-destructive" /> Offline
                </>
              )}
            </p>
          </CardContent>
        </Card>

        <Card className="soft-shadow">
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-muted-foreground">
              Queued Transactions
            </p>
            <p className="mt-2 text-2xl font-extrabold text-primary">{pendingCount}</p>
          </CardContent>
        </Card>

        <Card className="soft-shadow">
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Last Synced</p>
            <p className="mt-2 font-mono text-sm font-semibold">
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : "Not yet synced"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Queue Table */}
      <Card className="soft-shadow">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Offline Queue (Ordered by Sequence)</CardTitle>
          <Button type="button" variant="ghost" size="sm" onClick={clearSynced}>
            Clear Synced
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Seq #</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead>Idempotency Key</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.map((item) => (
                <TableRow key={item.queueId}>
                  <TableCell className="font-mono text-xs font-bold">#{item.sequence}</TableCell>
                  <TableCell className="font-mono text-xs">{item.type}</TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">{item.summary}</p>
                    {item.errorMessage && (
                      <p className="text-xs text-destructive">{item.errorMessage}</p>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">
                    {item.idempotencyKey}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        item.status === "synced"
                          ? "border-success/40 bg-success/10 text-success"
                          : item.status === "failed"
                            ? "border-destructive/40 bg-destructive/10 text-destructive"
                            : "border-warning/40 bg-warning/10 text-warning"
                      }
                    >
                      {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeQueueItem(item.queueId)}
                      aria-label="Remove queued item"
                    >
                      <Trash2 className="size-4 text-muted-foreground" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {queue.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                    Offline queue is empty. Scans performed while offline will appear here.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
