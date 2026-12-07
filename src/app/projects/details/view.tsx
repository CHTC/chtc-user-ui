"use client";

import ProjectOverview from "@/src/app/projects/_components/ProjectOverview";
import ProjectShell from "@/src/app/projects/_components/ProjectShell";

/** Everything about the project, read only; the headings lead to the pages that edit it */
function View() {
  return <ProjectShell>{(project, id) => <ProjectOverview project={project} id={id} />}</ProjectShell>;
}

export default View;
