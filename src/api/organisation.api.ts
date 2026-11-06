import type { Company, Branch, StockLocation } from "@/types";
import { mockCompanies, mockBranches, mockStockLocations } from "./mock/organisation";

export async function getCompanies(): Promise<Company[]> {
  return [...mockCompanies];
}

export async function createCompany(input: Omit<Company, "id">): Promise<Company> {
  const code = input.code.trim().toUpperCase();
  if (mockCompanies.some((c) => c.code.toUpperCase() === code)) {
    throw new Error(`A company with code ${code} already exists.`);
  }
  const newComp: Company = {
    ...input,
    id: `comp-${code.toLowerCase()}`,
    code,
  };
  mockCompanies.push(newComp);
  return newComp;
}

export async function updateCompany(id: string, input: Partial<Company>): Promise<Company> {
  const item = mockCompanies.find((c) => c.id === id);
  if (!item) throw new Error("Company not found.");
  Object.assign(item, input);
  return { ...item };
}

export async function getBranches(): Promise<Branch[]> {
  return mockBranches.map((b) => {
    const comp = mockCompanies.find((c) => c.id === b.companyId);
    return { ...b, companyName: comp?.name ?? b.companyName };
  });
}

export async function createBranch(input: Omit<Branch, "id">): Promise<Branch> {
  const comp = mockCompanies.find((c) => c.id === input.companyId);
  const newBranch: Branch = {
    ...input,
    id: `br-${input.code.toLowerCase()}-${Date.now().toString(36)}`,
    companyName: comp?.name,
  };
  mockBranches.push(newBranch);
  return newBranch;
}

export async function updateBranch(id: string, input: Partial<Branch>): Promise<Branch> {
  const item = mockBranches.find((b) => b.id === id);
  if (!item) throw new Error("Branch not found.");
  Object.assign(item, input);
  if (input.companyId) {
    const comp = mockCompanies.find((c) => c.id === input.companyId);
    item.companyName = comp?.name;
  }
  return { ...item };
}

export async function getStockLocations(): Promise<StockLocation[]> {
  return mockStockLocations.map((loc) => {
    const comp = mockCompanies.find((c) => c.id === loc.companyId);
    const branch = mockBranches.find((b) => b.id === loc.branchId);
    return {
      ...loc,
      companyName: comp?.name ?? loc.companyName,
      branchName: branch?.name ?? loc.branchName,
    };
  });
}

export async function createStockLocation(
  input: Omit<StockLocation, "id">,
): Promise<StockLocation> {
  const comp = mockCompanies.find((c) => c.id === input.companyId);
  const branch = mockBranches.find((b) => b.id === input.branchId);
  const newLoc: StockLocation = {
    ...input,
    id: `loc-${input.code.toLowerCase()}-${Date.now().toString(36)}`,
    companyName: comp?.name,
    branchName: branch?.name,
  };
  mockStockLocations.push(newLoc);
  return newLoc;
}

export async function updateStockLocation(
  id: string,
  input: Partial<StockLocation>,
): Promise<StockLocation> {
  const item = mockStockLocations.find((loc) => loc.id === id);
  if (!item) throw new Error("Stock location not found.");
  Object.assign(item, input);
  if (input.companyId) {
    const comp = mockCompanies.find((c) => c.id === input.companyId);
    item.companyName = comp?.name;
  }
  if (input.branchId) {
    const branch = mockBranches.find((b) => b.id === input.branchId);
    item.branchName = branch?.name;
  }
  return { ...item };
}
