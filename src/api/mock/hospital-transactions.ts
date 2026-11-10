export interface RequisitionItem {
  productId: string;
  productName: string;
  productCode: string;
  quantityRequested: number;
  assortedSizes?: string | undefined;
}

export interface HospitalRequisition {
  id: string;
  requisitionNumber: string;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  surgeryDate: string;
  surgeryType: string;
  companyId: string;
  companyName: string;
  items: RequisitionItem[];
  status: "pending" | "packed" | "dispatched" | "completed";
  notes?: string | undefined;
  createdAt: string;
}

export interface DeliveryItem {
  productId: string;
  productName: string;
  productCode: string;
  batchNumber: string;
  quantity: number;
  unit: string;
}

export interface HospitalDeliveryChallan {
  id: string;
  challanNumber: string;
  requisitionNumber?: string | undefined;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  patientName: string;
  hospitalReferenceNumber: string; // Hospital MRN / IP / GRN Reference
  surgeryDate: string;
  dispatchDate: string;
  deliveryPerson: string;
  companyId: string;
  companyName: string;
  items: DeliveryItem[];
  status: "pending" | "in-transit" | "delivered" | "acknowledged";
  acknowledgedBy?: string | undefined;
  acknowledgedAt?: string | undefined;
  notes?: string | undefined;
}

export interface ReturnItem {
  productId: string;
  productName: string;
  batchNumber: string;
  quantity: number;
  condition: "good" | "damaged";
}

export interface HospitalReturn {
  id: string;
  returnNumber: string;
  challanNumber: string;
  hospitalId: string;
  hospitalName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  companyId: string;
  companyName: string;
  returnDate: string;
  receivedBy: string;
  items: ReturnItem[];
  status: "pending-pickup" | "received-at-godown" | "inspected-and-approved" | "quarantined";
  packagingCondition?: "intact" | "compromised" | "opened" | undefined;
  inspectionNotes?: string | undefined;
  inspectedBy?: string | undefined;
  inspectedAt?: string | undefined;
  notes?: string | undefined;
}

export interface UsageConsumedItem {
  productId: string;
  productName: string;
  batchNumber: string;
  quantityUsed: number;
  quantityReturned: number;
}

export interface UsageConfirmationRecord {
  id: string;
  confirmationNumber: string;
  challanNumber: string;
  hospitalId: string;
  hospitalName: string;
  doctorName: string;
  surgeryDate: string;
  patientName: string;
  hospitalReferenceNumber: string; // Mandatory Hospital MRN / Record #
  companyId: string;
  companyName: string;
  items: UsageConsumedItem[];
  confirmedBy: string;
  confirmedAt: string;
  status: "pending-confirmation" | "confirmed" | "billed";
  notes?: string | undefined;
}

export interface BillingRecord {
  id: string;
  billNumber: string;
  usageConfirmationNumber: string;
  challanNumber: string;
  hospitalId: string;
  hospitalName: string;
  companyId: string;
  companyName: string;
  date: string;
  itemCount: number;
  totalAmountEstimate: number;
  tallyVoucherReference?: string | undefined;
  status: "draft" | "queued-for-tally" | "synced-to-tally";
}

