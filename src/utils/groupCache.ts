import { fetchJson, ForbiddenError } from "@/src/utils/fetchList";
import type { Group } from "@/types";
import { useAuthClient } from "@/src/components/AuthProvider";
import { useCallback, useMemo } from "react";
import useSWR from "swr";

/**
 * Every component that reads one group uses this key with fetchGroup. SWR shares a cache entry
 * per key, so a second fetcher for the same key would hand its differently shaped data to the
 * others depending on which page loaded first.
 */
export const groupKey = (id: number) => [`/groups/${id}`];

/** The group, or "forbidden" when the viewer may not read it, so pages can say so instead of throwing */
export const fetchGroup = async (id: number): Promise<Group | "forbidden"> => {
  try {
    return await fetchJson<Group>(`/groups/${id}`);
  } catch (e) {
    if (e instanceof ForbiddenError) return "forbidden";
    throw e;
  }
};

/** A group for a picker or a note: undefined while loading, when the viewer may not read it, or on failure */
export function useReadableGroup(id: number | null): Group | undefined {
  const { data } = useSWR(id ? groupKey(id) : null, () => fetchGroup(id!), { shouldRetryOnError: false });
  return data && data !== "forbidden" ? data : undefined;
}

// For anyone but staff, GET /groups lists exactly the live groups they administer
const MANAGED_GROUPS_KEY = "/groups?page_size=10000";

/**
 * Whether the viewer manages (administers) a group: staff manage every group; anyone else the
 * groups GET /groups returns them. Every caller shares one request through the SWR cache.
 */
export function useManagesGroup(): (groupId: number) => boolean {
  const { currentUser } = useAuthClient();
  const isStaff = !!currentUser?.is_admin;
  const { data } = useSWR(
    currentUser && !isStaff ? MANAGED_GROUPS_KEY : null,
    (url: string) => fetchJson<Group[]>(url),
    {
      shouldRetryOnError: false,
    },
  );
  const managed = useMemo(() => new Set((data ?? []).map((group) => group.id)), [data]);
  return useCallback((groupId: number) => isStaff || managed.has(groupId), [isStaff, managed]);
}

/** The group's Members page, scrolled to one user's row and highlighting it */
export const groupMemberHref = (groupId: number, userId: number) => `/groups/members/?id=${groupId}&user=${userId}`;
