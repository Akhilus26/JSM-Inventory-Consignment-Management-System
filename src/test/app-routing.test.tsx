import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

describe("App routing", () => {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
  });

  it("matches a page for / instead of falling back to not found", () => {
    const matches = router.matchRoutes("/");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  const registeredRoutes = [
    "/dashboard",
    "/users",
    "/roles",
    "/products",
    "/batches",
    "/suppliers",
    "/hospitals",
    "/doctors",
    "/godowns",
    "/inventory/stock",
    "/inventory/receipts",
    "/inventory/transfers",
    "/inventory/barcode",
    "/inventory/damaged",
    "/inventory/expired",
    "/inventory/movements",
    "/hospitals/requisitions",
    "/hospitals/deliveries",
    "/hospitals/returns",
    "/hospitals/usage",
    "/hospitals/billing",
    "/approvals",
    "/cash-collection",
    "/tally",
    "/tally/pending",
    "/tally/successful",
    "/tally/failed",
    "/tally/history",
    "/reports/stock",
    "/reports/batches",
    "/reports/deliveries",
    "/reports/returns",
    "/reports/movements",
    "/system/audit-logs",
    "/system/settings",
  ];

  it.each(registeredRoutes)("correctly matches authenticated route %s", (path) => {
    const matches = router.matchRoutes(path);
    const lastMatch = matches.at(-1);
    expect(lastMatch).toBeDefined();
    expect(lastMatch?.routeId).not.toBe(rootRouteId);
  });
});
