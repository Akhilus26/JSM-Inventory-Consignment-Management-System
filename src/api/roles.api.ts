import type { AccessRole, PermissionAction, PermissionModule } from "@/types";
import { defaultPermissionModules, permissionActions } from "@/types";
import { mockUsers } from "./mock/auth";
import { mockRoles, refreshMockUserPermissions } from "./mock/access";

export async function getPermissionModules(): Promise<readonly PermissionModule[]> {
  return defaultPermissionModules;
}

export async function getPermissionActions(): Promise<readonly PermissionAction[]> {
  return permissionActions;
}

export interface SaveRoleInput {
  name: string;
  description: string;
  permissions: string[];
}

let nextRoleId = 1;

export async function getRoles(): Promise<AccessRole[]> {
  return mockRoles.map((role) => ({ ...role, permissions: [...role.permissions] }));
}

export async function createRole(input: SaveRoleInput): Promise<AccessRole> {
  const name = input.name.trim();
  if (mockRoles.some((role) => role.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("A role with this name already exists.");
  }
  const role: AccessRole = {
    id: `role-custom-${nextRoleId++}`,
    name,
    description: input.description.trim(),
    permissions: [...input.permissions],
    system: false,
  };
  mockRoles.push(role);
  return { ...role, permissions: [...role.permissions] };
}

export async function updateRole(id: string, input: SaveRoleInput): Promise<AccessRole> {
  const role = mockRoles.find((item) => item.id === id);
  if (!role) throw new Error("This role could not be found.");
  if (
    mockRoles.some(
      (item) => item.id !== id && item.name.toLowerCase() === input.name.trim().toLowerCase(),
    )
  ) {
    throw new Error("A role with this name already exists.");
  }
  const previousName = role.name;
  role.name = input.name.trim();
  role.description = input.description.trim();
  role.permissions = [...input.permissions];
  for (const user of mockUsers) {
    if (user.roleName === previousName) user.roleName = role.name;
  }
  refreshMockUserPermissions();
  return { ...role, permissions: [...role.permissions] };
}

export async function deleteRole(id: string): Promise<void> {
  const index = mockRoles.findIndex((role) => role.id === id);
  if (index < 0) throw new Error("This role could not be found.");
  const [role] = mockRoles.splice(index, 1);
  if (!role) return;
  if (role.system) {
    mockRoles.push(role);
    throw new Error("Built-in roles cannot be removed.");
  }
  if (mockUsers.some((user) => user.roleName === role.name)) {
    mockRoles.push(role);
    throw new Error("Reassign staff using this role before removing it.");
  }
}
