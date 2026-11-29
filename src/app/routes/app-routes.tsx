import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { getAppRole, hasPermission, useAuthSession } from "@/infrastructure/auth/auth-store";
import type { AppRole } from "@/shared/types/dcms";

// DCMS Primary Modules
import { LoginPage } from "@/modules/auth/pages/login-page";
import { DashboardPage } from "@/modules/dashboard/pages/dashboard-page";
import { CreateDCPage } from "@/modules/delivery-challan/pages/create-dc-page";
import { DCHistoryPage } from "@/modules/dc-history/pages/dc-history-page";
import { DCDetailsPage } from "@/modules/dc-details/pages/dc-details-page";
import { FailedRequestsPage } from "@/modules/failed-requests/pages/failed-requests-page";
import { ProductSearchPage } from "@/modules/products/pages/product-search-page";
import { BarcodeScannerPage } from "@/modules/barcode-scanner/pages/barcode-scanner-page";
import { SyncCenterPage } from "@/modules/operations/pages/sync-center-page";
import { DeliveryPersonnelPage } from "@/modules/master-data/pages/delivery-personnel-page";

// Preserved Operational & Master Modules
import { UsersPage } from "@/components/access-management/users-page";
import { RolesPage } from "@/components/access-management/roles-page";
import { ApprovalsPage } from "@/features/approvals/approvals-page";
import { BillingPage } from "@/features/hospital-transactions/billing/billing-page";
import { DeliveriesPage } from "@/features/hospital-transactions/deliveries/deliveries-page";
import { RequisitionsPage } from "@/features/hospital-transactions/requisitions/requisitions-page";
import { ReturnsPage } from "@/features/hospital-transactions/returns/returns-page";
import { UsagePage } from "@/features/hospital-transactions/usage/usage-page";
import { DamagedStockPage } from "@/features/inventory/damaged/damaged-stock-page";
import { ExpiredStockPage } from "@/features/inventory/expired/expired-stock-page";
import { MovementsPage } from "@/features/inventory/movements/movements-page";
import { ReceiptsPage } from "@/features/inventory/receipts/receipts-page";
import { StockOverviewPage } from "@/features/inventory/stock/stock-overview-page";
import { TransfersPage } from "@/features/inventory/transfers/transfers-page";
import { BatchesPage } from "@/features/masters/batches/batches-page";
import { DoctorsPage } from "@/features/masters/doctors/doctors-page";
import { HospitalsPage } from "@/features/masters/hospitals/hospitals-page";
import { ProductsPage } from "@/features/masters/products/products-page";
import { SuppliersPage } from "@/features/masters/suppliers/suppliers-page";
import { OrganisationHub } from "@/features/organisation/organisation-hub";
import { BatchesReportsPage } from "@/features/reports/batches-reports-page";
import { DeliveriesReportsPage } from "@/features/reports/deliveries-reports-page";
import { MovementsReportsPage } from "@/features/reports/movements-reports-page";
import { ReturnsReportsPage } from "@/features/reports/returns-reports-page";
import { StockReportsPage } from "@/features/reports/stock-reports-page";
import { AuditLogsPage } from "@/features/system/audit-logs-page";
import { SettingsPage } from "@/features/system/settings-page";
import { TallyDashboardPage } from "@/features/tally-integration/tally-dashboard-page";
import { TallyFailedPage } from "@/features/tally-integration/tally-failed-page";
import { TallyHistoryPage } from "@/features/tally-integration/tally-history-page";
import { TallyPendingPage } from "@/features/tally-integration/tally-pending-page";
import { TallySuccessfulPage } from "@/features/tally-integration/tally-successful-page";

function ProtectedShell() {
  const session = useAuthSession();
  if (!session?.user) {
    return <Navigate to="/" replace />;
  }
  return <AppLayout />;
}

function RoleGuard({
  roles,
  permission,
  children,
}: {
  roles?: AppRole[];
  permission?: string;
  children: React.ReactNode;
}) {
  const session = useAuthSession();
  const appRole = getAppRole(session?.user ?? null);

  if (roles && !roles.includes(appRole)) {
    return <AccessDenied />;
  }
  if (permission) {
    const [mod, act] = permission.split(":");
    if (mod && !hasPermission(mod, act ?? "view")) {
      return <AccessDenied />;
    }
  }
  return <>{children}</>;
}

