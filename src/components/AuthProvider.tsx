"use client";

import type { User } from "@/types";
import { API_BASE_URL, csrfFetch } from "@/src/utils/apiClient";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type LoginResult =
  | {
      success: true;
      message: string;
    }
  | {
      success: false;
      error: string;
    };

export type ApiClient = {
  logout: () => Promise<{ message: string }>;
};

type AuthContextValue = {
  loading: boolean;
  client: ApiClient;
  currentUser: User | null;
  update: () => void; // Function to trigger a refresh of the current user data
  isAuthenticated: boolean;
};

const AuthClientContext = createContext<AuthContextValue | null>(null);

/**
 * Fetch wrapper with credentials and the CSRF token, for requests the generated client in src/api can't make,
 * such as table queries whose filters aren't in the OpenAPI spec.
 */
export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  return csrfFetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers,
  });
}

export function AuthClientProvider({ children }: { children: React.ReactNode }) {

  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const checkAuth = async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/me");
      setIsAuthenticated(response.ok);
      if (response.ok) {
        const userData = await response.json();
        setCurrentUser(userData);
      }
    } catch {
      setIsAuthenticated(false);
    }
    setLoading(false);
  };

  // Check if user is authenticated on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const client: ApiClient = {
    logout: useCallback(async (): Promise<{ message: string }> => {
      const response = await apiFetch("/logout", { method: "POST" });
      if (!response.ok) throw new Error(`Logout failed: ${response.statusText}`);
      setIsAuthenticated(false);
      return response.json();
    }, []),
  };

  return <AuthClientContext.Provider value={{ loading, client, currentUser, isAuthenticated, update: checkAuth }}>{children}</AuthClientContext.Provider>;
}

/** Hook for consuming auth context. */
export function useAuthClient() {
  const ctx = useContext(AuthClientContext);
  if (!ctx) {
    throw new Error("useAuthClient must be used within an AuthClientProvider");
  }
  return ctx;
}
