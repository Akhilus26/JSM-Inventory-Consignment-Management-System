import { apiClient, ApiError } from "./client";
import { demoCredentials, mockUsers, toAuthUser } from "./mock/auth";
import type { LoginRequest, LoginResponse } from "@/types";

/**
 * Authentication service.
 *
 * Set VITE_USE_MOCK_API=false once the FastAPI auth endpoint is live.
 */
const USE_MOCK_API = import.meta.env["VITE_USE_MOCK_API"] !== "false";

export async function login(request: LoginRequest): Promise<
  LoginResponse & { refreshToken?: string | undefined; expiresAt?: number | undefined }
> {
  if (USE_MOCK_API) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    const match = mockUsers.find(
      (u) => u.active && u.email.toLowerCase() === request.email.trim().toLowerCase(),
    );
    if (!match || match.password !== request.password) {
      throw new ApiError("Invalid email/username or password.", 401);
    }
    return {
      token: `mock-token-${match.id}`,
      refreshToken: `mock-refresh-${match.id}`,
      expiresAt: Date.now() + 8 * 60 * 60 * 1000,
      user: toAuthUser(match),
    };
  }

  const { data } = await apiClient.post<
    LoginResponse & { refreshToken?: string | undefined; expiresAt?: number | undefined }
  >("/auth/login", request);
  return data;
}

export async function refreshAuthToken(refreshToken: string): Promise<{
  token: string;
  refreshToken?: string | undefined;
  expiresAt?: number | undefined;
}> {
  if (USE_MOCK_API) {
    return {
      token: `mock-token-refreshed-${Date.now().toString(36)}`,
      refreshToken,
      expiresAt: Date.now() + 8 * 60 * 60 * 1000,
    };
  }
  const { data } = await apiClient.post<{
    token: string;
    refreshToken?: string | undefined;
    expiresAt?: number | undefined;
  }>("/auth/refresh", { refreshToken });
  return data;
}

export function logout(): Promise<void> {
  if (USE_MOCK_API) return Promise.resolve();
  return apiClient.post("/auth/logout").then(() => undefined);
}

export { demoCredentials };