function AccessDenied() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-bold text-foreground">Access Restricted</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your current role does not permit access to this screen.
      </p>
      <Link
        to="/dashboard"
        className="mt-5 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AppRouteList() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      <Route element={<ProtectedShell />}>
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* Delivery Challans */}
        <Route
          path="/challans/create"
          element={
            <RoleGuard roles={["ADMIN", "OPERATOR"]} permission="hospital-transactions:create">
              <CreateDCPage />
            </RoleGuard>
          }
        />
        <Route path="/challans" element={<DCHistoryPage />} />
        <Route
          path="/challans/drafts"
          element={
            <RoleGuard roles={["ADMIN", "OPERATOR"]} permission="hospital-transactions:create">
              <DCHistoryPage
                presetStatus="draft"
                title="Draft Delivery Challans"
                subtitle="Resume saved drafts or submit them for validation and generation"
              />
            </RoleGuard>
          }
        />
        <Route
          path="/challans/generated"
          element={
            <DCHistoryPage
              presetStatus="generated"
              title="Generated Delivery Challans"
              subtitle="Official Delivery Challans issued with backend & TallyPrime numbers"
            />
          }
        />
        <Route
          path="/challans/failed"
          element={
            <RoleGuard roles={["ADMIN", "OPERATOR"]}>
              <FailedRequestsPage />
            </RoleGuard>
          }
        />
        <Route path="/challans/:dcId" element={<DCDetailsPage />} />

        {/* Products & Barcode Scanner */}
        <Route path="/products/search" element={<ProductSearchPage />} />
        <Route path="/products/scanner" element={<BarcodeScannerPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/batches" element={<BatchesPage />} />

        {/* Operations */}
        <Route path="/operations/sync" element={<SyncCenterPage />} />
        <Route path="/hospitals/deliveries" element={<DeliveriesPage />} />
        <Route path="/hospitals/requisitions" element={<RequisitionsPage />} />
        <Route path="/hospitals/returns" element={<ReturnsPage />} />
        <Route path="/hospitals/usage" element={<UsagePage />} />
        <Route
          path="/hospitals/billing"
          element={
            <RoleGuard roles={["ADMIN"]}>
              <BillingPage />
            </RoleGuard>
          }
        />
        <Route
          path="/approvals"
          element={
            <RoleGuard roles={["ADMIN"]}>
              <ApprovalsPage />
            </RoleGuard>
          }
        />

        {/* Inventory */}
        <Route path="/inventory/stock" element={<StockOverviewPage />} />
        <Route path="/inventory/receipts" element={<ReceiptsPage />} />
        <Route path="/inventory/transfers" element={<TransfersPage />} />
        <Route path="/inventory/barcode" element={<BarcodeScannerPage />} />
        <Route path="/inventory/damaged" element={<DamagedStockPage />} />
        <Route path="/inventory/expired" element={<ExpiredStockPage />} />
        <Route path="/inventory/movements" element={<MovementsPage />} />

        {/* TallyPrime */}
        <Route
          path="/tally"
          element={
            <RoleGuard roles={["ADMIN"]}>
              <TallyDashboardPage />
            </RoleGuard>
          }
        />
        <Route
          path="/tally/pending"
          element={
            <RoleGuard roles={["ADMIN"]}>
              <TallyPendingPage />
            </RoleGuard>
          }
        />
        <Route
          path="/tally/successful"
          element={
            <RoleGuard roles={["ADMIN"]}>
              <TallySuccessfulPage />
            </RoleGuard>
          }
        />
        <Route
          path="/tally/failed"
          element={
            <RoleGuard roles={["ADMIN"]}>
              <TallyFailedPage />
            </RoleGuard>
          }
        />
        <Route
          path="/tally/history"
          element={
            <RoleGuard roles={["ADMIN"]}>
              <TallyHistoryPage />
            </RoleGuard>
          }
        />

        {/* Master Data */}
        <Route path="/hospitals" element={<HospitalsPage />} />
        <Route path="/master/delivery-personnel" element={<DeliveryPersonnelPage />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/godowns" element={<OrganisationHub />} />

        {/* Reports */}
        <Route path="/reports/stock" element={<StockReportsPage />} />
        <Route path="/reports/batches" element={<BatchesReportsPage />} />
        <Route path="/reports/deliveries" element={<DeliveriesReportsPage />} />
        <Route path="/reports/returns" element={<ReturnsReportsPage />} />
        <Route path="/reports/movements" element={<MovementsReportsPage />} />

        {/* Administration */}
        <Route
          path="/users"
          element={
            <RoleGuard roles={["ADMIN"]} permission="users:view">
              <UsersPage />
            </RoleGuard>
          }
        />
        <Route
          path="/roles"
          element={
            <RoleGuard roles={["ADMIN"]} permission="roles:view">
              <RolesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/system/audit-logs"
          element={
            <RoleGuard roles={["ADMIN"]} permission="system:view">
              <AuditLogsPage />
            </RoleGuard>
          }
        />
        <Route
          path="/system/settings"
          element={
            <RoleGuard roles={["ADMIN"]} permission="system:view">
              <SettingsPage />
            </RoleGuard>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <AppRouteList />
    </BrowserRouter>
  );
}

