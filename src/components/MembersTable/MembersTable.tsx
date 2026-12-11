"use client";

import ActionButton from "@/src/components/ActionButton/ActionButton";
import AddAccordion from "@/src/components/AddAccordion/AddAccordion";
import { useAlert } from "@/src/components/AlertProvider";
import { apiFetch } from "@/src/components/AuthProvider";
import GroupAutocomplete from "@/src/components/GroupAutocomplete/GroupAutocomplete";
import MembershipPaths from "@/src/components/MembershipPaths/MembershipPaths";
import StaticTable from "@/src/components/Table/StaticTable";
import UserAutocomplete from "@/src/components/UserAutocomplete/UserAutocomplete";
import { apiErrorMessage } from "@/src/utils/formErrors";
import type { Group, GroupMembersView, User } from "@/types";
import { Delete, Group as GroupIcon, Person } from "@mui/icons-material";
import type { ActionConfig, CellComponentProps, ColumnConfig } from "@chtc/web-components";
import {
  alpha,
  Box,
  Button,
  Checkbox,
  Chip,
  Link as MuiLink,
  Stack,
  TableCell,
  Toolbar,
  Typography,
} from "@mui/material";
import Link from "next/link";
import {
  createContext,
  type FormEvent,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

/** A row of a members table: a group added to the group directly, or a user with access */
export interface MemberRow {
  key: string;
  kind: "group" | "user";
  id: number;
  name: ReactNode;
  sortName: string;
  netid: string | null;
  access: ReactNode;
  /** Set when the row is a direct member, the only kind that can be removed from this table */
  removeUrl: string | null;
  /** The name used in alerts and aria labels */
  label: string;
  /** The cell of the caller's extra column, when it has one */
  extra?: ReactNode;
  /** Replaces the default Remove button, e.g. with a menu of ways to remove */
  removeControl?: ReactNode;
  /** User rows: the membership the row came from */
  member?: GroupMembersView;
}

/** Where to POST to add a member, and what to send */
export interface AddRequest {
  url: string;
  body: Record<string, unknown>;
}

interface MembersTableProps {
  rows: MemberRow[];
  isLoading: boolean;
  /** The viewer cannot see this group's members; shown instead of the tables */
  forbidden?: boolean;
  /** Shows the add forms and the Remove columns on the direct view */
  canAdminister: boolean;
  /**
   * Shows the member groups as a table of their own above the users, on the direct view. Only
   * staff add or remove member groups, so only staff get it.
   */
  showGroups: boolean;
  /**
   * "direct": the groups and users added to the group, each in its own table, with add and Remove.
   * "users": every user with access and the path it comes through, read only.
   */
  view?: "direct" | "users";
  /**
   * Shows the Access column (how each user gets access) on the direct view too; the users view
   * always has it. A direct member can also have access through groups, which this shows.
   */
  showAccess?: boolean;
  addUser: (user: User) => AddRequest;
  addGroup: (group: Group) => AddRequest;
  /** Called after an add or a removal succeeded */
  onChanged: () => void | Promise<unknown>;
  userAddTitle?: string;
  groupAddTitle?: string;
  userLabel?: string;
  groupLabel?: string;
  /** A column of the users table between NetID and Remove, filled from each row's `extra` */
  extraColumn?: { id: string; name: string };
  emptyMessage?: string;
  /** A user whose row is scrolled into view and highlighted, e.g. from an access chip elsewhere */
  highlightUserId?: number | null;
  /**
   * Gives the users table a checkbox per row and a toolbar above it with a select-all box and these
   * actions, which act on the selected rows. Direct view with canAdminister only.
   */
  bulkActions?: (selected: MemberRow[], clearSelection: () => void) => ReactNode;
}

// Marks each row's name so a row can be found (and styled through :has) by member
const memberAttr = (key: string) => `[data-member="${key}"]`;

type MemberCellProps = CellComponentProps<MemberRow, keyof MemberRow>;

const NameCell = ({ row }: MemberCellProps) => (
  <TableCell>
    <Stack direction="row" spacing={1} alignItems="center">
      {row.kind === "group" ? (
        <GroupIcon fontSize="small" color="action" titleAccess="Group" />
      ) : (
        <Person fontSize="small" color="action" titleAccess="User" />
      )}
      <span data-member={row.key}>{row.name}</span>
    </Stack>
  </TableCell>
);

const AccessCell = ({ row }: MemberCellProps) => <TableCell>{row.access}</TableCell>;

const ExtraCell = ({ row }: MemberCellProps) => <TableCell>{row.extra}</TableCell>;

// Read by the checkbox cells, so a change of selection does not rebuild the columns (which would
// remount every cell and close an open Confirm)
const SelectionContext = createContext<{ selected: Set<string>; toggle: (key: string) => void }>({
  selected: new Set(),
  toggle: () => {},
});

const SelectCell = ({ row }: MemberCellProps) => {
  const { selected, toggle } = useContext(SelectionContext);
  return (
    <TableCell padding="checkbox">
      <Checkbox
        checked={selected.has(row.key)}
        onChange={() => toggle(row.key)}
        slotProps={{ input: { "aria-label": `Select ${row.label}` } }}
      />
    </TableCell>
  );
};

/** A user with access to the group, from the group's members view */
export const userMemberRow = (
  member: GroupMembersView,
  { removeUrl, linkUsers }: { removeUrl: string | null; linkUsers: boolean },
): MemberRow => {
  const name = member.name ?? member.email1 ?? `User ${member.user_id}`;
  return {
    key: `user-${member.user_id}`,
    kind: "user",
    id: member.user_id,
    name: linkUsers ? (
      <MuiLink component={Link} href={`/users/details/?id=${member.user_id}`}>
        {name}
      </MuiLink>
    ) : (
      name
    ),
    sortName: name,
    netid: member.netid,
    access: (
      <MembershipPaths
        userId={member.user_id}
        direct={member.direct}
        paths={member.paths}
        path_names={member.path_names}
      />
    ),
    removeUrl,
    label: name,
    member,
  };
};

/** A group that was added to the group directly */
export const groupMemberRow = (
  group: Group,
  { removeUrl, linkGroups }: { removeUrl: string | null; linkGroups: boolean },
): MemberRow => ({
  key: `group-${group.id}`,
  kind: "group",
  id: group.id,
  name: linkGroups ? (
    <MuiLink component={Link} href={`/groups/details/?id=${group.id}`}>
      {group.display_name}
    </MuiLink>
  ) : (
    group.display_name
  ),
  sortName: group.display_name,
  netid: null,
  access: <Chip size="small" color="primary" label="Direct" />,
  removeUrl,
  label: group.display_name,
});

/** Member groups first, then users, each by name; each table keeps this order */
export const sortMemberRows = (rows: MemberRow[]): MemberRow[] => {
  const byName = (a: MemberRow, b: MemberRow) => a.sortName.localeCompare(b.sortName);
  return [
    ...rows.filter((r) => r.kind === "group").sort(byName),
    ...rows.filter((r) => r.kind === "user").sort(byName),
  ];
};

interface AddMemberFormProps<T> {
  buttonLabel: string;
  renderPicker: (value: T | null, onSelect: (item: T | null) => void, disabled: boolean) => ReactNode;
  /** Resolves true when the member was added, which clears the picker */
  onSubmit: (item: T) => Promise<boolean>;
}

/** A picker and an Add button; nothing is added until the button is pressed */
function AddMemberForm<T>({ buttonLabel, renderPicker, onSubmit }: AddMemberFormProps<T>) {
  const [selected, setSelected] = useState<T | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || submitting) return;
    setSubmitting(true);
    try {
      if (await onSubmit(selected)) setSelected(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Stack component="form" direction="row" spacing={1} alignItems="center" onSubmit={handleSubmit}>
      <Box sx={{ flexGrow: 1 }}>{renderPicker(selected, setSelected, submitting)}</Box>
      <Button type="submit" variant="contained" disabled={!selected} loading={submitting} sx={{ flexShrink: 0 }}>
        {buttonLabel}
      </Button>
    </Stack>
  );
}

/**
 * The members of a group. On the direct view the groups added to it (staff only) and the users
 * added to it are separate tables, each with its own add form; only direct members can be
 * removed. On the users view, every user with access and how, read only. Every page that shows a
 * group's membership renders this with its own routes.
 */
const MembersTable = ({
  rows,
  isLoading,
  forbidden = false,
  canAdminister,
  showGroups,
  view = "direct",
  showAccess = view === "users",
  addUser,
  addGroup,
  onChanged,
  userAddTitle = "Add user",
  groupAddTitle = "Add group",
  userLabel = "Add user",
  groupLabel = "Add group",
  extraColumn,
  emptyMessage = "No members",
  highlightUserId = null,
  bulkActions,
}: MembersTableProps) => {
  const { showAlert } = useAlert();
  const editable = canAdminister && view === "direct";
  const selectable = editable && !!bulkActions;

  // Selected user rows by key; rows that left the table (removed members) drop out of the selection
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const userRows = useMemo(() => rows.filter((row) => row.kind === "user"), [rows]);
  const selectedRows = useMemo(() => userRows.filter((row) => selectedKeys.has(row.key)), [userRows, selectedKeys]);
  const clearSelection = useCallback(() => setSelectedKeys(new Set()), []);
  const toggle = useCallback(
    (key: string) =>
      setSelectedKeys((current) => {
        const next = new Set(current);
        if (!next.delete(key)) next.add(key);
        return next;
      }),
    [],
  );
  const selection = useMemo(() => ({ selected: selectedKeys, toggle }), [selectedKeys, toggle]);

  const columns = useMemo(() => {
    const RemoveCell = ({ row }: MemberCellProps) => (
      <TableCell>
        {row.removeControl ??
          (row.removeUrl && (
            // Table keys rows by index, so key the button by member to keep an open Confirm on its own row
            <ActionButton
              key={row.removeUrl}
              method="DELETE"
              icon={<Delete />}
              color="error"
              url={row.removeUrl}
              onSuccess={() => {
                showAlert("REMOVE_MEMBER_SUCCESS", row.label);
                void onChanged();
              }}
              ariaLabel={`Remove ${row.label}`}
            />
          ))}
      </TableCell>
    );
    const select = selectable ? [{ id: "select", name: "", CellComponent: SelectCell }] : [];
    const remove = editable ? [{ id: "remove", name: "Remove", CellComponent: RemoveCell }] : [];

    const users: (ColumnConfig<MemberRow> | ActionConfig<MemberRow>)[] = [
      ...select,
      { id: "name", name: "Name", CellComponent: NameCell },
      ...(showAccess ? [{ id: "access", name: "Access", CellComponent: AccessCell }] : []),
      { id: "netid", name: "NetID" },
      ...(extraColumn ? [{ id: extraColumn.id, name: extraColumn.name, CellComponent: ExtraCell }] : []),
      ...remove,
    ];
    const groups: (ColumnConfig<MemberRow> | ActionConfig<MemberRow>)[] = [
      { id: "name", name: "Name", CellComponent: NameCell },
      ...remove,
    ];
    return { users, groups };
  }, [editable, extraColumn, onChanged, showAlert, showAccess, selectable]);

  // Turn to the highlighted user's page and scroll to their row, once per user
  const highlightKey = highlightUserId === null ? null : `user-${highlightUserId}`;
  const scrolledTo = useRef<string | null>(null);
  const highlightIndex = highlightKey && !isLoading ? userRows.findIndex((row) => row.key === highlightKey) : -1;
  const focus =
    highlightKey && highlightIndex >= 0 && scrolledTo.current !== highlightKey
      ? { key: highlightKey, index: highlightIndex }
      : null;
  const scrollToHighlight = useCallback(() => {
    if (!highlightKey) return;
    const row = document.querySelector(memberAttr(highlightKey))?.closest("tr");
    if (!row) return;
    scrolledTo.current = highlightKey;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightKey]);

  if (forbidden) {
    return <Typography color="error">You do not have access to this group</Typography>;
  }

  const add = async ({ url, body }: AddRequest, name: string): Promise<boolean> => {
    const response = await apiFetch(url, { method: "POST", body: JSON.stringify(body) });
    if (!response.ok) {
      // 400 (cycle), 403, 404 and 409 (already a member) carry a readable detail
      showAlert("ACTION_ERROR", await apiErrorMessage(response, "Failed to add member"));
      return false;
    }
    showAlert("ADD_MEMBER_SUCCESS", name);
    await onChanged();
    return true;
  };

  const groupRows = rows.filter((row) => row.kind === "group");

  const usersTable = (
    <>
      {editable && (
        <AddAccordion title={userAddTitle}>
          <AddMemberForm<User>
            buttonLabel={userLabel}
            renderPicker={(value, onSelect, disabled) => (
              <UserAutocomplete label="User" value={value ?? undefined} onSelect={onSelect} disabled={disabled} />
            )}
            onSubmit={(user) => add(addUser(user), user.name ?? user.email1)}
          />
        </AddAccordion>
      )}
      <Box
        sx={
          highlightKey
            ? {
                [`& tr:has(${memberAttr(highlightKey)})`]: {
                  bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
                  outline: (theme) => `2px solid ${theme.palette.primary.main}`,
                  outlineOffset: -2,
                },
              }
            : undefined
        }
      >
        {selectable && !isLoading && userRows.length > 0 && (
          <Toolbar
            disableGutters
            variant="dense"
            sx={{
              gap: 1,
              flexWrap: "wrap",
              pl: "4px",
              borderBottom: 1,
              borderColor: "divider",
              ...(selectedRows.length > 0 && { bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08) }),
            }}
          >
            <Checkbox
              checked={selectedRows.length === userRows.length}
              indeterminate={selectedRows.length > 0 && selectedRows.length < userRows.length}
              onChange={() =>
                setSelectedKeys(
                  selectedRows.length === userRows.length ? new Set() : new Set(userRows.map((row) => row.key)),
                )
              }
              slotProps={{ input: { "aria-label": "Select all users" } }}
            />
            <Typography variant="body2" sx={{ flexGrow: 1 }}>
              {selectedRows.length > 0 ? `${selectedRows.length} of ${userRows.length} selected` : "Select all"}
            </Typography>
            {selectedRows.length > 0 && bulkActions!(selectedRows, clearSelection)}
          </Toolbar>
        )}
        <SelectionContext.Provider value={selection}>
          <StaticTable
            data={userRows}
            columns={columns.users}
            isLoading={isLoading}
            emptyMessage={emptyMessage}
            focus={focus}
            onFocusShown={scrollToHighlight}
          />
        </SelectionContext.Provider>
      </Box>
    </>
  );

  if (view === "users" || !showGroups) return usersTable;

  return (
    <>
      <Box component="section" mb={4}>
        <Typography variant="h6" component="h2" mb={1}>
          Groups
        </Typography>
        {editable && (
          <AddAccordion title={groupAddTitle}>
            <AddMemberForm<Group>
              buttonLabel={groupLabel}
              renderPicker={(value, onSelect, disabled) => (
                <GroupAutocomplete label="Group" value={value ?? undefined} onSelect={onSelect} disabled={disabled} />
              )}
              onSubmit={(group) => add(addGroup(group), group.display_name)}
            />
          </AddAccordion>
        )}
        <StaticTable data={groupRows} columns={columns.groups} isLoading={isLoading} emptyMessage="No member groups" />
      </Box>
      <Box component="section">
        <Typography variant="h6" component="h2" mb={1}>
          Users
        </Typography>
        {usersTable}
      </Box>
    </>
  );
};

export default MembersTable;
