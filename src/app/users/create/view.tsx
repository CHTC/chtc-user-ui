"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { createUser, type UserPostFull, type UserPatchFull } from "@/src/api";
import { UserForm } from "@/src/components/Forms/UserForm/UserForm";
import { ApiError, apiError } from "@/src/utils/formErrors";
import { Box, Breadcrumbs, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { useState } from "react";

function View() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | ApiError | null>(null);

  const handleSubmit = async (payload: UserPostFull | Partial<UserPatchFull>) => {
    setError(null);
    setIsSubmitting(true);
    try {
      // The form only builds a UserCreate in create mode
      if (!("primary_project_id" in payload)) return;
      const { data: user } = await createUser({ body: payload });

      router.push(`/users/edit?id=${user.id}`);
    } catch (e: unknown) {
      setError(apiError(e, "Failed to create user"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthGuard message="You must be logged in to create a user.">
      <Box>
        <Breadcrumbs>
          <Typography color="text.primary">Create User</Typography>
        </Breadcrumbs>
        <UserForm mode="create" onSubmit={handleSubmit} isSubmitting={isSubmitting} error={error} adminView={true} />
      </Box>
    </AuthGuard>
  );
}

export default View;
