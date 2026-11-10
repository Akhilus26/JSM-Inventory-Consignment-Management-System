import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CirclePlus, Edit2, Package, Search, ShieldAlert, Tag, RefreshCw } from "lucide-react";
import { getProducts, createProduct, updateProduct } from "@/api/masters.api";
import { getCompanies } from "@/api/organisation.api";
import type { Product } from "@/types";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const productSchema = z.object({
  code: z.string().trim().min(2, "Enter a unique product code."),
  name: z.string().trim().min(2, "Enter product name."),
  category: z.string().trim().min(2, "Enter or select category."),
  companyId: z.string().min(1, "Select company."),
  unit: z.string().trim().min(1, "Select unit."),
  tallyReference: z.string().trim().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("products", "create");
  const canEdit = hasPermission("products", "edit");

  const productsQuery = useQuery({
    queryKey: ["products"],
    queryFn: () => getProducts(),
  });
  const companiesQuery = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      code: "",
      name: "",
      category: "",
      companyId: "",
      unit: "PCS",
      tallyReference: "",
    },
  });

  const categories = useMemo(() => {
    const set = new Set<string>();
    (productsQuery.data ?? []).forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [productsQuery.data]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (productsQuery.data ?? []).filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchComp = companyFilter === "all" || p.companyId === companyFilter;
      const matchCat = categoryFilter === "all" || p.category === categoryFilter;
      return matchSearch && matchComp && matchCat;
    });
  }, [search, companyFilter, categoryFilter, productsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const comp = companiesQuery.data?.find((c) => c.id === values.companyId);
      if (editing) {
        return updateProduct(editing.id, {
          ...values,
          company: comp?.name ?? editing.company,
        });
      }
      return createProduct({
        ...values,
        company: comp?.name ?? "",
        active: true,
      });
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditing(null);
      setFeedback(editing ? "Product updated." : "Product added to catalogue.");
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset({
      code: "",
      name: "",
      category: categories[0] ?? "",
      companyId: companiesQuery.data?.[0]?.id ?? "",
      unit: "PCS",
      tallyReference: "",
    });
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    form.reset({
      code: p.code,
      name: p.name,
      category: p.category,
      companyId: p.companyId,
      unit: p.unit,
      tallyReference: p.tallyReference ?? "",
    });
    setFormOpen(true);
  };

  if (!hasPermission("products", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view products.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Master Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Product Catalogue</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Surgical implants, instruments, trauma components and biomaterials
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Add Product
          </Button>
        )}
      </div>

      {feedback && (
        <p role="status" className="text-sm font-medium text-success">
          {feedback}
        </p>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Products</p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              {productsQuery.data?.length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Active Categories</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{categories.length}</p>
          </CardContent>
        </Card>
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Tally Synchronised</p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              {productsQuery.data?.filter((p) => p.tallyReference).length ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Catalogue Items</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search code or description…"
                className="pl-9 text-xs"
              />
            </div>
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger className="w-44 text-xs">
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
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-44 text-xs">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {productsQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading products…</p>
        ) : productsQuery.error ? (
          <p className="py-10 text-center text-sm text-destructive">Failed to load products.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product Details</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Tally Ledger Ref</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                          <Package className="size-4" />
                        </span>
                        <div>
                          <span className="block font-semibold text-foreground">
                            {product.name}
                          </span>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {product.code}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {product.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-foreground">{product.company}</TableCell>
                    <TableCell className="font-mono text-xs">{product.unit}</TableCell>
                    <TableCell>
                      {product.tallyReference ? (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-primary">
                          <RefreshCw className="size-3 text-success" />
                          {product.tallyReference}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Not linked</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          product.active
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-border bg-muted text-muted-foreground"
                        }
                      >
                        {product.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(product)}
                          title="Edit Product"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredProducts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No products match your search or filter.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Product Form Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Product" : "Add Product"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update surgical product attributes and company mapping."
                : "Register a surgical implant or consumable product."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="prod-code">Product Code</Label>
              <Input id="prod-code" placeholder="e.g. HIP-STM-04" {...form.register("code")} />
              {form.formState.errors.code && (
                <p className="text-xs text-destructive">{form.formState.errors.code.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="prod-name">Product Name &amp; Specification</Label>
              <Input
                id="prod-name"
                placeholder="e.g. Hip Prosthesis Stem (Size 4)"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="prod-cat">Category</Label>
                <Input
                  id="prod-cat"
                  placeholder="e.g. Trauma Implants"
                  {...form.register("category")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-unit">Unit of Measure</Label>
                <Select
                  value={form.watch("unit")}
                  onValueChange={(val) => form.setValue("unit", val)}
                >
                  <SelectTrigger id="prod-unit">
                    <SelectValue placeholder="Select Unit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PCS">PCS (Pieces)</SelectItem>
                    <SelectItem value="SET">SET (Sets)</SelectItem>
                    <SelectItem value="BOX">BOX (Boxes)</SelectItem>
                    <SelectItem value="AMP">AMP (Ampoules)</SelectItem>
                    <SelectItem value="KIT">KIT (Kits)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prod-comp">Accounting Company</Label>
              <Select
                value={form.watch("companyId")}
                onValueChange={(val) => form.setValue("companyId", val)}
              >
                <SelectTrigger id="prod-comp">
                  <SelectValue placeholder="Select Company" />
                </SelectTrigger>
                <SelectContent>
                  {(companiesQuery.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prod-tally">Tally Item Reference (Optional)</Label>
              <Input
                id="prod-tally"
                placeholder="e.g. TLY-ITM-8821"
                {...form.register("tallyReference")}
              />
              <p className="text-xs text-muted-foreground">
                Item ledger synchronised from TallyPrime company stock master.
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Create product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
