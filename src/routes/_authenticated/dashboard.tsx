import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  ArrowRight,
  PackagePlus,
  PackageX,
  Truck,
  Undo2,
  Warehouse,
  Wrench,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
import { getDashboard } from "@/api/dashboard.api";
import { hasPermission } from "@/lib/auth-store";
import type { StockMovement } from "@/types";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · JSM Inventory" },
      {
        name: "description",
        content:
          "Live stock, hospital deliveries, returns and Tally synchronisation overview for the JSM team.",
      },
      { property: "og:title", content: "Dashboard · JSM Inventory" },
      {
        property: "og:description",
        content: "Live stock, deliveries and Tally sync overview for the JSM team.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

/** Which permission unlocks each summary card, keyed by the card id. */
const summaryPermissions: Record<string, string> = {
  products: "products",
  stock: "inventory",
  consignment: "inventory",
  "transfer-approvals": "approvals",
  "near-expiry": "inventory",
  quarantined: "inventory",
  deliveries: "hospital-transactions",
  returns: "hospital-transactions",
  tally: "tally",
};

const movementTypeMeta: Record<StockMovement["type"], { label: string; className: string }> = {
  receipt: { label: "Receipt", className: "bg-success/10 text-success border-success/30" },
  transfer: { label: "Transfer", className: "bg-accent text-accent-foreground border-border" },
  delivery: { label: "Delivery", className: "bg-primary/10 text-primary border-primary/30" },
  return: { label: "Return", className: "bg-warning/10 text-warning border-warning/30" },
  adjustment: { label: "Adjustment", className: "bg-muted text-muted-foreground border-border" },
};

const deliveryStatusMeta: Record<string, string> = {
  pending: "bg-warning/10 text-warning border-warning/30",
  "in-transit": "bg-primary/10 text-primary border-primary/30",
  delivered: "bg-success/10 text-success border-success/30",
  confirmed: "bg-success/10 text-success border-success/30",
};

function DashboardPage() {
  const { data, isPending } = useQuery({ queryKey: ["dashboard"], queryFn: getDashboard });

  const visibleSummary =
    data?.summary.filter((card) => {
      const module = summaryPermissions[card.id];
      return !module || hasPermission(module, "view");
    }) ?? [];

  const canSeeActions =
    hasPermission("hospital-transactions", "view") || hasPermission("tally", "view");

  if (isPending || !data) {
    return (
      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl xl:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">{today}</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/inventory/stock">
            Go to Stock Overview <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>

      {/* Summary cards */}
      <section aria-label="Summary">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {visibleSummary.map((card) => (
            <Card key={card.id} className="soft-shadow">
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{card.hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Trend + actions */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2 soft-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Stock movement — last 14 days</CardTitle>
            <p className="text-xs text-muted-foreground">Units received (in) vs dispatched (out)</p>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-brand-cyan)" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="var(--color-brand-cyan)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="in"
                  name="In"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  fill="url(#fillIn)"
                />
                <Area
                  type="monotone"
                  dataKey="out"
                  name="Out"
                  stroke="var(--color-brand-cyan)"
                  strokeWidth={2}
                  fill="url(#fillOut)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {canSeeActions ? (
          <Card className="soft-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Needs attention</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-2">
              {data.actions.map((action) => (
                <div
                  key={action.id}
                  className="flex items-start gap-3 rounded-xl border border-border bg-background/60 px-4 py-3"
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-bold text-primary">
                    {action.count}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{action.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{action.detail}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Kerala Godowns Operational Status */}
      <Card className="soft-shadow">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Warehouse className="size-4 text-primary" /> Active Kerala Godown Operations
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live capacity and physical implant inventory distribution across Kerala rollout locations
            </p>
          </div>
          <Badge variant="outline" className="border-primary/30 bg-primary/5 text-primary text-xs">
            Kerala Rollout Active
          </Badge>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border p-3.5 bg-card">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-primary">WH-TVM-01</span>
                <Badge variant="outline" className="text-[10px] border-success/30 text-success">Active</Badge>
              </div>
              <p className="mt-1 font-semibold text-foreground text-sm">Trivandrum Central</p>
              <p className="text-xs text-muted-foreground">Primary logistics &amp; implant depot</p>
              <p className="mt-2 text-xl font-extrabold text-foreground">1,840 <span className="text-xs font-normal text-muted-foreground">units</span></p>
            </div>

            <div className="rounded-xl border border-border p-3.5 bg-card">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-primary">WH-TVM-02</span>
                <Badge variant="outline" className="text-[10px] border-success/30 text-success">Active</Badge>
              </div>
              <p className="mt-1 font-semibold text-foreground text-sm">Trivandrum Surgical Transit</p>
              <p className="text-xs text-muted-foreground">Rapid intraoperative dispatch hub</p>
              <p className="mt-2 text-xl font-extrabold text-foreground">420 <span className="text-xs font-normal text-muted-foreground">units</span></p>
            </div>

            <div className="rounded-xl border border-border p-3.5 bg-card">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-primary">WH-EKM-01</span>
                <Badge variant="outline" className="text-[10px] border-success/30 text-success">Active</Badge>
              </div>
              <p className="mt-1 font-semibold text-foreground text-sm">Ernakulam Hub Godown</p>
              <p className="text-xs text-muted-foreground">Central Kerala hospitals &amp; AIMS</p>
              <p className="mt-2 text-xl font-extrabold text-foreground">890 <span className="text-xs font-normal text-muted-foreground">units</span></p>
            </div>

            <div className="rounded-xl border border-border p-3.5 bg-card">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-primary">WH-CLT-01</span>
                <Badge variant="outline" className="text-[10px] border-success/30 text-success">Active</Badge>
              </div>
              <p className="mt-1 font-semibold text-foreground text-sm">Calicut Depot Godown</p>
              <p className="text-xs text-muted-foreground">North Kerala hospitals &amp; BMH</p>
              <p className="mt-2 text-xl font-extrabold text-foreground">422 <span className="text-xs font-normal text-muted-foreground">units</span></p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent movements */}
      <Card className="soft-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent stock movements</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date &amp; time</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="min-w-48">Product</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="min-w-44">From → To</TableHead>
                <TableHead>User</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.movements.map((m) => {
                const meta = movementTypeMeta[m.type];
                return (
                  <TableRow key={m.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {m.dateTime}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={meta.className}>
                        {meta.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{m.reference}</TableCell>
                    <TableCell className="font-medium text-foreground">{m.productName}</TableCell>
                    <TableCell className="text-right font-semibold">{m.quantity}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {m.from} → {m.to}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{m.user}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Deliveries + activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="soft-shadow">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Recent deliveries</CardTitle>
            <Button asChild variant="ghost" size="sm" className="text-primary">
              <Link to="/hospitals/deliveries">
                View all <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-0">
            {data.deliveries.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <Truck className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {d.hospitalName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {d.challanNumber} · {d.itemCount} items · {d.date}
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className={deliveryStatusMeta[d.status]}>
                  {d.status === "in-transit"
                    ? "In transit"
                    : d.status.charAt(0).toUpperCase() + d.status.slice(1)}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="soft-shadow">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ol className="relative space-y-4 border-l border-border pl-5">
              {data.activities.map((a) => (
                <li key={a.id} className="relative">
                  <span
                    aria-hidden
                    className="absolute -left-[26px] top-1 flex size-4 items-center justify-center rounded-full border-2 border-border bg-card"
                  />
                  <p className="text-sm text-foreground">
                    <span className="font-semibold">{a.user}</span> — {a.action}
                  </p>
                  <p className="text-xs text-muted-foreground">Today, {a.time}</p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
