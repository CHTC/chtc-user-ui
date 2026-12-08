"use client";

import { useUserPageHref } from "@/src/app/users/_components/UserShell";
import { useAuthClient } from "@/src/components/AuthProvider";
import { DetailFields, DetailSection, type DetailField } from "@/src/components/DetailSection/DetailSection";
import { PagedTables } from "@/src/components/Table/StaticTable";
import UserGroupTable from "@/src/components/UserGroupTable/UserGroupTable";
import UserProjectTable from "@/src/components/UserProjectTable/UserProjectTable";
import { formatPhoneNumber } from "@/src/utils/format";
import type { User } from "@/types";
import { Chip, Link as MuiLink, Stack } from "@mui/material";
import Link from "next/link";

const date = (value: string | null) => (value ? new Date(value).toLocaleDateString() : null);

const yesNo = (value: boolean | null) => (value === null ? null : value ? "Yes" : "No");

/**
 * The user's Details page, where a click on a user lands: everything about them, read only.
 * Each heading links to the page that edits that part.
 */
const UserOverview = ({ user, id }: { user: User; id: number }) => {
  const { currentUser } = useAuthClient();
  const isStaff = !!currentUser?.is_admin;
  const pageHref = useUserPageHref();
  const page = (name: Parameters<typeof pageHref>[0]) => pageHref(name, id);

  const primary = user.projects?.find((project) => project.is_primary);
  const primaryProject = primary ? (
    <MuiLink component={Link} href={`/projects/details/?id=${primary.project_id}`}>
      {primary.project_display_name || primary.project_name}
    </MuiLink>
  ) : user.primary_project_id !== null ? (
    // The primary project need not be one the user is still a member of
    <MuiLink component={Link} href={`/projects/details/?id=${user.primary_project_id}`}>
      Project {user.primary_project_id}
    </MuiLink>
  ) : null;

  const fields: DetailField[] = [
    // Name and NetID share the first line
    { label: "Name", value: user.name, span: 6 },
    { label: "NetID", value: user.netid, span: 6 },
    { label: "Email", value: user.email1, span: 6 },
    { label: "Email 2", value: user.email2, span: 6 },
    { label: "Phone", value: user.phone1 && formatPhoneNumber(user.phone1), span: 3 },
    { label: "Phone 2", value: user.phone2 && formatPhoneNumber(user.phone2), span: 3 },
    { label: "Position", value: user.position, span: 3 },
    { label: "Primary project", value: primaryProject, span: 3 },
    { label: "Active", value: yesNo(user.active), span: 3 },
    { label: "Staff", value: yesNo(user.is_admin), span: 3 },
    { label: "Unix UID", value: user.unix_uid, span: 3 },
    { label: "NetID expires", value: date(user.netid_exp_datetime), span: 3 },
  ];

  const submitNodes = user.submit_nodes ?? [];

  // A summary: every table starts at 10 rows, with the option to show more
  return (
    <PagedTables pageSize={10}>
      <DetailSection title="Metadata" href={page("metadata")}>
        <DetailFields fields={fields} />
      </DetailSection>

      <DetailSection title="Projects" href={page("projects")}>
        <UserProjectTable userId={id} adminView={isStaff} editable={false} />
      </DetailSection>

      <DetailSection title="Groups" href={page("groups")}>
        <UserGroupTable userId={id} adminView={isStaff} editable={false} />
      </DetailSection>

      {submitNodes.length > 0 && (
        <DetailSection title="Submit Nodes" href={page("submit-nodes")}>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            {submitNodes.map((node) => (
              <Chip key={node.id} label={node.name} variant="outlined" />
            ))}
          </Stack>
        </DetailSection>
      )}
    </PagedTables>
  );
};

export default UserOverview;
