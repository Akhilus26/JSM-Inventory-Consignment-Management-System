import type { ActivityItem, Delivery, PendingAction, StockMovement, NotificationItem } from "@/types";
import {
  dashboardSummary,
  stockMovementTrend,
  recentStockMovements,
  recentDeliveries,
  pendingActions,
  recentActivities,
  notifications,
} from "./mock/data";

/**
 * Dashboard service.
 *
 * MOCK STAGE (backend not ready): returns sample data with a short artificial
 * delay. Flip USE_MOCK_API to false once the FastAPI dashboard endpoint is
 * available — the exported function signature stays identical.
 */

export interface TrendPoint {
  day: string;
  in: number;
  out: number;
}

export interface DashboardData {
  summary: { id: string; label: string; value: string; hint: string }[];
  trend: TrendPoint[];
  movements: StockMovement[];
  deliveries: Delivery[];
  actions: PendingAction[];
  activities: ActivityItem[];
}

const USE_MOCK_API = true;

export async function getDashboard(): Promise<DashboardData> {
  if (USE_MOCK_API) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return {
      summary: dashboardSummary,
      trend: stockMovementTrend,
      movements: recentStockMovements,
      deliveries: recentDeliveries,
      actions: pendingActions,
      activities: recentActivities,
    };
  }

  const { data } = await apiClientGet<DashboardData>("/dashboard/summary");
  return data;
}

export async function getNotifications(): Promise<NotificationItem[]> {
  if (USE_MOCK_API) {
    return [...notifications];
  }
  const { data } = await apiClientGet<NotificationItem[]>("/notifications");
  return data;
}

/** Kept out of the mock path so the mock stage needs no network client. */
async function apiClientGet<T>(path: string): Promise<{ data: T }> {
  const { apiClient } = await import("./client");
  return apiClient.get<T, { data: T }>(path) as unknown as Promise<{ data: T }>;
}
