import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CirclePlus, Search, ShieldAlert, ShieldCheck, Trash2, UsersRound } from "lucide-react";
import { createRole, deleteRole, getRoles, updateRole } from "@/api/roles.api";
import {
  permissionActions,
  defaultPermissionModules as permissionModules,
  type AccessRole,
} from "@/types";
import { getUsers } from "@/api/users.api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { hasPermission, getAuthUser } from "@/lib/auth-store";

const roleSchema = z.object({
  name: z.string().trim().min(2, "Enter a role name."),
  description: z.string().trim().min(3, "Add a short description."),
  permissions: z.array(z.string()),
});

type RoleFormValues = z.infer<typeof roleSchema>;

export function RolesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AccessRole | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const rolesQuery = useQuery({ queryKey: ["access-roles"], queryFn: getRoles });
  const usersQuery = useQuery({ queryKey: ["managed-users"], queryFn: getUsers });
  const currentUser = getAuthUser();
  const isSuperAdmin =
    currentUser?.roleName === "Super Admin" || (currentUser?.permissions.includes("*") ?? false);
  const canCreate = isSuperAdmin;
  const canEdit = isSuperAdmin;
  const canDelete = isSuperAdmin;
  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: { name: "", description: "", permissions: [] },
  });

  useEffect(() => {
    if (!formOpen) return;
    form.reset({
      name: editing?.name ?? "",
      description: editing?.description ?? "",
      permissions: editing?.permissions.includes("*")
        ? permissionModules.flatMap(({ key }) =>
            permissionActions.map((action) => `${key}:${action}`),
          )
        : (editing?.permissions ?? []),
    });
  }, [editing, formOpen, form]);

  const refresh = async () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["access-roles"] }),
      queryClient.invalidateQueries({ queryKey: ["managed-users"] }),
    ]);
  const saveMutation = useMutation({
    mutationFn: (values: RoleFormValues) =>
      editing ? updateRole(editing.id, values) : createRole(values),
    onSuccess: async () => {
      setFormOpen(false);
      setEditing(null);
      setFeedback(editing ? "Role permissions updated." : "Role created.");
      await refresh();
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteRole,
    onSuccess: async () => {
      setFeedback("Role removed.");
      await refresh();
    },
  });
  const roleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const user of usersQuery.data ?? [])
      counts.set(user.roleName, (counts.get(user.roleName) ?? 0) + 1);
    return counts;
  }, [usersQuery.data]);
  const filteredRoles = (rolesQuery.data ?? []).filter((role) =>
    role.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  if (!hasPermission("roles", "view")) return <NoAccess />;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Master Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Roles &amp; Permissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">Control staff access by role</p>
        </div>
        {canCreate && (
          <Button
            onClick={() => {
              setEditing(null);
              setFeedback(null);
              setFormOpen(true);
            }}
          >
            <CirclePlus aria-hidden /> Create role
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
          <p className="font-semibold">Super Admin Exclusive Role Control</p>
          <p className="mt-0.5 text-warning/90">
            System roles, granular action definitions, and system authorization matrices are managed strictly by Super Admin.
          </p>
        </div>
      )}
      {saveMutation.error && (
        <p role="alert" className="text-sm text-destructive">
          {saveMutation.error.message}
        </p>
      )}
      {deleteMutation.error && (
        <p role="alert" className="text-sm text-destructive">
          {deleteMutation.error.message}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Summary label="Roles" value={rolesQuery.data?.length ?? 0} />
        <Summary label="Assigned accounts" value={usersQuery.data?.length ?? 0} />
        <Summary label="Permission areas" value={permissionModules.length} />
      </div>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Available roles</h2>
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-9"
              placeholder="Search roles"
              aria-label="Search roles"
            />
          </div>
        </div>
        {rolesQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading roles…</p>
        ) : rolesQuery.error ? (
          <div role="alert" className="flex items-center gap-2 py-10 text-sm text-destructive">
            <ShieldAlert aria-hidden />
            {rolesQuery.error.message}
          </div>
        ) : (
          <div className="overflow-hidden rounded-md border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role</TableHead>
                  <TableHead>Access</TableHead>
                  <TableHead>Staff</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRoles.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell>
                      <div className="flex items-start gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                          <ShieldCheck className="size-4" aria-hidden />
                        </span>
                        <span>
                          <span className="block font-semibold text-foreground">
                            {role.name}
                            {role.system && (
                              <Badge variant="outline" className="ml-2">
                                Built-in
                              </Badge>
                            )}
                          </span>
                          <span className="mt-1 block max-w-md text-xs text-muted-foreground">
                            {role.description}
                          </span>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {role.permissions.includes("*")
                        ? "All permissions"
                        : `${role.permissions.length} permissions`}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5">
                        <UsersRound className="size-4 text-muted-foreground" aria-hidden />
                        {roleCounts.get(role.name) ?? 0}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {canEdit && !role.system && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${role.name}`}
                            title="Edit role"
                            onClick={() => {
                              setEditing(role);
                              setFeedback(null);
                              setFormOpen(true);
                            }}
                          >
                            <ShieldCheck aria-hidden />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove ${role.name}`}
                            title="Remove role"
                            disabled={deleteMutation.isPending || role.system}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remove “${role.name}”? Roles assigned to staff cannot be removed.`,
                                )
                              )
                                deleteMutation.mutate(role.id);
                            }}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredRoles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-28 text-center text-muted-foreground">
                      No roles match that search.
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit role" : "Create role"}</DialogTitle>
            <DialogDescription>
              Configure permissions for this role across system modules (view, create, edit, delete,
              approve, export).
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="role-name">Role name</Label>
                <Input id="role-name" {...form.register("name")} />
                {form.formState.errors.name && (
                  <FieldError>{form.formState.errors.name.message}</FieldError>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="role-description">Description</Label>
                <Textarea id="role-description" rows={2} {...form.register("description")} />
                {form.formState.errors.description && (
                  <FieldError>{form.formState.errors.description.message}</FieldError>
                )}
              </div>
            </div>
            <PermissionMatrix
              value={form.watch("permissions")}
              onChange={(permissions) =>
                form.setValue("permissions", permissions, { shouldDirty: true })
              }
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save permissions" : "Create role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PermissionMatrix({
  value,
  onChange,
}: {
  value: string[];
  onChange: (permissions: string[]) => void;
}) {
  const toggle = (permission: string, checked: boolean) =>
    onChange(
      checked ? [...new Set([...value, permission])] : value.filter((item) => item !== permission),
    );

  const toggleRow = (moduleKey: string) => {
    const rowPermissions = permissionActions.map((action) => `${moduleKey}:${action}`);
    const allChecked = rowPermissions.every((p) => value.includes(p));
    if (allChecked) {
      onChange(value.filter((p) => !rowPermissions.includes(p)));
    } else {
      onChange([...new Set([...value, ...rowPermissions])]);
    }
  };

  const toggleColumn = (action: string) => {
    const colPermissions = permissionModules.map((m) => `${m.key}:${action}`);
    const allChecked = colPermissions.every((p) => value.includes(p));
    if (allChecked) {
      onChange(value.filter((p) => !colPermissions.includes(p)));
    } else {
      onChange([...new Set([...value, ...colPermissions])]);
    }
  };

  const allAvailable = permissionModules.flatMap((m) =>
    permissionActions.map((a) => `${m.key}:${a}`),
  );
  const isAllSelected = allAvailable.every((p) => value.includes(p));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      onChange([]);
    } else {
      onChange(allAvailable);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Click row or column headers to toggle all.</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleSelectAll}
          className="h-7 text-xs text-primary"
        >
          {isAllSelected ? "Deselect all" : "Select all permissions"}
        </Button>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground">
                  Module
                </th>
                {permissionActions.map((action) => (
                  <th
                    key={action}
                    className="px-2 py-2.5 text-center font-semibold capitalize text-muted-foreground"
                  >
                    <button
                      type="button"
                      onClick={() => toggleColumn(action)}
                      className="cursor-pointer transition-colors hover:text-primary hover:underline"
                      title={`Toggle all ${action} permissions`}
                    >
                      {action}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissionModules.map((module) => {
                const rowPermissions = permissionActions.map((action) => `${module.key}:${action}`);
                const isRowChecked = rowPermissions.every((p) => value.includes(p));
                return (
                  <tr key={module.key} className="border-t border-border/80 hover:bg-muted/20">
                    <th scope="row" className="px-3 py-2.5 text-left font-medium text-foreground">
                      <button
                        type="button"
                        onClick={() => toggleRow(module.key)}
                        className="text-left font-medium transition-colors hover:text-primary hover:underline"
                        title="Toggle all for this module"
                      >
                        {module.label}
                      </button>
                    </th>
                    {permissionActions.map((action) => {
                      const permission = `${module.key}:${action}`;
                      return (
                        <td key={action} className="px-2 py-2.5 text-center">
                          <Checkbox
                            checked={value.includes(permission)}
                            onCheckedChange={(checked) => toggle(permission, checked === true)}
                            aria-label={`${module.label} ${action}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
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
        Your role does not include permission to manage roles.
      </p>
    </div>
  );
}
