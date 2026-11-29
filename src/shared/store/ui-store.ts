import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeLocalStorage } from "@/infrastructure/storage/offline-db";

interface UIStoreState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  activeCompanyId: string;
  bluetoothAutoFocus: boolean;
  scanAudioFeedback: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setActiveCompanyId: (companyId: string) => void;
  setBluetoothAutoFocus: (enabled: boolean) => void;
  setScanAudioFeedback: (enabled: boolean) => void;
}

export const useUIStore = create<UIStoreState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      activeCompanyId: "all",
      bluetoothAutoFocus: true,
      scanAudioFeedback: true,
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setActiveCompanyId: (activeCompanyId) => set({ activeCompanyId }),
      setBluetoothAutoFocus: (bluetoothAutoFocus) => set({ bluetoothAutoFocus }),
      setScanAudioFeedback: (scanAudioFeedback) => set({ scanAudioFeedback }),
    }),
    {
      name: "jsm.dcms.ui",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        activeCompanyId: state.activeCompanyId,
        bluetoothAutoFocus: state.bluetoothAutoFocus,
        scanAudioFeedback: state.scanAudioFeedback,
      }),
    },
  ),
);
