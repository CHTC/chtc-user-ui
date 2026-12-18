import type { CreateClientConfig } from "@/src/api/client.gen";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

const STATE_CHANGING_METHODS = ["POST", "PUT", "DELETE", "PATCH"];

/** The CSRF token from the csrf_token cookie, sent with state-changing requests. */
export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/);
  return match ? match[1] : null;
}

/** Fetch that adds the CSRF token header to state-changing requests. */
export const csrfFetch: typeof fetch = (input, init) => {
  const request = new Request(input, init);
  if (STATE_CHANGING_METHODS.includes(request.method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) request.headers.set("X-CSRF-Token", csrfToken);
  }
  return fetch(request);
};

/**
 * Configures the generated client in src/api (wired up through `runtimeConfigPath` in openapi-ts.config.ts):
 * the same base URL, cookies and CSRF header as apiFetch.
 */
export const createClientConfig: CreateClientConfig = (config) => ({
  ...config,
  baseUrl: API_BASE_URL,
  credentials: "include",
  fetch: csrfFetch,
});
