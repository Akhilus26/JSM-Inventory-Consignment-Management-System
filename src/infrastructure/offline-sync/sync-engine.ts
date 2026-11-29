import { syncOfflineBatch } from "@/api/dcms.api";
import { useOfflineSyncStore } from "@/shared/store/offline-sync-store";

let activeSyncPromise: Promise<{ syncedCount: number; failedCount: number }> | null = null;

/**
 * Processes pending offline transactions in strict monotonic sequence order.
 * Prevents duplicate sync via single-flight lock + per-item idempotencyKey.
 */
export async function processOfflineQueue(): Promise<{
  syncedCount: number;
  failedCount: number;
}> {
  const store = useOfflineSyncStore.getState();
  if (!store.isOnline) {
    return { syncedCount: 0, failedCount: 0 };
  }
  if (activeSyncPromise) return activeSyncPromise;

  const pending = [...store.queue]
    .filter((item) => item.status === "queued" || item.status === "failed")
    .sort((a, b) => a.sequence - b.sequence);

  if (pending.length === 0) {
    return { syncedCount: 0, failedCount: 0 };
  }

  activeSyncPromise = (async () => {
    store.setSyncing(true);
    for (const item of pending) {
      store.updateItemStatus(item.queueId, "syncing");
    }

    try {
      const result = await syncOfflineBatch(pending);
      for (const syncedId of result.syncedIds) {
        store.updateItemStatus(syncedId, "synced");
      }
      for (const failure of result.failed) {
        store.updateItemStatus(failure.queueId, "failed", failure.error);
      }
      if (result.syncedIds.length > 0) {
        store.markSyncedNow();
      }
      return {
        syncedCount: result.syncedIds.length,
        failedCount: result.failed.length,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Synchronization failed.";
      for (const item of pending) {
        store.updateItemStatus(item.queueId, "failed", message);
      }
      return { syncedCount: 0, failedCount: pending.length };
    } finally {
      store.setSyncing(false);
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}
