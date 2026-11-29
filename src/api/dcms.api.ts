import { apiClient, ApiError } from "@/infrastructure/api/client";
import { getAuthUser } from "@/infrastructure/auth/auth-store";
import { parseBarcodePayload } from "@/modules/barcode-scanner/services/gs1-parser";
import type {
  BarcodeLookupResult,
  DCDashboardSummary,
  DCGenerationRequest,
  DCGenerationResponse,
  DCHistoryQuery,
  DCValidationIssue,
  DCValidationResponse,
  DeliveryChallanRecord,
  DeliveryPerson,
  FailedDCRequest,
  OfflineQueueItem,
  PaginatedResult,
  ProductSearchItem,
} from "@/shared/types/dcms";
import { mockDCChallanRecords, mockDeliveryPersonnel, mockFailedDCRequests } from "./mock/dcms";
import { mockBatches, mockHospitals, mockProducts } from "./mock/masters";
import { mockCompanies, mockStockLocations } from "./mock/organisation";

/**
 * DCMS API Service Layer.
 *
 * Set VITE_USE_MOCK_API=false in production builds to route every call
 * exclusively to the FastAPI / Middleware backend via Axios (`apiClient`).
 * No component or hook imports directly from `src/api/mock/*`.
 */
const USE_MOCK_API = import.meta.env["VITE_USE_MOCK_API"] !== "false";

const submittedIdempotencyMap = new Map<string, DCGenerationResponse>();

function isDateExpired(expiryDate: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return expiryDate < today;
}

export async function getDCDashboardSummary(signal?: AbortSignal): Promise<DCDashboardSummary> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get<DCDashboardSummary>("/dashboard/dc-summary", {
      ...(signal ? { signal } : {}),
    });
    return data;
  }

  await new Promise((r) => setTimeout(r, 150));
  const today = new Date().toISOString().slice(0, 10);
  const todaysDcCount = mockDCChallanRecords.filter((d) => d.dcDate === today).length;
  const pendingDcCount = mockDCChallanRecords.filter(
    (d) => d.status === "draft" || d.status === "processing",
  ).length;
  const generatedDcCount = mockDCChallanRecords.filter(
    (d) => d.status === "generated" || d.status === "delivered" || d.status === "completed",
  ).length;

  return {
    todaysDcCount,
    pendingDcCount,
    generatedDcCount,
    failedRequestCount: mockFailedDCRequests.length,
    recentChallans: mockDCChallanRecords.slice(0, 5),
    activeGodownsCount: mockStockLocations.filter((l) => l.active).length,
  };
}

export async function getDeliveryPersonnel(
  params?: { search?: string; activeOnly?: boolean },
  signal?: AbortSignal,
): Promise<DeliveryPerson[]> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get<DeliveryPerson[]>("/delivery-personnel", {
      params,
      ...(signal ? { signal } : {}),
    });
    return data;
  }

  let list = [...mockDeliveryPersonnel];
  if (params?.activeOnly) {
    list = list.filter((dp) => dp.active);
  }
  if (params?.search?.trim()) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (dp) =>
        dp.name.toLowerCase().includes(q) ||
        dp.employeeCode.toLowerCase().includes(q) ||
        dp.phone.toLowerCase().includes(q),
    );
  }
  return list;
}

export async function createDeliveryPerson(
  input: Omit<DeliveryPerson, "id">,
): Promise<DeliveryPerson> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<DeliveryPerson>("/delivery-personnel", input);
    return data;
  }
  const created: DeliveryPerson = {
    ...input,
    id: `dp-${Date.now().toString(36)}`,
  };
  mockDeliveryPersonnel.push(created);
  return created;
}

export async function updateDeliveryPerson(
  id: string,
  patch: Partial<DeliveryPerson>,
): Promise<DeliveryPerson> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch<DeliveryPerson>(`/delivery-personnel/${id}`, patch);
    return data;
  }
  const target = mockDeliveryPersonnel.find((d) => d.id === id);
  if (!target) throw new ApiError("Delivery person not found.", 404);
  Object.assign(target, patch);
  return { ...target };
}

