import { mockCompanies, mockStockLocations } from "./mock/organisation";
import { mockProducts, mockBatches, mockHospitals, mockDoctors } from "./mock/masters";

export interface StockReportItem {
  id: string;
  productCode: string;
  productName: string;
  category: string;
  companyName: string;
  companyId: string;
  godownName: string;
  godownId: string;
  onHand: number;
  allocated: number;
  available: number;
  unitPrice: number;
  valuation: number;
  status: "healthy" | "slow-moving" | "negative-warning";
}

export interface BatchExpiryReportItem {
  id: string;
  batchNumber: string;
  productName: string;
  productCode: string;
  companyName: string;
  companyId: string;
  godownName: string;
  expiryDate: string;
  daysRemaining: number;
  quantity: number;
  status: "safe" | "expiring-soon" | "expired";
}

export interface DeliveryConsignmentReportItem {
  id: string;
  hospitalName: string;
  hospitalId: string;
  companyName: string;
  companyId: string;
  doctorName: string;
  dispatchedQty: number;
  consumedQty: number;
  returnedQty: number;
  retainedBalance: number;
  billedAmount: number;
  lastDeliveryDate: string;
}

export interface ReturnAnalysisReportItem {
  id: string;
  hospitalName: string;
  hospitalId: string;
  companyName: string;
  companyId: string;
  totalDispatched: number;
  totalReturned: number;
  returnRate: number; // percentage
  unusedStandbyCount: number;
  defectivePackagingCount: number;
  cancelledCaseCount: number;
}

class ReportsApi {
  async getStockReport(params?: {
    companyId?: string;
    godownId?: string;
  }): Promise<StockReportItem[]> {
    await new Promise((r) => setTimeout(r, 80));

    const items: StockReportItem[] = [
      {
        id: "sr-1",
        productCode: "JSM-IMP-001",
        productName: "Tri-Lock Bone Preservation Stem #3",
        category: "Total Hip Arthroplasty (THA)",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        godownName: "TVM - Main Godown",
        godownId: "godown-tvm-main",
        onHand: 14,
        allocated: 2,
        available: 12,
        unitPrice: 42000,
        valuation: 588000,
        status: "healthy",
      },
      {
        id: "sr-2",
        productCode: "JSM-IMP-002",
        productName: "Pinnacle Acetabular Cup 54mm",
        category: "Total Hip Arthroplasty (THA)",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        godownName: "TVM - Consignment Hub",
        godownId: "godown-tvm-consignment",
        onHand: 18,
        allocated: 4,
        available: 14,
        unitPrice: 28000,
        valuation: 504000,
        status: "healthy",
      },
      {
        id: "sr-3",
        productCode: "JSM-TRM-001",
        productName: "Distal Radius Locking Plate 2.4mm",
        category: "Trauma & Extremities",
        companyName: "Jaisom Surgical",
        companyId: "comp-jss",
        godownName: "Ernakulam - Central Hub",
        godownId: "godown-ekm-central",
        onHand: 42,
        allocated: 6,
        available: 36,
        unitPrice: 8500,
        valuation: 357000,
        status: "healthy",
      },
      {
        id: "sr-4",
        productCode: "JSM-TRM-002",
        productName: "Cannulated Cancellous Screw 6.5mm",
        category: "Trauma & Extremities",
        companyName: "Jaisom Surgical",
        companyId: "comp-jss",
        godownName: "Ernakulam - Central Hub",
        godownId: "godown-ekm-central",
        onHand: 120,
        allocated: 15,
        available: 105,
        unitPrice: 2200,
        valuation: 264000,
        status: "healthy",
      },
      {
        id: "sr-5",
        productCode: "JSM-DSP-001",
        productName: "High Viscosity Bone Cement 40g (Sterile)",
        category: "Disposables & Biologics",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        godownName: "TVM - Main Godown",
        godownId: "godown-tvm-main",
        onHand: 35,
        allocated: 5,
        available: 30,
        unitPrice: 4800,
        valuation: 168000,
        status: "healthy",
      },
      {
        id: "sr-6",
        productCode: "JSM-SPN-001",
        productName: "Polyaxial Pedicle Screw 5.5 x 40mm",
        category: "Spine & Neuro Instrumentation",
        companyName: "Jaisom Pharma",
        companyId: "comp-jsp",
        godownName: "Bangalore - Pharma Depot",
        godownId: "godown-blr-depot",
        onHand: 6,
        allocated: 0,
        available: 6,
        unitPrice: 12000,
        valuation: 72000,
        status: "slow-moving",
      },
    ];

    return items.filter((i) => {
      if (params?.companyId && params.companyId !== "all" && i.companyId !== params.companyId) {
        return false;
      }
      if (params?.godownId && params.godownId !== "all" && i.godownId !== params.godownId) {
        return false;
      }
      return true;
    });
  }

