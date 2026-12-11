"use client";

import ProjectShell from "@/src/app/projects/_components/ProjectShell";
import ProjectMembersTable from "@/src/components/ProjectMembersTable/ProjectMembersTable";
import { PagedTables } from "@/src/components/Table/StaticTable";

function View() {
  return (
    <ProjectShell>
      {(project, id) => (
        <PagedTables pageSize={10}>
          <ProjectMembersTable projectId={id} project={project} />
        </PagedTables>
      )}
    </ProjectShell>
  );
}

export default View;
