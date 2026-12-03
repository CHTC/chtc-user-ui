"use client";

import ProjectShell from "@/src/app/projects/_components/ProjectShell";
import { GroupAccessPanel, GroupMemberOfPanel } from "@/src/components/GroupAccessPanel";
import { useReadableGroup } from "@/src/utils/groupCache";
import { Box, Typography } from "@mui/material";

/** The project's access is its project group's: the same panels as that group's Access page */
const ProjectGroupAccess = ({ groupId }: { groupId: number }) => {
  // Only names the group in path chips; the panels load and fail on their own
  const group = useReadableGroup(groupId);
  const groupName = group?.display_name ?? "Project group";

  return (
    <>
      <Box mb={5}>
        <Typography variant="h6" component="h2" mb={1}>
          Member of
        </Typography>
        <GroupMemberOfPanel groupId={groupId} groupName={groupName} />
      </Box>
      <GroupAccessPanel groupId={groupId} groupName={groupName} />
    </>
  );
};

function View() {
  return (
    <ProjectShell>
      {(project) =>
        project.project_group_id ? (
          <ProjectGroupAccess groupId={project.project_group_id} />
        ) : (
          <Typography color="text.secondary">This project has no project group.</Typography>
        )
      }
    </ProjectShell>
  );
}

export default View;