export const mockRequisitions: HospitalRequisition[] = [
  {
    id: "req-001",
    requisitionNumber: "RQ-2026-0331",
    hospitalId: "hosp-001",
    hospitalName: "KIMSHEALTH Hospital",
    doctorId: "doc-001",
    doctorName: "Dr. Prem Kumar, MS (Ortho)",
    surgeryDate: "2026-11-08",
    surgeryType: "Total Hip Arthroplasty (THA)",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    status: "dispatched",
    notes: "Requires assorted stem sizes (Sizes 3, 4, 5) and bone cement standard.",
    createdAt: "2026-11-04 09:48",
    items: [
      {
        productId: "prod-001",
        productName: "Hip Prosthesis Stem",
        productCode: "HIP-STM-04",
        quantityRequested: 3,
        assortedSizes: "Size 3, Size 4, Size 5",
      },
      {
        productId: "prod-002",
        productName: "Bone Cement 40g (Standard Gentamicin)",
        productCode: "BNE-CMT-40",
        quantityRequested: 2,
      },
    ],
  },
  {
    id: "req-002",
    requisitionNumber: "RQ-2026-0332",
    hospitalId: "hosp-002",
    hospitalName: "Regional Cancer Centre (RCC)",
    doctorId: "doc-002",
    doctorName: "Dr. Meera Nambiar, MCh",
    surgeryDate: "2026-11-09",
    surgeryType: "Distal Femur Limb Salvage Reconstruction",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    status: "packed",
    notes: "Specialized oncology resection prosthesis set.",
    createdAt: "2026-11-05 11:20",
    items: [
      {
        productId: "prod-003",
        productName: "Cortical Screw 3.5mm x 24mm (Ti)",
        productCode: "CRT-SCW-35",
        quantityRequested: 10,
      },
      {
        productId: "prod-002",
        productName: "Bone Cement 40g (Standard Gentamicin)",
        productCode: "BNE-CMT-40",
        quantityRequested: 4,
      },
    ],
  },
  {
    id: "req-003",
    requisitionNumber: "RQ-2026-0333",
    hospitalId: "hosp-003",
    hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
    doctorId: "doc-003",
    doctorName: "Dr. Rajesh Varma, DNB (Ortho)",
    surgeryDate: "2026-11-10",
    surgeryType: "Complex Distal Radius Volar Fixation",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    status: "pending",
    notes: "Left wrist fracture fixation with locking plate and assorted pegs.",
    createdAt: "2026-11-05 14:15",
    items: [
      {
        productId: "prod-007",
        productName: "Distal Radius Locking Plate 2.4mm Volar (Left)",
        productCode: "LCP-PLT-06",
        quantityRequested: 2,
        assortedSizes: "Volar Left 4-hole / 5-hole",
      },
    ],
  },
];

export const mockDeliveries: HospitalDeliveryChallan[] = [
  {
    id: "del-001",
    challanNumber: "CH-2026-0912",
    requisitionNumber: "RQ-2026-0331",
    hospitalId: "hosp-001",
    hospitalName: "KIMSHEALTH Hospital",
    doctorId: "doc-001",
    doctorName: "Dr. Prem Kumar, MS (Ortho)",
    patientName: "Harikrishnan Nair",
    hospitalReferenceNumber: "MRN-KIMS-88210",
    surgeryDate: "2026-11-08",
    dispatchDate: "2026-11-04",
    deliveryPerson: "Ramesh K.",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    status: "in-transit",
    notes: "Handed over to delivery staff. Standby hip prosthesis sizes 3, 4, 5 dispatched.",
    items: [
      {
        productId: "prod-001",
        productName: "Hip Prosthesis Stem (Size 4)",
        productCode: "HIP-STM-04",
        batchNumber: "LOT-2025-1049",
        quantity: 2,
        unit: "PCS",
      },
      {
        productId: "prod-002",
        productName: "Bone Cement 40g (Standard Gentamicin)",
        productCode: "BNE-CMT-40",
        batchNumber: "BC-2024-0091",
        quantity: 2,
        unit: "AMP",
      },
    ],
  },
  {
    id: "del-002",
    challanNumber: "CH-2026-0908",
    requisitionNumber: "RQ-2026-0320",
    hospitalId: "hosp-003",
    hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
    doctorId: "doc-003",
    doctorName: "Dr. Rajesh Varma, DNB (Ortho)",
    patientName: "Ananya Menon",
    hospitalReferenceNumber: "IP-AIMS-2026-4401",
    surgeryDate: "2026-11-03",
    dispatchDate: "2026-11-02",
    deliveryPerson: "George V.",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    status: "acknowledged",
    acknowledgedBy: "Sister Valsa (OT Charge Nurse)",
    acknowledgedAt: "2026-11-02 16:30",
    items: [
      {
        productId: "prod-007",
        productName: "Distal Radius Locking Plate 2.4mm Volar (Left)",
        productCode: "LCP-PLT-06",
        batchNumber: "DRL-1029",
        quantity: 2,
        unit: "PCS",
      },
      {
        productId: "prod-003",
        productName: "Cortical Screw 3.5mm x 24mm (Ti)",
        productCode: "CRT-SCW-35",
        batchNumber: "SCW-TI-8891",
        quantity: 6,
        unit: "PCS",
      },
    ],
  },
];

