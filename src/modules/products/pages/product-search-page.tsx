import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FilePlus2, PackageSearch, Plus, ScanBarcode, Search } from "lucide-react";
import { toast } from "sonner";
import { searchProductsWithBatches } from "@/api/dcms.api";
import { getProductCategories } from "@/api/masters.api";
import { useDCWorkflowStore } from "@/shared/store/dc-workflow-store";
import type { ProductSearchItem } from "@/shared/types/dcms";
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

export function ProductSearchPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [includeExpired, setIncludeExpired] = useState(false);

  const addOrIncrementItem = useDCWorkflowStore((s) => s.addOrIncrementItem);
  const draftCount = useDCWorkflowStore((s) => s.items.length);

  const categoriesQuery = useQuery({
    queryKey: ["product-categories"],
    queryFn: getProductCategories,
  });

  const productsQuery = useQuery({
    queryKey: ["products-batches-search", search, category, includeExpired],
    queryFn: ({ signal }) =>
      searchProductsWithBatches({ search, category, includeExpired }, signal),
  });

  const handleAddToDC = (item: ProductSearchItem) => {
    if (item.status === "expired") {
      toast.error(`Batch ${item.batchNumber} is expired and cannot be added to a Delivery Challan.`);
      return;
    }
    const res = addOrIncrementItem({
      productId: item.productId,
      productCode: item.code,
      productName: item.name,
      category: item.category,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate,
      quantity: 1,
      unit: item.unit,
      availableQuantity: item.availableQuantity,
      barcodeScanned: false,
    });
    toast.success(
      res.action === "incremented"
        ? `Updated ${item.name} quantity in Draft DC to ${res.item.quantity}`
        : `Added ${item.name} (${item.batchNumber}) to Draft DC`,
    );
  };

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Products</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Product &amp; Batch Search
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search surgical implants and consumables by SKU, product name, or batch number.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11 gap-2">
            <Link to="/products/scanner">
              <ScanBarcode className="size-4" /> Barcode Scanner
            </Link>
          </Button>
          <Button asChild className="h-11 gap-2">
            <Link to="/challans/create">
              <FilePlus2 className="size-4" /> Draft DC ({draftCount})
            </Link>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="soft-shadow">
        <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name, SKU code (e.g. HIP-STM-04), or batch #…"
              className="h-11 pl-9"
            />
          </div>

          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {(categoriesQuery.data ?? []).map((c) => (
                <SelectItem key={c.id} value={c.label}>
                  {c.label}
                </SelectItem>
              ))}
              <SelectItem value="Joint Replacement">Joint Replacement</SelectItem>
              <SelectItem value="Trauma Implants">Trauma Implants</SelectItem>
              <SelectItem value="Biomaterials">Biomaterials</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Tablet-friendly Product Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(productsQuery.data ?? []).map((item) => (
          <Card key={item.batchId} className="soft-shadow flex flex-col justify-between">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-primary">{item.code}</p>
                  <h2 className="mt-0.5 text-base font-bold text-foreground">{item.name}</h2>
                  <p className="text-xs text-muted-foreground">{item.category}</p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    item.status === "expired"
                      ? "border-destructive/40 bg-destructive/10 text-destructive"
                      : item.status === "near-expiry"
                        ? "border-warning/40 bg-warning/10 text-warning"
                        : "border-success/40 bg-success/10 text-success"
                  }
                >
                  {item.status}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-muted/30 p-3 text-xs">
                <div>
                  <span className="text-muted-foreground">Batch</span>
                  <p className="font-mono font-semibold text-foreground">{item.batchNumber}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Expiry</span>
                  <p className="font-mono font-semibold text-foreground">{item.expiryDate}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Available</span>
                  <p className="font-bold text-primary">
                    {item.availableQuantity} {item.unit}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Location</span>
                  <p className="truncate font-medium text-foreground">{item.godownName}</p>
                </div>
              </div>

              <Button
                type="button"
                className="h-11 w-full gap-2"
                disabled={item.status === "expired"}
                onClick={() => handleAddToDC(item)}
              >
                <Plus className="size-4" /> Add to Draft DC
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {!productsQuery.isPending && (productsQuery.data ?? []).length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center">
          <PackageSearch className="size-10 text-muted-foreground/50" />
          <p className="mt-3 font-semibold text-foreground">No Matching Batches Found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search or toggle expired items visibility.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => setIncludeExpired((v) => !v)}
          >
            {includeExpired ? "Hide Expired Batches" : "Include Expired Batches"}
          </Button>
        </div>
      )}
    </div>
  );
}
