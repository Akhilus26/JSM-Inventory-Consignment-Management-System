import type { StockItem, StockMovement } from "@/types";

export interface StockReceipt {
  id: string;
  grnNumber: string;
  supplierId: string;
  supplierName: string;
  companyId: string;
  companyName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  receivedDate: string;
  receivedBy: string;
  items: {
    productId: string;
    productName: string;
    productCode: string;
    batchNumber: string;
    expiryDate: string;
    quantity: number;
    unit: string;
  }[];
  notes?: string | undefined;
  status: "verified" | "draft";
}

export interface StockTransfer {
  id: string;
  transferNumber: string;
  companyId: string;
  companyName: string;
  sourceLocationId: string;
  sourceLocationName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  transferDate: string;
  transferredBy: string;
  items: {
    productId: string;
    productName: string;
    batchNumber: string;
    quantity: number;
  }[];
  status: "in-transit" | "completed" | "cancelled";
  notes?: string | undefined;
}

export interface DamagedStockItem {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  batchNumber: string;
  locationId: string;
  locationName: string;
  companyId: string;
  quantity: number;
  reportedDate: string;
  reportedBy: string;
  reason:
    | "Package Seal Broken"
    | "Sterility Compromised"
    | "Dropped / Dent"
    | "Supplier Defect"
    | "Other";
  status: "quarantined" | "written-off" | "returned-to-supplier";
}

export const mockStockItems: (StockItem & {
  companyId: string;
  companyName: string;
  locationId: string;
  productId: string;
  productCode: string;
  unit: string;
})[] = [
  {
    id: "stk-001",
    productId: "prod-001",
    productCode: "HIP-STM-04",
    productName: "Hip Prosthesis Stem (Size 4)",
    batchNumber: "LOT-2025-1049",
    godown: "Main Godown (Central)",
    locationId: "loc-main-godown",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    quantity: 18,
    expiryDate: "2028-06-30",
    status: "available",
    unit: "PCS",
  },
  {
    id: "stk-002",
    productId: "prod-002",
    productCode: "BNE-CMT-40",
    productName: "Bone Cement 40g (Standard Gentamicin)",
    batchNumber: "BC-2024-0091",
    godown: "Main Godown (Central)",
    locationId: "loc-main-godown",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    quantity: 24,
    expiryDate: "2026-11-28",
    status: "near-expiry",
    unit: "AMP",
  },
  {
    id: "stk-003",
    productId: "prod-003",
    productCode: "CRT-SCW-35",
    productName: "Cortical Screw 3.5mm x 24mm (Ti)",
    batchNumber: "SCW-TI-8891",
    godown: "Main Godown (Central)",
    locationId: "loc-main-godown",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    quantity: 140,
    expiryDate: "2029-12-31",
    status: "available",
    unit: "PCS",
  },
  {
    id: "stk-004",
    productId: "prod-003",
    productCode: "CRT-SCW-35",
    productName: "Cortical Screw 3.5mm x 24mm (Ti)",
    batchNumber: "SCW-TI-7730",
    godown: "Main Godown (Central)",
    locationId: "loc-main-godown",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    quantity: 12,
    expiryDate: "2026-08-15",
    status: "expired",
    unit: "PCS",
  },
  {
    id: "stk-005",
    productId: "prod-004",
    productCode: "EXT-FXT-01",
    productName: "External Fixator Multi-Axial Pin Set",
    batchNumber: "EFX-9942",
    godown: "Ernakulam Hub Godown",
    locationId: "loc-ekm-godown",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    quantity: 8,
    expiryDate: "2027-10-15",
    status: "available",
    unit: "SET",
  },
  {
    id: "stk-006",
    productId: "prod-005",
    productCode: "SUT-NON-20",
    productName: "Suture Non-absorbable Braided Silk 2-0",
    batchNumber: "SLK-4412",
    godown: "Calicut Depot Godown",
    locationId: "loc-clt-godown",
    companyId: "comp-jsp",
    companyName: "Jaisom Pharma",
    quantity: 45,
    expiryDate: "2027-04-30",
    status: "available",
    unit: "BOX",
  },
  {
    id: "stk-007",
    productId: "prod-001",
    productCode: "HIP-STM-04",
    productName: "Hip Prosthesis Stem (Size 4)",
    batchNumber: "LOT-2025-1049",
    godown: "KIMS Hospital Consignment Shelf",
    locationId: "loc-kims",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    quantity: 4,
    expiryDate: "2028-06-30",
    status: "reserved",
    unit: "PCS",
  },
  {
    id: "stk-008",
    productId: "prod-007",
    productCode: "LCP-PLT-06",
    productName: "Distal Radius Locking Plate 2.4mm Volar (Left)",
    batchNumber: "DRL-1029",
    godown: "Amrita Hospital Consignment Shelf",
    locationId: "loc-amrita",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    quantity: 6,
    expiryDate: "2029-03-31",
    status: "available",
    unit: "PCS",
  },
];

