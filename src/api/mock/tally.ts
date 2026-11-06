export type TallySyncStatus = "pending" | "processing" | "success" | "failed";

export type TallySyncType =
  | "master-product"
  | "master-supplier"
  | "master-hospital"
  | "master-batch"
  | "txn-receipt"
  | "txn-delivery"
  | "txn-return"
  | "txn-usage-invoice"
  | "txn-cash-receipt";

export interface TallyRecord {
  id: string;
  syncId: string;
  companyId: string;
  companyName: string;
  type: TallySyncType;
  title: string;
  voucherNumber: string;
  voucherDate: string;
  amount?: number | undefined;
  status: TallySyncStatus;
  payload: Record<string, unknown>;
  tallyVoucherId?: string | undefined;
  errorMessage?: string | undefined;
  retryCount: number;
  lastAttempt?: string | undefined;
  triggeredBy: string;
}

export interface CompanySyncHealth {
  companyId: string;
  companyName: string;
  endpointUrl: string;
  connectionStatus: "online" | "degraded" | "offline";
  lastSyncTimestamp: string;
  pendingCount: number;
  successCount: number;
  failedCount: number;
  totalSyncedCount: number;
}

export const mockCompanyHealth: CompanySyncHealth[] = [
  {
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    endpointUrl: "http://tally-srv-tvm.local:9000",
    connectionStatus: "online",
    lastSyncTimestamp: "2026-11-06 14:15",
    pendingCount: 2,
    successCount: 420,
    failedCount: 1,
    totalSyncedCount: 423,
  },
  {
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    endpointUrl: "http://tally-srv-ernakulam.local:9000",
    connectionStatus: "online",
    lastSyncTimestamp: "2026-11-06 13:40",
    pendingCount: 1,
    successCount: 215,
    failedCount: 2,
    totalSyncedCount: 218,
  },
  {
    companyId: "comp-jsp",
    companyName: "Jaisom Pharma",
    endpointUrl: "http://tally-srv-blr.local:9000",
    connectionStatus: "online",
    lastSyncTimestamp: "2026-11-06 12:05",
    pendingCount: 0,
    successCount: 142,
    failedCount: 0,
    totalSyncedCount: 142,
  },
];

