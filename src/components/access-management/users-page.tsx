import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Building2,
  CirclePlus,
  Filter,
  Search,
  ShieldAlert,
  UserRound,
  UserRoundPen,
  UserRoundX,
} from "lucide-react";
import { getUsers, createUser, setUserActive, updateUser } from "@/api/users.api";
import type { ManagedUser } from "@/api/mock/access";
import { getRoles } from "@/api/roles.api";
import { productCategoryEntities } from "@/api/mock/access";
import { getCompanies, getStockLocations } from "@/api/organisation.api";
import { mockCompanies, mockBranches, mockStockLocations } from "@/api/mock/organisation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { hasPermission, getAuthUser } from "@/lib/auth-store";

const userSchema = z.object({
  name: z.string().trim().min(2, "Enter the staff member’s name."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().optional(),
  roleName: z.string().min(1, "Choose a role."),
  companyIds: z.array(z.string()).min(1, "Select at least one permitted Tally company."),
  branchIds: z.array(z.string()).min(1, "Select at least one assigned branch/location."),
  assignedProductCategories: z.array(z.string()).optional(),
  assignedGodownIds: z.array(z.string()).optional(),
});

type UserFormValues = z.infer<typeof userSchema>;

export function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentUser = getAuthUser();
  const isSuperAdmin =
    currentUser?.roleName === "Super Admin" || (currentUser?.permissions.includes("*") ?? false);
  const canCreate = isSuperAdmin;
  const canEdit = isSuperAdmin;
  const canDelete = isSuperAdmin;

  const usersQuery = useQuery({ queryKey: ["managed-users"], queryFn: getUsers });
  const rolesQuery = useQuery({ queryKey: ["access-roles"], queryFn: getRoles });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const locationsQuery = useQuery({ queryKey: ["stock-locations"], queryFn: getStockLocations });
  const companyList = companiesQuery.data ?? mockCompanies;
  const stockLocationList = locationsQuery.data ?? mockStockLocations;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      roleName: "",
      companyIds: ["comp-jsm"],
      branchIds: ["br-tvm-central"],
      assignedProductCategories: ["Trauma"],
      assignedGodownIds: ["loc-main-godown"],
    },
  });

  useEffect(() => {
    if (!formOpen) return;
    form.reset({
      name: editing?.name ?? "",
      email: editing?.email ?? "",
      password: "",
      roleName: editing?.roleName ?? rolesQuery.data?.[0]?.name ?? "",
      companyIds:
        editing?.companyIds && editing.companyIds.length > 0 ? editing.companyIds : ["comp-jsm"],
      branchIds:
        editing?.branchIds && editing.branchIds.length > 0 ? editing.branchIds : ["br-tvm-central"],
      assignedProductCategories:
        editing?.assignedProductCategories && editing.assignedProductCategories.length > 0
          ? editing.assignedProductCategories
          : ["Trauma"],
      assignedGodownIds:
        editing?.assignedGodownIds && editing.assignedGodownIds.length > 0
          ? editing.assignedGodownIds
          : ["loc-main-godown"],
    });
  }, [editing, formOpen, form, rolesQuery.data]);

  const refreshUsers = () => queryClient.invalidateQueries({ queryKey: ["managed-users"] });

  const saveMutation = useMutation({
    mutationFn: async (values: UserFormValues) => {
      if (editing) {
        return updateUser(editing.id, {
          name: values.name,
          email: values.email,
          roleName: values.roleName,
          companyIds: values.companyIds,
          branchIds: values.branchIds,
          assignedProductCategories: values.assignedProductCategories ?? [],
          assignedGodownIds: values.assignedGodownIds ?? [],
        });
      }
      if (!values.password || values.password.length < 8) {
        throw new Error("Use a password with at least 8 characters.");
      }
      return createUser({
        name: values.name,
        email: values.email,
        password: values.password,
        roleName: values.roleName,
        companyIds: values.companyIds,
        branchIds: values.branchIds,
        assignedProductCategories: values.assignedProductCategories ?? [],
        assignedGodownIds: values.assignedGodownIds ?? [],
      });
    },
    onSuccess: async () => {
      setFormOpen(false);
      setEditing(null);
      setFeedback(editing ? "Staff account updated." : "Staff account created.");
      await refreshUsers();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setUserActive(id, active),
    onSuccess: async (user) => {
      setFeedback(`${user.name} is now ${user.active ? "active" : "inactive"}.`);
      await refreshUsers();
    },
  });

  const filteredUsers = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (usersQuery.data ?? []).filter((user) => {
      const matchesSearch =
        !needle ||
        [user.name, user.email, user.roleName].some((value) =>
          value.toLowerCase().includes(needle),
        );
      const matchesCompany =
        companyFilter === "all" || (user.companyIds && user.companyIds.includes(companyFilter));
      const matchesRole = roleFilter === "all" || user.roleName === roleFilter;
      const matchesCategory =
        categoryFilter === "all" ||
        (user.assignedProductCategories && user.assignedProductCategories.includes(categoryFilter));
      return matchesSearch && matchesCompany && matchesRole && matchesCategory;
    });
  }, [search, companyFilter, roleFilter, categoryFilter, usersQuery.data]);

  const selectedCompanyIds = form.watch("companyIds") ?? [];
  const selectedBranchIds = form.watch("branchIds") ?? [];
  const selectedProductCategories = form.watch("assignedProductCategories") ?? [];
  const selectedGodownIds = form.watch("assignedGodownIds") ?? [];

  const toggleCompany = (companyId: string, checked: boolean) => {
    const next = checked
      ? [...selectedCompanyIds, companyId]
      : selectedCompanyIds.filter((id) => id !== companyId);
    form.setValue("companyIds", next, { shouldValidate: true });
  };

  const toggleBranch = (branchId: string, checked: boolean) => {
    const next = checked
      ? [...selectedBranchIds, branchId]
      : selectedBranchIds.filter((id) => id !== branchId);
    form.setValue("branchIds", next, { shouldValidate: true });
  };

  const toggleProductCategory = (category: string, checked: boolean) => {
    const next = checked
      ? [...selectedProductCategories, category]
      : selectedProductCategories.filter((c) => c !== category);
    form.setValue("assignedProductCategories", next, { shouldValidate: true });
  };

  const toggleGodown = (godownId: string, checked: boolean) => {
    const next = checked
      ? [...selectedGodownIds, godownId]
      : selectedGodownIds.filter((id) => id !== godownId);
    form.setValue("assignedGodownIds", next, { shouldValidate: true });
  };

  if (!hasPermission("users", "view")) return <NoAccess />;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Master Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Users</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Staff access, company assignments and account status
          </p>
        </div>
        {canCreate && (
          <Button
            onClick={() => {
              setEditing(null);
              setFeedback(null);
              setFormOpen(true);
            }}
          >
            <CirclePlus className="size-4" aria-hidden /> Add staff member
          </Button>
        )}
      </header>

      {feedback && (
        <p role="status" className="text-sm font-medium text-success">
          {feedback}
        </p>
      )}

      {!isSuperAdmin && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
          <p className="font-semibold">Super Admin Exclusive Control</p>
          <p className="mt-0.5 text-warning/90">
            Staff creation, company allocation, product category access, and godown assignments are restricted strictly to Super Admin.
          </p>
        </div>
      )}
      {saveMutation.error && (
        <p role="alert" className="text-sm text-destructive">
          {saveMutation.error.message}
        </p>
      )}
      {statusMutation.error && (
        <p role="alert" className="text-sm text-destructive">
          {statusMutation.error.message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Summary label="Total Staff Accounts" value={usersQuery.data?.length ?? 0} />
        <Summary
          label="Active Users"
          value={usersQuery.data?.filter((user) => user.active).length ?? 0}
        />
        <Summary label="Available Roles" value={rolesQuery.data?.length ?? 0} />
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Staff directory</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-9"
                placeholder="Search name, email or role"
                aria-label="Search staff"
              />
            </div>
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Company filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Companies</SelectItem>
                {mockCompanies.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} – {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Role filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {(rolesQuery.data ?? []).map((r) => (
                  <SelectItem key={r.id} value={r.name}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Category filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {productCategoryEntities.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {usersQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading staff accounts…</p>
        ) : usersQuery.error ? (
          <div role="alert" className="flex items-center gap-2 py-10 text-sm text-destructive">
            <ShieldAlert className="size-4" aria-hidden />
            {usersQuery.error.message}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Tally Companies</TableHead>
                  <TableHead>Product Category Access</TableHead>
                  <TableHead>Assigned Kerala Godowns</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => {
                  const userCompanies = (user.companyIds ?? []).map((id) =>
                    companyList.find((c) => c.id === id),
                  );
                  const userGodowns = (user.assignedGodownIds ?? []).map((id) =>
                    stockLocationList.find((l) => l.id === id),
                  );

                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary">
                            <UserRound className="size-4" aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold text-foreground">{user.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {user.email}
                            </span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-primary/20 bg-primary/5 text-primary"
                        >
                          {user.roleName}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {userCompanies.length > 0 ? (
                            userCompanies.map((c) =>
                              c ? (
                                <Badge key={c.id} variant="secondary" className="text-[11px]">
                                  {c.code}
                                </Badge>
                              ) : null,
                            )
                          ) : (
                            <span className="text-xs text-muted-foreground">All companies</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(user.assignedProductCategories ?? []).length > 0 ? (
                            (user.assignedProductCategories ?? []).map((cat) => (
                              <Badge
                                key={cat}
                                variant="outline"
                                className="border-primary/30 bg-primary/10 text-primary text-[11px]"
                              >
                                {cat}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">None</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {userGodowns.length > 0 ? (
                            userGodowns.map((g) =>
                              g ? (
                                <Badge key={g.id} variant="outline" className="text-[11px]">
                                  {g.code} ({g.name.replace(" Godown", "")})
                                </Badge>
                              ) : null,
                            )
                          ) : (
                            <span className="text-xs text-muted-foreground">All godowns</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            user.active
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-border bg-muted text-muted-foreground"
                          }
                        >
                          {user.active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          {canEdit && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${user.name}`}
                              title="Edit staff member"
                              onClick={() => {
                                setEditing(user);
                                setFeedback(null);
                                setFormOpen(true);
                              }}
                            >
                              <UserRoundPen className="size-4" aria-hidden />
                            </Button>
                          )}
                          {canDelete && user.id !== currentUser?.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`${user.active ? "Deactivate" : "Activate"} ${user.name}`}
                              title={user.active ? "Deactivate account" : "Activate account"}
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({ id: user.id, active: !user.active })
                              }
                            >
                              {user.active ? (
                                <UserRoundX className="size-4" aria-hidden />
                              ) : (
                                <UserRound className="size-4" aria-hidden />
                              )}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                      {search ? "No staff match that filter." : "No staff accounts found."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit staff member" : "Add staff member"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update account details, role and assigned company/branch scopes."
                : "Create an internal account with role, permitted companies and branch access."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="staff-name">Full name</Label>
              <Input id="staff-name" autoComplete="name" {...form.register("name")} />
              {form.formState.errors.name && (
                <FieldError>{form.formState.errors.name.message}</FieldError>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="staff-email">Email address</Label>
              <Input
                id="staff-email"
                type="email"
                autoComplete="email"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <FieldError>{form.formState.errors.email.message}</FieldError>
              )}
            </div>

            {!editing && (
              <div className="space-y-2">
                <Label htmlFor="staff-password">Temporary password</Label>
                <Input
                  id="staff-password"
                  type="password"
                  autoComplete="new-password"
                  {...form.register("password")}
                />
                {form.formState.errors.password && (
                  <FieldError>{form.formState.errors.password.message}</FieldError>
                )}
                <p className="text-xs text-muted-foreground">
                  At least 8 characters; staff member can change it upon initial login.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="staff-role">Role</Label>
              <Select
                value={form.watch("roleName")}
                onValueChange={(value) =>
                  form.setValue("roleName", value, { shouldValidate: true })
                }
              >
                <SelectTrigger id="staff-role">
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  {(rolesQuery.data ?? []).map((role) => (
                    <SelectItem key={role.id} value={role.name}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.roleName && (
                <FieldError>{form.formState.errors.roleName.message}</FieldError>
              )}
            </div>

            {/* Tally Company access checkboxes */}
            <div className="space-y-2 rounded-xl border border-border p-3">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                TallyPrime Companies Permitted
              </Label>
              <div className="mt-1.5 space-y-2">
                {mockCompanies.map((company) => (
                  <label
                    key={company.id}
                    className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground"
                  >
                    <Checkbox
                      checked={selectedCompanyIds.includes(company.id)}
                      onCheckedChange={(checked) => toggleCompany(company.id, checked === true)}
                    />
                    <span>
                      {company.name} ({company.code})
                    </span>
                  </label>
                ))}
              </div>
              {form.formState.errors.companyIds && (
                <FieldError>{form.formState.errors.companyIds.message}</FieldError>
              )}
            </div>

            {/* Branch assignments */}
            <div className="space-y-2 rounded-xl border border-border p-3">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Assigned Branches / Locations
              </Label>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                {mockBranches.map((branch) => (
                  <label
                    key={branch.id}
                    className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground"
                  >
                    <Checkbox
                      checked={selectedBranchIds.includes(branch.id)}
                      onCheckedChange={(checked) => toggleBranch(branch.id, checked === true)}
                    />
                    <span>
                      {branch.name} ({branch.city})
                    </span>
                  </label>
                ))}
              </div>
              {form.formState.errors.branchIds && (
                <FieldError>{form.formState.errors.branchIds.message}</FieldError>
              )}
            </div>

            {/* Product Category / Entity Access */}
            <div className="space-y-2 rounded-xl border border-border p-3">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Product Category / Entity Scopes
              </Label>
              <div className="mt-1.5 space-y-2">
                {productCategoryEntities.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex cursor-pointer items-start gap-2.5 text-sm font-medium text-foreground"
                  >
                    <Checkbox
                      checked={selectedProductCategories.includes(cat.id)}
                      onCheckedChange={(checked) => toggleProductCategory(cat.id, checked === true)}
                    />
                    <div>
                      <span>{cat.label}</span>
                      <p className="text-xs font-normal text-muted-foreground">
                        {cat.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Assigned Godowns */}
            <div className="space-y-2 rounded-xl border border-border p-3">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Assigned Kerala Godowns
              </Label>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                {stockLocationList
                  .filter((l) => l.active && l.type !== "hospital-consignment")
                  .map((loc) => (
                    <label
                      key={loc.id}
                      className="flex cursor-pointer items-start gap-2 text-xs font-medium text-foreground"
                    >
                      <Checkbox
                        checked={selectedGodownIds.includes(loc.id)}
                        onCheckedChange={(checked) => toggleGodown(loc.id, checked === true)}
                      />
                      <div>
                        <span>{loc.name}</span>
                        <p className="font-mono text-[10px] text-muted-foreground">{loc.code}</p>
                      </div>
                    </label>
                  ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending || rolesQuery.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Create account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}

function FieldError({ children }: { children?: string | undefined }) {
  return children ? (
    <p role="alert" className="text-xs font-medium text-destructive">
      {children}
    </p>
  ) : null;
}

function NoAccess() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <ShieldAlert className="mx-auto size-10 text-warning" aria-hidden />
      <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your role does not include permission to view staff accounts.
      </p>
    </div>
  );
}
