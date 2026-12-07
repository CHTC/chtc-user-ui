"use client";

import Header from "@/src/components/Header";
import { useAuthClient } from "@/src/components/AuthProvider";
import ImpersonationFab from "@/src/components/ImpersonationFab/ImpersonationFab";
import { Folder, Group, People, School, Add, History } from "@mui/icons-material";
import type { User } from "@/types";
import { Box, Container } from "@mui/material";

const adminPages = [
  { label: "Users", path: "/users/", icon: <People /> },
  { label: "Projects", path: "/projects/", icon: <Folder /> },
  { label: "Groups", path: "/groups/", icon: <Group /> },
  { label: "PI List", path: "/pis/", icon: <School /> },
  { label: "Audit Log", path: "/audit-log/", icon: <History /> },
  { label: "Email", path: "/email/", icon: <People /> },
  { label: "Forms", path: "/forms/user-applications/", icon: <People /> },
];

// Everyone else gets their account, Projects when they manage one (the projects reach every group
// they can manage), and the application form until they are active. The API limits what they see.
function userPages(user: User | null) {
  return [
    { label: "Account", path: "/users/me", icon: <People /> },
    ...(user?.manages_projects ? [{ label: "Projects", path: "/projects/", icon: <Folder /> }] : []),
    ...(!user?.active ? [{ label: "Application", path: "/forms/user-applications/create/", icon: <Add /> }] : []),
  ];
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { currentUser, isAuthenticated } = useAuthClient();

  const pages = currentUser?.is_admin ? adminPages : isAuthenticated ? userPages(currentUser) : [];

  return (
    <>
      <Header pages={pages} />
      <Container maxWidth="lg">
        <Box my={2}>{children}</Box>
      </Container>
      <ImpersonationFab />
    </>
  );
}
