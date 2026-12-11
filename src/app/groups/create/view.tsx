"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { createGroup, type GroupPost } from "@/src/api";
import { GroupForm } from "@/src/components/Forms/GroupForm/GroupForm";
import { ApiError, apiErrorFromBody } from "@/src/utils/formErrors";
import { Box, Breadcrumbs, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { useState } from "react";

function View() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | ApiError | null>(null);

  const handleSubmit = async (payload: GroupPost) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { data: group, error, response } = await createGroup({ body: payload });
      if (error !== undefined || group === undefined) {
        setError(apiErrorFromBody(error, response, "Failed to create group"));
        return;
      }

      router.push(`/groups/edit?id=${group.id}`);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to create group";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthGuard message="You must be logged in to create a group.">
      <Box>
        <Breadcrumbs>
          <Typography color="text.primary">Create Group</Typography>
        </Breadcrumbs>
        <GroupForm mode="create" onSubmit={handleSubmit} isSubmitting={isSubmitting} error={error} />
      </Box>
    </AuthGuard>
  );
}

export default View;
