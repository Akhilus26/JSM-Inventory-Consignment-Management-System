import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRouteList } from "@/app/routes/app-routes";
import { signInSession, signOutSession } from "@/infrastructure/auth/auth-store";

describe("DCMS React Router navigation and role guards", () => {
  beforeEach(() => {
    signOutSession(false);
  });

  it("renders login screen at / when unauthenticated", () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/"]}>
          <AppRouteList />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByText(/Sign in to JSM DCMS/i)).toBeInTheDocument();
  });

  it("redirects unauthenticated access on /dashboard back to login", () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <AppRouteList />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByText(/Sign in to JSM DCMS/i)).toBeInTheDocument();
  });

  it("renders 404 page for unknown paths", () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/non-existent-route-xyz"]}>
          <AppRouteList />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByText("404")).toBeInTheDocument();
  });

  it("blocks DELIVERY_PERSONNEL from ADMIN-only routes like /users and /challans/create", () => {
    signInSession(
      "token-dlv",
      {
        id: "u-007",
        name: "Arjun Nair",
        email: "delivery@jsm.local",
        roleName: "Delivery Personnel",
        appRole: "DELIVERY_PERSONNEL",
        permissions: ["dashboard:view", "hospital-transactions:view"],
      },
      false,
    );

    const { unmount } = render(
      <AppProviders>
        <MemoryRouter initialEntries={["/users"]}>
          <AppRouteList />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
    unmount();

    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/challans/create"]}>
          <AppRouteList />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
  });

  const dcmsRoutes = [
    "/dashboard",
    "/challans/create",
    "/challans",
    "/challans/drafts",
    "/challans/generated",
    "/challans/failed",
    "/challans/dc-101",
    "/products/search",
    "/products/scanner",
    "/operations/sync",
    "/master/delivery-personnel",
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

  it.each(dcmsRoutes)("allows ADMIN access to route %s without 404 or Access Restricted", (path) => {
    signInSession(
      "token-admin",
      {
        id: "u-001",
        name: "Super Admin",
        email: "superadmin@jsm.local",
        roleName: "Super Admin",
        appRole: "ADMIN",
        permissions: ["*"],
      },
      false,
    );

    render(
      <AppProviders>
        <MemoryRouter initialEntries={[path]}>
          <AppRouteList />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(screen.queryByText("404")).not.toBeInTheDocument();
    expect(screen.queryByText(/Access Restricted/i)).not.toBeInTheDocument();
  });
});
