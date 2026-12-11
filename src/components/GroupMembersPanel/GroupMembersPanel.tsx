"use client";

import { useAuthClient } from "@/src/components/AuthProvider";
import MembersTable, {
  groupMemberRow,
  sortMemberRows,
  userMemberRow,
} from "@/src/components/MembersTable/MembersTable";
import { MemberBulkActions, MemberRemoveMenu, needsRemoveMenu } from "@/src/components/MembersTable/MemberActions";
import { fetchJson, ForbiddenError } from "@/src/utils/fetchList";
import { useReadableGroup } from "@/src/utils/groupCache";
import type { GroupMember, GroupMembersView } from "@/types";
import { useCallback } from "react";
import useSWR from "swr";

// Large enough that one request covers any group; the table has no paging controls
const ALL_ROWS = "page_size=10000";

interface GroupMembersPanelProps {
  groupId: number;
  /**
   * Staff, or a non-staff viewer who got far enough to load the page (the API only lets owners
   * see it). Hides the add/remove controls when false.
   */
  canAdminister: boolean;
  /** The direct members (the default), or every user with access and how */
  view?: "direct" | "users";
  /** A user to scroll to and highlight */
  highlightUserId?: number | null;
}

/**
 * Members of a group through the group's own routes: the group's Members page (direct) and
 * Details page (users). Like the project's Members page, the direct view lists every user in the
 * group, also those there only through a member group, with how each got in; only direct members
 * can be removed, and a user also in a member group can be removed from those too.
 */
const GroupMembersPanel = ({ groupId, canAdminister, view = "direct", highlightUserId }: GroupMembersPanelProps) => {
  const { currentUser } = useAuthClient();
  const isStaff = !!currentUser?.is_admin;
  const group = useReadableGroup(groupId);

  // Only staff add or remove member groups, so only they get the groups table
  const showGroups = isStaff && view === "direct";

  const membersKey = `/groups/${groupId}/members?${ALL_ROWS}`;
  const directKey = `/groups/${groupId}/direct_members?${ALL_ROWS}`;
  const members = useSWR(membersKey, () => fetchJson<GroupMembersView[]>(membersKey));
  const direct = useSWR(showGroups ? directKey : null, () => fetchJson<GroupMember[]>(directKey));
  const { mutate: mutateMembers } = members;
  const { mutate: mutateDirect } = direct;

  const refresh = useCallback(async () => {
    await Promise.all([mutateMembers(), mutateDirect()]);
  }, [mutateMembers, mutateDirect]);

  const memberGroups = showGroups ? (direct.data ?? []) : [];
  const memberUsers = members.data ?? [];
  const fromLabel = group?.display_name ?? "this group";
  const directRemoveUrl = (userId: number) => `/groups/${groupId}/members/users/${userId}`;
  const recursiveRemoveUrl = (userId: number) => `/groups/${groupId}/members/users/${userId}/recursive`;

  const rows = sortMemberRows([
    ...memberGroups
      .filter((row) => row.member_group)
      .map((row) =>
        groupMemberRow(row.member_group!, {
          removeUrl: `/groups/${groupId}/members/groups/${row.member_group!.id}`,
          linkGroups: true,
        }),
      ),
    ...memberUsers.map((member) => {
      const row = userMemberRow(member, {
        removeUrl: member.direct ? directRemoveUrl(member.user_id) : null,
        // User pages are staff only; group pages open for whoever administers them
        linkUsers: isStaff,
      });
      return {
        ...row,
        // A user who is also in a member group can be removed from it too, through a menu
        removeControl: needsRemoveMenu(row) ? (
          // Table keys rows by index, so key the menu by user to keep its dialog on its own row
          <MemberRemoveMenu
            key={member.user_id}
            row={row}
            fromLabel={fromLabel}
            directUrl={row.removeUrl}
            recursiveUrl={recursiveRemoveUrl(member.user_id)}
            onChanged={refresh}
          />
        ) : undefined,
      };
    }),
  ]);

  return (
    <MembersTable
      rows={rows}
      isLoading={members.isLoading || direct.isLoading}
      forbidden={members.error instanceof ForbiddenError || direct.error instanceof ForbiddenError}
      canAdminister={canAdminister}
      showGroups={showGroups}
      view={view}
      // Name, Access, NetID, Remove: a user may be in the group directly, through a group, or both
      showAccess={true}
      addUser={(user) => ({ url: `/groups/${groupId}/members`, body: { user_id: user.id } })}
      addGroup={(group) => ({ url: `/groups/${groupId}/members`, body: { group_id: group.id } })}
      onChanged={refresh}
      emptyMessage={view === "direct" ? "No members" : "No users"}
      highlightUserId={highlightUserId}
      bulkActions={(selected, clearSelection) => (
        <MemberBulkActions
          selected={selected}
          clearSelection={clearSelection}
          onChanged={refresh}
          fromLabel={fromLabel}
          directUrl={directRemoveUrl}
          recursiveUrl={recursiveRemoveUrl}
          // Creating project groups is staff only; the dialog asks which project
          canCreateGroups={isStaff}
        />
      )}
    />
  );
};

export default GroupMembersPanel;
