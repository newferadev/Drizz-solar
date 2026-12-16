import axios, { type AxiosError, type AxiosRequestConfig } from "axios";
import { useAuthStore } from "@/stores/auth";

const baseURL = import.meta.env.VITE_API_URL || "/api";

export const http = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

const refreshSession = async (): Promise<string | null> => {
  try {
    const response = await axios.post(
      `${baseURL}/auth/refresh`,
      {},
      { withCredentials: true, timeout: 20_000 },
    );
    const { user, accessToken } = response.data.data;
    useAuthStore.getState().setSession(user, accessToken);
    return accessToken;
  } catch {
    useAuthStore.getState().clear();
    return null;
  }
};

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url ?? "";
    if (error.response?.status === 401 && original && !original._retry && !url.includes("/auth/login") && !url.includes("/auth/refresh")) {
      original._retry = true;
      refreshing ??= refreshSession().finally(() => {
        refreshing = null;
      });
      const token = await refreshing;
      if (token) {
        original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
        return http(original);
      }
      if (
        !url.includes("/auth/me") &&
        !window.location.pathname.startsWith("/login") &&
        !window.location.pathname.startsWith("/register")
      ) {
        const from = encodeURIComponent(window.location.pathname);
        window.location.assign(`/login?from=${from}`);
      }
    }
    return Promise.reject(error);
  },
);

export const apiErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } } } | undefined;
    const fieldError = data?.error?.details?.fieldErrors
      ? Object.values(data.error.details.fieldErrors).flat().find(Boolean)
      : undefined;
    return fieldError ?? data?.error?.message ?? "We could not complete that request. Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
};

export const apiGet = async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const response = await http.get<{ data: T }>(url, config);
  return response.data.data;
};

export const apiPost = async <T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> => {
  const response = await http.post<{ data: T }>(url, body, config);
  return response.data.data;
};

export const apiPatch = async <T>(url: string, body?: unknown): Promise<T> => {
  const response = await http.patch<{ data: T }>(url, body);
  return response.data.data;
};

export const apiPut = async <T>(url: string, body?: unknown): Promise<T> => {
  const response = await http.put<{ data: T }>(url, body);
  return response.data.data;
};

export const apiDelete = async (url: string, config?: AxiosRequestConfig): Promise<void> => {
  await http.delete(url, config);
};

export const openProtectedPdf = async (url: string) => {
  const response = await http.get(url, { responseType: "blob" });
  const objectUrl = URL.createObjectURL(response.data as Blob);
  window.open(objectUrl, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
};
