export type ApprovalCategory =
  "order" | "return" | "damaged-stock" | "stock-adjustment" | "cash-collection";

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

export interface CashCollectionRecord {
  id: string;
  collectionNumber: string;
  hospitalId: string;
  hospitalName: string;
  amount: number;
  collectionDate: string;
  collectedBy: string;
  paymentMode: "cash" | "cheque" | "neft-rtgs";
  reference: string;
  companyId: string;
  companyName: string;
  approvalStatus: "pending" | "approved" | "rejected";
  approvedBy?: string | undefined;
  tallyReference?: string | undefined;
  notes?: string | undefined;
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
    category: "cash-collection",
    title: "Cash Collection Receipt · KIMS Health OT Advance",
    referenceNumber: "CC-2026-0012",
    hospitalName: "KIMSHEALTH Hospital",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    requestedBy: "Ramesh K.",
    requestedDate: "2026-11-04 11:30",
    amount: 50000,
    status: "pending",
    comments: "Advance deposit received for high-flex knee replacement procedure.",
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

export const mockCashCollections: CashCollectionRecord[] = [
  {
    id: "cc-001",
    collectionNumber: "CC-2026-0012",
    hospitalId: "hosp-001",
    hospitalName: "KIMSHEALTH Hospital",
    amount: 50000,
    collectionDate: "2026-11-04",
    collectedBy: "Ramesh K.",
    paymentMode: "cash",
    reference: "RCPT-KIMS-8821",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    approvalStatus: "pending",
    notes: "OT advance deposit against THA procedure.",
  },
  {
    id: "cc-002",
    collectionNumber: "CC-2026-0011",
    hospitalId: "hosp-004",
    hospitalName: "SK Hospital",
    amount: 28500,
    collectionDate: "2026-11-02",
    collectedBy: "Anand S.",
    paymentMode: "cheque",
    reference: "CHQ-009812 (SBI)",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    approvalStatus: "approved",
    approvedBy: "Operations Management",
    tallyReference: "TLY-RCP-7712",
    notes: "Part payment against invoice INV-2026-0865.",
  },
];
