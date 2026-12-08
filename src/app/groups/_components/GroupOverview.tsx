"use client";

import { useAuthClient } from "@/src/components/AuthProvider";
import { DetailFields, DetailSection, type DetailField } from "@/src/components/DetailSection/DetailSection";
import { PagedTables } from "@/src/components/Table/StaticTable";
import { GroupAccessPanel, GroupMemberOfPanel } from "@/src/components/GroupAccessPanel";
import GroupMembersPanel from "@/src/components/GroupMembersPanel";
import type { Group } from "@/types";
import { Link as MuiLink, Typography } from "@mui/material";
import Link from "next/link";

const timestamp = (value: string | null) => (value ? new Date(value).toLocaleString() : null);

/**
 * The group's Details page: everything about it, read only. Each heading links to the page that
 * edits that part; Metadata links only for staff, who are the only ones to edit it.
 */
const GroupOverview = ({ group, id }: { group: Group; id: number }) => {
  const { currentUser } = useAuthClient();
  const isStaff = !!currentUser?.is_admin;
  const page = (path: string) => `/groups/${path}/?id=${id}`;

  const fields: DetailField[] = [
    { label: "Name", value: group.display_name },
    { label: "Unix name", value: group.unix_name },
    { label: "Unix GID", value: group.unix_gid },
    {
      label: "Owner",
      value:
        group.owner_group_id === null ? (
          "Staff"
        ) : (
          <MuiLink component={Link} href={`/groups/details/?id=${group.owner_group_id}`}>
            {group.owner_group_name ?? `Group ${group.owner_group_id}`}
          </MuiLink>
        ),
    },
    { label: "Managed by", value: group.managed_by === "APPLICATION" ? "This application" : group.managed_by },
    { label: "Created", value: timestamp(group.created_at) },
    { label: "Description", value: group.description, span: 12 },
  ];

  // A summary: every table starts at 10 rows, with the option to show more
  return (
    <PagedTables pageSize={10}>
      <DetailSection title="Metadata" href={isStaff ? page("metadata") : null}>
        <DetailFields fields={fields} />
      </DetailSection>

      <DetailSection title="Members" href={group.deleted_at === null ? page("members") : null}>
        {group.deleted_at !== null ? (
          <Typography color="text.secondary">A deleted group has no members.</Typography>
        ) : (
          <GroupMembersPanel groupId={id} canAdminister={false} view="users" />
        )}
      </DetailSection>

      <DetailSection title="Member of" href={page("access")}>
        <GroupMemberOfPanel groupId={id} groupName={group.display_name} />
      </DetailSection>

      <DetailSection title="Access" href={page("access")}>
        <GroupAccessPanel groupId={id} groupName={group.display_name} />
      </DetailSection>
    </PagedTables>
  );
};

export default GroupOverview;
