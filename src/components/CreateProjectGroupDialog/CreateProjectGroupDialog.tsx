"use client";

import { useAlert } from "@/src/components/AlertProvider";
import { apiFetch } from "@/src/components/AuthProvider";
import FormErrorAlert from "@/src/components/FormErrorAlert/FormErrorAlert";
import GroupAutocomplete from "@/src/components/GroupAutocomplete/GroupAutocomplete";
import ProjectAutocomplete from "@/src/components/ProjectAutocomplete/ProjectAutocomplete";
import UserAutocompleteMultiple from "@/src/components/UserAutocompleteMultiple/UserAutocompleteMultiple";
import { type ApiError, handleApiError } from "@/src/utils/formErrors";
import { groupKey } from "@/src/utils/groupCache";
import type { Group, Project, ProjectGroupCreate, User } from "@/types";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Stack,
  Tab,
  Tabs,
  TextField,
} from "@mui/material";
import { type FormEvent, useEffect, useId, useState } from "react";
import { useSWRConfig } from "swr";

export type ProjectGroupKind = "sub_group" | "collaboration";

/** Whether the dialog creates a group or makes an existing one part of the project */
type Source = "new" | "existing";

// Existing first: it is the default, since most project groups already exist
const SOURCE_LABEL: Record<Source, string> = {
  existing: "Existing group",
  new: "New group",
};

const EXISTING_HELP: Record<ProjectGroupKind, string> = {
  sub_group: "Only groups with no owner. The project's managers become its owner and it joins the project group.",
  collaboration: "Only groups with no owner. The project's managers become its owner.",
};

// The API refuses groups that already have an owner, so the picker leaves them out
const UNOWNED_GROUPS = { owner_group_id: "is.null" };

const KIND_LABEL: Record<ProjectGroupKind, string> = {
  sub_group: "Sub-group",
  collaboration: "Collaboration",
};

const KIND_HELP: Record<ProjectGroupKind, string> = {
  sub_group: "A member of the project group, so its users become project members.",
  collaboration: "Owned by the project's managers but not part of the project's members.",
};

const KIND_ROUTE: Record<ProjectGroupKind, string> = {
  sub_group: "sub_groups",
  collaboration: "collaborations",
};

const FIELD_NAME_MAP: Record<string, string> = {
  display_name: "Display Name",
  unix_name: "Unix Name",
  unix_gid: "Unix GID",
  description: "Description",
  user_ids: "Users",
};

/** A user the dialog starts with, e.g. from a selection in a members table */
export interface InitialMember {
  id: number;
  label: string;
}

interface CreateProjectGroupDialogProps {
  open: boolean;
  onClose: () => void;
  /** The project the group is for; when absent the dialog asks for one */
  project?: Project;
  /** Whether the dialog adds a sub-group or a collaboration; each has its own button to open it */
  kind: ProjectGroupKind;
  /** Users who become the new group's first members; more can be added in the dialog */
  initialMembers?: InitialMember[];
  /** Called with each group added; the dialog stays open for the next one until it is closed */
  onCreated?: (group: Group) => void;
}

// The picker only reads id and the label fields, so a selected member stands in for a full user
const asUser = (member: InitialMember) => ({ id: member.id, name: member.label }) as User;

/**
 * Staff only: add a sub-group or a collaboration to a project, either an existing group with no
 * owner or a new group with the given users as its first members. Either way the project's
 * managers group owns it.
 */
