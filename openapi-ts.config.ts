import { defineConfig } from "@hey-api/openapi-ts";

// Generates the typed API client in src/api from the running API's OpenAPI spec: `pnpm generate`.
// src/api is emptied and rewritten on every run, so nothing hand-written belongs there.
export default defineConfig({
  input: process.env.OPENAPI_URL ?? "http://localhost:1111/openapi.json",
  output: "src/api",
  plugins: [
    {
      name: "@hey-api/client-fetch",
      // Base URL, cookies and the CSRF header, shared with apiFetch
      runtimeConfigPath: "./src/utils/apiClient",
      // Calls return their data and throw the API's error body, so callers handle failures in one catch
      throwOnError: true,
    },
    "@hey-api/typescript",
    "@hey-api/sdk",
  ],
});
