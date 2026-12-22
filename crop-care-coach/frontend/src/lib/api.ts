import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

export const api = axios.create({ baseURL: API_BASE_URL });

const TOKEN_KEY = "ccc_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = String(error.config?.url ?? "");
    const isAuthRequest =
      requestUrl.includes("/api/auth/login") ||
      requestUrl.includes("/api/auth/register");
    const onLoginPage =
      window.location.pathname === "/login" ||
      window.location.pathname === "/admin/login";

    if (error.response?.status === 401 && !isAuthRequest && !onLoginPage) {
      clearToken();
      // Full reload rather than router navigation — guarantees all in-memory
      // auth state is wiped, not just the token.
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);
