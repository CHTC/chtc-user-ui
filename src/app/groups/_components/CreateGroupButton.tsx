"use client";

import { useAuthClient } from "@/src/components/AuthProvider";
import { Add } from "@mui/icons-material";
import { Button } from "@mui/material";
import Link from "next/link";

/** The Groups header's action; only staff create groups, so nobody else sees it */
const CreateGroupButton = () => {
  const { currentUser } = useAuthClient();
  if (!currentUser?.is_admin) return null;

  return (
    <Button startIcon={<Add />} component={Link} href="/groups/create/">
      Create Group
    </Button>
  );
};

export default CreateGroupButton;
