import type { ReactNode } from "react";

// API types are generated into src/api by `pnpm gen:api`; import them from "@/src/api". This file holds UI-only types.

export type FormMode = "create" | "edit";

export interface NavigationItem {
  label: string;
  path?: string;
  icon?: ReactNode;
  children?: NavigationItem[];
}
