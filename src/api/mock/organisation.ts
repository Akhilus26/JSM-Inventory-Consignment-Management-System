import type { Company, Branch, StockLocation } from "@/types";

/**
 * Isolated dev mock store for local frontend simulation before FastAPI backend integration.
 * ZERO production business records are stored here.
 * Production seed records are stored externally in `database/seeds/jsm_initial_seed.json`.
 */

export const mockCompanies: Company[] = [
  {
    id: "comp-01",
    code: "ENT-1",
    name: "Operating Entity 1",
    tallyCompanyName: "Operating Entity 1 (Tally)",
    gstin: "32AAAAA0000A1Z5",
    address: "Central Facility 1",
    active: true,
  },
  {
    id: "comp-02",
    code: "ENT-2",
    name: "Operating Entity 2",
    tallyCompanyName: "Operating Entity 2 (Tally)",
    gstin: "32AABBB0000B1Z2",
    address: "Regional Facility 2",
    active: true,
  },
  {
    id: "comp-03",
    code: "ENT-3",
    name: "Operating Entity 3",
    tallyCompanyName: "Operating Entity 3 (Tally)",
    gstin: "29AACCC0000C1Z8",
    address: "Regional Facility 3",
    active: true,
  },
];

export const mockBranches: Branch[] = [
  {
    id: "br-01",
    code: "HUB-01",
    name: "Primary Logistics Hub",
    city: "Operating Zone 1",
    companyId: "comp-01",
    companyName: "Operating Entity 1",
    phone: "+91 000 0000001",
    email: "hub1@system.local",
    active: true,
  },
  {
    id: "br-02",
    code: "HUB-02",
    name: "Secondary Logistics Hub",
    city: "Operating Zone 2",
    companyId: "comp-02",
    companyName: "Operating Entity 2",
    phone: "+91 000 0000002",
    email: "hub2@system.local",
    active: true,
  },
];

export const mockStockLocations: StockLocation[] = [
  {
    id: "loc-01",
    code: "GDN-01",
    name: "Central Godown 1",
    companyId: "comp-01",
    companyName: "Operating Entity 1",
    branchId: "br-01",
    branchName: "Primary Logistics Hub",
    type: "central-warehouse",
    address: "Facility Block 1",
    contactPerson: "Operations Officer 1",
    active: true,
  },
  {
    id: "loc-02",
    code: "GDN-02",
    name: "Regional Godown 2",
    companyId: "comp-02",
    companyName: "Operating Entity 2",
    branchId: "br-02",
    branchName: "Secondary Logistics Hub",
    type: "branch-godown",
    address: "Facility Block 2",
    contactPerson: "Operations Officer 2",
    active: true,
  },
];
