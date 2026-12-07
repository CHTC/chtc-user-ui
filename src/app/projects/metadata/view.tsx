"use client";

import ProjectMetadata from "@/src/app/projects/_components/ProjectMetadata";
import ProjectShell from "@/src/app/projects/_components/ProjectShell";

/** The project's editable fields; the read-only summary is the Details page */
function View() {
  return <ProjectShell>{(project, id) => <ProjectMetadata project={project} id={id} />}</ProjectShell>;
}

export default View;
