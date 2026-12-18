import { Box } from "@mui/material";
import React from "react";

export interface ValidationError {
  type: string;
  loc: string[];
  msg: string;
  input?: unknown;
  ctx?: Record<string, unknown>;
}

export interface ApiError {
  detail?: ValidationError[] | string;
}

export function formatErrorMessage(
  error: string | ApiError | null,
  fieldNameMap: Record<string, string>,
): React.ReactNode {
  if (!error) return null;

  if (typeof error === "string") {
    return error;
  }

  // Handle ApiError with detail
  if (error.detail) {
    // If detail is a string, return it
    if (typeof error.detail === "string") {
      return error.detail;
    }

    // If detail is an array of validation errors, format them
    if (Array.isArray(error.detail)) {
      return (
        <Box>
          <Box sx={{ mb: 1, fontWeight: 500 }}>Validation errors:</Box>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {error.detail.map((err, idx) => {
              // Extract field name from location (e.g., ["body", "name"] -> "name")
              const field = err.loc.length > 1 ? err.loc[err.loc.length - 1] : err.loc[0];
              const fieldName = fieldNameMap[String(field)] || String(field);

              return (
                <li key={idx}>
                  <strong>{fieldName}:</strong> {err.msg}
                </li>
              );
            })}
          </ul>
        </Box>
      );
    }
  }

  return "An error occurred";
}

/**
 * Standardized error handler for API responses.
 * Attempts to parse structured error responses, falls back to status text.
 *
 * @param response - The fetch Response object
 * @param defaultMessage - Default error message if parsing fails
 * @returns Promise<ApiError | string> - Parsed error or fallback message
 */
export async function handleApiError(response: Response, defaultMessage: string): Promise<ApiError | string> {
  try {
    const errorData = await response.json();
    return errorData as ApiError;
  } catch {
    // Fallback to status text if JSON parsing fails
    return `${defaultMessage}: ${response.statusText}`;
  }
}

/**
 * Like handleApiError, but always returns one line of text, for alerts and thrown errors.
 */
export async function apiErrorMessage(response: Response, defaultMessage: string): Promise<string> {
  return apiErrorText(await handleApiError(response, defaultMessage), defaultMessage, response);
}

/**
 * An error thrown by the generated client in src/api, in the shape the forms show: the API's { detail }, the
 * message of an Error (e.g. a network failure), or defaultMessage.
 */
export function apiError(error: unknown, defaultMessage: string): ApiError | string {
  if (error && typeof error === "object" && "detail" in error) {
    const { detail } = error;
    if (typeof detail === "string" || Array.isArray(detail)) return { detail };
  }
  if (error instanceof Error && error.message) return error.message;
  return defaultMessage;
}

/**
 * The data from a call to the generated client in src/api, rethrowing a failure as an Error with the API's
 * message, for SWR fetchers and error boundaries, which show error.message.
 */
export async function apiData<T>(request: Promise<{ data: T }>, defaultMessage: string): Promise<T> {
  try {
    return (await request).data;
  } catch (error) {
    throw new Error(apiErrorText(apiError(error, defaultMessage), defaultMessage));
  }
}

/** One line of text for an API error, for alerts and thrown errors. */
export function apiErrorText(error: ApiError | string, defaultMessage: string, response?: Response): string {
  if (typeof error === "string") return error;
  // The body parsed as JSON but may be anything, e.g. null or a bare string from a proxy
  if (error && typeof error === "object") {
    if (typeof error.detail === "string") return error.detail;
    // A FastAPI validation error (422) is a list, one entry per bad field
    if (Array.isArray(error.detail) && error.detail.length > 0) {
      return error.detail
        .map((err) => {
          const loc = err?.loc ?? [];
          const field = loc[loc.length - 1];
          const msg = err?.msg ?? JSON.stringify(err);
          return field ? `${field}: ${msg}` : msg;
        })
        .join("; ");
    }
  }
  return response ? `${defaultMessage}: ${response.statusText}` : defaultMessage;
}
