/**
 * Shared domain types.
 *
 * These are intentionally close to what the FastAPI + SQLAlchemy backend is
 * expected to return. Endpoint contracts not yet confirmed by the backend are
 * marked "integration placeholder" where used.
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  /** Display handle from the roles system, e.g. "Super Admin". */
  roleName: string;
  /** Permission strings as "module:action", e.g. "products:view". "*" = full access. */
  permissions: string[];
  avatarUrl?: string | undefined;
  /** Allowed Tally company IDs. Empty or undefined means all companies permitted. */
  companyIds?: string[] | undefined;
  /** Allowed branch IDs. Empty or undefined means all branches permitted. */
  branchIds?: string[] | undefined;
  /** Configurable product category/entity access (e.g., "Trauma", "TTK", "S&A (Disposables)"). */
  assignedProductCategories?: string[] | undefined;
  /** Assigned physical godowns across Kerala operations. */
  assignedGodownIds?: string[] | undefined;
}

export interface Company {
  id: string;
  code: string;
  name: string;
  tallyCompanyName: string;
  gstin?: string | undefined;
  address?: string | undefined;
  active: boolean;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  companyId: string;
  companyName?: string | undefined;
  phone?: string | undefined;
  email?: string | undefined;
  active: boolean;
}

export interface StockLocation {
  id: string;
  code: string;
  name: string;
  companyId: string;
  companyName?: string | undefined;
  branchId: string;
  branchName?: string | undefined;
  type: "central-warehouse" | "branch-godown" | "hospital-consignment";
  address?: string | undefined;
  contactPerson?: string | undefined;
  active: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export type StockStatus = "available" | "near-expiry" | "expired" | "damaged" | "reserved";

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  tallyLedgerReference?: string | undefined;
  companyId: string;
  companyName?: string | undefined;
  active: boolean;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  companyId: string;
  company: string;
  unit: string;
  tallyReference?: string | undefined;
  active: boolean;
}

export interface Batch {
  id: string;
  productId: string;
  productName: string;
  productCode?: string | undefined;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  stockLocationId: string;
  stockLocation: string;
  companyId: string;
  companyName: string;
  status: StockStatus;
}

export interface Hospital {
  id: string;
  name: string;
  city: string;
  address?: string | undefined;
  contactPerson: string;
  phone: string;
  email?: string | undefined;
  tallyLedgerReference?: string | undefined;
  companyId: string;
  companyName?: string | undefined;
  active: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  hospitalId: string;
  hospitalName?: string | undefined;
  phone?: string | undefined;
  email?: string | undefined;
  active: boolean;
}

export interface StockItem {
  id: string;
  productName: string;
  batchNumber: string;
  godown: string;
  quantity: number;
  expiryDate: string;
  status: StockStatus;
}

export interface StockMovement {
  id: string;
  dateTime: string;
  type: "receipt" | "transfer" | "delivery" | "return" | "adjustment";
  reference: string;
  productName: string;
  quantity: number;
  from: string;
  to: string;
  user: string;
}

export interface Delivery {
  id: string;
  challanNumber: string;
  hospitalName: string;
  date: string;
  itemCount: number;
  status: "pending" | "in-transit" | "delivered" | "confirmed";
}

export interface SyncRecord {
  id: string;
  voucherNumber: string;
  type: "delivery" | "return" | "receipt";
  attemptedAt: string;
  status: "pending" | "success" | "failed";
  message?: string;
}

export interface PendingAction {
  id: string;
  title: string;
  detail: string;
  module: string;
  count: number;
}

export interface ActivityItem {
  id: string;
  time: string;
  user: string;
  action: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
}
