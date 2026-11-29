/**
 * Delivery Challan Management System (DCMS) Domain Types & Contracts.
 *
 * Typed to align with the FastAPI + PostgreSQL/MySQL middleware and
 * TallyPrime HTTP/XML staging pipeline. Frontend never generates official
 * backend/Tally DC numbers or communicates directly with TallyPrime port 9000.
 */

export type AppRole = "ADMIN" | "OPERATOR" | "DELIVERY_PERSONNEL";

export type DCStatus =
  | "draft"
  | "processing"
  | "generated"
  | "delivered"
  | "completed"
  | "failed"
  | "cancelled";

export type TallyPostingStatus = "not-queued" | "pending" | "posted" | "failed";

export interface DeliveryPerson {
  id: string;
  employeeCode: string;
  name: string;
  phone: string;
  email?: string | undefined;
  assignedGodownId?: string | undefined;
  assignedGodownName?: string | undefined;
  companyId?: string | undefined;
  active: boolean;
}

export interface ProductSearchItem {
  productId: string;
  code: string;
  name: string;
  category: string;
  batchId: string;
  batchNumber: string;
  expiryDate: string;
  availableQuantity: number;
  unit: string;
  godownId: string;
  godownName: string;
  companyId: string;
  companyName: string;
  status: "available" | "near-expiry" | "expired" | "damaged" | "reserved";
}

export interface DCWorkflowItem {
  productId: string;
  productCode: string;
  productName: string;
  category?: string | undefined;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  unit: string;
  availableQuantity: number;
  barcodeScanned?: boolean | undefined;
  gs1Raw?: string | undefined;
  serialNumber?: string | undefined;
}

export interface DCInfoDraft {
  hospitalId: string;
  hospitalName?: string | undefined;
  deliveryPersonId: string;
  deliveryPersonName?: string | undefined;
  dcDate: string;
  referenceNumber?: string | undefined;
  companyId?: string | undefined;
  godownId?: string | undefined;
  doctorId?: string | undefined;
  patientName?: string | undefined;
  hospitalReferenceNumber?: string | undefined;
  notes?: string | undefined;
}

export interface DeliveryChallanRecord {
  id: string;
  requestId: string;
  /** Official DC number returned by backend/Tally. Null for drafts or failed requests. */
  dcNumber: string | null;
  status: DCStatus;
  hospitalId: string;
  hospitalName: string;
  deliveryPersonId: string;
  deliveryPersonName: string;
  dcDate: string;
  referenceNumber?: string | undefined;
  companyId: string;
  companyName: string;
  godownId?: string | undefined;
  godownName?: string | undefined;
  doctorId?: string | undefined;
  doctorName?: string | undefined;
  patientName?: string | undefined;
  hospitalReferenceNumber?: string | undefined;
  items: DCWorkflowItem[];
  productCount: number;
  totalQuantity: number;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  tallyStatus: TallyPostingStatus;
  tallyVoucherId?: string | undefined;
  deliveredAt?: string | undefined;
  deliveredBy?: string | undefined;
  acknowledgedBy?: string | undefined;
  acknowledgedAt?: string | undefined;
  signatureDataUrl?: string | undefined;
  notes?: string | undefined;
  capabilities?:
    | {
        canPrint: boolean;
        canMarkDelivered: boolean;
        canConfirmDelivery: boolean;
      }
    | undefined;
}

export interface DCValidationIssue {
  field: string;
  step: 1 | 2;
  productId?: string | undefined;
  message: string;
}

export interface DCValidationResponse {
  valid: boolean;
  issues: DCValidationIssue[];
  validatedAt: string;
  source: "backend" | "client-fallback";
}

export interface DCGenerationRequest {
  idempotencyKey: string;
  draftId?: string | undefined;
  info: DCInfoDraft;
  items: DCWorkflowItem[];
}

export interface DCGenerationResponse {
  requestId: string;
  dcNumber: string;
  challan: DeliveryChallanRecord;
  tallyStatus: TallyPostingStatus;
  message: string;
}

export interface FailedDCRequest {
  requestId: string;
  challanId?: string | undefined;
  idempotencyKey: string;
  dcDate: string;
  hospitalId: string;
  hospitalName: string;
  deliveryPersonName: string;
  productCount: number;
  totalQuantity: number;
  errorCode: string;
  errorMessage: string;
  failureStatus: "tally-post-failed" | "timeout" | "validation-conflict" | "network-error";
  tallyVerificationStatus:
    | "unverified"
    | "confirmed-not-posted"
    | "already-posted"
    | "unsupported";
  timestamp: string;
  retryCount: number;
  payloadSnapshot: Record<string, unknown>;
}

export type BarcodeScannerState =
  | "ready"
  | "scanning"
  | "product-found"
  | "product-added"
  | "unknown-barcode"
  | "expired-product"
  | "network-error";

export interface ParsedGS1Data {
  raw: string;
  format: "gs1-bracketed" | "gs1-raw" | "plain";
  gtin?: string | undefined;
  productCode?: string | undefined;
  batchNumber?: string | undefined;
  expiryDate?: string | undefined;
  serialNumber?: string | undefined;
}

export interface BarcodeLookupResult {
  found: boolean;
  expired: boolean;
  product?: ProductSearchItem | undefined;
  serialNumber?: string | undefined;
  incrementRule: "increment" | "new-line";
  message?: string | undefined;
}

export interface OfflineQueueItem {
  queueId: string;
  idempotencyKey: string;
  type: "barcode-scan" | "dc-draft" | "delivery-ack" | "return-scan";
  createdAt: string;
  sequence: number;
  status: "queued" | "syncing" | "synced" | "failed";
  errorMessage?: string | undefined;
  summary: string;
  payload: Record<string, unknown>;
}

export interface DCDashboardSummary {
  todaysDcCount: number;
  pendingDcCount: number;
  generatedDcCount: number;
  failedRequestCount: number;
  recentChallans: DeliveryChallanRecord[];
  activeGodownsCount: number;
}

export interface DCHistoryQuery {
  search?: string | undefined;
  status?: DCStatus | "all" | undefined;
  dateFrom?: string | undefined;
  dateTo?: string | undefined;
  createdById?: string | undefined;
  deliveryPersonId?: string | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
