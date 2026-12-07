"use client";

import { useAuthClient } from "@/src/components/AuthProvider";
import { Add } from "@mui/icons-material";
import { Button } from "@mui/material";

/** The Projects header's action; only staff create projects, so managers do not see it */
const AddProjectButton = () => {
  const { currentUser } = useAuthClient();
  if (!currentUser?.is_admin) return null;

  return (
    <Button startIcon={<Add />} href={`/projects/create/`}>
      Add Project
    </Button>
  );
};

export default AddProjectButton;
