"use client";

import { useAlert } from "@/src/components/AlertProvider";
import { apiFetch } from "@/src/components/AuthProvider";
import CreateProjectGroupDialog, {
  type ProjectGroupKind,
} from "@/src/components/CreateProjectGroupDialog/CreateProjectGroupDialog";
import type { MemberRow } from "@/src/components/MembersTable/MembersTable";
import RemoveMembersDialog, { type RemovalTarget } from "@/src/components/RemoveMembersDialog/RemoveMembersDialog";
import { apiErrorMessage } from "@/src/utils/formErrors";
import type { GroupMembersView, Project } from "@/types";
import { Delete, GroupAdd, KeyboardArrowDown } from "@mui/icons-material";
import { Box, Button, IconButton, ListItemText, Menu, MenuItem, Tooltip } from "@mui/material";
import { useId, useState } from "react";

/** The groups below the viewed group that a user was added to: the last group on each indirect path */
export const subGroupsOf = (member: GroupMembersView | undefined): string[] => [
  ...new Set(
    (member?.paths ?? []).flatMap((path, i) =>
      path.length > 1 ? [member!.path_names[i]?.[path.length - 1] ?? `Group ${path[path.length - 1]}`] : [],
    ),
  ),
];

const hasSubGroups = (member: GroupMembersView | undefined) => (member?.paths ?? []).some((path) => path.length > 1);

const recursiveTarget = (row: MemberRow): RemovalTarget => ({
  userId: row.id,
  label: row.label,
  subGroups: subGroupsOf(row.member),
});

