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
  /** Normalized DCMS operational role if provided by backend. */
  appRole?: "ADMIN" | "OPERATOR" | "DELIVERY_PERSONNEL" | undefined;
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

// --- Access & Identity Types ---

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

export interface PermissionModule {
  key: string;
  label: string;
}

export const defaultPermissionModules: readonly PermissionModule[] = [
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

export interface ProductCategory {
  id: string;
  label: string;
  description?: string | undefined;
}

// --- Consignment & Hospital Transaction Types ---

export interface RequisitionItem {
  productId: string;
  productName: string;
  productCode: string;
  quantityRequested: number;
  assortedSizes?: string | undefined;
}

export interface HospitalRequisition {
  id: string;
  requisitionNumber: string;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  surgeryDate: string;
  surgeryType: string;
  companyId: string;
  companyName: string;
  items: RequisitionItem[];
  status: "pending" | "packed" | "dispatched" | "completed";
  notes?: string | undefined;
  createdAt: string;
}

export interface DeliveryItem {
  productId: string;
  productName: string;
  productCode: string;
  batchNumber: string;
  quantity: number;
  unit: string;
}

export interface HospitalDeliveryChallan {
  id: string;
  challanNumber: string;
  requisitionNumber?: string | undefined;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  patientName: string;
  hospitalReferenceNumber: string;
  surgeryDate: string;
  dispatchDate: string;
  deliveryPerson: string;
  companyId: string;
  companyName: string;
  items: DeliveryItem[];
  status: "pending" | "in-transit" | "delivered" | "acknowledged";
  acknowledgedBy?: string | undefined;
  acknowledgedAt?: string | undefined;
  notes?: string | undefined;
}

export interface ReturnItem {
  productId: string;
  productName: string;
  batchNumber: string;
  quantity: number;
  condition: "good" | "damaged";
}

export interface HospitalReturn {
  id: string;
  returnNumber: string;
  challanNumber: string;
  hospitalId: string;
  hospitalName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  companyId: string;
  companyName: string;
  returnDate: string;
  receivedBy: string;
  items: ReturnItem[];
  status: "pending-pickup" | "received-at-godown" | "inspected-and-approved" | "quarantined";
  packagingCondition?: "intact" | "compromised" | "opened" | undefined;
  inspectionNotes?: string | undefined;
  inspectedBy?: string | undefined;
  inspectedAt?: string | undefined;
  notes?: string | undefined;
}

export interface UsageConsumedItem {
  productId: string;
  productName: string;
  batchNumber: string;
  quantityUsed: number;
  quantityReturned: number;
}

export interface UsageConfirmationRecord {
  id: string;
  confirmationNumber: string;
  challanNumber: string;
  hospitalId: string;
  hospitalName: string;
  doctorName: string;
  surgeryDate: string;
  patientName: string;
  hospitalReferenceNumber: string;
  companyId: string;
  companyName: string;
  items: UsageConsumedItem[];
  confirmedBy: string;
  confirmedAt: string;
  status: "pending-confirmation" | "confirmed" | "billed";
  notes?: string | undefined;
}

export interface BillingRecord {
  id: string;
  billNumber: string;
  usageConfirmationNumber: string;
  challanNumber: string;
  hospitalId: string;
  hospitalName: string;
  companyId: string;
  companyName: string;
  date: string;
  itemCount: number;
  totalAmountEstimate: number;
  tallyVoucherReference?: string | undefined;
  status: "draft" | "queued-for-tally" | "synced-to-tally";
}

// --- Inventory & Stock Movement Types ---

export interface StockReceipt {
  id: string;
  grnNumber: string;
  supplierId: string;
  supplierName: string;
  companyId: string;
  companyName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  receivedDate: string;
  receivedBy: string;
  items: {
    productId: string;
    productName: string;
    productCode: string;
    batchNumber: string;
    expiryDate: string;
    quantity: number;
    unit: string;
  }[];
  notes?: string | undefined;
  status: "verified" | "draft";
}

export interface StockTransfer {
  id: string;
  transferNumber: string;
  companyId: string;
  companyName: string;
  sourceLocationId: string;
  sourceLocationName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  transferDate: string;
  transferredBy: string;
  items: {
    productId: string;
    productName: string;
    batchNumber: string;
    quantity: number;
  }[];
  status: "pending-approval" | "approved" | "rejected" | "in-transit" | "completed" | "cancelled";
  rejectionReason?: string | undefined;
  approvedBy?: string | undefined;
  approvedAt?: string | undefined;
  dispatchedAt?: string | undefined;
  completedAt?: string | undefined;
  notes?: string | undefined;
}

export interface DamagedStockItem {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  batchNumber: string;
  locationId: string;
  locationName: string;
  companyId: string;
  quantity: number;
  reportedDate: string;
  reportedBy: string;
  reason:
    | "Package Seal Broken"
    | "Sterility Compromised"
    | "Dropped / Dent"
    | "Supplier Defect"
    | "Other";
  status: "quarantined" | "written-off" | "returned-to-supplier";
}

// --- TallyPrime Accounting Integration Types ---

export type TallySyncStatus = "pending" | "processing" | "success" | "failed";

export type TallySyncType =
  | "master-product"
  | "master-supplier"
  | "master-hospital"
  | "master-batch"
  | "txn-receipt"
  | "txn-delivery"
  | "txn-return"
  | "txn-usage-invoice";

export interface TallyRecord {
  id: string;
  syncId: string;
  companyId: string;
  companyName: string;
  type: TallySyncType;
  title: string;
  voucherNumber: string;
  voucherDate: string;
  amount?: number | undefined;
  status: TallySyncStatus;
  payload: Record<string, unknown>;
  tallyVoucherId?: string | undefined;
  errorMessage?: string | undefined;
  retryCount: number;
  lastAttempt?: string | undefined;
  triggeredBy: string;
}

export interface CompanySyncHealth {
  companyId: string;
  companyName: string;
  endpointUrl: string;
  connectionStatus: "online" | "degraded" | "offline";
  lastSyncTimestamp: string;
  pendingCount: number;
  successCount: number;
  failedCount: number;
  totalSyncedCount: number;
}

// --- Operations & Approvals Types ---

export type ApprovalCategory =
  | "order"
  | "return"
  | "damaged-stock"
  | "stock-adjustment"
  | "stock-transfer";

export interface ApprovalRequest {
  id: string;
  approvalNumber: string;
  category: ApprovalCategory;
  title: string;
  referenceNumber: string;
  hospitalName?: string | undefined;
  companyId: string;
  companyName: string;
  requestedBy: string;
  requestedDate: string;
  amount?: number | undefined;
  status: "pending" | "approved" | "rejected";
  approverName?: string | undefined;
  actionDate?: string | undefined;
  comments?: string | undefined;
  rejectionReason?: string | undefined;
}

// --- System & Audit Types ---

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userName: string;
  userEmail: string;
  module: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "APPROVE" | "SYNC" | "LOGIN";
  ipAddress: string;
  entityType: string;
  entityId: string;
  description: string;
  beforeState?: Record<string, unknown> | undefined;
  afterState?: Record<string, unknown> | undefined;
}

export interface SystemSettings {
  tallyEndpoints: Array<{
    companyId: string;
    companyName: string;
    url: string;
    port: number;
    enabled: boolean;
  }>;
  syncIntervalMinutes: number;
  autoSyncEnabled: boolean;
  approvalThresholdAmount: number;
  requireMultiLevelForDamaged: boolean;
  emailNotificationsEnabled: boolean;
  auditRetentionDays: number;
}
