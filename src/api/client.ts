import axios, { AxiosError, type AxiosInstance } from "axios";
import { getAuthToken, signOutSession } from "@/lib/auth-store";

/**
 * Centralised API layer for the FastAPI backend.
 *
 * The base URL comes from VITE_API_BASE_URL (see .env.example). Interceptors
 * attach the bearer token and normalise errors so components never inspect
 * raw Axios errors.
 */

export const API_BASE_URL = import.meta.env["VITE_API_BASE_URL"] ?? "http://localhost:8000/api/v1";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const detail =
      (error.response?.data as { detail?: string } | undefined)?.detail ?? error.message;
    return new ApiError(detail, status);
  }
  return new ApiError("Unexpected network error", 0);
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
    (error: AxiosError) => {
      // Expired/invalid session — clear it so guards redirect to login.
      if (error.response?.status === 401) signOutSession();
      return Promise.reject(toApiError(error));
    },
  );

  return client;
}

export const apiClient = createApiClient();
