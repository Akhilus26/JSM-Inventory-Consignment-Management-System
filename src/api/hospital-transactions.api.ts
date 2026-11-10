import type {
  HospitalRequisition,
  HospitalDeliveryChallan,
  HospitalReturn,
  UsageConfirmationRecord,
  BillingRecord,
} from "@/types";
import {
  mockRequisitions,
  mockDeliveries,
  mockReturns,
  mockUsageConfirmations,
  mockBillingRecords,
} from "./mock/hospital-transactions";
import { mockMovementsList } from "./mock/inventory";

// Requisitions
export async function getRequisitions(): Promise<HospitalRequisition[]> {
  return [...mockRequisitions];
}

export async function createRequisition(
  input: Omit<HospitalRequisition, "id" | "requisitionNumber" | "createdAt">,
): Promise<HospitalRequisition> {
  const requisitionNumber = `RQ-${new Date().getFullYear()}-${String(mockRequisitions.length + 334).padStart(4, "0")}`;
  const req: HospitalRequisition = {
    ...input,
    id: `req-${Date.now().toString(36)}`,
    requisitionNumber,
    createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
  };
  mockRequisitions.unshift(req);
  return req;
}

export async function updateRequisitionStatus(
  id: string,
  status: HospitalRequisition["status"],
): Promise<HospitalRequisition> {
  const req = mockRequisitions.find((r) => r.id === id);
  if (!req) throw new Error("Requisition not found.");
  req.status = status;
  return { ...req };
}

// Deliveries
export async function getDeliveries(): Promise<HospitalDeliveryChallan[]> {
  return [...mockDeliveries];
}

export async function createDelivery(
  input: Omit<HospitalDeliveryChallan, "id" | "challanNumber">,
): Promise<HospitalDeliveryChallan> {
  const challanNumber = `CH-${new Date().getFullYear()}-${String(mockDeliveries.length + 913).padStart(4, "0")}`;
  const delivery: HospitalDeliveryChallan = {
    ...input,
    id: `del-${Date.now().toString(36)}`,
    challanNumber,
  };
  mockDeliveries.unshift(delivery);

  for (const item of input.items) {
    mockMovementsList.unshift({
      id: `mov-${Date.now().toString(36)}`,
      dateTime: new Date().toISOString().slice(0, 16).replace("T", " "),
      type: "delivery",
      reference: challanNumber,
      productName: item.productName,
      quantity: -item.quantity,
      from: "Central Godown",
      to: input.hospitalName,
      user: input.deliveryPerson,
    });
  }

  return delivery;
}

export async function acknowledgeDelivery(
  id: string,
  acknowledgedBy: string,
): Promise<HospitalDeliveryChallan> {
  const del = mockDeliveries.find((d) => d.id === id);
  if (!del) throw new Error("Delivery challan not found.");
  del.status = "acknowledged";
  del.acknowledgedBy = acknowledgedBy;
  del.acknowledgedAt = new Date().toISOString().slice(0, 16).replace("T", " ");
  return { ...del };
}

// Returns
export async function getReturns(): Promise<HospitalReturn[]> {
  return [...mockReturns];
}

export async function createReturn(
  input: Omit<HospitalReturn, "id" | "returnNumber">,
): Promise<HospitalReturn> {
  const returnNumber = `RTN-${new Date().getFullYear()}-${String(mockReturns.length + 219).padStart(4, "0")}`;
  const ret: HospitalReturn = {
    ...input,
    id: `rtn-${Date.now().toString(36)}`,
    returnNumber,
  };
  mockReturns.unshift(ret);

  for (const item of input.items) {
    mockMovementsList.unshift({
      id: `mov-${Date.now().toString(36)}`,
      dateTime: new Date().toISOString().slice(0, 16).replace("T", " "),
      type: "return",
      reference: returnNumber,
      productName: item.productName,
      quantity: item.quantity,
      from: input.hospitalName,
      to: input.destinationLocationName,
      user: input.receivedBy,
    });
  }

  return ret;
}

export async function updateReturnStatus(
  id: string,
  status: HospitalReturn["status"],
  details?: {
    packagingCondition?: HospitalReturn["packagingCondition"];
    inspectionNotes?: string;
    inspectedBy?: string;
  },
): Promise<HospitalReturn> {
  const ret = mockReturns.find((r) => r.id === id);
  if (!ret) throw new Error("Return record not found.");
  ret.status = status;
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  if (details?.packagingCondition) ret.packagingCondition = details.packagingCondition;
  if (details?.inspectionNotes) ret.inspectionNotes = details.inspectionNotes;
  if (status === "inspected-and-approved" || status === "quarantined") {
    ret.inspectedBy = details?.inspectedBy ?? "Quality Inspector";
    ret.inspectedAt = now;
  }
  return { ...ret };
}

// Usage Confirmation
export async function getUsageConfirmations(): Promise<UsageConfirmationRecord[]> {
  return [...mockUsageConfirmations];
}

export async function createUsageConfirmation(
  input: Omit<UsageConfirmationRecord, "id" | "confirmationNumber" | "confirmedAt">,
): Promise<UsageConfirmationRecord> {
  const confirmationNumber = `USG-${new Date().getFullYear()}-${String(mockUsageConfirmations.length + 105).padStart(4, "0")}`;
  const record: UsageConfirmationRecord = {
    ...input,
    id: `usg-${Date.now().toString(36)}`,
    confirmationNumber,
    confirmedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
  };
  mockUsageConfirmations.unshift(record);
  return record;
}

// Billing
export async function getBillingRecords(): Promise<BillingRecord[]> {
  return [...mockBillingRecords];
}

export async function createBillingRecord(
  input: Omit<BillingRecord, "id" | "billNumber">,
): Promise<BillingRecord> {
  const billNumber = `INV-${new Date().getFullYear()}-${String(mockBillingRecords.length + 882).padStart(4, "0")}`;
  const record: BillingRecord = {
    ...input,
    id: `bil-${Date.now().toString(36)}`,
    billNumber,
  };
  mockBillingRecords.unshift(record);
  return record;
}

