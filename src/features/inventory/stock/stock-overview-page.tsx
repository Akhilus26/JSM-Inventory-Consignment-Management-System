import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Boxes,
  Calendar,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
  ArrowLeftRight,
  ClipboardList,
} from "lucide-react";
import { getStockOverview } from "@/api/inventory.api";
import { getCompanies, getStockLocations } from "@/api/organisation.api";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function StockOverviewPage() {
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryTab, setCategoryTab] = useState<"all" | "godowns" | "consignment" | "damaged">("all");

  const stockQuery = useQuery({ queryKey: ["stock-overview"], queryFn: () => getStockOverview() });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });

  const locationTypeMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of locationsQuery.data ?? []) {
      map.set(loc.id, loc.type);
    }
    return map;
  }, [locationsQuery.data]);

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (stockQuery.data ?? []).filter((item) => {
      const matchSearch =
        !q ||
        item.productName.toLowerCase().includes(q) ||
        item.productCode.toLowerCase().includes(q) ||
        item.batchNumber.toLowerCase().includes(q) ||
        item.godown.toLowerCase().includes(q);
      const matchComp = companyFilter === "all" || item.companyId === companyFilter;
      const matchLoc = locationFilter === "all" || item.locationId === locationFilter;
      const matchStatus = statusFilter === "all" || item.status === statusFilter;

      const isConsignment =
        locationTypeMap.get(item.locationId) === "hospital-consignment" ||
        item.godown.toLowerCase().includes("consignment");

      let matchCategory = true;
      if (categoryTab === "godowns") {
        matchCategory = !isConsignment;
      } else if (categoryTab === "consignment") {
        matchCategory = isConsignment;
      } else if (categoryTab === "damaged") {
        matchCategory = item.status === "damaged" || item.status === "expired";
      }

      return matchSearch && matchComp && matchLoc && matchStatus && matchCategory;
    });
  }, [search, companyFilter, locationFilter, statusFilter, categoryTab, locationTypeMap, stockQuery.data]);

  const totalUnits = useMemo(
    () => (stockQuery.data ?? []).reduce((acc, curr) => acc + curr.quantity, 0),
    [stockQuery.data],
  );

  const consignmentUnits = useMemo(
    () =>
      (stockQuery.data ?? [])
        .filter((i) => i.godown.toLowerCase().includes("consignment"))
        .reduce((acc, curr) => acc + curr.quantity, 0),
    [stockQuery.data],
  );

  if (!hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view inventory stock.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Inventory Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Live Stock Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Current stock holdings by product, batch, godown and company context
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link to="/inventory/transfers">
              <ArrowLeftRight className="size-4" /> Stock Transfer
            </Link>
          </Button>
          <Button asChild>
            <Link to="/inventory/receipts">
              <ClipboardList className="size-4" /> New GRN Receipt
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Units In Stock</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{totalUnits}</p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Hospital Consignment Shelves</p>
            <p className="mt-1 text-2xl font-bold text-primary">{consignmentUnits} units</p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Central Godowns</p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              {totalUnits - consignmentUnits} units
            </p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Near Expiry / Expired</p>
            <p className="mt-1 text-2xl font-bold text-destructive">
              {
                (stockQuery.data ?? []).filter(
                  (i) => i.status === "expired" || i.status === "near-expiry",
                ).length
              }{" "}
              lots
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Directory Table */}
      <div className="space-y-4">
        {/* Category Scope Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={categoryTab === "all" ? "default" : "outline"}
            className="h-8 text-xs"
            onClick={() => setCategoryTab("all")}
          >
            All Stock ({stockQuery.data?.length ?? 0})
          </Button>
          <Button
            size="sm"
            variant={categoryTab === "godowns" ? "default" : "outline"}
            className="h-8 text-xs"
            onClick={() => setCategoryTab("godowns")}
          >
            Company Godowns
          </Button>
          <Button
            size="sm"
            variant={categoryTab === "consignment" ? "default" : "outline"}
            className="h-8 text-xs"
            onClick={() => setCategoryTab("consignment")}
          >
            Hospital Consignment Shelves
          </Button>
          <Button
            size="sm"
            variant={categoryTab === "damaged" ? "default" : "outline"}
            className="h-8 text-xs"
            onClick={() => setCategoryTab("damaged")}
          >
            Damaged / Quarantined / Expired
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Stock Matrix</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product, code, batch…"
                className="pl-9 text-xs"
              />
            </div>
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger className="w-40 text-xs">
                <SelectValue placeholder="Company" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Companies</SelectItem>
                {(companiesQuery.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-52 text-xs">
                <SelectValue placeholder="Godown / Shelf" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {(locationsQuery.data ?? []).map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="near-expiry">Near Expiry</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="reserved">Reserved</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {stockQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading stock levels…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Batch Number</TableHead>
                  <TableHead>Location / Godown</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStock.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                          <Boxes className="size-4" />
                        </span>
                        <div>
                          <span className="font-semibold text-foreground">{item.productName}</span>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {item.productCode}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-foreground">
                        <Layers className="size-3 text-muted-foreground" />
                        {item.batchNumber}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-medium text-foreground">{item.godown}</span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.companyName}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-base text-foreground">
                      {item.quantity}{" "}
                      <span className="text-xs font-normal text-muted-foreground">{item.unit}</span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                        <Calendar className="size-3" />
                        {item.expiryDate}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          item.status === "available"
                            ? "border-success/30 bg-success/10 text-success"
                            : item.status === "near-expiry"
                              ? "border-warning/30 bg-warning/10 text-warning"
                              : item.status === "expired"
                                ? "border-destructive/30 bg-destructive/10 text-destructive"
                                : "border-primary/30 bg-primary/10 text-primary"
                        }
                      >
                        {item.status === "available"
                          ? "Available"
                          : item.status === "near-expiry"
                            ? "Near Expiry"
                            : item.status === "expired"
                              ? "Expired"
                              : "Reserved / Shelf"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredStock.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No stock matches your search criteria.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