export async function searchProductsWithBatches(
  params?: { search?: string; category?: string; includeExpired?: boolean },
  signal?: AbortSignal,
): Promise<ProductSearchItem[]> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get<ProductSearchItem[]>("/products/batches-search", {
      params,
      ...(signal ? { signal } : {}),
    });
    return data;
  }

  await new Promise((r) => setTimeout(r, 80));
  const q = params?.search?.toLowerCase().trim() ?? "";

  let items: ProductSearchItem[] = mockBatches.map((b) => {
    const prod = mockProducts.find((p) => p.id === b.productId);
    const expired = b.status === "expired" || isDateExpired(b.expiryDate);
    return {
      productId: b.productId,
      code: b.productCode ?? prod?.code ?? "",
      name: b.productName,
      category: prod?.category ?? "Surgical Implants",
      batchId: b.id,
      batchNumber: b.batchNumber,
      expiryDate: b.expiryDate,
      availableQuantity: b.quantity,
      unit: prod?.unit ?? "PCS",
      godownId: b.stockLocationId,
      godownName: b.stockLocation,
      companyId: b.companyId,
      companyName: b.companyName,
      status: expired ? "expired" : b.status,
    };
  });

  if (!params?.includeExpired) {
    items = items.filter((i) => i.status !== "expired" && i.availableQuantity > 0);
  }
  if (params?.category && params.category !== "all") {
    items = items.filter((i) => i.category === params.category);
  }
  if (q) {
    items = items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.batchNumber.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q),
    );
  }
  return items;
}

export async function lookupBarcode(
  rawBarcode: string,
  signal?: AbortSignal,
): Promise<BarcodeLookupResult> {
  const parsed = parseBarcodePayload(rawBarcode);

  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<BarcodeLookupResult>(
      "/barcode/lookup",
      { raw: rawBarcode, parsed },
      { ...(signal ? { signal } : {}) },
    );
    return data;
  }

  await new Promise((r) => setTimeout(r, 120));
  const query = rawBarcode.trim().toLowerCase();
  const batchTerm = parsed.batchNumber?.toLowerCase() ?? "";
  const codeTerm = parsed.productCode?.toLowerCase() ?? "";

  const matchedBatch = mockBatches.find((b) => {
    if (batchTerm && b.batchNumber.toLowerCase() === batchTerm) return true;
    if (
      codeTerm &&
      (b.productCode?.toLowerCase() === codeTerm || b.batchNumber.toLowerCase() === codeTerm)
    ) {
      return true;
    }
    if (b.batchNumber.toLowerCase() === query || b.productCode?.toLowerCase() === query) {
      return true;
    }
    if (parsed.gtin && b.productCode && parsed.gtin.includes(b.productCode.replace(/-/g, ""))) {
      return true;
    }
    return false;
  });

  if (!matchedBatch) {
    return {
      found: false,
      expired: false,
      incrementRule: "increment",
      message: `Unknown barcode "${rawBarcode}". No matching product or batch was found.`,
    };
  }

  const product = mockProducts.find((p) => p.id === matchedBatch.productId);
  const effectiveExpiry = parsed.expiryDate ?? matchedBatch.expiryDate;
  const expired = matchedBatch.status === "expired" || isDateExpired(effectiveExpiry);

  const searchItem: ProductSearchItem = {
    productId: matchedBatch.productId,
    code: matchedBatch.productCode ?? product?.code ?? "",
    name: matchedBatch.productName,
    category: product?.category ?? "Surgical Implants",
    batchId: matchedBatch.id,
    batchNumber: matchedBatch.batchNumber,
    expiryDate: effectiveExpiry,
    availableQuantity: matchedBatch.quantity,
    unit: product?.unit ?? "PCS",
    godownId: matchedBatch.stockLocationId,
    godownName: matchedBatch.stockLocation,
    companyId: matchedBatch.companyId,
    companyName: matchedBatch.companyName,
    status: expired ? "expired" : matchedBatch.status,
  };

  return {
    found: true,
    expired,
    product: searchItem,
    serialNumber: parsed.serialNumber,
    incrementRule: "increment",
    message: expired
      ? `Batch ${matchedBatch.batchNumber} expired on ${effectiveExpiry} and cannot be added.`
      : undefined,
  };
}

