"use client";

import { useAuthClient } from "@/src/components/AuthProvider";
import { DetailFields, DetailSection, type DetailField } from "@/src/components/DetailSection/DetailSection";
import { PagedTables } from "@/src/components/Table/StaticTable";
import {
  AccessGroupsTable,
  CollaborationsTable,
  SubGroupsTable,
} from "@/src/components/ProjectGroupsPanel/ProjectGroupsPanel";
import ProjectMembersTable from "@/src/components/ProjectMembersTable/ProjectMembersTable";
import ProjectNoteTable from "@/src/components/ProjectNoteTable/ProjectNoteTable";
import ProjectPiTable from "@/src/components/ProjectPiTable/ProjectPiTable";
import type { Project, User } from "@/types";
import { Link as MuiLink } from "@mui/material";

const date = (value: string | null) => (value ? new Date(value).toLocaleDateString() : null);

const staffName = (user: User | null) => (user ? (user.name ?? user.email1) : null);

/**
 * The project's Details page: everything about it, read only. Each heading links to the page
 * that edits that part.
 */
const ProjectOverview = ({ project, id }: { project: Project; id: number }) => {
  const { currentUser } = useAuthClient();
  const isStaff = !!currentUser?.is_admin;
  const page = (path: string) => `/projects/${path}/?id=${id}`;

  const department = project.college_and_department;
  const fields: DetailField[] = [
    { label: "Name", value: project.name },
    { label: "Display name", value: project.display_name },
    { label: "Status", value: project.status },
    { label: "Access", value: project.access },
    { label: "Accounting group", value: project.accounting_group },
    {
      label: "URL",
      value: project.url && (
        <MuiLink href={project.url} target="_blank" rel="noopener noreferrer">
          {project.url}
        </MuiLink>
      ),
    },
    { label: "College", value: department?.college },
    { label: "Department", value: department?.department },
    {
      label: "Field of science",
      value: project.field_of_science?.sed_cip_title ?? project.field_of_science?.fos_id,
    },
    { label: "Date", value: date(project.date) },
    { label: "Last contact", value: date(project.last_contact) },
    // The API sends the ticket to staff only
    ...(isStaff ? [{ label: "Ticket", value: project.ticket }] : []),
    { label: "Staff 1", value: staffName(project.staff1) },
    { label: "Staff 2", value: staffName(project.staff2) },
    { label: "Description", value: project.description, span: 12 },
  ];

  // A summary: every table starts at 10 rows, with the option to show more
  return (
    <PagedTables pageSize={10}>
      <DetailSection title="Metadata" href={page("metadata")}>
        <DetailFields fields={fields} />
      </DetailSection>

      <DetailSection title="PIs" href={page("pis")}>
        <ProjectPiTable projectId={id} project={project} view="users" />
      </DetailSection>

      <DetailSection title="Members" href={page("members")}>
        <ProjectMembersTable projectId={id} project={project} view="users" />
      </DetailSection>

      <DetailSection title="Sub-Groups" href={page("access")}>
        <SubGroupsTable project={project} />
      </DetailSection>

      <DetailSection title="Collaborations" href={page("access")}>
        <CollaborationsTable project={project} />
      </DetailSection>

      {isStaff && (
        <>
          <DetailSection title="Access" href={page("access")}>
            <AccessGroupsTable project={project} />
          </DetailSection>

          <DetailSection title="Notes" href={page("notes")}>
            <ProjectNoteTable projectId={id} readOnly />
          </DetailSection>
        </>
      )}
    </PagedTables>
  );
};

export default ProjectOverview;
