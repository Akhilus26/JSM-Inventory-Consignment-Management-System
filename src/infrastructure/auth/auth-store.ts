import { create } from "zustand";
import type { AuthUser } from "@/types";
import type { AppRole } from "@/shared/types/dcms";

const STORAGE_KEY = "jsm.auth.session";

export interface StoredSession {
  token: string;
  refreshToken?: string | undefined;
  expiresAt?: number | undefined;
  user: AuthUser;
}

interface AuthStoreState {
  session: StoredSession | null;
  sessionExpired: boolean;
  setSession: (session: StoredSession, remember: boolean) => void;
  updateTokens: (token: string, refreshToken?: string, expiresAt?: number) => void;
  clearSession: (expired?: boolean) => void;
  clearExpiredFlag: () => void;
}

function readStorage(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      const raw = store.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredSession;
        if (parsed?.user?.id && parsed?.token) {
          if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
            store.removeItem(STORAGE_KEY);
            return null;
          }
          return parsed;
        }
      }
    }
  } catch {
    // Corrupted session data — treat as signed out.
  }
  return null;
}

function persist(session: StoredSession | null, remember: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
    if (session) {
      (remember ? window.localStorage : window.sessionStorage).setItem(
        STORAGE_KEY,
        JSON.stringify(session),
      );
    }
  } catch {
    // Storage unavailable (private mode) — keep in-memory session.
  }
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  session: readStorage(),
  sessionExpired: false,
  setSession: (session, remember) => {
    persist(session, remember);
    set({ session, sessionExpired: false });
  },
  updateTokens: (token, refreshToken, expiresAt) => {
    const prev = get().session;
    if (!prev) return;
    const next: StoredSession = {
      ...prev,
      token,
      ...(refreshToken !== undefined ? { refreshToken } : {}),
      ...(expiresAt !== undefined ? { expiresAt } : {}),
    };
    const isRemembered =
      typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY) !== null;
    persist(next, isRemembered);
    set({ session: next, sessionExpired: false });
  },
  clearSession: (expired = false) => {
    persist(null, false);
    set({ session: null, sessionExpired: expired });
  },
  clearExpiredFlag: () => set({ sessionExpired: false }),
}));

export function getSession(): StoredSession | null {
  return useAuthStore.getState().session;
}

export function getAuthUser(): AuthUser | null {
  return useAuthStore.getState().session?.user ?? null;
}

export function getAuthToken(): string | null {
  return useAuthStore.getState().session?.token ?? null;
}

export function getRefreshToken(): string | null {
  return useAuthStore.getState().session?.refreshToken ?? null;
}

export function hasPermission(module: string, action: string): boolean {
  const user = getAuthUser();
  if (!user) return false;
  return user.permissions.includes(`${module}:${action}`) || user.permissions.includes("*");
}

/**
 * Maps existing JSM RBAC roles/permissions to the 3 DCMS operational roles:
 * ADMIN, OPERATOR, DELIVERY_PERSONNEL.
 */
export function getAppRole(user: AuthUser | null = getAuthUser()): AppRole {
  if (!user) return "OPERATOR";
  if (user.appRole) return user.appRole;
  if (user.permissions.includes("*") || user.roleName.toLowerCase().includes("admin")) {
    return "ADMIN";
  }
  const roleLower = user.roleName.toLowerCase();
  if (roleLower.includes("delivery") || roleLower.includes("driver") || roleLower.includes("field")) {
    return "DELIVERY_PERSONNEL";
  }
  return "OPERATOR";
}

export function signInSession(
  token: string,
  user: AuthUser,
  remember: boolean,
  options?: { refreshToken?: string | undefined; expiresAt?: number | undefined },
) {
  const session: StoredSession = {
    token,
    user,
    ...(options?.refreshToken !== undefined ? { refreshToken: options.refreshToken } : {}),
    ...(options?.expiresAt !== undefined ? { expiresAt: options.expiresAt } : {}),
  };
  useAuthStore.getState().setSession(session, remember);
}

export function signOutSession(expired = false) {
  useAuthStore.getState().clearSession(expired);
}

export function useAuthSession(): StoredSession | null {
  return useAuthStore((state) => state.session);
}
