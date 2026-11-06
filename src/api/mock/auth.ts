import type { AuthUser } from "@/types";

/**
 * Mock users for Stages 1–2, standing in for the FastAPI + MySQL backend.
 * Replace with real `GET /users` data once the backend is live.
 *
 * Demo credentials (mock stage only):
 *   superadmin@jsm.local / Jsm@2026  → full access
 *   storekeeper@jsm.local / Jsm@2026 → limited demo permissions
 */

export type MockUser = AuthUser & { password: string; active: boolean };

export const mockUsers: MockUser[] = [
  {
    id: "u-001",
    name: "Super Admin",
    email: "superadmin@jsm.local",
    password: "Jsm@2026",
    active: true,
    roleName: "Super Admin",
    permissions: ["*"],
    companyIds: ["comp-jsm", "comp-jss", "comp-jsp"],
    branchIds: [
      "br-tvm-central",
      "br-tvm-south",
      "br-tvm-north",
      "br-ernakulam",
      "br-calicut",
      "br-bangalore",
      "br-hyderabad",
    ],
  },
  {
    id: "u-002",
    name: "Suresh Kumar",
    email: "storekeeper@jsm.local",
    password: "Jsm@2026",
    active: true,
    roleName: "Store Keeper",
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
    companyIds: ["comp-jsm"],
    branchIds: ["br-tvm-central"],
  },
  {
    id: "u-003",
    name: "Ramesh K.",
    email: "ramesh@jsm.local",
    password: "Jsm@2026",
    active: true,
    roleName: "Hospital Coordinator",
    permissions: [
      "dashboard:view",
      "products:view",
      "batches:view",
      "hospitals:view",
      "doctors:view",
      "hospital-transactions:view",
      "hospital-transactions:create",
      "hospital-transactions:edit",
      "cash-collection:view",
      "cash-collection:create",
      "reports:view",
    ],
    companyIds: ["comp-jsm"],
    branchIds: ["br-tvm-central", "br-tvm-south"],
  },
  {
    id: "u-004",
    name: "Divya P.",
    email: "divya@jaisom.local",
    password: "Jsm@2026",
    active: true,
    roleName: "Branch Manager",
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
      "cash-collection:view",
      "cash-collection:approve",
      "reports:view",
      "reports:export",
    ],
    companyIds: ["comp-jsp"],
    branchIds: ["br-calicut"],
  },
  {
    id: "u-005",
    name: "Anand S.",
    email: "anand@jsm.local",
    password: "Jsm@2026",
    active: true,
    roleName: "Accounts & Tally Clerk",
    permissions: [
      "dashboard:view",
      "organisation:view",
      "products:view",
      "hospitals:view",
      "suppliers:view",
      "hospital-transactions:view",
      "cash-collection:view",
      "cash-collection:create",
      "tally:view",
      "tally:create",
      "tally:edit",
      "tally:approve",
      "reports:view",
      "reports:export",
    ],
    companyIds: ["comp-jsm", "comp-jss", "comp-jsp"],
    branchIds: ["br-tvm-central", "br-ernakulam", "br-calicut"],
  },
];

export const demoCredentials = {
  email: "superadmin@jsm.local",
  password: "Jsm@2026",
};

/** Strips the mock password before the user object leaves the API layer. */
export function toAuthUser(mock: MockUser): AuthUser {
  const { password: _password, ...user } = mock;
  return user;
}
