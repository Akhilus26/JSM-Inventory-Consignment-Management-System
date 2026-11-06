import { mockCashCollections, type CashCollectionRecord } from "./mock/approvals";

class CashCollectionApi {
  private collections: CashCollectionRecord[] = [...mockCashCollections];

  async getCashCollections(params?: {
    companyId?: string;
    hospitalId?: string;
    approvalStatus?: CashCollectionRecord["approvalStatus"];
    paymentMode?: CashCollectionRecord["paymentMode"];
  }): Promise<CashCollectionRecord[]> {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return this.collections.filter((rec) => {
      if (params?.companyId && rec.companyId !== params.companyId) return false;
      if (params?.hospitalId && rec.hospitalId !== params.hospitalId) return false;
      if (params?.approvalStatus && rec.approvalStatus !== params.approvalStatus) return false;
      if (params?.paymentMode && rec.paymentMode !== params.paymentMode) return false;
      return true;
    });
  }

  async createCashCollection(
    data: Omit<CashCollectionRecord, "id" | "collectionNumber" | "approvalStatus">,
  ): Promise<CashCollectionRecord> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const count = this.collections.length + 1;
    const newRecord: CashCollectionRecord = {
      ...data,
      id: `cc-${Date.now()}`,
      collectionNumber: `CC-2026-${String(count).padStart(4, "0")}`,
      approvalStatus: "pending",
    };
    this.collections.unshift(newRecord);
    return newRecord;
  }

  async approveCashCollection(
    id: string,
    approvedBy: string = "Finance Supervisor",
    tallyReference?: string,
  ): Promise<CashCollectionRecord> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const index = this.collections.findIndex((c) => c.id === id);
    if (index === -1) throw new Error("Cash collection record not found");

    const existing = this.collections[index]!;
    const updated: CashCollectionRecord = {
      ...existing,
      approvalStatus: "approved",
      approvedBy,
      tallyReference: tallyReference || `TLY-RCP-${Math.floor(1000 + Math.random() * 9000)}`,
    };
    this.collections[index] = updated;
    return updated;
  }

  async rejectCashCollection(id: string, _reason?: string): Promise<CashCollectionRecord> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const index = this.collections.findIndex((c) => c.id === id);
    if (index === -1) throw new Error("Cash collection record not found");

    const existing = this.collections[index]!;
    const updated: CashCollectionRecord = {
      ...existing,
      approvalStatus: "rejected",
    };
    this.collections[index] = updated;
    return updated;
  }
}

export const cashCollectionApi = new CashCollectionApi();