export async function validateDeliveryChallan(
  request: { info: DCGenerationRequest["info"]; items: DCGenerationRequest["items"] },
  signal?: AbortSignal,
): Promise<DCValidationResponse> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<DCValidationResponse>(
      "/delivery-challans/validate",
      request,
      { ...(signal ? { signal } : {}) },
    );
    return data;
  }

  await new Promise((r) => setTimeout(r, 180));
  const issues: DCValidationIssue[] = [];

  const hospital = mockHospitals.find((h) => h.id === request.info.hospitalId);
  if (!hospital) {
    issues.push({ field: "hospitalId", step: 1, message: "Hospital selection is required." });
  } else if (!hospital.tallyLedgerReference) {
    issues.push({
      field: "hospitalId",
      step: 1,
      message: `Hospital "${hospital.name}": Invalid or missing Tally customer ledger mapping.`,
    });
  }

  const dp = mockDeliveryPersonnel.find((d) => d.id === request.info.deliveryPersonId && d.active);
  if (!dp) {
    issues.push({
      field: "deliveryPersonId",
      step: 1,
      message: "Active delivery person selection is required.",
    });
  }

  if (!request.info.dcDate) {
    issues.push({ field: "dcDate", step: 1, message: "Valid DC date is required." });
  }

  if (request.items.length === 0) {
    issues.push({
      field: "items",
      step: 2,
      message: "At least one product must be added to the Delivery Challan.",
    });
  }

  for (const item of request.items) {
    if (!item.batchNumber?.trim()) {
      issues.push({
        field: "batchNumber",
        step: 2,
        productId: item.productId,
        message: `${item.productName}: Batch number is missing.`,
      });
    }
    if (!item.expiryDate || isDateExpired(item.expiryDate)) {
      issues.push({
        field: "expiryDate",
        step: 2,
        productId: item.productId,
        message: `${item.productName} (${item.batchNumber}): Batch is expired or missing expiry date.`,
      });
    }
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      issues.push({
        field: "quantity",
        step: 2,
        productId: item.productId,
        message: `${item.productName}: Quantity must be greater than zero.`,
      });
    } else {
      const batch = mockBatches.find(
        (b) =>
          b.productId === item.productId &&
          b.batchNumber.toLowerCase() === item.batchNumber.toLowerCase(),
      );
      const stockAvailable = batch ? batch.quantity : item.availableQuantity;
      if (item.quantity > stockAvailable) {
        issues.push({
          field: "quantity",
          step: 2,
          productId: item.productId,
          message: `${item.productName}: Requested qty (${item.quantity}) exceeds available stock (${stockAvailable}).`,
        });
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    validatedAt: new Date().toISOString(),
    source: "backend",
  };
}