export const mockTallyRecords: TallyRecord[] = [
  {
    id: "tl-001",
    syncId: "TL-SYNC-9901",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    type: "txn-usage-invoice",
    title: "Hospital Usage Tax Invoice · KIMS Health",
    voucherNumber: "INV-2026-0891",
    voucherDate: "2026-11-04",
    amount: 145000,
    status: "success",
    tallyVoucherId: "TLY-VCH-88129",
    retryCount: 0,
    lastAttempt: "2026-11-04 15:30",
    triggeredBy: "Automated Webhook",
    payload: {
      VoucherType: "Sales",
      PartyName: "KIMS Health Care Pvt Ltd",
      LedgerName: "Consignment Sales - Implants",
      Amount: 145000,
      ChallanRef: "DC-2026-1102",
      Items: [{ Code: "JSM-IMP-001", Batch: "B24-1102", Qty: 1, Rate: 145000 }],
    },
  },
  {
    id: "tl-002",
    syncId: "TL-SYNC-9902",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    type: "txn-receipt",
    title: "Goods Receipt Note / Purchase Voucher",
    voucherNumber: "GRN-2026-0412",
    voucherDate: "2026-11-03",
    amount: 320000,
    status: "success",
    tallyVoucherId: "TLY-PUR-33012",
    retryCount: 0,
    lastAttempt: "2026-11-03 16:45",
    triggeredBy: "Anand S.",
    payload: {
      VoucherType: "Purchase",
      Supplier: "Stryker India Pvt Ltd",
      Godown: "Ernakulam Central Hub",
      Amount: 320000,
    },
  },
  {
    id: "tl-003",
    syncId: "TL-SYNC-9903",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    type: "txn-cash-receipt",
    title: "Bank Receipt Voucher · KIMS Health",
    voucherNumber: "CC-2026-0012",
    voucherDate: "2026-11-04",
    amount: 50000,
    status: "pending",
    retryCount: 0,
    triggeredBy: "Finance Queue",
    payload: {
      VoucherType: "Receipt",
      Ledger: "KIMS Health Care Pvt Ltd",
      Bank: "Cash in Hand Account",
      Amount: 50000,
    },
  },
  {
    id: "tl-004",
    syncId: "TL-SYNC-9904",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    type: "txn-delivery",
    title: "Delivery Challan Outward · AIMS Hospital",
    voucherNumber: "DC-2026-1101",
    voucherDate: "2026-11-02",
    amount: 98000,
    status: "pending",
    retryCount: 0,
    triggeredBy: "George V.",
    payload: {
      VoucherType: "Delivery Note",
      Hospital: "Amrita Institute of Medical Sciences",
      Godown: "Consignment Stock - AIMS",
      Amount: 98000,
    },
  },
  {
    id: "tl-005",
    syncId: "TL-SYNC-9905",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    type: "txn-return",
    title: "Material Return Voucher · RCC TVM",
    voucherNumber: "RTN-2026-0219",
    voucherDate: "2026-11-04",
    amount: 45000,
    status: "pending",
    retryCount: 0,
    triggeredBy: "Divya P.",
    payload: {
      VoucherType: "Material In",
      SourceGodown: "Consignment - RCC",
      DestinationGodown: "TVM - Main Godown",
      Amount: 45000,
    },
  },
  {
    id: "tl-006",
    syncId: "TL-SYNC-9906",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    type: "master-hospital",
    title: "Ledger Creation · Baby Memorial Hospital",
    voucherNumber: "M-HOSP-003",
    voucherDate: "2026-11-01",
    status: "failed",
    errorMessage:
      "Tally server returned XML error: 'State Code' is mandatory for Sundry Debtors ledger under GST configuration.",
    retryCount: 2,
    lastAttempt: "2026-11-05 10:20",
    triggeredBy: "Admin System",
    payload: {
      Action: "CreateLedger",
      Name: "Baby Memorial Hospital Ltd",
      Parent: "Sundry Debtors",
      GSTIN: "32AAACB0000A1Z5",
      State: "",
    },
  },
  {
    id: "tl-007",
    syncId: "TL-SYNC-9907",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    type: "txn-usage-invoice",
    title: "Surgery Invoice · Medical Trust Hospital",
    voucherNumber: "INV-2026-0870",
    voucherDate: "2026-10-31",
    amount: 112000,
    status: "failed",
    errorMessage:
      "Cannot post voucher: Stock item 'Bipolar Hip Prosthesis' has zero closing balance in Godown 'Ernakulam - Consignment'.",
    retryCount: 1,
    lastAttempt: "2026-11-04 11:15",
    triggeredBy: "Automated Webhook",
    payload: {
      VoucherType: "Sales",
      PartyName: "Medical Trust Hospital",
      Amount: 112000,
      Item: "Bipolar Hip Prosthesis",
      Godown: "Ernakulam - Consignment",
    },
  },
  {
    id: "tl-008",
    syncId: "TL-SYNC-9908",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    type: "master-batch",
    title: "Batch Master Sync · B24-4401",
    voucherNumber: "M-BAT-004",
    voucherDate: "2026-10-30",
    status: "failed",
    errorMessage:
      "Tally response: 'Expiry date must be in YYYYMMDD format when ODBC XML sync is enabled'.",
    retryCount: 3,
    lastAttempt: "2026-11-03 09:30",
    triggeredBy: "Batch Automation",
    payload: {
      ItemName: "Cannulated Screw 6.5mm",
      BatchNumber: "B24-4401",
      ExpiryDate: "2027/12/31",
    },
  },
];
