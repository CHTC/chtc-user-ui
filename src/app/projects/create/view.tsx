"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { createProject, type ProjectPost } from "@/src/api";
import { ProjectForm } from "@/src/components/Forms/ProjectForm/ProjectForm";
import { ApiError, apiError } from "@/src/utils/formErrors";
import { Box, Breadcrumbs, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { useState } from "react";

function View() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | ApiError | null>(null);

  const handleSubmit = async (payload: ProjectPost) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { data: project } = await createProject({ body: payload });

      router.push(`/projects/edit?id=${project.id}`);
    } catch (e: unknown) {
      setError(apiError(e, "Failed to create project"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthGuard message="You must be logged in to create a project.">
      <Box>
        <Breadcrumbs>
          <Typography color="text.primary">Create Project</Typography>
        </Breadcrumbs>
        <ProjectForm mode="create" onSubmit={handleSubmit} isSubmitting={isSubmitting} error={error} />
      </Box>
    </AuthGuard>
  );
}

export default View;