/** A button that opens a menu below it */
const MenuButton = ({
  label,
  icon,
  color,
  items,
}: {
  label: string;
  icon: React.ReactNode;
  color: "primary" | "error";
  items: { label: string; secondary?: string; disabled?: boolean; onClick: () => void }[];
}) => {
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button
        id={`${id}-button`}
        size="small"
        variant="outlined"
        color={color}
        startIcon={icon}
        endIcon={<KeyboardArrowDown />}
        aria-controls={anchor ? `${id}-menu` : undefined}
        aria-haspopup="true"
        aria-expanded={anchor ? "true" : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        {label}
      </Button>
      <Menu
        id={`${id}-menu`}
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        slotProps={{ list: { "aria-labelledby": `${id}-button` } }}
      >
        {items.map((item) => (
          <MenuItem
            key={item.label}
            disabled={item.disabled}
            onClick={() => {
              setAnchor(null);
              item.onClick();
            }}
          >
            <ListItemText primary={item.label} secondary={item.secondary} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

interface MemberBulkActionsProps {
  selected: MemberRow[];
  clearSelection: () => void;
  /** Called after a removal or a group creation, to refresh the tables */
  onChanged: () => void | Promise<unknown>;
  /** Wording for the removal dialog, e.g. the group's name */
  fromLabel: string;
  /** The DELETE route that removes one user's direct membership */
  directUrl: (userId: number) => string;
  /** The DELETE route that removes one user from the group and the groups in it; omit to offer direct removal only */
  recursiveUrl?: (userId: number) => string;
  /** Staff only: offers to create a sub-group or collaboration from the selection */
  canCreateGroups: boolean;
  /** The project new groups belong to; when absent the create dialog asks for one */
  project?: Project;
}

/** The actions of a members table's selection toolbar: create a project group from the users, or remove them */
export const MemberBulkActions = ({
  selected,
  clearSelection,
  onChanged,
  fromLabel,
  directUrl,
  recursiveUrl,
  canCreateGroups,
  project,
}: MemberBulkActionsProps) => {
  const [createKind, setCreateKind] = useState<ProjectGroupKind | null>(null);
  const [removal, setRemoval] = useState<"direct" | "recursive" | null>(null);
  // Frozen when a dialog opens, so the list does not change under it as the tables refresh
  const [frozen, setFrozen] = useState<MemberRow[]>([]);

  const direct = selected.filter((row) => row.member?.direct !== false);
  const skipped = selected.length - direct.length;

  const openRemoval = (mode: "direct" | "recursive") => {
    setFrozen(mode === "direct" ? direct : selected);
    setRemoval(mode);
  };

  const removeLabel = `Remove ${selected.length}`;

  return (
    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", pr: 1 }}>
      {canCreateGroups && (
        <MenuButton
          label="New group"
          icon={<GroupAdd />}
          color="primary"
          items={[
            {
              label: "Sub-group",
              secondary: "Its users become project members",
              onClick: () => {
                setFrozen(selected);
                setCreateKind("sub_group");
              },
            },
            {
              label: "Collaboration",
              secondary: "Owned by the project's managers, outside its members",
              onClick: () => {
                setFrozen(selected);
                setCreateKind("collaboration");
              },
            },
          ]}
        />
      )}
      {recursiveUrl ? (
        <MenuButton
          label={removeLabel}
          icon={<Delete />}
          color="error"
          items={[
            {
              label: `Remove from ${fromLabel}`,
              secondary:
                direct.length === 0
                  ? "None of them are direct members"
                  : skipped > 0
                    ? `${direct.length} direct members; ${skipped} only in sub-groups are skipped`
                    : "Direct memberships only",
              disabled: direct.length === 0,
              onClick: () => openRemoval("direct"),
            },
            {
              label: `Remove from ${fromLabel} and its sub-groups…`,
              secondary: "Also from every group inside it that you administer",
              onClick: () => openRemoval("recursive"),
            },
          ]}
        />
      ) : (
        <Button
          size="small"
          variant="outlined"
          color="error"
          startIcon={<Delete />}
          disabled={direct.length === 0}
          onClick={() => openRemoval("direct")}
        >
          {removeLabel}
        </Button>
      )}

      {canCreateGroups && (
        <CreateProjectGroupDialog
          open={createKind !== null}
          onClose={() => setCreateKind(null)}
          project={project}
          kind={createKind ?? "sub_group"}
          initialMembers={frozen.map((row) => ({ id: row.id, label: row.label }))}
          onCreated={() => {
            clearSelection();
            void onChanged();
          }}
        />
      )}
      <RemoveMembersDialog
        open={removal !== null}
        onClose={() => setRemoval(null)}
        mode={removal ?? "direct"}
        fromLabel={fromLabel}
        targets={frozen.map((row) =>
          removal === "recursive" ? recursiveTarget(row) : { userId: row.id, label: row.label },
        )}
        url={removal === "recursive" && recursiveUrl ? recursiveUrl : directUrl}
        note={
          removal === "direct" && skipped > 0
            ? `${skipped} selected ${skipped === 1 ? "user is" : "users are"} only in sub-groups and ${skipped === 1 ? "is" : "are"} skipped. Use "and its sub-groups" to remove them.`
            : undefined
        }
        onDone={async () => {
          clearSelection();
          await onChanged();
        }}
      />
    </Box>
  );
};

interface MemberRemoveMenuProps {
  row: MemberRow;
  fromLabel: string;
  directUrl: string | null;
  recursiveUrl: string;
  onChanged: () => void | Promise<unknown>;
}

/**
 * A user's Remove control when the user is also in groups inside the viewed group: a menu of
 * removing the direct membership only, or (after a confirmation dialog) every membership inside.
 */
export const MemberRemoveMenu = ({ row, fromLabel, directUrl, recursiveUrl, onChanged }: MemberRemoveMenuProps) => {
  const id = useId();
  const { showAlert } = useAlert();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [target, setTarget] = useState<RemovalTarget | null>(null);

  const removeDirect = async () => {
    setAnchor(null);
    if (!directUrl) return;
    const response = await apiFetch(directUrl, { method: "DELETE" });
    if (!response.ok) {
      showAlert("ACTION_ERROR", await apiErrorMessage(response, "Failed to remove member"));
      return;
    }
    showAlert("REMOVE_MEMBER_SUCCESS", row.label);
    void onChanged();
  };

  return (
    <>
      {/* Same 48px box as ConfirmButton so the column lines up */}
      <Box sx={{ width: 48, height: 48, p: 0.5 }}>
        <Tooltip title="Remove">
          <IconButton
            id={`${id}-button`}
            color="error"
            aria-label={`Remove ${row.label}`}
            aria-controls={anchor ? `${id}-menu` : undefined}
            aria-haspopup="true"
            aria-expanded={anchor ? "true" : undefined}
            onClick={(e) => setAnchor(e.currentTarget)}
          >
            <Delete />
          </IconButton>
        </Tooltip>
      </Box>
      <Menu
        id={`${id}-menu`}
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ list: { "aria-labelledby": `${id}-button` } }}
      >
        <MenuItem disabled={!directUrl} onClick={removeDirect}>
          <ListItemText
            primary={`Remove from ${fromLabel}`}
            secondary={directUrl ? "Keeps their sub-group memberships" : "Not a direct member"}
          />
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setTarget(recursiveTarget(row));
            setConfirming(true);
          }}
        >
          <ListItemText
            primary={`Remove from ${fromLabel} and its sub-groups…`}
            secondary={`Also from ${subGroupsOf(row.member).join(", ")}`}
          />
        </MenuItem>
      </Menu>
      <RemoveMembersDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        mode="recursive"
        fromLabel={fromLabel}
        targets={target ? [target] : []}
        url={() => recursiveUrl}
        onDone={onChanged}
      />
    </>
  );
};

/** Whether a user row needs the remove menu rather than a plain Remove button */
export const needsRemoveMenu = (row: MemberRow) => hasSubGroups(row.member);