export const mockReturns: HospitalReturn[] = [
  {
    id: "rtn-001",
    returnNumber: "RTN-2026-0218",
    challanNumber: "CH-2026-0908",
    hospitalId: "hosp-003",
    hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
    destinationLocationId: "loc-ekm-godown",
    destinationLocationName: "Ernakulam Hub Godown",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    returnDate: "2026-11-03",
    receivedBy: "George V.",
    status: "inspected-and-approved",
    packagingCondition: "intact",
    inspectionNotes: "Sterile packaging seal intact. Barcode verified. Restocked to Ernakulam Hub.",
    inspectedBy: "George V.",
    inspectedAt: "2026-11-03 18:30",
    notes: "1 un-opened plate returned in original sterile blister. Inspected and approved.",
    items: [
      {
        productId: "prod-007",
        productName: "Distal Radius Locking Plate 2.4mm Volar (Left)",
        batchNumber: "DRL-1029",
        quantity: 1,
        condition: "good",
      },
    ],
  },
  {
    id: "rtn-002",
    returnNumber: "RTN-2026-0220",
    challanNumber: "CH-2026-0912",
    hospitalId: "hosp-001",
    hospitalName: "KIMSHEALTH Hospital",
    destinationLocationId: "loc-main-godown",
    destinationLocationName: "Trivandrum Central Godown",
    companyId: "comp-jsm",
    companyName: "Jai Sai Maruthi Surgicals",
    returnDate: "2026-11-09",
    receivedBy: "Ramesh K.",
    status: "pending-pickup",
    notes: "Standby Bone Cement ampoules awaiting physical return pickup from hospital OT counter.",
    items: [
      {
        productId: "prod-002",
        productName: "Bone Cement 40g (Standard Gentamicin)",
        batchNumber: "BC-2024-0091",
        quantity: 1,
        condition: "good",
      },
    ],
  },
];

export const mockUsageConfirmations: UsageConfirmationRecord[] = [
  {
    id: "usg-001",
    confirmationNumber: "USG-2026-0104",
    challanNumber: "CH-2026-0908",
    hospitalId: "hosp-003",
    hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
    doctorName: "Dr. Rajesh Varma, DNB (Ortho)",
    surgeryDate: "2026-11-03",
    patientName: "Ananya Menon",
    hospitalReferenceNumber: "IP-AIMS-2026-4401",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    confirmedBy: "Sister Valsa / JSM Coordinator",
    confirmedAt: "2026-11-03 17:00",
    status: "billed",
    notes: "1 plate and 4 screws implanted. 1 plate returned via RTN-2026-0218.",
    items: [
      {
        productId: "prod-007",
        productName: "Distal Radius Locking Plate 2.4mm Volar (Left)",
        batchNumber: "DRL-1029",
        quantityUsed: 1,
        quantityReturned: 1,
      },
      {
        productId: "prod-003",
        productName: "Cortical Screw 3.5mm x 24mm (Ti)",
        batchNumber: "SCW-TI-8891",
        quantityUsed: 4,
        quantityReturned: 2,
      },
    ],
  },
];

export const mockBillingRecords: BillingRecord[] = [
  {
    id: "bil-001",
    billNumber: "INV-2026-0881",
    usageConfirmationNumber: "USG-2026-0104",
    challanNumber: "CH-2026-0908",
    hospitalId: "hosp-003",
    hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
    companyId: "comp-jss",
    companyName: "Jaisom Surgical",
    date: "2026-11-04",
    itemCount: 5,
    totalAmountEstimate: 34500,
    tallyVoucherReference: "TLY-SLS-09412",
    status: "synced-to-tally",
  },
];

