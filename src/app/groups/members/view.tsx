"use client";

import GroupShell from "@/src/app/groups/_components/GroupShell";
import GroupMembersPanel from "@/src/components/GroupMembersPanel";
import { PagedTables } from "@/src/components/Table/StaticTable";
import type { Group } from "@/types";
import { Alert, Typography } from "@mui/material";
import { useSearchParams } from "next/navigation";

function View() {
  return <GroupShell>{(group, id) => <Members group={group} id={id} />}</GroupShell>;
}

/** ?user=N scrolls to and highlights that user, for the access chips that link here */
const Members = ({ group, id }: { group: Group; id: number }) => {
  // Rendered inside GroupShell's Suspense boundary, which reading the URL needs for static export
  const highlightUserId = Number.parseInt(useSearchParams().get("user") || "") || null;

  if (group.deleted_at !== null) {
    return <Typography color="text.secondary">A deleted group has no members to manage.</Typography>;
  }

  // The API only lets staff and the owners load this page, so any non-staff viewer here can administer
  return (
    <>
      {group.managed_by !== "APPLICATION" && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Membership of this group is synced from {group.managed_by}. Members added or removed here are replaced by the
          next sync.
        </Alert>
      )}
      <PagedTables pageSize={10}>
        <GroupMembersPanel groupId={id} canAdminister={true} highlightUserId={highlightUserId} />
      </PagedTables>
    </>
  );
};

export default View;
