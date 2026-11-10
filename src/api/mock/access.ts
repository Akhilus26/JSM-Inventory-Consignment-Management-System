import type { AuthUser } from "@/types";
import { mockUsers } from "./auth";

export interface ManagedUser extends AuthUser {
  active: boolean;
}

export interface AccessRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  system: boolean;
}

export const permissionActions = ["view", "create", "edit", "delete", "approve", "export"] as const;

export type PermissionAction = (typeof permissionActions)[number];

export const productCategoryEntities = [
  { id: "Trauma", label: "Trauma Implants", description: "Plates, screws, interlocking nails & pins" },
  { id: "TTK", label: "TTK Heart Valves & Devices", description: "Cardiovascular prostheses & heart valves" },
  { id: "S&A (Disposables)", label: "S&A (Disposables)", description: "Surgical sutures, drapes & consumables" },
] as const;

export const permissionModules = [
  { key: "dashboard", label: "Dashboard" },
  { key: "organisation", label: "Organisation (Companies & Branches)" },
  { key: "users", label: "Users" },
  { key: "roles", label: "Roles & Permissions" },
  { key: "suppliers", label: "Suppliers" },
  { key: "products", label: "Products" },
  { key: "batches", label: "Batches" },
  { key: "hospitals", label: "Hospitals" },
  { key: "doctors", label: "Doctors" },
  { key: "godowns", label: "Godowns & Stock Locations" },
  { key: "inventory", label: "Inventory Management" },
  { key: "hospital-transactions", label: "Hospital Transactions" },
  { key: "approvals", label: "Approvals" },
  { key: "tally", label: "TallyPrime Integration" },
  { key: "reports", label: "Reports" },
  { key: "system", label: "System & Settings" },
] as const;

export const mockRoles: AccessRole[] = [
  {
    id: "role-super-admin",
    name: "Super Admin",
    description: "Full access to all application areas and administrative operations.",
    permissions: ["*"],
    system: true,
  },
  {
    id: "role-store-keeper",
    name: "Store Keeper",
    description: "Day-to-day stock receipts, issues, transfers, and inventory inspections.",
    permissions: [
      "dashboard:view",
      "products:view",
      "batches:view",
      "suppliers:view",
      "godowns:view",
      "inventory:view",
      "inventory:create",
      "inventory:edit",
      "hospital-transactions:view",
      "hospital-transactions:create",
      "hospital-transactions:edit",
      "reports:view",
      "reports:export",
    ],
    system: false,
  },
  {
    id: "role-branch-manager",
    name: "Branch Manager",
    description: "Branch operations supervisor with order and returns approval rights.",
    permissions: [
      "dashboard:view",
      "organisation:view",
      "products:view",
      "batches:view",
      "suppliers:view",
      "hospitals:view",
      "doctors:view",
      "godowns:view",
      "inventory:view",
      "inventory:create",
      "inventory:edit",
      "inventory:export",
      "hospital-transactions:view",
      "hospital-transactions:create",
      "hospital-transactions:edit",
      "hospital-transactions:approve",
      "hospital-transactions:export",
      "approvals:view",
      "approvals:approve",
      "reports:view",
      "reports:export",
    ],
    system: false,
  },
  {
    id: "role-hospital-coordinator",
    name: "Hospital Coordinator",
    description:
      "Field representative coordinating requisitions, deliveries, and usage confirmations.",
    permissions: [
      "dashboard:view",
      "products:view",
      "batches:view",
      "hospitals:view",
      "doctors:view",
      "hospital-transactions:view",
      "hospital-transactions:create",
      "hospital-transactions:edit",
      "reports:view",
    ],
    system: false,
  },
  {
    id: "role-tally-clerk",
    name: "Accounts & Tally Clerk",
    description: "Synchronises delivery, return, and receipt vouchers to TallyPrime companies.",
    permissions: [
      "dashboard:view",
      "organisation:view",
      "products:view",
      "hospitals:view",
      "suppliers:view",
      "hospital-transactions:view",
      "tally:view",
      "tally:create",
      "tally:edit",
      "tally:approve",
      "reports:view",
      "reports:export",
    ],
    system: false,
  },
];

export function permissionsForRole(roleName: string): string[] {
  return mockRoles.find((role) => role.name === roleName)?.permissions ?? [];
}

export function refreshMockUserPermissions() {
  for (const user of mockUsers) {
    user.permissions = permissionsForRole(user.roleName);
  }
}