export const mockReceipts: StockReceipt[] = [
  {
    id: "rec-001",
    grnNumber: "GRN-2026-0443",
    supplierId: "sup-001",
    supplierName: "Stryker India Pvt Ltd",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    destinationLocationId: "loc-main-godown",
    destinationLocationName: "Main Godown (Central)",
    receivedDate: "2026-11-04",
    receivedBy: "Anand S.",
    status: "verified",
    notes: "Direct shipment from Stryker Gurgaon warehouse. All seals intact.",
    items: [
      {
        productId: "prod-002",
        productName: "Bone Cement 40g (Standard Gentamicin)",
        productCode: "BNE-CMT-40",
        batchNumber: "BC-2024-0091",
        expiryDate: "2026-11-28",
        quantity: 24,
        unit: "AMP",
      },
    ],
  },
  {
    id: "rec-002",
    grnNumber: "GRN-2026-0442",
    supplierId: "sup-002",
    supplierName: "DePuy Synthes (Johnson & Johnson)",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    destinationLocationId: "loc-main-godown",
    destinationLocationName: "Main Godown (Central)",
    receivedDate: "2026-11-02",
    receivedBy: "Anand S.",
    status: "verified",
    items: [
      {
        productId: "prod-003",
        productName: "Cortical Screw 3.5mm x 24mm (Ti)",
        productCode: "CRT-SCW-35",
        batchNumber: "SCW-TI-8891",
        expiryDate: "2029-12-31",
        quantity: 150,
        unit: "PCS",
      },
    ],
  },
];

export const mockTransfers: StockTransfer[] = [
  {
    id: "trf-001",
    transferNumber: "TRF-2026-0076",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    sourceLocationId: "loc-main-godown",
    sourceLocationName: "Main Godown (Central)",
    destinationLocationId: "loc-nagercoil",
    destinationLocationName: "Nagercoil Transit Godown",
    transferDate: "2026-11-03",
    transferredBy: "Ramesh K.",
    status: "completed",
    notes: "Urgent dispatch for Kanyakumari region hospital supply.",
    items: [
      {
        productId: "prod-004",
        productName: "External Fixator Multi-Axial Pin Set",
        batchNumber: "EFX-9942",
        quantity: 3,
      },
    ],
  },
];

export const mockDamagedStock: DamagedStockItem[] = [
  {
    id: "dmg-001",
    productId: "prod-005",
    productCode: "SUT-NON-20",
    productName: "Suture Non-absorbable Braided Silk 2-0",
    batchNumber: "SLK-4412",
    locationId: "loc-clt-godown",
    locationName: "Calicut Depot Godown",
    companyId: "comp-jsp",
    quantity: 2,
    reportedDate: "2026-11-03",
    reportedBy: "Divya P.",
    reason: "Package Seal Broken",
    status: "quarantined",
  },
  {
    id: "dmg-002",
    productId: "prod-002",
    productCode: "BNE-CMT-40",
    productName: "Bone Cement 40g (Standard Gentamicin)",
    batchNumber: "BC-2024-0010",
    locationId: "loc-main-godown",
    locationName: "Main Godown (Central)",
    companyId: "comp-jsm",
    quantity: 1,
    reportedDate: "2026-10-28",
    reportedBy: "Anand S.",
    reason: "Dropped / Dent",
    status: "written-off",
  },
];

export const mockMovementsList: StockMovement[] = [
  {
    id: "m1",
    dateTime: "2026-11-04 10:42",
    type: "delivery",
    reference: "CH-2026-0912",
    productName: "Hip Prosthesis Stem (Size 4)",
    quantity: 2,
    from: "Main Godown (Central)",
    to: "KIMSHEALTH Hospital",
    user: "Ramesh K.",
  },
  {
    id: "m2",
    dateTime: "2026-11-04 09:15",
    type: "receipt",
    reference: "GRN-2026-0443",
    productName: "Bone Cement 40g",
    quantity: 24,
    from: "Stryker India Pvt Ltd",
    to: "Main Godown (Central)",
    user: "Anand S.",
  },
  {
    id: "m3",
    dateTime: "2026-11-03 17:05",
    type: "return",
    reference: "RTN-2026-0218",
    productName: "Cortical Screw 3.5mm",
    quantity: 6,
    from: "Regional Cancer Centre (RCC)",
    to: "Main Godown (Central)",
    user: "Divya P.",
  },
  {
    id: "m4",
    dateTime: "2026-11-03 14:30",
    type: "transfer",
    reference: "TRF-2026-0076",
    productName: "External Fixator Set",
    quantity: 3,
    from: "Main Godown (Central)",
    to: "Nagercoil Transit Godown",
    user: "Ramesh K.",
  },
  {
    id: "m5",
    dateTime: "2026-11-03 11:20",
    type: "adjustment",
    reference: "ADJ-2026-0031",
    productName: "Suture Non-absorbable 2-0",
    quantity: -2,
    from: "Main Godown (Central)",
    to: "Damaged Stock Quarantine",
    user: "Anand S.",
  },
];