export async function saveDCDraft(
  request: DCGenerationRequest,
): Promise<DeliveryChallanRecord> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<DeliveryChallanRecord>(
      "/delivery-challans/drafts",
      request,
    );
    return data;
  }

  await new Promise((r) => setTimeout(r, 120));
  const user = getAuthUser();
  const hospital = mockHospitals.find((h) => h.id === request.info.hospitalId);
  const dp = mockDeliveryPersonnel.find((d) => d.id === request.info.deliveryPersonId);
  const comp = mockCompanies.find((c) => c.id === (request.info.companyId || hospital?.companyId));
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  const totalQuantity = request.items.reduce((sum, i) => sum + i.quantity, 0);

  if (request.draftId) {
    const existing = mockDCChallanRecords.find((d) => d.id === request.draftId);
    if (existing) {
      Object.assign(existing, {
        hospitalId: request.info.hospitalId,
        hospitalName: hospital?.name ?? existing.hospitalName,
        deliveryPersonId: request.info.deliveryPersonId,
        deliveryPersonName: dp?.name ?? existing.deliveryPersonName,
        dcDate: request.info.dcDate,
        referenceNumber: request.info.referenceNumber,
        patientName: request.info.patientName,
        hospitalReferenceNumber: request.info.hospitalReferenceNumber,
        notes: request.info.notes,
        items: request.items,
        productCount: request.items.length,
        totalQuantity,
        updatedAt: now,
      });
      return { ...existing };
    }
  }

  const draft: DeliveryChallanRecord = {
    id: `dc-draft-${Date.now().toString(36)}`,
    requestId: `DRAFT-${Date.now().toString(36).toUpperCase()}`,
    dcNumber: null,
    status: "draft",
    hospitalId: request.info.hospitalId,
    hospitalName: hospital?.name ?? "Unassigned Hospital",
    deliveryPersonId: request.info.deliveryPersonId,
    deliveryPersonName: dp?.name ?? "Unassigned",
    dcDate: request.info.dcDate,
    referenceNumber: request.info.referenceNumber,
    companyId: comp?.id ?? hospital?.companyId ?? "comp-jsm",
    companyName: comp?.name ?? hospital?.companyName ?? "Jai Sai Maruthi Surgicals",
    godownId: request.info.godownId,
    patientName: request.info.patientName,
    hospitalReferenceNumber: request.info.hospitalReferenceNumber,
    items: request.items,
    productCount: request.items.length,
    totalQuantity,
    createdById: user?.id ?? "u-001",
    createdByName: user?.name ?? "Staff",
    createdAt: now,
    updatedAt: now,
    tallyStatus: "not-queued",
    notes: request.info.notes,
    capabilities: { canPrint: false, canMarkDelivered: false, canConfirmDelivery: false },
  };
  mockDCChallanRecords.unshift(draft);
  return draft;
}

export async function generateDeliveryChallan(
  request: DCGenerationRequest,
): Promise<DCGenerationResponse> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<DCGenerationResponse>(
      "/delivery-challans/generate",
      request,
      { headers: { "Idempotency-Key": request.idempotencyKey } },
    );
    return data;
  }

  const existingResponse = submittedIdempotencyMap.get(request.idempotencyKey);
  if (existingResponse) {
    return existingResponse;
  }

  const validation = await validateDeliveryChallan({ info: request.info, items: request.items });
  if (!validation.valid) {
    throw new ApiError(validation.issues[0]?.message ?? "DC validation failed.", 422);
  }

  await new Promise((r) => setTimeout(r, 450));
  const user = getAuthUser();
  const hospital = mockHospitals.find((h) => h.id === request.info.hospitalId);
  const dp = mockDeliveryPersonnel.find((d) => d.id === request.info.deliveryPersonId);
  const comp = mockCompanies.find((c) => c.id === (request.info.companyId || hospital?.companyId));
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  const seq = mockDCChallanRecords.length + 916;
  const officialDcNumber = `DC/${comp?.code ?? "JSM"}/${new Date().getFullYear()}/${String(seq).padStart(4, "0")}`;
  const requestId = `REQ-DC-${new Date().getFullYear()}-${String(seq).padStart(4, "0")}`;

  const totalQuantity = request.items.reduce((sum, i) => sum + i.quantity, 0);
  const existingIdx = request.draftId
    ? mockDCChallanRecords.findIndex((d) => d.id === request.draftId)
    : -1;

  const challan: DeliveryChallanRecord = {
    id:
      existingIdx !== -1 ? mockDCChallanRecords[existingIdx]!.id : `dc-${Date.now().toString(36)}`,
    requestId,
    dcNumber: officialDcNumber,
    status: "generated",
    hospitalId: request.info.hospitalId,
    hospitalName: hospital?.name ?? "Hospital",
    deliveryPersonId: request.info.deliveryPersonId,
    deliveryPersonName: dp?.name ?? "Delivery Personnel",
    dcDate: request.info.dcDate,
    referenceNumber: request.info.referenceNumber,
    companyId: comp?.id ?? hospital?.companyId ?? "comp-jsm",
    companyName: comp?.name ?? hospital?.companyName ?? "Jai Sai Maruthi Surgicals",
    godownId: request.info.godownId ?? dp?.assignedGodownId,
    godownName: dp?.assignedGodownName,
    patientName: request.info.patientName,
    hospitalReferenceNumber: request.info.hospitalReferenceNumber,
    items: request.items,
    productCount: request.items.length,
    totalQuantity,
    createdById: user?.id ?? "u-001",
    createdByName: user?.name ?? "Staff",
    createdAt: now,
    updatedAt: now,
    tallyStatus: "posted",
    tallyVoucherId: `TLY-DC-${Math.floor(10000 + Math.random() * 90000)}`,
    notes: request.info.notes,
    capabilities: { canPrint: true, canMarkDelivered: true, canConfirmDelivery: false },
  };

  if (existingIdx !== -1) {
    mockDCChallanRecords[existingIdx] = challan;
  } else {
    mockDCChallanRecords.unshift(challan);
  }

  const response: DCGenerationResponse = {
    requestId,
    dcNumber: officialDcNumber,
    challan,
    tallyStatus: "posted",
    message: "Delivery Challan generated and staged for TallyPrime synchronization.",
  };

  submittedIdempotencyMap.set(request.idempotencyKey, response);
  return response;
}

