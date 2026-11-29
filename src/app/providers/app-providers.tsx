import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { processOfflineQueue } from "@/infrastructure/offline-sync/sync-engine";
import { ThemeProvider } from "@/lib/theme";
import { useOfflineSyncStore } from "@/shared/store/offline-sync-store";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  const setOnline = useOfflineSyncStore((s) => s.setOnline);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => {
      setOnline(true);
      void processOfflineQueue().then((res) => {
        if (res.syncedCount > 0) {
          toast.success(`Back online: synchronized ${res.syncedCount} queued transaction(s).`);
        }
      });
    };

    const handleOffline = () => {
      setOnline(false);
      toast.warning("You are offline. Supported barcode scans will queue locally.");
    };

    setOnline(window.navigator.onLine);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [setOnline]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {children}
        <Toaster richColors position="top-right" />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

