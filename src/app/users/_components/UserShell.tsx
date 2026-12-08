"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { apiFetch, useAuthClient } from "@/src/components/AuthProvider";
import DetailFrame, { type DetailPage } from "@/src/components/DetailFrame/DetailFrame";
import usePageTitle from "@/src/utils/usePageTitle";
import { userKey } from "@/src/utils/userCache";
import type { User } from "@/types";
import { Skeleton, Typography } from "@mui/material";
import { useSearchParams } from "next/navigation";
import { createContext, type ReactNode, Suspense, useContext } from "react";
import useSWR from "swr";

const userFetcher = async (id: number): Promise<User> => {
  const response = await apiFetch(`/users/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch user with id ${id}: ${response.statusText}`);
  }
  return response.json();
};

/** The user from ?id=; shares the cache entry the form and the group table revalidate */
export function useUser(id: number) {
  return useSWR(userKey(id), () => userFetcher(id), { suspense: true });
}

type UserPage = (user: User, id: number) => ReactNode;

type UserPageName = "details" | "metadata" | "projects" | "groups" | "submit-nodes";

// Details is the read-only summary; each other page edits one part of it
const PAGE_LABELS: [UserPageName, string][] = [
  ["details", "Details"],
  ["metadata", "Metadata"],
  ["projects", "Projects"],
  ["groups", "Groups"],
  ["submit-nodes", "Submit Nodes"],
];

/** Where a user's page lives: /users/<page>/?id=N, or for your own account /users/me/<page>/ */
const pagePath = (page: UserPageName, self: boolean) =>
  self ? (page === "details" ? "/users/me/" : `/users/me/${page}/`) : `/users/${page}/`;

const pagesFor = (self: boolean): DetailPage[] =>
  PAGE_LABELS.map(([page, label]) => ({ label, path: pagePath(page, self) }));

/** Whether the pages are the viewer's own account (/users/me/), for links between them */
const SelfContext = createContext(false);

/** The link to one of the user's pages, under /users/me/ when the page being viewed is */
export function useUserPageHref() {
  const self = useContext(SelfContext);
  return (page: UserPageName, id: number) => (self ? pagePath(page, true) : `${pagePath(page, false)}?id=${id}`);
}

/**
 * The frame every page of one user shares: login check, the user, their name and the menu between
 * their pages. The user is the one in ?id=, or with self the logged-in user, whose pages live under
 * /users/me/. The page itself is a function of the loaded user.
 */
const UserShell = ({ children, self = false }: { children: UserPage; self?: boolean }) => (
  <AuthGuard message="You must be logged in to view a user.">
    <SelfContext.Provider value={self}>
      <Suspense fallback={<Skeleton variant="rectangular" height="400px" />}>
        {self ? <SelfFrame>{children}</SelfFrame> : <UserFrame>{children}</UserFrame>}
      </Suspense>
    </SelfContext.Provider>
  </AuthGuard>
);

const SelfFrame = ({ children }: { children: UserPage }) => {
  const { currentUser } = useAuthClient();
  if (!currentUser) return <Skeleton variant="rectangular" height="400px" />;
  return (
    <UserLoaded id={currentUser.id} self>
      {children}
    </UserLoaded>
  );
};

const UserFrame = ({ children }: { children: UserPage }) => {
  const id = Number.parseInt(useSearchParams().get("id") || "") || null;

  if (!id) {
    return <Typography color="error">No user ID provided.</Typography>;
  }
  return <UserLoaded id={id}>{children}</UserLoaded>;
};

const UserLoaded = ({ id, self = false, children }: { id: number; self?: boolean; children: UserPage }) => {
  const { data: user } = useUser(id);

  usePageTitle(self ? "Account" : user ? "User: " + user.name : null);

  return (
    <DetailFrame
      section={self ? { label: "Account", href: "/users/me/" } : { label: "Users", href: "/users/" }}
      title={user?.name || user?.email1}
      pages={pagesFor(self)}
      id={self ? undefined : id}
    >
      <Suspense fallback={<Skeleton variant="rectangular" height="400px" />}>{user && children(user, id)}</Suspense>
    </DetailFrame>
  );
};

export default UserShell;
