import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Building2,
  CirclePlus,
  Edit2,
  GitFork,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Warehouse,
} from "lucide-react";
import {
  getCompanies,
  getBranches,
  getStockLocations,
  createCompany,
  updateCompany,
  createBranch,
  updateBranch,
  createStockLocation,
  updateStockLocation,
} from "@/api/organisation.api";
import type { Company, Branch, StockLocation } from "@/types";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const companySchema = z.object({
  code: z.string().trim().min(2, "Enter a company code (e.g. JSM)."),
  name: z.string().trim().min(2, "Enter company name."),
  tallyCompanyName: z.string().trim().min(2, "Enter exact Tally company name."),
  gstin: z.string().trim().optional(),
  address: z.string().trim().optional(),
});

const branchSchema = z.object({
  code: z.string().trim().min(2, "Enter branch code."),
  name: z.string().trim().min(2, "Enter branch name."),
  city: z.string().trim().min(2, "Enter city."),
  companyId: z.string().min(1, "Select associated Tally company."),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
});

const locationSchema = z.object({
  code: z.string().trim().min(2, "Enter godown code."),
  name: z.string().trim().min(2, "Enter godown/shelf name."),
  companyId: z.string().min(1, "Select company."),
  branchId: z.string().min(1, "Select branch office."),
  type: z.enum(["central-warehouse", "branch-godown", "hospital-consignment"]),
  address: z.string().trim().optional(),
  contactPerson: z.string().trim().optional(),
});

