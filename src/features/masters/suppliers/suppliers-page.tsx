import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CirclePlus,
  Edit2,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { getSuppliers, createSupplier, updateSupplier } from "@/api/masters.api";
import { getCompanies } from "@/api/organisation.api";
import type { Supplier } from "@/types";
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

const supplierSchema = z.object({
  name: z.string().trim().min(2, "Enter supplier name."),
  contactPerson: z.string().trim().min(2, "Enter contact person."),
  phone: z.string().trim().min(5, "Enter phone number."),
  email: z.string().trim().email("Enter valid email."),
  city: z.string().trim().min(2, "Enter city."),
  tallyLedgerReference: z.string().trim().optional(),
  companyId: z.string().min(1, "Select company."),
});

type SupplierFormValues = z.infer<typeof supplierSchema>;

export function SuppliersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("suppliers", "create");
  const canEdit = hasPermission("suppliers", "edit");

  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: () => getSuppliers() });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });

  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      phone: "",
      email: "",
      city: "",
      tallyLedgerReference: "",
      companyId: "",
    },
  });

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (suppliersQuery.data ?? []).filter((s) => {
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q);
      const matchComp = companyFilter === "all" || s.companyId === companyFilter;
      return matchSearch && matchComp;
    });
  }, [search, companyFilter, suppliersQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (values: SupplierFormValues) => {
      const comp = companiesQuery.data?.find((c) => c.id === values.companyId);
      if (editing) {
        return updateSupplier(editing.id, {
          ...values,
          companyName: comp?.name ?? editing.companyName,
        });
      }
      return createSupplier({
        ...values,
        companyName: comp?.name ?? "",
        active: true,
      });
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditing(null);
      setFeedback(editing ? "Supplier updated." : "New supplier added.");
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: "",
      contactPerson: "",
      phone: "",
      email: "",
      city: "",
      tallyLedgerReference: "",
      companyId: companiesQuery.data?.[0]?.id ?? "",
    });
    setFormOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditing(s);
    form.reset({
      name: s.name,
      contactPerson: s.contactPerson,
      phone: s.phone,
      email: s.email,
      city: s.city,
      tallyLedgerReference: s.tallyLedgerReference ?? "",
      companyId: s.companyId,
    });
    setFormOpen(true);
  };

  if (!hasPermission("suppliers", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view suppliers.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Suppliers &amp; Vendors</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Implant manufacturers, biomedical distributors and Tally ledger accounts
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Add Supplier
          </Button>
        )}
      </div>

      {feedback && (
        <p role="status" className="text-sm font-medium text-success">
          {feedback}
        </p>
      )}

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Vendor Directory</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor or city…"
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
          </div>
        </div>

        {suppliersQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading suppliers…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier Name</TableHead>
                  <TableHead>Contact Person</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Tally Ledger Reference</TableHead>
                  <TableHead>Mapped Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSuppliers.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                          <Truck className="size-4" />
                        </span>
                        <div>
                          <span className="font-semibold text-foreground">{s.name}</span>
                          <span className="block text-xs text-muted-foreground">{s.email}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-foreground">{s.contactPerson}</span>
                      <span className="block text-xs text-muted-foreground">{s.phone}</span>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{s.city}</TableCell>
                    <TableCell>
                      {s.tallyLedgerReference ? (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-primary">
                          <RefreshCw className="size-3 text-success" />
                          {s.tallyLedgerReference}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{s.companyName}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          s.active
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-border bg-muted text-muted-foreground"
                        }
                      >
                        {s.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(s)}
                          title="Edit Supplier"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredSuppliers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No suppliers found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Supplier Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Supplier" : "Add Supplier"}</DialogTitle>
            <DialogDescription>
              Record supplier information and Tally ledger link.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="sup-name">Supplier / Manufacturer Name</Label>
              <Input
                id="sup-name"
                placeholder="e.g. Stryker India Pvt Ltd"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="sup-person">Contact Person</Label>
              <Input
                id="sup-person"
                placeholder="e.g. Rajeev Menon"
                {...form.register("contactPerson")}
              />
              {form.formState.errors.contactPerson && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.contactPerson.message}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sup-phone">Phone</Label>
                <Input id="sup-phone" placeholder="+91 98470 12345" {...form.register("phone")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sup-city">City</Label>
                <Input id="sup-city" placeholder="e.g. Gurugram" {...form.register("city")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sup-email">Email Address</Label>
              <Input
                id="sup-email"
                type="email"
                placeholder="orders@stryker-india.com"
                {...form.register("email")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sup-comp">Accounting Company</Label>
              <Select
                value={form.watch("companyId")}
                onValueChange={(val) => form.setValue("companyId", val)}
              >
                <SelectTrigger id="sup-comp">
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
              <Label htmlFor="sup-tally">Tally Ledger Reference (Optional)</Label>
              <Input
                id="sup-tally"
                placeholder="e.g. LEDG-STRYKER-01"
                {...form.register("tallyLedgerReference")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Create supplier"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
