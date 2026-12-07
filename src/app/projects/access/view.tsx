"use client";

import ProjectShell from "@/src/app/projects/_components/ProjectShell";
import { useAuthClient } from "@/src/components/AuthProvider";
import {
  AccessGroupsTable,
  CollaborationsTable,
  SubGroupsTable,
} from "@/src/components/ProjectGroupsPanel/ProjectGroupsPanel";
import type { Project } from "@/types";
import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

const Section = ({ title, description, children }: { title: string; description: string; children: ReactNode }) => (
  <Box component="section" mb={5}>
    <Typography variant="h6" component="h2">
      {title}
    </Typography>
    <Typography variant="body2" color="text.secondary" mb={1}>
      {description}
    </Typography>
    {children}
  </Box>
);

/** The project's sub-groups and collaborations, and for staff the unix groups that wrap them */
const ProjectAccess = ({ project }: { project: Project }) => {
  const { currentUser } = useAuthClient();

  if (!project.project_group_id) {
    return <Typography color="text.secondary">This project has no project group.</Typography>;
  }

  return (
    <>
      <Section title="Project Sub-Groups" description="Groups in the project's members group, at any level.">
        <SubGroupsTable project={project} />
      </Section>
      <Section
        title="Project Collaborations"
        description="Groups the project's managers own. A collaboration is not part of the project's members."
      >
        <CollaborationsTable project={project} />
      </Section>
      {currentUser?.is_admin && (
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