const CreateProjectGroupDialog = ({
  open,
  onClose,
  project,
  kind: kindProp,
  initialMembers = [],
  onCreated,
}: CreateProjectGroupDialogProps) => {
  const { showAlert } = useAlert();
  const { mutate } = useSWRConfig();
  const titleId = useId();

  // Opened with users to add, the dialog only creates: an existing group would leave them out
  const canUseExisting = initialMembers.length === 0;
  // Held from the opening: callers clear their kind on close, which would relabel the closing dialog
  const [kind, setKind] = useState<ProjectGroupKind>(kindProp);
  const [source, setSource] = useState<Source>(canUseExisting ? "existing" : "new");
  const [existingGroup, setExistingGroup] = useState<Group | null>(null);
  const [chosenProject, setChosenProject] = useState<Project | null>(project ?? null);
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [unixName, setUnixName] = useState("");
  const [unixGid, setUnixGid] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | ApiError | null>(null);

  // Start from the caller's values each time the dialog opens
  useEffect(() => {
    if (!open) return;
    setKind(kindProp);
    setSource(canUseExisting ? "existing" : "new");
    setExistingGroup(null);
    setChosenProject(project ?? null);
    setDisplayName("");
    setDescription("");
    setUnixName("");
    setUnixGid("");
    setUsers(initialMembers.map(asUser));
    setError(null);
    // initialMembers is usually a fresh array each render; only an opening should reset the form
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const target = project ?? chosenProject;
  const existing = source === "existing";
  const kindLabel = KIND_LABEL[kind].toLowerCase();

  const submit = async (projectId: number): Promise<Response> => {
    if (existing) {
      return apiFetch(`/projects/${projectId}/${KIND_ROUTE[kind]}/${existingGroup!.id}`, { method: "PUT" });
    }
    const body: ProjectGroupCreate = {
      display_name: displayName.trim(),
      description: description.trim() || null,
      unix_name: unixName.trim() || null,
      unix_gid: unixGid.trim() ? Number(unixGid) : null,
      user_ids: users.map((user) => user.id),
    };
    return apiFetch(`/projects/${projectId}/${KIND_ROUTE[kind]}`, { method: "POST", body: JSON.stringify(body) });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!target || submitting || (existing && !existingGroup)) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await submit(target.id);
      if (!response.ok) {
        setError(await handleApiError(response, `Failed to ${existing ? "add" : "create"} ${kindLabel}`));
        return;
      }
      const group: Group = await response.json();
      if (existing) {
        showAlert("ADD_PROJECT_GROUP_SUCCESS", group.display_name, kindLabel);
      } else {
        showAlert("CREATE_GROUP_SUCCESS", group.display_name);
      }
      // The project's Access page lists the new group; a sub-group also changes the project's members
      await Promise.all([
        mutate(`/projects/${target.id}/sub_groups`),
        mutate(`/projects/${target.id}/collaborations`),
        mutate(`/projects/${target.id}/access_groups`),
        ...(existing
          ? [
              mutate(groupKey(group.id)),
              // The adopted group has an owner now, so the pickers' unowned lists drop it
              mutate((key) => Array.isArray(key) && key[0] === "/groups"),
            ]
          : []),
      ]);
      onCreated?.(group);
      // Stay open on the same tab, cleared, so several groups can be added in a row. The users
      // go too: they are in the group just created, and sending them again would repeat it.
      setExistingGroup(null);
      setDisplayName("");
      setDescription("");
      setUnixName("");
      setUnixGid("");
      setUsers([]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create group");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { component: "form", onSubmit: handleSubmit } }}
    >
      <DialogTitle id={titleId}>Add project {kindLabel}</DialogTitle>
      {canUseExisting && (
        <Tabs
          value={source}
          onChange={(_, value: Source) => {
            setSource(value);
            setError(null);
          }}
          sx={{ px: 3, borderBottom: 1, borderColor: "divider" }}
        >
          {(Object.keys(SOURCE_LABEL) as Source[]).map((value) => (
            <Tab key={value} value={value} label={SOURCE_LABEL[value]} disabled={submitting} />
          ))}
        </Tabs>
      )}
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <DialogContentText variant="body2">{KIND_HELP[kind]}</DialogContentText>
          <FormErrorAlert error={error} fieldNameMap={FIELD_NAME_MAP} />

          {!project && (
            <ProjectAutocomplete
              label="Project"
              value={chosenProject ?? undefined}
              onSelect={setChosenProject}
              helperText="The project whose managers will own the new group"
              required
              disabled={submitting}
            />
          )}

          {existing ? (
            <GroupAutocomplete
              label="Group"
              value={existingGroup}
              onSelect={setExistingGroup}
              defaultFilter={UNOWNED_GROUPS}
              helperText={EXISTING_HELP[kind]}
              required
              disabled={submitting}
            />
          ) : (
            <>
              <TextField
                label="Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                fullWidth
                autoFocus
                disabled={submitting}
              />
              <TextField
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                fullWidth
                multiline
                minRows={2}
                disabled={submitting}
              />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Unix Name"
                    value={unixName}
                    onChange={(e) => setUnixName(e.target.value)}
                    fullWidth
                    disabled={submitting}
                    slotProps={{ htmlInput: { maxLength: 32 } }}
                    helperText="Only for unix groups"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Unix GID"
                    value={unixGid}
                    onChange={(e) => setUnixGid(e.target.value)}
                    fullWidth
                    disabled={submitting}
                    slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }}
                    helperText="Needs a unix name; you can also allocate one from the group page"
                  />
                </Grid>
              </Grid>

              <UserAutocompleteMultiple dataUrl="/users" value={users} onSelect={setUsers} disabled={submitting} />
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Close
        </Button>
        {existing ? (
          <Button type="submit" variant="contained" loading={submitting} disabled={!target || !existingGroup}>
            Add as {kindLabel}
          </Button>
        ) : (
          <Button type="submit" variant="contained" loading={submitting} disabled={!target || !displayName.trim()}>
            Create {kindLabel}
            {users.length > 0 && ` with ${users.length} ${users.length === 1 ? "user" : "users"}`}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default CreateProjectGroupDialog;