export async function getDCHistory(
  query: DCHistoryQuery = {},
  signal?: AbortSignal,
): Promise<PaginatedResult<DeliveryChallanRecord>> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get<PaginatedResult<DeliveryChallanRecord>>(
      "/delivery-challans",
      { params: query, ...(signal ? { signal } : {}) },
    );
    return data;
  }

  await new Promise((r) => setTimeout(r, 80));
  let list = [...mockDCChallanRecords];

  if (query.status && query.status !== "all") {
    list = list.filter((d) => d.status === query.status);
  }
  if (query.createdById) {
    list = list.filter((d) => d.createdById === query.createdById);
  }
  if (query.deliveryPersonId) {
    list = list.filter((d) => d.deliveryPersonId === query.deliveryPersonId);
  }
  if (query.dateFrom) {
    list = list.filter((d) => d.dcDate >= query.dateFrom!);
  }
  if (query.dateTo) {
    list = list.filter((d) => d.dcDate <= query.dateTo!);
  }
  if (query.search?.trim()) {
    const q = query.search.toLowerCase().trim();
    list = list.filter(
      (d) =>
        (d.dcNumber?.toLowerCase().includes(q) ?? false) ||
        d.requestId.toLowerCase().includes(q) ||
        d.hospitalName.toLowerCase().includes(q) ||
        d.deliveryPersonName.toLowerCase().includes(q) ||
        (d.referenceNumber?.toLowerCase().includes(q) ?? false),
    );
  }

  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, query.pageSize ?? 10);
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;

  return {
    items: list.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function getDCDetails(
  id: string,
  signal?: AbortSignal,
): Promise<DeliveryChallanRecord> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get<DeliveryChallanRecord>(`/delivery-challans/${id}`, {
      ...(signal ? { signal } : {}),
    });
    return data;
  }

  await new Promise((r) => setTimeout(r, 80));
  const found = mockDCChallanRecords.find((d) => d.id === id || d.dcNumber === id);
  if (!found) throw new ApiError("Delivery Challan not found.", 404);
  return { ...found };
}

export async function markDCDelivered(
  id: string,
  deliveredBy?: string,
): Promise<DeliveryChallanRecord> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<DeliveryChallanRecord>(
      `/delivery-challans/${id}/mark-delivered`,
      { deliveredBy },
    );
    return data;
  }

  const challan = mockDCChallanRecords.find((d) => d.id === id);
  if (!challan) throw new ApiError("Delivery Challan not found.", 404);
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  challan.status = "delivered";
  challan.deliveredAt = now;
  challan.deliveredBy = deliveredBy ?? challan.deliveryPersonName;
  challan.updatedAt = now;
  challan.capabilities = { canPrint: true, canMarkDelivered: false, canConfirmDelivery: true };
  return { ...challan };
}

