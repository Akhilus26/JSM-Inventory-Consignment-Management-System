import type { ManagedUser } from "@/types";
import { mockUsers, toAuthUser, type MockUser } from "./mock/auth";
import { permissionsForRole } from "./mock/access";

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  roleName: string;
  companyIds?: string[] | undefined;
  branchIds?: string[] | undefined;
  assignedProductCategories?: string[] | undefined;
  assignedGodownIds?: string[] | undefined;
}

export interface UpdateUserInput {
  name: string;
  email: string;
  roleName: string;
  companyIds?: string[] | undefined;
  branchIds?: string[] | undefined;
  assignedProductCategories?: string[] | undefined;
  assignedGodownIds?: string[] | undefined;
}

let nextUserId = 7;

function toManagedUser(user: MockUser): ManagedUser {
  return {
    ...toAuthUser(user),
    active: user.active,
    companyIds: user.companyIds ?? [],
    branchIds: user.branchIds ?? [],
    assignedProductCategories: user.assignedProductCategories ?? [],
    assignedGodownIds: user.assignedGodownIds ?? [],
  };
}

export async function getUsers(): Promise<ManagedUser[]> {
  return mockUsers.map(toManagedUser);
}

export async function createUser(input: CreateUserInput): Promise<ManagedUser> {
  const email = input.email.trim().toLowerCase();
  if (mockUsers.some((user) => user.email.toLowerCase() === email)) {
    throw new Error("A staff account already uses this email address.");
  }
  const permissions = permissionsForRole(input.roleName);
  if (permissions.length === 0) throw new Error("Choose an available role.");

  const user: MockUser = {
    id: `u-${String(nextUserId++).padStart(3, "0")}`,
    name: input.name.trim(),
    email,
    password: input.password,
    roleName: input.roleName,
    permissions,
    active: true,
    companyIds: input.companyIds ?? [],
    branchIds: input.branchIds ?? [],
    assignedProductCategories: input.assignedProductCategories ?? [],
    assignedGodownIds: input.assignedGodownIds ?? [],
  };
  mockUsers.push(user);
  return toManagedUser(user);
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<ManagedUser> {
  const user = mockUsers.find((item) => item.id === id);
  if (!user) throw new Error("This staff account could not be found.");
  const email = input.email.trim().toLowerCase();
  if (mockUsers.some((item) => item.id !== id && item.email.toLowerCase() === email)) {
    throw new Error("A staff account already uses this email address.");
  }
  const permissions = permissionsForRole(input.roleName);
  if (permissions.length === 0) throw new Error("Choose an available role.");

  user.name = input.name.trim();
  user.email = email;
  user.roleName = input.roleName;
  user.permissions = permissions;
  if (input.companyIds) user.companyIds = input.companyIds;
  if (input.branchIds) user.branchIds = input.branchIds;
  if (input.assignedProductCategories) user.assignedProductCategories = input.assignedProductCategories;
  if (input.assignedGodownIds) user.assignedGodownIds = input.assignedGodownIds;
  return toManagedUser(user);
}

export async function setUserActive(id: string, active: boolean): Promise<ManagedUser> {
  const user = mockUsers.find((item) => item.id === id);
  if (!user) throw new Error("This staff account could not be found.");
  user.active = active;
  return toManagedUser(user);
}
