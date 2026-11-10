import type { ApprovalCategory, ApprovalRequest } from "@/types";
import { mockApprovals } from "./mock/approvals";

class ApprovalsApi {
  private approvals: ApprovalRequest[] = [...mockApprovals];

  async getApprovals(params?: {
    category?: ApprovalCategory;
    status?: ApprovalRequest["status"];
    companyId?: string;
  }): Promise<ApprovalRequest[]> {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return this.approvals.filter((req) => {
      if (params?.category && req.category !== params.category) return false;
      if (params?.status && req.status !== params.status) return false;
      if (params?.companyId && req.companyId !== params.companyId) return false;
      return true;
    });
  }

  async getApprovalById(id: string): Promise<ApprovalRequest | undefined> {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return this.approvals.find((a) => a.id === id);
  }

  async approveRequest(
    id: string,
    comments?: string,
    approverName: string = "Operations Manager",
  ): Promise<ApprovalRequest> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const index = this.approvals.findIndex((a) => a.id === id);
    if (index === -1) throw new Error("Approval request not found");

    const existing = this.approvals[index]!;
    const updated: ApprovalRequest = {
      ...existing,
      status: "approved",
      approverName,
      actionDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      comments: comments || existing.comments,
    };
    this.approvals[index] = updated;
    return updated;
  }

  async rejectRequest(
    id: string,
    reason: string,
    approverName: string = "Operations Manager",
  ): Promise<ApprovalRequest> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const index = this.approvals.findIndex((a) => a.id === id);
    if (index === -1) throw new Error("Approval request not found");

    const existing = this.approvals[index]!;
    const updated: ApprovalRequest = {
      ...existing,
      status: "rejected",
      approverName,
      actionDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      rejectionReason: reason,
    };
    this.approvals[index] = updated;
    return updated;
  }
}

export const approvalsApi = new ApprovalsApi();
