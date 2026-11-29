import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FileCheck2,
  FilePlus2,
  ScanBarcode,
  Truck,
  Warehouse,
} from "lucide-react";
import { getDCDashboardSummary } from "@/api/dcms.api";
import { getStockOverview } from "@/api/inventory.api";
import { getStockLocations } from "@/api/organisation.api";
import { getAppRole, hasPermission, useAuthSession } from "@/infrastructure/auth/auth-store";
import type { DCStatus } from "@/shared/types/dcms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const dcStatusMeta: Record<DCStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "border-border bg-muted text-muted-foreground" },
  processing: { label: "Processing", className: "border-warning/40 bg-warning/10 text-warning" },
  generated: { label: "Generated", className: "border-primary/40 bg-primary/10 text-primary" },
  delivered: { label: "Delivered", className: "border-brand-cyan/40 bg-brand-cyan/10 text-primary" },
  completed: { label: "Completed", className: "border-success/40 bg-success/10 text-success" },
  failed: { label: "Failed", className: "border-destructive/40 bg-destructive/10 text-destructive" },
  cancelled: { label: "Cancelled", className: "border-border bg-muted text-muted-foreground" },
};

export function DashboardPage() {
  const session = useAuthSession();
  const appRole = getAppRole(session?.user ?? null);

  const summaryQuery = useQuery({
    queryKey: ["dc-dashboard-summary"],
    queryFn: ({ signal }) => getDCDashboardSummary(signal),
  });
  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });
  const stockQuery = useQuery({
    queryKey: ["stock-overview"],
    queryFn: () => getStockOverview(),
  });

  const activeGodowns = useMemo(() => {
    const locs = (locationsQuery.data ?? []).filter(
      (loc) => loc.active && (loc.type === "central-warehouse" || loc.type === "branch-godown"),
    );
    const stock = stockQuery.data ?? [];
    return locs.map((loc) => {
      const units = stock
        .filter((s) => s.locationId === loc.id || s.godown.toLowerCase() === loc.name.toLowerCase())
        .reduce((sum, item) => sum + item.quantity, 0);
      return {
        id: loc.id,
        code: loc.code,
        name: loc.name,
        branch: loc.branchName ?? loc.address ?? "Stock Location",
        units,
      };
    });
  }, [locationsQuery.data, stockQuery.data]);

  const canCreateDC =
    hasPermission("hospital-transactions", "create") &&
    (appRole === "ADMIN" || appRole === "OPERATOR");

  if (summaryQuery.isPending || !summaryQuery.data) {
    return (
      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const data = summaryQuery.data;
  const todayFormatted = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header + Prominent Create Delivery Challan CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Delivery Challan Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {todayFormatted} · JSM Surgical Consignment Operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild variant="outline" className="h-11 gap-2">
            <Link to="/products/scanner">
              <ScanBarcode className="size-4" /> Scan Barcode
            </Link>
          </Button>
          {canCreateDC && (
            <Button asChild className="h-12 gap-2 px-6 text-base font-semibold shadow-sm">
              <Link to="/challans/create">
                <FilePlus2 className="size-5" /> Create Delivery Challan
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* 4 Core DCMS KPI Cards */}
      <section aria-label="DC Summary">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="soft-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Today&apos;s DCs
                </p>
                <Truck className="size-4 text-primary" aria-hidden />
              </div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
                {data.todaysDcCount}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Scheduled or issued today</p>
            </CardContent>
          </Card>

          <Link to="/challans/drafts" className="block">
            <Card className="soft-shadow h-full transition-colors hover:border-primary/40">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Pending DCs
                  </p>
                  <Clock className="size-4 text-warning" aria-hidden />
                </div>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
                  {data.pendingDcCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Drafts &amp; processing</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/challans/generated" className="block">
            <Card className="soft-shadow h-full transition-colors hover:border-primary/40">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Generated DCs
                  </p>
                  <FileCheck2 className="size-4 text-success" aria-hidden />
                </div>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
                  {data.generatedDcCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Issued with official DC #</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/challans/failed" className="block">
            <Card className="soft-shadow h-full transition-colors hover:border-destructive/40">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Failed Requests
                  </p>
                  <AlertTriangle className="size-4 text-destructive" aria-hidden />
                </div>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-destructive">
                  {data.failedRequestCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Requires verification</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </section>

      {/* Recent Delivery Challans */}
      <Card className="soft-shadow">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">Recent Delivery Challans</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Live status across hospital dispatches and TallyPrime staging
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-primary">
            <Link to="/challans">
              View all <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>DC Number</TableHead>
                <TableHead className="min-w-48">Hospital</TableHead>
                <TableHead>Delivery Person</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.recentChallans.map((dc) => {
                const statusBadge = dcStatusMeta[dc.status];
                return (
                  <TableRow key={dc.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {dc.dcNumber ?? (
                        <span className="text-muted-foreground italic">{dc.requestId} (Draft)</span>
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">{dc.hospitalName}</TableCell>
                    <TableCell className="text-muted-foreground">{dc.deliveryPersonName}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {dc.dcDate}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {dc.productCount} ({dc.totalQuantity} qty)
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusBadge.className}>
                        {statusBadge.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm" className="h-9">
                        <Link to={`/challans/${dc.id}`}>Open</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Active Godowns Snapshot */}
      <Card className="soft-shadow">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Warehouse className="size-4 text-primary" /> Active Godown Operations
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Available surgical implant stock by active warehouse location
            </p>
          </div>
          <Badge variant="outline" className="border-primary/30 bg-primary/5 text-xs text-primary">
            {activeGodowns.length} Active Godowns
          </Badge>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {activeGodowns.map((godown) => (
              <div key={godown.id} className="rounded-xl border border-border bg-card p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-primary">{godown.code}</span>
                  <Badge variant="outline" className="border-success/30 text-[10px] text-success">
                    Active
                  </Badge>
                </div>
                <p className="mt-1 text-sm font-semibold text-foreground">{godown.name}</p>
                <p className="truncate text-xs text-muted-foreground">{godown.branch}</p>
                <p className="mt-2 text-xl font-extrabold text-foreground">
                  {godown.units.toLocaleString("en-IN")}{" "}
                  <span className="text-xs font-normal text-muted-foreground">units</span>
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
