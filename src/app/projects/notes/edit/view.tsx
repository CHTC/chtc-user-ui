"use client";

import { getProjectNote, type ProjectNotePost, updateNoteInProject } from "@/src/api";
import { useAuthClient } from "@/src/components/AuthProvider";
import { NoteForm } from "@/src/components/Forms/NoteForm/NoteForm";
import { apiData } from "@/src/utils/formErrors";
import { Box, Breadcrumbs, Skeleton, Typography } from "@mui/material";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useProject } from "@/src/utils/useProject";
import useSWR from "swr";
import {useAlert} from "@/src/components/AlertProvider";

function View() {
  const { isAuthenticated } = useAuthClient();
  const { showAlert } = useAlert();

  const handleSubmit = async (
    note_id: number,
    project_id: number,
    payload: ProjectNotePost,
    update: () => void,
  ) => {
    try {
      await apiData(
        updateNoteInProject({ path: { project_id, note_id }, body: payload }),
        "Failed to update note",
      );

      update();
      showAlert("UPDATE_NOTE_SUCCESS")
    } catch (error) {
      console.error("Failed to update note:", error);
    }
  };

  if (!isAuthenticated) {
    return (
      <Box sx={{ width: "100%", padding: 2 }}>
        <Typography variant="h6">You must be logged in to create a project.</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Suspense fallback={<Skeleton variant={"rectangular"} height={"100"} />}>
        <NotePage handleSubmit={handleSubmit} />
      </Suspense>
    </Box>
  );
}


const NoteFormSuspense = ({
  note_id,
  project_id,
  handleSubmit,
}: {
  note_id: number | null;
  project_id: number | null;
  handleSubmit: (
    note_id: number,
    project_id: number,
    payload: ProjectNotePost,
    update: () => void,
  ) => Promise<void>;
}) => {
  // Fetch both the note (for the form) and the project (for the name)
  const { data: note, mutate } = useSWR(
    note_id && project_id ? `/projects/${project_id}/notes/${note_id}` : null,
    async () => {
      if (!note_id || !project_id) return null;
      return apiData(getProjectNote({ path: { project_id, note_id } }), "Failed to fetch project note");
    },
    { suspense: true },
  );

  const { data: project } = useProject(project_id);

  if (!note_id || !project_id) {
    return <p>No project ID provided.</p>;
  }

  return (
    <>
      <Breadcrumbs>
        <Typography color="text.primary">Update Note in {project?.name}</Typography>
      </Breadcrumbs>
      <Box my={3}>
        <NoteForm
          mode="edit"
          projectId={project_id}
          initialValues={note ?? undefined}
          onSubmit={(payload: ProjectNotePost) => handleSubmit(note_id, project_id, payload, mutate)}
        />
      </Box>
    </>
  );
};

const NotePage = ({
  handleSubmit,
}: {
  handleSubmit: (
    note_id: number,
    project_id: number,
    payload: ProjectNotePost,
    update: () => void,
  ) => Promise<void>;
}) => {
  const searchParams = useSearchParams();
  const note_id = Number.parseInt(searchParams.get("noteId") || "") || null;
  const project_id = Number.parseInt(searchParams.get("projectId") || "") || null;

  return (
    <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
      <NoteFormSuspense note_id={note_id} project_id={project_id} handleSubmit={handleSubmit} />
    </Suspense>
  );
};

export default View;
