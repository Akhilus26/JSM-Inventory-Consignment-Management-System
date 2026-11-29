import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeLocalStorage } from "@/infrastructure/storage/offline-db";
import type { OfflineQueueItem } from "@/shared/types/dcms";

interface OfflineSyncState {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  nextSequence: number;
  queue: OfflineQueueItem[];

  setOnline: (online: boolean) => void;
  setSyncing: (syncing: boolean) => void;
  enqueueItem: (
    item: Omit<OfflineQueueItem, "queueId" | "createdAt" | "sequence" | "status">,
  ) => { enqueued: boolean; item: OfflineQueueItem };
  updateItemStatus: (
    queueId: string,
    status: OfflineQueueItem["status"],
    errorMessage?: string,
  ) => void;
  removeQueueItem: (queueId: string) => void;
  clearSynced: () => void;
  markSyncedNow: () => void;
}

export const useOfflineSyncStore = create<OfflineSyncState>()(
  persist(
    (set, get) => ({
      isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
      isSyncing: false,
      lastSyncedAt: null,
      nextSequence: 1,
      queue: [],

      setOnline: (isOnline) => set({ isOnline }),
      setSyncing: (isSyncing) => set({ isSyncing }),

      enqueueItem: (incoming) => {
        const existing = get().queue.find(
          (q) => q.idempotencyKey === incoming.idempotencyKey && q.status !== "failed",
        );
        if (existing) {
          return { enqueued: false, item: existing };
        }
        const seq = get().nextSequence;
        const created: OfflineQueueItem = {
          ...incoming,
          queueId: `off-${Date.now().toString(36)}-${seq}`,
          createdAt: new Date().toISOString(),
          sequence: seq,
          status: "queued",
        };
        set((state) => ({
          nextSequence: seq + 1,
          queue: [...state.queue, created],
        }));
        return { enqueued: true, item: created };
      },

      updateItemStatus: (queueId, status, errorMessage) =>
        set((state) => ({
          queue: state.queue.map((item) =>
            item.queueId === queueId
              ? {
                  ...item,
                  status,
                  ...(errorMessage !== undefined ? { errorMessage } : { errorMessage: undefined }),
                }
              : item,
          ),
        })),

      removeQueueItem: (queueId) =>
        set((state) => ({
          queue: state.queue.filter((item) => item.queueId !== queueId),
        })),

      clearSynced: () =>
        set((state) => ({
          queue: state.queue.filter((item) => item.status !== "synced"),
        })),

      markSyncedNow: () => set({ lastSyncedAt: new Date().toISOString() }),
    }),
    {
      name: "jsm.dcms.offline_sync",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        lastSyncedAt: state.lastSyncedAt,
        nextSequence: state.nextSequence,
        queue: state.queue,
      }),
    },
  ),
);
