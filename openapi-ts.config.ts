import { defineConfig } from "@hey-api/openapi-ts";

// Generates the typed API client in src/api from the running API's OpenAPI spec: `pnpm gen:api`.
// src/api is emptied and rewritten on every run, so nothing hand-written belongs there.
export default defineConfig({
  input: process.env.OPENAPI_URL ?? "http://localhost:1111/openapi.json",
  output: "src/api",
  plugins: [
    // Base URL, cookies and the CSRF header, shared with apiFetch
    { name: "@hey-api/client-fetch", runtimeConfigPath: "./src/utils/apiClient" },
    "@hey-api/typescript",
    "@hey-api/sdk",
  ],
});
