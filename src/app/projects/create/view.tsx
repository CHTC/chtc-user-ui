"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { createProject, type ProjectPost } from "@/src/api";
import { ProjectForm } from "@/src/components/Forms/ProjectForm/ProjectForm";
import { ApiError, apiErrorFromBody } from "@/src/utils/formErrors";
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
      const { data: project, error, response } = await createProject({ body: payload });
      if (error !== undefined || project === undefined) {
        setError(apiErrorFromBody(error, response, "Failed to create project"));
        return;
      }

      router.push(`/projects/edit?id=${project.id}`);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to create project";
      setError(message);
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
