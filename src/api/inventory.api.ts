import type { StockItem, StockMovement } from "@/types";
import {
  mockStockItems,
  mockReceipts,
  mockTransfers,
  mockDamagedStock,
  mockMovementsList,
  type StockReceipt,
  type StockTransfer,
  type DamagedStockItem,
} from "./mock/inventory";
import { mockBatches } from "./mock/masters";

export async function getStockOverview(params?: {
  companyId?: string;
  locationId?: string;
  status?: string;
  search?: string;
}) {
  let list = [...mockStockItems];
  if (params?.companyId && params.companyId !== "all") {
    list = list.filter((i) => i.companyId === params.companyId);
  }
  if (params?.locationId && params.locationId !== "all") {
    list = list.filter((i) => i.locationId === params.locationId);
  }
  if (params?.status && params.status !== "all") {
    list = list.filter((i) => i.status === params.status);
  }
  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (i) =>
        i.productName.toLowerCase().includes(q) ||
        i.batchNumber.toLowerCase().includes(q) ||
        i.productCode.toLowerCase().includes(q) ||
        i.godown.toLowerCase().includes(q),
    );
  }
  return list;
}

export async function getReceipts(): Promise<StockReceipt[]> {
  return [...mockReceipts];
}

export async function createReceipt(
  input: Omit<StockReceipt, "id" | "grnNumber">,
): Promise<StockReceipt> {
  const grnNumber = `GRN-${new Date().getFullYear()}-${String(mockReceipts.length + 444).padStart(4, "0")}`;
  const receipt: StockReceipt = {
    ...input,
    id: `rec-${Date.now().toString(36)}`,
    grnNumber,
  };
  mockReceipts.unshift(receipt);

  // Update or add batches and stock items
  for (const item of input.items) {
    mockBatches.unshift({
      id: `bth-${Date.now().toString(36)}-${item.batchNumber}`,
      productId: item.productId,
      productName: item.productName,
      productCode: item.productCode,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate,
      quantity: item.quantity,
      stockLocationId: input.destinationLocationId,
      stockLocation: input.destinationLocationName,
      companyId: input.companyId,
      companyName: input.companyName,
      status: "available",
    });

    mockStockItems.unshift({
      id: `stk-${Date.now().toString(36)}-${item.batchNumber}`,
      productId: item.productId,
      productCode: item.productCode,
      productName: item.productName,
      batchNumber: item.batchNumber,
      godown: input.destinationLocationName,
      locationId: input.destinationLocationId,
      companyId: input.companyId,
      companyName: input.companyName,
      quantity: item.quantity,
      expiryDate: item.expiryDate,
      status: "available",
      unit: item.unit,
    });

    mockMovementsList.unshift({
      id: `mov-${Date.now().toString(36)}`,
      dateTime: new Date().toISOString().replace("T", " ").slice(0, 16),
      type: "receipt",
      reference: grnNumber,
      productName: item.productName,
      quantity: item.quantity,
      from: input.supplierName,
      to: input.destinationLocationName,
      user: input.receivedBy,
    });
  }

  return receipt;
}

export async function getTransfers(): Promise<StockTransfer[]> {
  return [...mockTransfers];
}

export async function createTransfer(
  input: Omit<StockTransfer, "id" | "transferNumber">,
): Promise<StockTransfer> {
  const transferNumber = `TRF-${new Date().getFullYear()}-${String(mockTransfers.length + 77).padStart(4, "0")}`;
  const transfer: StockTransfer = {
    ...input,
    id: `trf-${Date.now().toString(36)}`,
    transferNumber,
  };
  mockTransfers.unshift(transfer);

  for (const item of input.items) {
    mockMovementsList.unshift({
      id: `mov-${Date.now().toString(36)}`,
      dateTime: new Date().toISOString().replace("T", " ").slice(0, 16),
      type: "transfer",
      reference: transferNumber,
      productName: item.productName,
      quantity: item.quantity,
      from: input.sourceLocationName,
      to: input.destinationLocationName,
      user: input.transferredBy,
    });
  }

  return transfer;
}

export async function updateTransferStatus(
  id: string,
  status: StockTransfer["status"],
  details?: {
    rejectionReason?: string;
    approvedBy?: string;
  },
): Promise<StockTransfer> {
  const transfer = mockTransfers.find((t) => t.id === id);
  if (!transfer) throw new Error("Stock transfer request not found.");
  transfer.status = status;
  const now = new Date().toISOString().replace("T", " ").slice(0, 16);
  if (status === "approved") {
    transfer.approvedBy = details?.approvedBy ?? "Authorised Manager";
    transfer.approvedAt = now;
  } else if (status === "rejected") {
    transfer.rejectionReason = details?.rejectionReason ?? "Rejected by manager";
    transfer.approvedBy = details?.approvedBy ?? "Authorised Manager";
    transfer.approvedAt = now;
  } else if (status === "in-transit") {
    transfer.dispatchedAt = now;
  } else if (status === "completed") {
    transfer.completedAt = now;
  }
  return transfer;
}

export async function getDamagedStock(): Promise<DamagedStockItem[]> {
  return [...mockDamagedStock];
}

export async function reportDamagedStock(
  input: Omit<DamagedStockItem, "id">,
): Promise<DamagedStockItem> {
  const item: DamagedStockItem = {
    ...input,
    id: `dmg-${Date.now().toString(36)}`,
  };
  mockDamagedStock.unshift(item);

  mockMovementsList.unshift({
    id: `mov-${Date.now().toString(36)}`,
    dateTime: new Date().toISOString().replace("T", " ").slice(0, 16),
    type: "adjustment",
    reference: `DMG-${item.id.slice(-4).toUpperCase()}`,
    productName: item.productName,
    quantity: -item.quantity,
    from: item.locationName,
    to: "Damaged Stock Quarantine",
    user: item.reportedBy,
  });

  return item;
}

export async function getExpiredStock() {
  return mockStockItems.filter(
    (i) => i.status === "expired" || new Date(i.expiryDate) < new Date(),
  );
}

export async function getStockMovements(params?: {
  type?: string;
  search?: string;
}): Promise<StockMovement[]> {
  let list = [...mockMovementsList];
  if (params?.type && params.type !== "all") {
    list = list.filter((m) => m.type === params.type);
  }
  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (m) =>
        m.reference.toLowerCase().includes(q) ||
        m.productName.toLowerCase().includes(q) ||
        m.from.toLowerCase().includes(q) ||
        m.to.toLowerCase().includes(q) ||
        m.user.toLowerCase().includes(q),
    );
  }
  return list;
}

