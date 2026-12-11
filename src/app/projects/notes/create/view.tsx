"use client";

import { addNoteToProject, type ProjectNotePost } from "@/src/api";
import { useAuthClient } from "@/src/components/AuthProvider";
import { NoteForm } from "@/src/components/Forms/NoteForm/NoteForm";
import { apiErrorFromBody, apiErrorText } from "@/src/utils/formErrors";
import { Box, Breadcrumbs, Skeleton, Typography } from "@mui/material";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useProject } from "@/src/utils/useProject";

const CreateNoteSuspense = ({ projectId }: { projectId: number }) => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: project } = useProject(projectId);

  const handleSubmit = async (payload: ProjectNotePost) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { data: note, error, response } = await addNoteToProject({ path: { project_id: projectId }, body: payload });
      if (error !== undefined || note === undefined) {
        setError(apiErrorText(apiErrorFromBody(error, response, "Failed to create note"), response, "Failed to create note"));
        return;
      }
      router.push(`/projects/notes/edit?noteId=${note.id}&projectId=${projectId}`);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to create note";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box>
      <Breadcrumbs>
        <Typography color="text.primary">Create Note for {project?.name}</Typography>
      </Breadcrumbs>
      <NoteForm
        mode="create"
        projectId={projectId}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={error}
      />
    </Box>
  );
};

// 3. Segment for URL Parameters
const NotePage = () => {
  const params = useSearchParams();
  const projectId = params.get("project_id");

  if (projectId == null) {
    return (
      <Box sx={{ width: "100%", padding: 2 }}>
        <Typography variant="h6">Page is missing project ID, this is a UI bug.</Typography>
      </Box>
    );
  }

  return (
    <Box my={3}>
      <Suspense fallback={<Skeleton variant="rectangular" height="400px" />}>
        <CreateNoteSuspense projectId={parseInt(projectId)} />
      </Suspense>
    </Box>
  );
};

// 4. Main Page Component containing the auth check and outer Suspense boundary
function View() {
  const { isAuthenticated } = useAuthClient();

  if (!isAuthenticated) {
    return (
      <Box sx={{ width: "100%", padding: 2 }}>
        <Typography variant="h6">You must be logged in to create a note.</Typography>
      </Box>
    );
  }

  return (
    // Outer Suspense boundary satisfies Next.js requirements for useSearchParams
    <Suspense fallback={<Skeleton variant="rectangular" height="100px" />}>
      <NotePage />
    </Suspense>
  );
}

export default View;