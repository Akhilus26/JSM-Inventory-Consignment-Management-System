import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeLocalStorage } from "@/infrastructure/storage/offline-db";
import type {
  DCGenerationResponse,
  DCInfoDraft,
  DCValidationResponse,
  DCWorkflowItem,
  DeliveryChallanRecord,
} from "@/shared/types/dcms";

export type DCCreateStep = 1 | 2 | 3 | 4;

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `dc-idem-${crypto.randomUUID()}`;
  }
  return `dc-idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function defaultInfo(): DCInfoDraft {
  return {
    hospitalId: "",
    hospitalName: "",
    deliveryPersonId: "",
    deliveryPersonName: "",
    dcDate: new Date().toISOString().slice(0, 10),
    referenceNumber: "",
    companyId: "",
    godownId: "",
    doctorId: "",
    patientName: "",
    hospitalReferenceNumber: "",
    notes: "",
  };
}

interface DCWorkflowState {
  step: DCCreateStep;
  draftId: string | undefined;
  idempotencyKey: string;
  info: DCInfoDraft;
  items: DCWorkflowItem[];
  validationResult: DCValidationResponse | null;
  generatedResult: DCGenerationResponse | null;
  lastSavedAt: string | null;

  setStep: (step: DCCreateStep) => void;
  setInfo: (patch: Partial<DCInfoDraft>) => void;
  addOrIncrementItem: (
    item: DCWorkflowItem,
    rule?: "increment" | "new-line",
  ) => { action: "incremented" | "added"; item: DCWorkflowItem };
  updateItemQuantity: (productId: string, batchNumber: string, quantity: number) => void;
  removeItem: (productId: string, batchNumber: string) => void;
  setValidationResult: (result: DCValidationResponse | null) => void;
  setGeneratedResult: (result: DCGenerationResponse | null) => void;
  markDraftSaved: (draftId: string) => void;
  loadFromDraft: (challan: DeliveryChallanRecord) => void;
  resetWorkflow: () => void;
}

export const useDCWorkflowStore = create<DCWorkflowState>()(
  persist(
    (set, get) => ({
      step: 1,
      draftId: undefined,
      idempotencyKey: generateIdempotencyKey(),
      info: defaultInfo(),
      items: [],
      validationResult: null,
      generatedResult: null,
      lastSavedAt: null,

      setStep: (step) => set({ step }),

      setInfo: (patch) =>
        set((state) => ({
          info: { ...state.info, ...patch },
          validationResult: null,
        })),

      addOrIncrementItem: (incoming, rule = "increment") => {
        const currentItems = get().items;
        if (rule === "increment") {
          const existingIdx = currentItems.findIndex(
            (i) =>
              i.productId === incoming.productId &&
              i.batchNumber.toLowerCase() === incoming.batchNumber.toLowerCase(),
          );
          if (existingIdx !== -1) {
            const existing = currentItems[existingIdx]!;
            const updated: DCWorkflowItem = {
              ...existing,
              quantity: existing.quantity + incoming.quantity,
              availableQuantity: Math.max(existing.availableQuantity, incoming.availableQuantity),
            };
            const nextItems = [...currentItems];
            nextItems[existingIdx] = updated;
            set({ items: nextItems, validationResult: null });
            return { action: "incremented", item: updated };
          }
        }

        const newItem: DCWorkflowItem = { ...incoming };
        set({ items: [...currentItems, newItem], validationResult: null });
        return { action: "added", item: newItem };
      },

      updateItemQuantity: (productId, batchNumber, quantity) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId &&
            item.batchNumber.toLowerCase() === batchNumber.toLowerCase()
              ? { ...item, quantity: Math.max(1, quantity) }
              : item,
          ),
          validationResult: null,
        })),

      removeItem: (productId, batchNumber) =>
        set((state) => ({
          items: state.items.filter(
            (item) =>
              !(
                item.productId === productId &&
                item.batchNumber.toLowerCase() === batchNumber.toLowerCase()
              ),
          ),
          validationResult: null,
        })),

      setValidationResult: (validationResult) => set({ validationResult }),

      setGeneratedResult: (generatedResult) => set({ generatedResult }),

      markDraftSaved: (draftId) =>
        set({ draftId, lastSavedAt: new Date().toISOString() }),

      loadFromDraft: (challan) =>
        set({
          step: 2,
          draftId: challan.id,
          idempotencyKey: generateIdempotencyKey(),
          info: {
            hospitalId: challan.hospitalId,
            hospitalName: challan.hospitalName,
            deliveryPersonId: challan.deliveryPersonId,
            deliveryPersonName: challan.deliveryPersonName,
            dcDate: challan.dcDate,
            referenceNumber: challan.referenceNumber ?? "",
            companyId: challan.companyId,
            godownId: challan.godownId ?? "",
            doctorId: challan.doctorId ?? "",
            patientName: challan.patientName ?? "",
            hospitalReferenceNumber: challan.hospitalReferenceNumber ?? "",
            notes: challan.notes ?? "",
          },
          items: challan.items.map((item) => ({ ...item })),
          validationResult: null,
          generatedResult: null,
          lastSavedAt: challan.updatedAt,
        }),

      resetWorkflow: () =>
        set({
          step: 1,
          draftId: undefined,
          idempotencyKey: generateIdempotencyKey(),
          info: defaultInfo(),
          items: [],
          validationResult: null,
          generatedResult: null,
          lastSavedAt: null,
        }),
    }),
    {
      name: "jsm.dcms.workflow",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        step: state.step === 4 ? 1 : state.step,
        draftId: state.draftId,
        idempotencyKey: state.idempotencyKey,
        info: state.info,
        items: state.items,
        lastSavedAt: state.lastSavedAt,
      }),
    },
  ),
);
