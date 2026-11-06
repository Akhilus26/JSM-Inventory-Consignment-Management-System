import { useSyncExternalStore } from "react";
import type { AuthUser } from "@/types";

/**
 * Tiny auth session store.
 *
 * Stage 1–2 runs against the mock API. When the FastAPI backend lands,
 * `auth.api.ts` keeps the same interface; only the credential exchange
 * changes. The session is kept in localStorage ("remember me") or
 * sessionStorage so a closed tab forgets the session unless remembered.
 */

const STORAGE_KEY = "jsm.auth.session";

interface StoredSession {
  token: string;
  user: AuthUser;
}

let current: StoredSession | null = null;
const listeners = new Set<() => void>();

function readStorage(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      const raw = store.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredSession;
        if (parsed?.user?.id && parsed?.token) return parsed;
      }
    }
  } catch {
    // Corrupted session data — treat as signed out.
  }
  return null;
}

function persist(session: StoredSession | null, remember: boolean) {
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
    // Storage unavailable (private mode) — keep the in-memory session.
  }
}

// Hydrate once on module load (client-only app; safe).
current = readStorage();

function emit() {
  listeners.forEach((fn) => fn());
}

export function getSession(): StoredSession | null {
  return current;
}

export function getAuthUser(): AuthUser | null {
  return current?.user ?? null;
}

export function getAuthToken(): string | null {
  return current?.token ?? null;
}

export function hasPermission(module: string, action: string): boolean {
  const user = getAuthUser();
  if (!user) return false;
  return user.permissions.includes(`${module}:${action}`) || user.permissions.includes("*");
}

export function signInSession(token: string, user: AuthUser, remember: boolean) {
  current = { token, user };
  persist(current, remember);
  emit();
}

export function signOutSession() {
  current = null;
  persist(null, false);
  emit();
}

export function subscribeToAuth(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAuthSnapshot(): StoredSession | null {
  return current;
}

/** React hook for session state in components. */
export function useAuthSession() {
  return useSyncExternalStore(subscribeToAuth, getAuthSnapshot, () => null);
}
