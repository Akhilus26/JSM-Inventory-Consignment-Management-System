import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import {
  getAuthToken,
  getRefreshToken,
  signOutSession,
  useAuthStore,
} from "@/infrastructure/auth/auth-store";

/**
 * Centralised Axios API layer for the FastAPI / Middleware backend.
 *
 * The base URL comes from VITE_API_BASE_URL. Interceptors attach the bearer
 * token, support single-flight token refresh on 401 when available, and
 * normalise errors so components never inspect raw Axios errors.
 */

export const API_BASE_URL =
  import.meta.env["VITE_API_BASE_URL"] ?? "http://localhost:8000/api/v1";

export class ApiError extends Error {
  status: number;
  code?: string | undefined;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    if (error.code === "ERR_CANCELED") {
      return new ApiError("Request cancelled", 0, "ERR_CANCELED");
    }
    const status = error.response?.status ?? 0;
    const data = error.response?.data as { detail?: string; message?: string; code?: string } | undefined;
    const detail = data?.detail ?? data?.message ?? error.message;
    return new ApiError(detail, status, data?.code ?? error.code);
  }
  return new ApiError("Unexpected network error", 0);
}

let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(baseURL: string): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ token: string; refreshToken?: string; expiresAt?: number }>(
        `${baseURL}/auth/refresh`,
        { refreshToken },
        { timeout: 10_000 },
      )
      .then((res) => {
        useAuthStore
          .getState()
          .updateTokens(res.data.token, res.data.refreshToken, res.data.expiresAt);
        return res.data.token;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retriedAfterRefresh?: boolean;
}

export function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30_000,
    headers: { "Content-Type": "application/json" },
  });

  client.interceptors.request.use((config) => {
    const token = getAuthToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalConfig = error.config as RetriableConfig | undefined;
      if (
        error.response?.status === 401 &&
        originalConfig &&
        !originalConfig._retriedAfterRefresh &&
        !originalConfig.url?.includes("/auth/login") &&
        !originalConfig.url?.includes("/auth/refresh")
      ) {
        originalConfig._retriedAfterRefresh = true;
        const freshToken = await attemptTokenRefresh(API_BASE_URL);
        if (freshToken) {
          originalConfig.headers.Authorization = `Bearer ${freshToken}`;
          return client(originalConfig);
        }
        signOutSession(true);
      } else if (error.response?.status === 401) {
        signOutSession(true);
      }
      return Promise.reject(toApiError(error));
    },
  );

  return client;
}

export const apiClient = createApiClient();