export function OrganisationHub() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("locations");
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modal dialog states
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<StockLocation | null>(null);

  const canCreate = hasPermission("godowns", "create") || hasPermission("organisation", "create");
  const canEdit = hasPermission("godowns", "edit") || hasPermission("organisation", "edit");

  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const branchesQuery = useQuery({ queryKey: ["branches"], queryFn: getBranches });
  const locationsQuery = useQuery({ queryKey: ["stock-locations"], queryFn: getStockLocations });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["companies"] });
    queryClient.invalidateQueries({ queryKey: ["branches"] });
    queryClient.invalidateQueries({ queryKey: ["stock-locations"] });
  };

  // Company Form
  const companyForm = useForm<z.infer<typeof companySchema>>({
    resolver: zodResolver(companySchema),
    defaultValues: { code: "", name: "", tallyCompanyName: "", gstin: "", address: "" },
  });

  // Branch Form
  const branchForm = useForm<z.infer<typeof branchSchema>>({
    resolver: zodResolver(branchSchema),
    defaultValues: { code: "", name: "", city: "", companyId: "", phone: "", email: "" },
  });

  // Location Form
  const locationForm = useForm<z.infer<typeof locationSchema>>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      code: "",
      name: "",
      companyId: "",
      branchId: "",
      type: "central-warehouse",
      address: "",
      contactPerson: "",
    },
  });

  // Mutations
  const companyMutation = useMutation({
    mutationFn: async (values: z.infer<typeof companySchema>) => {
      if (editingCompany) {
        return updateCompany(editingCompany.id, values);
      }
      return createCompany({ ...values, active: true });
    },
    onSuccess: () => {
      setCompanyModalOpen(false);
      setEditingCompany(null);
      setFeedback(editingCompany ? "Tally company updated." : "Tally company added.");
      refreshAll();
    },
  });

  const branchMutation = useMutation({
    mutationFn: async (values: z.infer<typeof branchSchema>) => {
      if (editingBranch) {
        return updateBranch(editingBranch.id, values);
      }
      return createBranch({ ...values, active: true });
    },
    onSuccess: () => {
      setBranchModalOpen(false);
      setEditingBranch(null);
      setFeedback(editingBranch ? "Branch office updated." : "Branch office added.");
      refreshAll();
    },
  });

  const locationMutation = useMutation({
    mutationFn: async (values: z.infer<typeof locationSchema>) => {
      if (editingLocation) {
        return updateStockLocation(editingLocation.id, values);
      }
      return createStockLocation({ ...values, active: true });
    },
    onSuccess: () => {
      setLocationModalOpen(false);
      setEditingLocation(null);
      setFeedback(editingLocation ? "Stock location updated." : "Stock location added.");
      refreshAll();
    },
  });

  const openEditCompany = (c: Company) => {
    setEditingCompany(c);
    companyForm.reset({
      code: c.code,
      name: c.name,
      tallyCompanyName: c.tallyCompanyName,
      gstin: c.gstin ?? "",
      address: c.address ?? "",
    });
    setCompanyModalOpen(true);
  };

  const openEditBranch = (b: Branch) => {
    setEditingBranch(b);
    branchForm.reset({
      code: b.code,
      name: b.name,
      city: b.city,
      companyId: b.companyId,
      phone: b.phone ?? "",
      email: b.email ?? "",
    });
    setBranchModalOpen(true);
  };

  const openEditLocation = (l: StockLocation) => {
    setEditingLocation(l);
    locationForm.reset({
      code: l.code,
      name: l.name,
      companyId: l.companyId,
      branchId: l.branchId,
      type: l.type,
      address: l.address ?? "",
      contactPerson: l.contactPerson ?? "",
    });
    setLocationModalOpen(true);
  };

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Master Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Godowns &amp; Organisation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage TallyPrime companies, business offices, godowns and consignment locations
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canCreate && (
            <>
              {activeTab === "locations" && (
                <Button
                  onClick={() => {
                    setEditingLocation(null);
                    locationForm.reset({
                      code: "",
                      name: "",
                      companyId: companiesQuery.data?.[0]?.id ?? "",
                      branchId: branchesQuery.data?.[0]?.id ?? "",
                      type: "central-warehouse",
                      address: "",
                      contactPerson: "",
                    });
                    setLocationModalOpen(true);
                  }}
                >
                  <CirclePlus className="size-4" aria-hidden /> Add Godown / Location
                </Button>
              )}
              {activeTab === "companies" && (
                <Button
                  onClick={() => {
                    setEditingCompany(null);
                    companyForm.reset({
                      code: "",
                      name: "",
                      tallyCompanyName: "",
                      gstin: "",
                      address: "",
                    });
                    setCompanyModalOpen(true);
                  }}
                >
                  <CirclePlus className="size-4" aria-hidden /> Add Tally Company
                </Button>
              )}
              {activeTab === "branches" && (
                <Button
                  onClick={() => {
                    setEditingBranch(null);
                    branchForm.reset({
                      code: "",
                      name: "",
                      city: "",
                      companyId: companiesQuery.data?.[0]?.id ?? "",
                      phone: "",
                      email: "",
                    });
                    setBranchModalOpen(true);
                  }}
                >
                  <CirclePlus className="size-4" aria-hidden /> Add Branch Office
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {feedback && (
        <p role="status" className="text-sm font-medium text-success">
          {feedback}
        </p>
      )}

      {/* Kerala Rollout Scope Banner */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
        <div className="flex items-start gap-3">
          <Warehouse className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="space-y-1">
            <p className="font-semibold text-primary">Initial Rollout Scope — Kerala Operations Only</p>
            <p className="text-xs text-muted-foreground">
              Physical inventory operations are active across 4 Kerala godowns: Trivandrum (Central Godown &amp; Surgical Transit Godown), Ernakulam Hub Godown, and Calicut Depot Godown. Bangalore and Hyderabad are excluded from initial rollout.
            </p>
            <p className="text-xs text-muted-foreground/80">
              Company-to-godown relationships are configurable below — companies, branches, and physical godowns are decoupled to support shared or dedicated consignment allocations.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="soft-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">TallyPrime Companies</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {companiesQuery.data?.length ?? 0}
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Building2 className="size-5" />
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Accounting entities configured for sync
            </p>
          </CardContent>
        </Card>

        <Card className="soft-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Branch Offices</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {branchesQuery.data?.length ?? 0}
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                <MapPin className="size-5" />
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Regional operating locations</p>
          </CardContent>
        </Card>

        <Card className="soft-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Godowns &amp; Consignments</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {locationsQuery.data?.length ?? 0}
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Warehouse className="size-5" />
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Physical warehouses &amp; hospital shelves
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2">
          <TabsList className="bg-muted/70">
            <TabsTrigger value="locations" className="gap-2">
              <Warehouse className="size-4" /> Godowns &amp; Stock Locations
            </TabsTrigger>
            <TabsTrigger value="companies" className="gap-2">
              <Building2 className="size-4" /> Tally Companies
            </TabsTrigger>
            <TabsTrigger value="branches" className="gap-2">
              <MapPin className="size-4" /> Branches &amp; Offices
            </TabsTrigger>
            <TabsTrigger value="mapping" className="gap-2">
              <GitFork className="size-4" /> Structure Mapping
            </TabsTrigger>
          </TabsList>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code, name or city…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {/* Tab 1: Stock Locations */}
        <TabsContent value="locations">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Godown / Location</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Tally Company</TableHead>
                  <TableHead>Assigned Branch</TableHead>
                  <TableHead>Contact / In-charge</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(locationsQuery.data ?? [])
                  .filter(
                    (l) =>
                      !search ||
                      l.name.toLowerCase().includes(search.toLowerCase()) ||
                      l.code.toLowerCase().includes(search.toLowerCase()) ||
                      (l.branchName && l.branchName.toLowerCase().includes(search.toLowerCase())),
                  )
                  .map((loc) => (
                    <TableRow key={loc.id}>
                      <TableCell>
                        <div>
                          <span className="font-semibold text-foreground">{loc.name}</span>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {loc.code}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            loc.type === "hospital-consignment"
                              ? "border-brand-cyan/40 bg-brand-cyan/10 text-primary"
                              : loc.type === "central-warehouse"
                                ? "border-primary/30 bg-primary/10 text-primary"
                                : "border-border bg-muted text-muted-foreground"
                          }
                        >
                          {loc.type === "hospital-consignment"
                            ? "Hospital Consignment"
                            : loc.type === "central-warehouse"
                              ? "Central Warehouse"
                              : "Branch Godown"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm font-medium">{loc.companyName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {loc.branchName}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {loc.contactPerson ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            loc.active
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-warning/30 bg-warning/10 text-warning"
                          }
                        >
                          {loc.active ? "Active (Kerala)" : "Excluded from Rollout"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditLocation(loc)}
                            title="Edit Location"
                          >
                            <Edit2 className="size-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 2: Tally Companies */}
        <TabsContent value="companies">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company Code</TableHead>
                  <TableHead>Company Name</TableHead>
                  <TableHead>TallyPrime Accounting Name</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead>Registered Office</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(companiesQuery.data ?? [])
                  .filter(
                    (c) =>
                      !search ||
                      c.name.toLowerCase().includes(search.toLowerCase()) ||
                      c.code.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((comp) => (
                    <TableRow key={comp.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {comp.code}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">{comp.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {comp.tallyCompanyName}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{comp.gstin ?? "—"}</TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                        {comp.address ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            comp.active
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-border bg-muted text-muted-foreground"
                          }
                        >
                          {comp.active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditCompany(comp)}
                            title="Edit Company"
                          >
                            <Edit2 className="size-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 3: Branches */}
        <TabsContent value="branches">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Branch Code</TableHead>
                  <TableHead>Office Name</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Accounting Company</TableHead>
                  <TableHead>Contact Phone / Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(branchesQuery.data ?? [])
                  .filter(
                    (b) =>
                      !search ||
                      b.name.toLowerCase().includes(search.toLowerCase()) ||
                      b.city.toLowerCase().includes(search.toLowerCase()) ||
                      b.code.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((branch) => (
                    <TableRow key={branch.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {branch.code}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">{branch.name}</TableCell>
                      <TableCell className="text-sm font-medium">{branch.city}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {branch.companyName}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {branch.phone} · {branch.email}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            branch.active
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-warning/30 bg-warning/10 text-warning"
                          }
                        >
                          {branch.active ? "Active (Kerala)" : "Excluded from Rollout"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditBranch(branch)}
                            title="Edit Branch"
                          >
                            <Edit2 className="size-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 4: Structure Mapping */}
        <TabsContent value="mapping">
          <div className="space-y-4">
            {(companiesQuery.data ?? []).map((comp) => {
              const compBranches = (branchesQuery.data ?? []).filter(
                (b) => b.companyId === comp.id,
              );
              return (
                <Card key={comp.id} className="soft-shadow">
                  <CardHeader className="border-b border-border bg-muted/30 pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                          {comp.code}
                        </span>
                        <div>
                          <CardTitle className="text-base">{comp.name}</CardTitle>
                          <p className="text-xs text-muted-foreground">
                            Tally: {comp.tallyCompanyName}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">{compBranches.length} Branches</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {compBranches.map((br) => {
                        const brLocations = (locationsQuery.data ?? []).filter(
                          (loc) => loc.branchId === br.id,
                        );
                        return (
                          <div
                            key={br.id}
                            className="rounded-xl border border-border bg-background p-3.5 space-y-2"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold text-sm text-foreground">{br.name}</p>
                                <p className="text-xs text-muted-foreground">{br.city}</p>
                              </div>
                              <span className="text-[11px] font-mono text-muted-foreground">
                                {br.code}
                              </span>
                            </div>
                            <div className="border-t border-border/60 pt-2 space-y-1">
                              <p className="text-[11px] font-semibold text-muted-foreground uppercase">
                                Attached Godowns &amp; Shelves ({brLocations.length}):
                              </p>
                              {brLocations.map((l) => (
                                <div
                                  key={l.id}
                                  className="flex items-center justify-between text-xs py-0.5"
                                >
                                  <span className="text-foreground">{l.name}</span>
                                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                    {l.type === "hospital-consignment" ? "Consignment" : "Godown"}
                                  </Badge>
                                </div>
                              ))}
                              {brLocations.length === 0 && (
                                <p className="text-xs text-muted-foreground italic">
                                  No godowns configured yet.
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {compBranches.length === 0 && (
                        <p className="text-xs text-muted-foreground italic py-2">
                          No branch offices mapped to this company yet.
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog: Tally Company */}
      <Dialog open={companyModalOpen} onOpenChange={setCompanyModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCompany ? "Edit TallyPrime Company" : "Add TallyPrime Company"}
            </DialogTitle>
            <DialogDescription>
              Configure the company code and TallyPrime ledger profile.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={companyForm.handleSubmit((values) => companyMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="comp-code">Company Code</Label>
              <Input id="comp-code" placeholder="e.g. JSM" {...companyForm.register("code")} />
              {companyForm.formState.errors.code && (
                <p className="text-xs text-destructive">
                  {companyForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="comp-name">Company Name</Label>
              <Input
                id="comp-name"
                placeholder="e.g. Jai Sai Maruthi Surgicals"
                {...companyForm.register("name")}
              />
              {companyForm.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {companyForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="tally-name">Exact TallyPrime Company Name</Label>
              <Input
                id="tally-name"
                placeholder="Must match Tally company header"
                {...companyForm.register("tallyCompanyName")}
              />
              {companyForm.formState.errors.tallyCompanyName && (
                <p className="text-xs text-destructive">
                  {companyForm.formState.errors.tallyCompanyName.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="comp-gstin">GSTIN (Optional)</Label>
              <Input id="comp-gstin" {...companyForm.register("gstin")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="comp-addr">Address (Optional)</Label>
              <Input id="comp-addr" {...companyForm.register("address")} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCompanyModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={companyMutation.isPending}>
                {companyMutation.isPending ? "Saving…" : "Save Company"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Branch */}
      <Dialog open={branchModalOpen} onOpenChange={setBranchModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingBranch ? "Edit Branch Office" : "Add Branch Office"}</DialogTitle>
            <DialogDescription>
              Assign the branch office to its respective Tally company.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={branchForm.handleSubmit((values) => branchMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="br-code">Branch Code</Label>
              <Input id="br-code" placeholder="e.g. TVM-01" {...branchForm.register("code")} />
              {branchForm.formState.errors.code && (
                <p className="text-xs text-destructive">
                  {branchForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="br-name">Branch / Office Name</Label>
              <Input
                id="br-name"
                placeholder="e.g. Thiruvananthapuram Central"
                {...branchForm.register("name")}
              />
              {branchForm.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {branchForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="br-city">City</Label>
              <Input id="br-city" placeholder="e.g. Calicut" {...branchForm.register("city")} />
              {branchForm.formState.errors.city && (
                <p className="text-xs text-destructive">
                  {branchForm.formState.errors.city.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="br-comp">Tally Company</Label>
              <Select
                value={branchForm.watch("companyId")}
                onValueChange={(val) =>
                  branchForm.setValue("companyId", val, { shouldValidate: true })
                }
              >
                <SelectTrigger id="br-comp">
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
              {branchForm.formState.errors.companyId && (
                <p className="text-xs text-destructive">
                  {branchForm.formState.errors.companyId.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="br-phone">Phone (Optional)</Label>
              <Input id="br-phone" {...branchForm.register("phone")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="br-email">Email (Optional)</Label>
              <Input id="br-email" type="email" {...branchForm.register("email")} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBranchModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={branchMutation.isPending}>
                {branchMutation.isPending ? "Saving…" : "Save Branch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Stock Location */}
      <Dialog open={locationModalOpen} onOpenChange={setLocationModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingLocation ? "Edit Godown / Location" : "Add Godown / Location"}
            </DialogTitle>
            <DialogDescription>
              Specify warehouse godown details or hospital consignment shelf information.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={locationForm.handleSubmit((values) => locationMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="loc-code">Location Code</Label>
              <Input
                id="loc-code"
                placeholder="e.g. WH-TVM-01 or CS-KIMS-01"
                {...locationForm.register("code")}
              />
              {locationForm.formState.errors.code && (
                <p className="text-xs text-destructive">
                  {locationForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="loc-name">Godown / Location Name</Label>
              <Input
                id="loc-name"
                placeholder="e.g. Main Godown (Central)"
                {...locationForm.register("name")}
              />
              {locationForm.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {locationForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="loc-type">Location Type</Label>
              <Select
                value={locationForm.watch("type")}
                onValueChange={(val: any) =>
                  locationForm.setValue("type", val, { shouldValidate: true })
                }
              >
                <SelectTrigger id="loc-type">
                  <SelectValue placeholder="Select Location Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="central-warehouse">Central Warehouse</SelectItem>
                  <SelectItem value="branch-godown">Branch Godown</SelectItem>
                  <SelectItem value="hospital-consignment">Hospital Consignment Shelf</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="loc-comp">Tally Company</Label>
              <Select
                value={locationForm.watch("companyId")}
                onValueChange={(val) =>
                  locationForm.setValue("companyId", val, { shouldValidate: true })
                }
              >
                <SelectTrigger id="loc-comp">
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
              <Label htmlFor="loc-branch">Operating Branch Office</Label>
              <Select
                value={locationForm.watch("branchId")}
                onValueChange={(val) =>
                  locationForm.setValue("branchId", val, { shouldValidate: true })
                }
              >
                <SelectTrigger id="loc-branch">
                  <SelectValue placeholder="Select Branch" />
                </SelectTrigger>
                <SelectContent>
                  {(branchesQuery.data ?? []).map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} ({b.city})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="loc-person">In-Charge / Contact Person</Label>
              <Input
                id="loc-person"
                placeholder="Staff or Nurse In-Charge"
                {...locationForm.register("contactPerson")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="loc-addr">Physical Address (Optional)</Label>
              <Input id="loc-addr" {...locationForm.register("address")} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLocationModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={locationMutation.isPending}>
                {locationMutation.isPending ? "Saving…" : "Save Location"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
