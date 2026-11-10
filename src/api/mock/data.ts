import type {
  ActivityItem,
  Delivery,
  NotificationItem,
  PendingAction,
  StockMovement,
} from "@/types";

/**
 * Mock data for Stages 1–2 only.
 *
 * Everything here is sample data so the UI can be reviewed before the
 * FastAPI backend exists. It lives exclusively in this module and in the
 * mock API services — no production component may import from here directly;
 * components call the `*.api.ts` services, which switch to real endpoints
 * when the backend is ready.
 *
 * Figures below are illustrative placeholders, not real business data.
 */

export const dashboardSummary = [
  { id: "stock", label: "Available Godown Stock", value: "3,572", hint: "Across 4 Kerala godowns" },
  { id: "consignment", label: "Hospital Consignment", value: "486", hint: "Standby surgical implants" },
  { id: "transfer-approvals", label: "Pending Approvals", value: "3", hint: "Inter-godown transfer requests" },
  { id: "deliveries", label: "In-Transit Deliveries", value: "12", hint: "To active Kerala hospital OTs" },
  { id: "returns", label: "Pending Returns", value: "5", hint: "Awaiting pickup & inspection" },
  { id: "quarantined", label: "Quarantined / Damaged", value: "9", hint: "Compromised packaging holding" },
  { id: "near-expiry", label: "Near Expiry (<90d)", value: "28", hint: "Sterile shelf-life surveillance" },
  { id: "tally", label: "TallyPrime Status", value: "3 Active", hint: "JSM, JSS & JSP (v6 XML Port 9000)" },
];

export const stockMovementTrend = [
  { day: "Oct 22", in: 120, out: 84 },
  { day: "Oct 23", in: 96, out: 102 },
  { day: "Oct 24", in: 154, out: 76 },
  { day: "Oct 25", in: 88, out: 130 },
  { day: "Oct 26", in: 0, out: 0 },
  { day: "Oct 27", in: 142, out: 118 },
  { day: "Oct 28", in: 176, out: 96 },
  { day: "Oct 29", in: 108, out: 142 },
  { day: "Oct 30", in: 132, out: 88 },
  { day: "Oct 31", in: 164, out: 150 },
  { day: "Nov 1", in: 74, out: 110 },
  { day: "Nov 2", in: 0, out: 0 },
  { day: "Nov 3", in: 148, out: 124 },
  { day: "Nov 4", in: 112, out: 98 },
];

export const recentStockMovements: StockMovement[] = [
  {
    id: "m1",
    dateTime: "2026-11-04 10:42",
    type: "delivery",
    reference: "CH-2026-0912",
    productName: "Hip Prosthesis Stem (Size 4)",
    quantity: 2,
    from: "Main Godown",
    to: "KIMS Hospital",
    user: "Ramesh K.",
  },
  {
    id: "m2",
    dateTime: "2026-11-04 09:15",
    type: "receipt",
    reference: "GRN-2026-0443",
    productName: "Bone Cement 40g",
    quantity: 24,
    from: "Stryker Supplier",
    to: "Main Godown",
    user: "Anand S.",
  },
  {
    id: "m3",
    dateTime: "2026-11-03 17:05",
    type: "return",
    reference: "RTN-2026-0218",
    productName: "Cortical Screw 3.5mm",
    quantity: 6,
    from: "RCC Trivandrum",
    to: "Main Godown",
    user: "Divya P.",
  },
  {
    id: "m4",
    dateTime: "2026-11-03 14:30",
    type: "transfer",
    reference: "TRF-2026-0076",
    productName: "External Fixator Set",
    quantity: 3,
    from: "Main Godown",
    to: "Nagercoil Godown",
    user: "Ramesh K.",
  },
  {
    id: "m5",
    dateTime: "2026-11-03 11:20",
    type: "adjustment",
    reference: "ADJ-2026-0031",
    productName: "Suture Non-absorbable 2-0",
    quantity: -2,
    from: "Main Godown",
    to: "Damaged Stock",
    user: "Anand S.",
  },
];

export const recentDeliveries: Delivery[] = [
  {
    id: "d1",
    challanNumber: "CH-2026-0912",
    hospitalName: "KIMS Hospital",
    date: "2026-11-04",
    itemCount: 5,
    status: "in-transit",
  },
  {
    id: "d2",
    challanNumber: "CH-2026-0911",
    hospitalName: "RCC Trivandrum",
    date: "2026-11-04",
    itemCount: 8,
    status: "pending",
  },
  {
    id: "d3",
    challanNumber: "CH-2026-0908",
    hospitalName: "Amrita Institute",
    date: "2026-11-03",
    itemCount: 12,
    status: "delivered",
  },
  {
    id: "d4",
    challanNumber: "CH-2026-0904",
    hospitalName: "SK Hospital",
    date: "2026-11-02",
    itemCount: 4,
    status: "confirmed",
  },
];

export const pendingActions: PendingAction[] = [
  {
    id: "a1",
    title: "Deliveries awaiting dispatch",
    detail: "Challans prepared but not yet handed to delivery staff",
    module: "hospital-deliveries",
    count: 6,
  },
  {
    id: "a2",
    title: "Usage confirmations overdue",
    detail: "Implant usage not confirmed by hospital staff after 48 hours",
    module: "hospital-usage",
    count: 4,
  },
  {
    id: "a3",
    title: "Failed Tally synchronisations",
    detail: "Vouchers need review before retry",
    module: "tally",
    count: 2,
  },
  {
    id: "a4",
    title: "Batches near expiry",
    detail: "Review and plan return or disposal",
    module: "inventory",
    count: 34,
  },
];

export const recentActivities: ActivityItem[] = [
  {
    id: "ac1",
    time: "10:52",
    user: "Super Admin",
    action: "Updated role permissions for Store Keeper",
  },
  { id: "ac2", time: "10:15", user: "Anand S.", action: "Received GRN-2026-0443 from Stryker" },
  {
    id: "ac3",
    time: "09:48",
    user: "Divya P.",
    action: "Created hospital requisition RQ-2026-0331",
  },
  {
    id: "ac4",
    time: "09:02",
    user: "Ramesh K.",
    action: "Dispatched challan CH-2026-0912 to KIMS",
  },
  {
    id: "ac5",
    time: "08:31",
    user: "System",
    action: "Nightly Tally sync finished with 2 failures",
  },
];

export const notifications: NotificationItem[] = [
  {
    id: "n1",
    title: "2 Tally sync failures",
    detail: "Delivery vouchers CH-2026-0897, CH-2026-0901 need attention",
    time: "20 min ago",
    unread: true,
  },
  {
    id: "n2",
    title: "Batch NE-2231 near expiry",
    detail: "Bone Cement 40g expires in 21 days (12 units)",
    time: "1 hr ago",
    unread: true,
  },
  {
    id: "n3",
    title: "New requisition from RCC Trivandrum",
    detail: "RQ-2026-0331 raised by Dr. Meera",
    time: "3 hrs ago",
    unread: true,
  },
  {
    id: "n4",
    title: "Return pickup completed",
    detail: "RTN-2026-0218 received back at Main Godown",
    time: "Yesterday",
    unread: false,
  },
];
