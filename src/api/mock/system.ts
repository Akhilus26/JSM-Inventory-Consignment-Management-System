export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userName: string;
  userEmail: string;
  module: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "APPROVE" | "SYNC" | "LOGIN";
  ipAddress: string;
  entityType: string;
  entityId: string;
  description: string;
  beforeState?: Record<string, unknown> | undefined;
  afterState?: Record<string, unknown> | undefined;
}

export interface SystemSettings {
  tallyEndpoints: Array<{
    companyId: string;
    companyName: string;
    url: string;
    port: number;
    enabled: boolean;
  }>;
  syncIntervalMinutes: number;
  autoSyncEnabled: boolean;
  approvalThresholdAmount: number;
  requireMultiLevelForDamaged: boolean;
  emailNotificationsEnabled: boolean;
  auditRetentionDays: number;
}

export const mockSystemSettings: SystemSettings = {
  tallyEndpoints: [
    {
      companyId: "comp-jsm",
      companyName: "Jai Sai Maruthi Surgicals",
      url: "http://tally-srv-tvm.local",
      port: 9000,
      enabled: true,
    },
    {
      companyId: "comp-jss",
      companyName: "Jaisom Surgical",
      url: "http://tally-srv-ernakulam.local",
      port: 9000,
      enabled: true,
    },
    {
      companyId: "comp-jsp",
      companyName: "Jaisom Pharma",
      url: "http://tally-srv-blr.local",
      port: 9000,
      enabled: true,
    },
  ],
  syncIntervalMinutes: 15,
  autoSyncEnabled: true,
  approvalThresholdAmount: 50000,
  requireMultiLevelForDamaged: true,
  emailNotificationsEnabled: true,
  auditRetentionDays: 365,
};

export const mockAuditLogs: AuditLogEntry[] = [
  {
    id: "aud-001",
    timestamp: "2026-11-06 14:15:22",
    userName: "Operations Manager",
    userEmail: "ops@jsmsurgicals.com",
    module: "Approvals",
    action: "APPROVE",
    ipAddress: "192.168.1.45",
    entityType: "ApprovalRequest",
    entityId: "APR-2026-0041",
    description: "Approved return credit for Distal Radius Locking Plate",
    beforeState: { status: "pending", approver: null },
    afterState: { status: "approved", approver: "Operations Manager" },
  },
  {
    id: "aud-002",
    timestamp: "2026-11-06 13:40:10",
    userName: "Anand S.",
    userEmail: "anand.s@jsmsurgicals.com",
    module: "Inventory",
    action: "CREATE",
    ipAddress: "192.168.1.52",
    entityType: "StockReceipt",
    entityId: "GRN-2026-0412",
    description: "Posted GRN for Stryker India delivery (30 units)",
    afterState: { supplier: "Stryker India", totalUnits: 30, amount: 320000 },
  },
  {
    id: "aud-003",
    timestamp: "2026-11-06 11:20:05",
    userName: "Super Administrator",
    userEmail: "admin@jsmsurgicals.com",
    module: "Access Control",
    action: "UPDATE",
    ipAddress: "192.168.1.10",
    entityType: "UserRole",
    entityId: "role-logistics",
    description: "Granted export permission to Logistics Coordinator role",
    beforeState: { permissions: ["inventory:view", "inventory:create"] },
    afterState: { permissions: ["inventory:view", "inventory:create", "inventory:export"] },
  },
  {
    id: "aud-004",
    timestamp: "2026-11-06 09:12:44",
    userName: "Anand S.",
    userEmail: "anand@jsm.local",
    module: "Stock Transfers",
    action: "CREATE",
    ipAddress: "192.168.2.14",
    entityType: "StockTransfer",
    entityId: "TRF-2026-0089",
    description: "Initiated inter-godown transfer request from Trivandrum Central to Ernakulam Hub",
    afterState: { source: "WH-TVM-01", destination: "WH-EKM-01", status: "pending-approval" },
  },
  {
    id: "aud-005",
    timestamp: "2026-11-05 16:30:19",
    userName: "System Tally Sync Service",
    userEmail: "tally-service@internal",
    module: "TallyPrime",
    action: "SYNC",
    ipAddress: "127.0.0.1",
    entityType: "TallyVoucher",
    entityId: "TLY-VCH-88129",
    description: "Synchronized Sales Invoice INV-2026-0891 to Jai Sai Maruthi Surgicals company",
    afterState: { tallyGuid: "TLY-VCH-88129", status: "success" },
  },
];