export async function confirmDCDelivery(
  id: string,
  payload: {
    acknowledgedBy: string;
    signatureDataUrl?: string | undefined;
    notes?: string | undefined;
  },
): Promise<DeliveryChallanRecord> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<DeliveryChallanRecord>(
      `/delivery-challans/${id}/confirm-delivery`,
      payload,
    );
    return data;
  }

  const challan = mockDCChallanRecords.find((d) => d.id === id);
  if (!challan) throw new ApiError("Delivery Challan not found.", 404);
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  challan.status = "completed";
  challan.acknowledgedBy = payload.acknowledgedBy;
  challan.acknowledgedAt = now;
  if (payload.signatureDataUrl) challan.signatureDataUrl = payload.signatureDataUrl;
  if (payload.notes) challan.notes = payload.notes;
  challan.updatedAt = now;
  challan.capabilities = { canPrint: true, canMarkDelivered: false, canConfirmDelivery: false };
  return { ...challan };
}

export async function getFailedDCRequests(signal?: AbortSignal): Promise<FailedDCRequest[]> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get<FailedDCRequest[]>("/delivery-challans/failed", {
      ...(signal ? { signal } : {}),
    });
    return data;
  }

  await new Promise((r) => setTimeout(r, 100));
  return [...mockFailedDCRequests];
}

export async function refreshFailedDCStatus(requestId: string): Promise<FailedDCRequest> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get<FailedDCRequest>(
      `/delivery-challans/failed/${requestId}/status`,
    );
    return data;
  }

  await new Promise((r) => setTimeout(r, 150));
  const item = mockFailedDCRequests.find((f) => f.requestId === requestId);
  if (!item) throw new ApiError("Failed request not found.", 404);
  return { ...item };
}

export async function verifyAndRetryFailedDC(requestId: string): Promise<{
  outcome: "retried" | "already-posted-reconciled" | "blocked-unsafe";
  message: string;
  dcNumber?: string | undefined;
}> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<{
      outcome: "retried" | "already-posted-reconciled" | "blocked-unsafe";
      message: string;
      dcNumber?: string | undefined;
    }>(`/delivery-challans/failed/${requestId}/verify-and-retry`);
    return data;
  }

  await new Promise((r) => setTimeout(r, 300));
  const idx = mockFailedDCRequests.findIndex((f) => f.requestId === requestId);
  if (idx === -1) throw new ApiError("Failed request not found.", 404);

  const req = mockFailedDCRequests[idx]!;
  if (
    req.tallyVerificationStatus === "unsupported" ||
    req.tallyVerificationStatus === "unverified"
  ) {
    return {
      outcome: "blocked-unsafe",
      message:
        "Safe retry blocked: Backend cannot verify whether the original transaction posted to TallyPrime. Manual Tally reconciliation required.",
    };
  }

  if (req.tallyVerificationStatus === "already-posted") {
    const reconciledDcNumber = `DC/JSS/2026/${String(mockDCChallanRecords.length + 916).padStart(4, "0")}`;
    mockFailedDCRequests.splice(idx, 1);
    return {
      outcome: "already-posted-reconciled",
      dcNumber: reconciledDcNumber,
      message: `Original transaction was already posted in TallyPrime. Reconciled without creating a duplicate (${reconciledDcNumber}).`,
    };
  }

  const newDcNumber = `DC/JSM/2026/${String(mockDCChallanRecords.length + 916).padStart(4, "0")}`;
  mockFailedDCRequests.splice(idx, 1);
  return {
    outcome: "retried",
    dcNumber: newDcNumber,
    message: `Verified not posted in TallyPrime. Retry succeeded and generated ${newDcNumber}.`,
  };
}

export async function syncOfflineBatch(
  items: OfflineQueueItem[],
): Promise<{ syncedIds: string[]; failed: Array<{ queueId: string; error: string }> }> {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post<{
      syncedIds: string[];
      failed: Array<{ queueId: string; error: string }>;
    }>("/sync/batch", { items });
    return data;
  }

  await new Promise((r) => setTimeout(r, 250));
  const syncedIds: string[] = [];
  for (const item of items) {
    syncedIds.push(item.queueId);
  }
  return { syncedIds, failed: [] };
}
