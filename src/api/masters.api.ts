import type { Product, Batch, Supplier, Hospital, Doctor, ProductCategory } from "@/types";
import {
  mockProducts,
  mockBatches,
  mockSuppliers,
  mockHospitals,
  mockDoctors,
} from "./mock/masters";
import { mockCompanies } from "./mock/organisation";

export async function getProducts(params?: {
  companyId?: string;
  category?: string;
  search?: string;
}): Promise<Product[]> {
  let list = [...mockProducts];
  if (params?.companyId && params.companyId !== "all") {
    list = list.filter((p) => p.companyId === params.companyId);
  }
  if (params?.category && params.category !== "all") {
    list = list.filter((p) => p.category === params.category);
  }
  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }
  return list;
}

export async function createProduct(input: Omit<Product, "id">): Promise<Product> {
  const comp = mockCompanies.find((c) => c.id === input.companyId);
  const newProduct: Product = {
    ...input,
    id: `prod-${Date.now().toString(36)}`,
    company: comp?.name ?? input.company,
  };
  mockProducts.push(newProduct);
  return newProduct;
}

export async function updateProduct(id: string, input: Partial<Product>): Promise<Product> {
  const item = mockProducts.find((p) => p.id === id);
  if (!item) throw new Error("Product not found.");
  Object.assign(item, input);
  if (input.companyId) {
    const comp = mockCompanies.find((c) => c.id === input.companyId);
    if (comp) item.company = comp.name;
  }
  return { ...item };
}

export async function getBatches(params?: {
  productId?: string;
  companyId?: string;
  status?: string;
  locationId?: string;
  search?: string;
}): Promise<Batch[]> {
  let list = [...mockBatches];
  if (params?.productId) {
    list = list.filter((b) => b.productId === params.productId);
  }
  if (params?.companyId && params.companyId !== "all") {
    list = list.filter((b) => b.companyId === params.companyId);
  }
  if (params?.status && params.status !== "all") {
    list = list.filter((b) => b.status === params.status);
  }
  if (params?.locationId && params.locationId !== "all") {
    list = list.filter((b) => b.stockLocationId === params.locationId);
  }
  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (b) =>
        b.batchNumber.toLowerCase().includes(q) ||
        b.productName.toLowerCase().includes(q) ||
        (b.productCode && b.productCode.toLowerCase().includes(q)),
    );
  }
  return list;
}

export async function createBatch(input: Omit<Batch, "id">): Promise<Batch> {
  const newBatch: Batch = {
    ...input,
    id: `bth-${Date.now().toString(36)}`,
  };
  mockBatches.push(newBatch);
  return newBatch;
}

export async function updateBatch(id: string, input: Partial<Batch>): Promise<Batch> {
  const item = mockBatches.find((b) => b.id === id);
  if (!item) throw new Error("Batch not found.");
  Object.assign(item, input);
  return { ...item };
}

export async function getSuppliers(params?: {
  companyId?: string;
  search?: string;
}): Promise<Supplier[]> {
  let list = [...mockSuppliers];
  if (params?.companyId && params.companyId !== "all") {
    list = list.filter((s) => s.companyId === params.companyId);
  }
  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q),
    );
  }
  return list;
}

export async function createSupplier(input: Omit<Supplier, "id">): Promise<Supplier> {
  const comp = mockCompanies.find((c) => c.id === input.companyId);
  const newSupplier: Supplier = {
    ...input,
    id: `sup-${Date.now().toString(36)}`,
    companyName: comp?.name ?? input.companyName,
  };
  mockSuppliers.push(newSupplier);
  return newSupplier;
}

export async function updateSupplier(id: string, input: Partial<Supplier>): Promise<Supplier> {
  const item = mockSuppliers.find((s) => s.id === id);
  if (!item) throw new Error("Supplier not found.");
  Object.assign(item, input);
  return { ...item };
}

export async function getHospitals(params?: {
  companyId?: string;
  city?: string;
  search?: string;
}): Promise<Hospital[]> {
  let list = [...mockHospitals];
  if (params?.companyId && params.companyId !== "all") {
    list = list.filter((h) => h.companyId === params.companyId);
  }
  if (params?.city && params.city !== "all") {
    list = list.filter((h) => h.city === params.city);
  }
  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.contactPerson.toLowerCase().includes(q),
    );
  }
  return list;
}

export async function createHospital(input: Omit<Hospital, "id">): Promise<Hospital> {
  const comp = mockCompanies.find((c) => c.id === input.companyId);
  const newHospital: Hospital = {
    ...input,
    id: `hosp-${Date.now().toString(36)}`,
    companyName: comp?.name ?? input.companyName,
  };
  mockHospitals.push(newHospital);
  return newHospital;
}

export async function updateHospital(id: string, input: Partial<Hospital>): Promise<Hospital> {
  const item = mockHospitals.find((h) => h.id === id);
  if (!item) throw new Error("Hospital not found.");
  Object.assign(item, input);
  return { ...item };
}

export async function getDoctors(params?: {
  hospitalId?: string;
  search?: string;
}): Promise<Doctor[]> {
  let list = [...mockDoctors];
  if (params?.hospitalId && params.hospitalId !== "all") {
    list = list.filter((d) => d.hospitalId === params.hospitalId);
  }
  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        (d.hospitalName && d.hospitalName.toLowerCase().includes(q)),
    );
  }
  return list;
}

export async function createDoctor(input: Omit<Doctor, "id">): Promise<Doctor> {
  const hosp = mockHospitals.find((h) => h.id === input.hospitalId);
  const newDoctor: Doctor = {
    ...input,
    id: `doc-${Date.now().toString(36)}`,
    hospitalName: hosp?.name ?? input.hospitalName,
  };
  mockDoctors.push(newDoctor);
  return newDoctor;
}

export async function updateDoctor(id: string, input: Partial<Doctor>): Promise<Doctor> {
  const item = mockDoctors.find((d) => d.id === id);
  if (!item) throw new Error("Doctor not found.");
  Object.assign(item, input);
  return { ...item };
}

// Configurable product categories store (retrieved from backend API)
const mockProductCategories: ProductCategory[] = [
  { id: "cat-trauma", label: "Trauma Implants", description: "Plates, screws, pins and fixators" },
  { id: "cat-devices", label: "Surgical Devices", description: "Specialized surgical devices and prostheses" },
  { id: "cat-disposables", label: "Disposables & Sutures", description: "Sterile consumables, sutures and packs" },
];

export async function getProductCategories(): Promise<ProductCategory[]> {
  return [...mockProductCategories];
}

export async function createProductCategory(input: Omit<ProductCategory, "id">): Promise<ProductCategory> {
  const newCat: ProductCategory = {
    ...input,
    id: `cat-${Date.now().toString(36)}`,
  };
  mockProductCategories.push(newCat);
  return newCat;
}