  async getBatchExpiryReport(params?: {
    companyId?: string;
    rangeFilter?: string;
  }): Promise<BatchExpiryReportItem[]> {
    await new Promise((r) => setTimeout(r, 80));

    const today = new Date("2026-11-06");
    const items: BatchExpiryReportItem[] = [
      {
        id: "ber-1",
        batchNumber: "B24-1102",
        productName: "Tri-Lock Bone Preservation Stem #3",
        productCode: "JSM-IMP-001",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        godownName: "TVM - Main Godown",
        expiryDate: "2028-06-30",
        daysRemaining: 598,
        quantity: 14,
        status: "safe",
      },
      {
        id: "ber-2",
        batchNumber: "B24-2201",
        productName: "Pinnacle Acetabular Cup 54mm",
        productCode: "JSM-IMP-002",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        godownName: "TVM - Consignment Hub",
        expiryDate: "2027-11-30",
        daysRemaining: 389,
        quantity: 18,
        status: "safe",
      },
      {
        id: "ber-3",
        batchNumber: "B23-0914",
        productName: "High Viscosity Bone Cement 40g (Sterile)",
        productCode: "JSM-DSP-001",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        godownName: "TVM - Main Godown",
        expiryDate: "2026-11-28",
        daysRemaining: 22,
        quantity: 4,
        status: "expiring-soon",
      },
      {
        id: "ber-4",
        batchNumber: "B23-0801",
        productName: "Suction Irrigation Set (Sterile)",
        productCode: "JSM-DSP-002",
        companyName: "Jaisom Surgical",
        companyId: "comp-jss",
        godownName: "Ernakulam - Central Hub",
        expiryDate: "2026-10-31",
        daysRemaining: -6,
        quantity: 8,
        status: "expired",
      },
    ];

    return items.filter((b) => {
      if (params?.companyId && params.companyId !== "all" && b.companyId !== params.companyId) {
        return false;
      }
      if (params?.rangeFilter === "30" && (b.daysRemaining <= 0 || b.daysRemaining > 30)) {
        return false;
      }
      if (params?.rangeFilter === "60" && (b.daysRemaining <= 0 || b.daysRemaining > 60)) {
        return false;
      }
      if (params?.rangeFilter === "90" && (b.daysRemaining <= 0 || b.daysRemaining > 90)) {
        return false;
      }
      if (params?.rangeFilter === "expired" && b.daysRemaining > 0) {
        return false;
      }
      return true;
    });
  }

  async getDeliveryReport(params?: {
    companyId?: string;
    hospitalId?: string;
  }): Promise<DeliveryConsignmentReportItem[]> {
    await new Promise((r) => setTimeout(r, 80));

    const items: DeliveryConsignmentReportItem[] = [
      {
        id: "dcr-1",
        hospitalName: "KIMSHEALTH Hospital",
        hospitalId: "hosp-001",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        doctorName: "Dr. Suresh Nair (Orthopaedic)",
        dispatchedQty: 48,
        consumedQty: 32,
        returnedQty: 10,
        retainedBalance: 6,
        billedAmount: 842000,
        lastDeliveryDate: "2026-11-04",
      },
      {
        id: "dcr-2",
        hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
        hospitalId: "hosp-002",
        companyName: "Jaisom Surgical",
        companyId: "comp-jss",
        doctorName: "Dr. Rajesh Mohan (Joint Replacement)",
        dispatchedQty: 62,
        consumedQty: 45,
        returnedQty: 12,
        retainedBalance: 5,
        billedAmount: 1120000,
        lastDeliveryDate: "2026-11-03",
      },
      {
        id: "dcr-3",
        hospitalName: "Regional Cancer Centre (RCC)",
        hospitalId: "hosp-003",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        doctorName: "Dr. Arun Kumar (Onco-Orthopaedic)",
        dispatchedQty: 25,
        consumedQty: 18,
        returnedQty: 5,
        retainedBalance: 2,
        billedAmount: 460000,
        lastDeliveryDate: "2026-10-27",
      },
      {
        id: "dcr-4",
        hospitalName: "SK Hospital",
        hospitalId: "hosp-004",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        doctorName: "Dr. Suresh Nair",
        dispatchedQty: 16,
        consumedQty: 10,
        returnedQty: 4,
        retainedBalance: 2,
        billedAmount: 215000,
        lastDeliveryDate: "2026-11-02",
      },
    ];

    return items.filter((d) => {
      if (params?.companyId && params.companyId !== "all" && d.companyId !== params.companyId) {
        return false;
      }
      if (params?.hospitalId && params.hospitalId !== "all" && d.hospitalId !== params.hospitalId) {
        return false;
      }
      return true;
    });
  }

  async getReturnsReport(params?: {
    companyId?: string;
    hospitalId?: string;
  }): Promise<ReturnAnalysisReportItem[]> {
    await new Promise((r) => setTimeout(r, 80));

    const items: ReturnAnalysisReportItem[] = [
      {
        id: "rar-1",
        hospitalName: "KIMSHEALTH Hospital",
        hospitalId: "hosp-001",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        totalDispatched: 48,
        totalReturned: 10,
        returnRate: 20.8,
        unusedStandbyCount: 8,
        defectivePackagingCount: 1,
        cancelledCaseCount: 1,
      },
      {
        id: "rar-2",
        hospitalName: "Amrita Institute of Medical Sciences (AIMS)",
        hospitalId: "hosp-002",
        companyName: "Jaisom Surgical",
        companyId: "comp-jss",
        totalDispatched: 62,
        totalReturned: 12,
        returnRate: 19.3,
        unusedStandbyCount: 10,
        defectivePackagingCount: 0,
        cancelledCaseCount: 2,
      },
      {
        id: "rar-3",
        hospitalName: "Regional Cancer Centre (RCC)",
        hospitalId: "hosp-003",
        companyName: "Jai Sai Maruthi Surgicals",
        companyId: "comp-jsm",
        totalDispatched: 25,
        totalReturned: 5,
        returnRate: 20.0,
        unusedStandbyCount: 5,
        defectivePackagingCount: 0,
        cancelledCaseCount: 0,
      },
    ];

    return items.filter((r) => {
      if (params?.companyId && params.companyId !== "all" && r.companyId !== params.companyId) {
        return false;
      }
      if (params?.hospitalId && params.hospitalId !== "all" && r.hospitalId !== params.hospitalId) {
        return false;
      }
      return true;
    });
  }
}

export const reportsApi = new ReportsApi();
