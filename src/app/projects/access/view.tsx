"use client";

import ProjectShell from "@/src/app/projects/_components/ProjectShell";
import { useAuthClient } from "@/src/components/AuthProvider";
import {
  AccessGroupsTable,
  CollaborationsTable,
  SubGroupsTable,
} from "@/src/components/ProjectGroupsPanel/ProjectGroupsPanel";
import type { Project } from "@/types";
import CreateProjectGroupDialog, {
  type ProjectGroupKind,
} from "@/src/components/CreateProjectGroupDialog/CreateProjectGroupDialog";
import { Add } from "@mui/icons-material";
import { Box, Button, Stack, Typography } from "@mui/material";
import { type ReactNode, useState } from "react";

interface SectionProps {
  title: string;
  description: string;
  /** Rendered beside the title, e.g. an Add button */
  action?: ReactNode;
  children: ReactNode;
}

const Section = ({ title, description, action, children }: SectionProps) => (
  <Box component="section" mb={5}>
    <Stack direction="row" spacing={2} alignItems="center">
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      {action}
    </Stack>
    <Typography variant="body2" color="text.secondary" mb={1}>
      {description}
    </Typography>
    {children}
  </Box>
);

/** The project's sub-groups and collaborations, and for staff the unix groups that wrap them */
const ProjectAccess = ({ project }: { project: Project }) => {
  const { currentUser } = useAuthClient();
  const isStaff = !!currentUser?.is_admin;
  const [creating, setCreating] = useState<ProjectGroupKind | null>(null);

  // Only staff create a project's groups
  const addButton = (kind: ProjectGroupKind, label: string) =>
    isStaff && (
      <Button size="small" variant="outlined" startIcon={<Add />} onClick={() => setCreating(kind)}>
        {label}
      </Button>
    );

  if (!project.project_group_id) {
    return <Typography color="text.secondary">This project has no project group.</Typography>;
  }

  return (
    <>
      <Section
        title="Project Sub-Groups"
        description="Groups in the project's members group, at any level."
        action={addButton("sub_group", "Add sub-group")}
      >
        <SubGroupsTable project={project} />
      </Section>
      <Section
        title="Project Collaborations"
        description="Groups the project's managers own that are not part of the project's members."
        action={addButton("collaboration", "Add collaboration")}
      >
        <CollaborationsTable project={project} />
      </Section>
      {isStaff && (
        <CreateProjectGroupDialog
          open={creating !== null}
          onClose={() => setCreating(null)}
          project={project}
          kind={creating ?? "sub_group"}
        />
      )}
      {isStaff && (
        <Section
          title="Project Access"
          description="Unix groups that contain the project's members group, a sub-group or a collaboration."
        >
          <AccessGroupsTable project={project} />
        </Section>
      )}
    </>
  );
};

function View() {
  return <ProjectShell>{(project) => <ProjectAccess project={project} />}</ProjectShell>;
}

export default View;
