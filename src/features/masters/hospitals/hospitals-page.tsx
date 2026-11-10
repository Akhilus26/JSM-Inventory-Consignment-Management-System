import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, CirclePlus, Edit2, MapPin, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { getHospitals, createHospital, updateHospital } from "@/api/masters.api";
import { getCompanies } from "@/api/organisation.api";
import type { Hospital } from "@/types";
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

const hospitalSchema = z.object({
  name: z.string().trim().min(2, "Enter hospital name."),
  city: z.string().trim().min(2, "Enter city."),
  address: z.string().trim().optional(),
  contactPerson: z.string().trim().min(2, "Enter contact person / department."),
  phone: z.string().trim().min(5, "Enter contact phone number."),
  email: z.string().trim().optional(),
  tallyLedgerReference: z.string().trim().optional(),
  companyId: z.string().min(1, "Select company."),
});

type HospitalFormValues = z.infer<typeof hospitalSchema>;

export function HospitalsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [editing, setEditing] = useState<Hospital | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("hospitals", "create");
  const canEdit = hasPermission("hospitals", "edit");

  const hospitalsQuery = useQuery({ queryKey: ["hospitals"], queryFn: () => getHospitals() });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });

  const form = useForm<HospitalFormValues>({
    resolver: zodResolver(hospitalSchema),
    defaultValues: {
      name: "",
      city: "",
      address: "",
      contactPerson: "",
      phone: "",
      email: "",
      tallyLedgerReference: "",
      companyId: "",
    },
  });

  const cities = useMemo(() => {
    const set = new Set<string>();
    (hospitalsQuery.data ?? []).forEach((h) => set.add(h.city));
    return Array.from(set);
  }, [hospitalsQuery.data]);

  const filteredHospitals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (hospitalsQuery.data ?? []).filter((h) => {
      const matchSearch =
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.contactPerson.toLowerCase().includes(q);
      const matchCity = cityFilter === "all" || h.city === cityFilter;
      const matchComp = companyFilter === "all" || h.companyId === companyFilter;
      return matchSearch && matchCity && matchComp;
    });
  }, [search, cityFilter, companyFilter, hospitalsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (values: HospitalFormValues) => {
      const comp = companiesQuery.data?.find((c) => c.id === values.companyId);
      if (editing) {
        return updateHospital(editing.id, {
          ...values,
          companyName: comp?.name ?? editing.companyName,
        });
      }
      return createHospital({
        ...values,
        companyName: comp?.name ?? "",
        active: true,
      });
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditing(null);
      setFeedback(editing ? "Hospital record updated." : "New hospital registered.");
      queryClient.invalidateQueries({ queryKey: ["hospitals"] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: "",
      city: "Thiruvananthapuram",
      address: "",
      contactPerson: "",
      phone: "",
      email: "",
      tallyLedgerReference: "",
      companyId: companiesQuery.data?.[0]?.id ?? "",
    });
    setFormOpen(true);
  };

  const openEdit = (h: Hospital) => {
    setEditing(h);
    form.reset({
      name: h.name,
      city: h.city,
      address: h.address ?? "",
      contactPerson: h.contactPerson,
      phone: h.phone,
      email: h.email ?? "",
      tallyLedgerReference: h.tallyLedgerReference ?? "",
      companyId: h.companyId,
    });
    setFormOpen(true);
  };

  if (!hasPermission("hospitals", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view hospitals.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Hospitals &amp; Institutions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Client hospitals, surgery centres, OT contacts and Tally billing ledgers
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Add Hospital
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
          <h2 className="text-base font-semibold text-foreground">Hospital Directory</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hospital or city…"
                className="pl-9 text-xs"
              />
            </div>
            <Select value={cityFilter} onValueChange={setCityFilter}>
              <SelectTrigger className="w-44 text-xs">
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                {cities.map((city) => (
                  <SelectItem key={city} value={city}>
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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

        {hospitalsQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading hospitals…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hospital Name</TableHead>
                  <TableHead>City &amp; Location</TableHead>
                  <TableHead>OT / Purchase Contact</TableHead>
                  <TableHead>Tally Ledger Ref</TableHead>
                  <TableHead>Servicing Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHospitals.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                          <Building2 className="size-4" />
                        </span>
                        <div>
                          <span className="font-semibold text-foreground">{h.name}</span>
                          {h.address && (
                            <span className="block truncate text-xs text-muted-foreground max-w-xs">
                              {h.address}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        <MapPin className="mr-1 size-3 text-muted-foreground" />
                        {h.city}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-foreground">{h.contactPerson}</span>
                      <span className="block text-xs text-muted-foreground">{h.phone}</span>
                    </TableCell>
                    <TableCell>
                      {h.tallyLedgerReference ? (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-primary">
                          <RefreshCw className="size-3 text-success" />
                          {h.tallyLedgerReference}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{h.companyName}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          h.active
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-border bg-muted text-muted-foreground"
                        }
                      >
                        {h.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(h)}
                          title="Edit Hospital"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredHospitals.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                      No hospitals found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Hospital Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Hospital" : "Add Hospital"}</DialogTitle>
            <DialogDescription>
              Capture hospital details and Tally ledger linkage.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="hosp-name">Hospital Name</Label>
              <Input
                id="hosp-name"
                placeholder="e.g. KIMSHEALTH Hospital"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="hosp-city">City</Label>
                <Input
                  id="hosp-city"
                  placeholder="e.g. Thiruvananthapuram"
                  {...form.register("city")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hosp-phone">Contact Phone</Label>
                <Input id="hosp-phone" placeholder="+91 471 3041000" {...form.register("phone")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosp-person">OT / Purchase Contact Person</Label>
              <Input
                id="hosp-person"
                placeholder="e.g. Dr. Prem / Mr. Harikumar"
                {...form.register("contactPerson")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosp-addr">Full Address (Optional)</Label>
              <Input id="hosp-addr" placeholder="Address & P.O." {...form.register("address")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosp-comp">Servicing Tally Company</Label>
              <Select
                value={form.watch("companyId")}
                onValueChange={(val) => form.setValue("companyId", val)}
              >
                <SelectTrigger id="hosp-comp">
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
              <Label htmlFor="hosp-tally">Tally Ledger Reference (Optional)</Label>
              <Input
                id="hosp-tally"
                placeholder="e.g. LEDG-HOSP-KIMS"
                {...form.register("tallyLedgerReference")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Create hospital"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
