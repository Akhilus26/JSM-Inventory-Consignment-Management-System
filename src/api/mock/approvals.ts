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

export const mockApprovals: ApprovalRequest[] = [
  {
    id: "apr-001",
    approvalNumber: "APR-2026-0041",
    category: "return",
    title: "Hospital Item Return · Distal Radius Locking Plate",
    referenceNumber: "RTN-2026-0218",
    hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    requestedBy: "George V.",
    requestedDate: "2026-11-03 17:10",
    status: "pending",
    comments: "Sterile pack inspection cleared. Requesting return credit authorization.",
  },
  {
    id: "apr-002",
    approvalNumber: "APR-2026-0042",
    category: "stock-transfer",
    title: "Stock Transfer · Trivandrum Central to Ernakulam Hub",
    referenceNumber: "TRF-2026-0089",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    requestedBy: "Anand S.",
    requestedDate: "2026-11-04 11:30",
    amount: 145000,
    status: "pending",
    comments: "Urgent inter-godown transfer of Femoral Stems (Sizes 3 & 4) for scheduled surgeries.",
  },
  {
    id: "apr-003",
    approvalNumber: "APR-2026-0040",
    category: "damaged-stock",
    title: "Damaged Stock Write-off · Bone Cement Dropped",
    referenceNumber: "DMG-0010",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    requestedBy: "Anand S.",
    requestedDate: "2026-10-29 09:15",
    status: "approved",
    approverName: "Operations Management",
    actionDate: "2026-10-29 14:00",
    comments: "Write-off approved. Damaged ampoule quarantined.",
  },
  {
    id: "apr-004",
    approvalNumber: "APR-2026-0039",
    category: "order",
    title: "Emergency Requisition · RCC Limb Salvage",
    referenceNumber: "RQ-2026-0332",
    hospitalName: "Regional Cancer Centre (RCC)",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    requestedBy: "Divya P.",
    requestedDate: "2026-10-27 10:00",
    status: "approved",
    approverName: "Operations Management",
    actionDate: "2026-10-27 11:15",
    comments: "Urgent procedure approved for dispatch.",
  },
];
