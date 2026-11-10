import type {
  CompanySyncHealth,
  TallyRecord,
  TallySyncStatus,
  TallySyncType,
} from "@/types";
import {
  mockCompanyHealth,
  mockTallyRecords,
} from "./mock/tally";

class TallyApi {
  private records: TallyRecord[] = [...mockTallyRecords];
  private health: CompanySyncHealth[] = [...mockCompanyHealth];

  async getHealth(): Promise<CompanySyncHealth[]> {
    await new Promise((r) => setTimeout(r, 60));
    // Recalculate dynamic counts
    return this.health.map((h) => {
      const companyRecords = this.records.filter((r) => r.companyId === h.companyId);
      const pending = companyRecords.filter((r) => r.status === "pending").length;
      const failed = companyRecords.filter((r) => r.status === "failed").length;
      const success = companyRecords.filter((r) => r.status === "success").length;
      return {
        ...h,
        pendingCount: pending,
        failedCount: failed,
        successCount: success,
        totalSyncedCount: success,
      };
    });
  }

  async getRecords(params?: {
    companyId?: string;
    status?: TallySyncStatus;
    type?: TallySyncType | "all";
    search?: string;
  }): Promise<TallyRecord[]> {
    await new Promise((r) => setTimeout(r, 80));
    return this.records.filter((rec) => {
      if (params?.companyId && params.companyId !== "all" && rec.companyId !== params.companyId) {
        return false;
      }
      if (params?.status && rec.status !== params.status) {
        return false;
      }
      if (params?.type && params.type !== "all" && rec.type !== params.type) {
        return false;
      }
      if (params?.search && params.search.trim()) {
        const q = params.search.toLowerCase();
        const mSync = rec.syncId.toLowerCase().includes(q);
        const mVch = rec.voucherNumber.toLowerCase().includes(q);
        const mTitle = rec.title.toLowerCase().includes(q);
        const mErr = rec.errorMessage?.toLowerCase().includes(q) ?? false;
        const mTallyId = rec.tallyVoucherId?.toLowerCase().includes(q) ?? false;
        if (!mSync && !mVch && !mTitle && !mErr && !mTallyId) return false;
      }
      return true;
    });
  }

  async retryRecord(id: string): Promise<TallyRecord> {
    await new Promise((r) => setTimeout(r, 120));
    const idx = this.records.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error("Sync record not found");

    const existing = this.records[idx]!;
    // Simulate successful resolution on retry
    const updated: TallyRecord = {
      ...existing,
      status: "success",
      tallyVoucherId: `TLY-RETRY-${Math.floor(10000 + Math.random() * 90000)}`,
      retryCount: existing.retryCount + 1,
      lastAttempt: new Date().toISOString().slice(0, 16).replace("T", " "),
      errorMessage: undefined,
    };
    this.records[idx] = updated;
    return updated;
  }

  async bulkRetryFailed(companyId?: string): Promise<{ retriedCount: number }> {
    await new Promise((r) => setTimeout(r, 200));
    let count = 0;
    this.records = this.records.map((r) => {
      if (
        r.status === "failed" &&
        (!companyId || companyId === "all" || r.companyId === companyId)
      ) {
        count++;
        return {
          ...r,
          status: "success",
          tallyVoucherId: `TLY-BULK-${Math.floor(10000 + Math.random() * 90000)}`,
          retryCount: r.retryCount + 1,
          lastAttempt: new Date().toISOString().slice(0, 16).replace("T", " "),
          errorMessage: undefined,
        };
      }
      return r;
    });
    return { retriedCount: count };
  }

  async triggerCompanySync(companyId: string): Promise<{ processedCount: number }> {
    await new Promise((r) => setTimeout(r, 150));
    let count = 0;
    this.records = this.records.map((r) => {
      if (r.companyId === companyId && r.status === "pending") {
        count++;
        return {
          ...r,
          status: "success",
          tallyVoucherId: `TLY-AUTO-${Math.floor(10000 + Math.random() * 90000)}`,
          lastAttempt: new Date().toISOString().slice(0, 16).replace("T", " "),
        };
      }
      return r;
    });
    return { processedCount: count };
  }

  async updatePayloadAndRetry(
    id: string,
    newPayload: Record<string, unknown>,
  ): Promise<TallyRecord> {
    await new Promise((r) => setTimeout(r, 150));
    const idx = this.records.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error("Sync record not found");

    const existing = this.records[idx]!;
    const updated: TallyRecord = {
      ...existing,
      payload: newPayload,
      status: "success",
      tallyVoucherId: `TLY-PAYLOAD-${Math.floor(10000 + Math.random() * 90000)}`,
      retryCount: existing.retryCount + 1,
      lastAttempt: new Date().toISOString().slice(0, 16).replace("T", " "),
      errorMessage: undefined,
    };
    this.records[idx] = updated;
    return updated;
  }
}

export const tallyApi = new TallyApi();
