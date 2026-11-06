import { apiClient, ApiError } from "./client";
import { demoCredentials, mockUsers, toAuthUser } from "./mock/auth";
import type { LoginRequest, LoginResponse } from "@/types";

/**
 * Authentication service.
 *
 * MOCK STAGE (backend not ready): credentials are checked against mock users
 * with an artificial delay. Flip USE_MOCK_API to false once the FastAPI auth
 * endpoint is available — the exported function signatures stay identical.
 */

const USE_MOCK_API = true;

export async function login(request: LoginRequest): Promise<LoginResponse> {
  if (USE_MOCK_API) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    const match = mockUsers.find(
      (u) => u.active && u.email.toLowerCase() === request.email.trim().toLowerCase(),
    );
    if (!match || match.password !== request.password) {
      throw new ApiError("Invalid email or password.", 401);
    }
    return { token: `mock-token-${match.id}`, user: toAuthUser(match) };
  }

  const { data } = await apiClient.post<LoginResponse>("/auth/login", request);
  return data;
}

export function logout(): Promise<void> {
  if (USE_MOCK_API) return Promise.resolve();
  return apiClient.post("/auth/logout").then(() => undefined);
}

export { demoCredentials };
