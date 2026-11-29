import { beforeEach, describe, expect, it } from "vitest";
import {
  generateDeliveryChallan,
  lookupBarcode,
  validateDeliveryChallan,
  verifyAndRetryFailedDC,
} from "@/api/dcms.api";
import { processOfflineQueue } from "@/infrastructure/offline-sync/sync-engine";
import { parseBarcodePayload } from "@/modules/barcode-scanner/services/gs1-parser";
import { useDCWorkflowStore } from "@/shared/store/dc-workflow-store";
import { useOfflineSyncStore } from "@/shared/store/offline-sync-store";

describe("DCMS core logic, GS1 parser, Zustand stores, and safe retry", () => {
  beforeEach(() => {
    useDCWorkflowStore.getState().resetWorkflow();
  });

  it("parses bracketed GS1 DataMatrix / GS1-128 strings", () => {
    const parsed = parseBarcodePayload("(01)08901234567890(17)280630(10)LOT-2025-1049(21)SN901");
    expect(parsed.format).toBe("gs1-bracketed");
    expect(parsed.gtin).toBe("08901234567890");
    expect(parsed.expiryDate).toBe("2028-06-30");
    expect(parsed.batchNumber).toBe("LOT-2025-1049");
    expect(parsed.serialNumber).toBe("SN901");
  });

  it("parses raw FNC1 GS1 strings", () => {
    const parsed = parseBarcodePayload("]d201089012345678901729123110SCW-TI-8891\u001d21S123");
    expect(parsed.format).toBe("gs1-raw");
    expect(parsed.gtin).toBe("08901234567890");
    expect(parsed.expiryDate).toBe("2029-12-31");
    expect(parsed.batchNumber).toBe("SCW-TI-8891");
    expect(parsed.serialNumber).toBe("S123");
  });

  it("blocks expired batches and flags unknown barcodes on lookup", async () => {
    const validRes = await lookupBarcode("LOT-2025-1049");
    expect(validRes.found).toBe(true);
    expect(validRes.expired).toBe(false);
    expect(validRes.product?.code).toBe("HIP-STM-04");

    const expiredRes = await lookupBarcode("SCW-TI-7730");
    expect(expiredRes.found).toBe(true);
    expect(expiredRes.expired).toBe(true);

    const unknownRes = await lookupBarcode("DOES-NOT-EXIST-999");
    expect(unknownRes.found).toBe(false);
  });

  it("increments quantity on duplicate barcode scan in Zustand DC workflow store", () => {
    const store = useDCWorkflowStore.getState();
    const first = store.addOrIncrementItem({
      productId: "prod-001",
      productCode: "HIP-STM-04",
      productName: "Hip Prosthesis Stem (Size 4)",
      batchNumber: "LOT-2025-1049",
      expiryDate: "2028-06-30",
      quantity: 1,
      unit: "PCS",
      availableQuantity: 18,
      barcodeScanned: true,
    });
    expect(first.action).toBe("added");

    const second = useDCWorkflowStore.getState().addOrIncrementItem({
      productId: "prod-001",
      productCode: "HIP-STM-04",
      productName: "Hip Prosthesis Stem (Size 4)",
      batchNumber: "LOT-2025-1049",
      expiryDate: "2028-06-30",
      quantity: 1,
      unit: "PCS",
      availableQuantity: 18,
      barcodeScanned: true,
    });
    expect(second.action).toBe("incremented");
    expect(useDCWorkflowStore.getState().items[0]?.quantity).toBe(2);
  });

  it("validates DC items against stock and enforces idempotent DC generation", async () => {
    const validationFail = await validateDeliveryChallan({
      info: {
        hospitalId: "hosp-001",
        deliveryPersonId: "dp-001",
        dcDate: "2026-11-29",
      },
      items: [
        {
          productId: "prod-001",
          productCode: "HIP-STM-04",
          productName: "Hip Prosthesis Stem (Size 4)",
          batchNumber: "LOT-2025-1049",
          expiryDate: "2028-06-30",
          quantity: 999,
          unit: "PCS",
          availableQuantity: 18,
        },
      ],
    });
    expect(validationFail.valid).toBe(false);
    expect(validationFail.issues.some((i) => i.field === "quantity")).toBe(true);

    const request = {
      idempotencyKey: "test-idem-key-001",
      info: {
        hospitalId: "hosp-001",
        deliveryPersonId: "dp-001",
        dcDate: "2026-11-29",
      },
      items: [
        {
          productId: "prod-001",
          productCode: "HIP-STM-04",
          productName: "Hip Prosthesis Stem (Size 4)",
          batchNumber: "LOT-2025-1049",
          expiryDate: "2028-06-30",
          quantity: 2,
          unit: "PCS",
          availableQuantity: 18,
        },
      ],
    };

    const firstGen = await generateDeliveryChallan(request);
    const secondGen = await generateDeliveryChallan(request);
    expect(firstGen.dcNumber).toMatch(/^DC\//);
    expect(secondGen.dcNumber).toBe(firstGen.dcNumber);
  });

  it("enforces safe retry semantics on failed DC requests", async () => {
    const alreadyPosted = await verifyAndRetryFailedDC("REQ-DC-FAIL-7718");
    expect(alreadyPosted.outcome).toBe("already-posted-reconciled");

    const safeRetry = await verifyAndRetryFailedDC("REQ-DC-FAIL-7721");
    expect(safeRetry.outcome).toBe("retried");
    expect(safeRetry.dcNumber).toBeTruthy();
  });

  it("deduplicates and synchronizes offline queue items in sequence order", async () => {
    const offlineStore = useOfflineSyncStore.getState();
    offlineStore.setOnline(true);

    const a = offlineStore.enqueueItem({
      idempotencyKey: "scan-dup-1",
      type: "barcode-scan",
      summary: "Scan 1",
      payload: { raw: "HIP-STM-04" },
    });
    const dup = offlineStore.enqueueItem({
      idempotencyKey: "scan-dup-1",
      type: "barcode-scan",
      summary: "Scan 1",
      payload: { raw: "HIP-STM-04" },
    });
    expect(a.enqueued).toBe(true);
    expect(dup.enqueued).toBe(false);

    const syncRes = await processOfflineQueue();
    expect(syncRes.syncedCount).toBeGreaterThanOrEqual(1);
    expect(syncRes.failedCount).toBe(0);
  });
});
