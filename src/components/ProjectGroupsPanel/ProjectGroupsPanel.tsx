"use client";

import { useAuthClient } from "@/src/components/AuthProvider";
import StaticTable from "@/src/components/Table/StaticTable";
import { TruncatedTextCell } from "@/src/components/TableCells/TableCells";
import { fetchJson, ForbiddenError } from "@/src/utils/fetchList";
import { useReadableGroup } from "@/src/utils/groupCache";
import type { CellComponentProps, ColumnConfig } from "@chtc/web-components";
import type { Group, GroupPaths, Project } from "@/types";
import { Check } from "@mui/icons-material";
import { Chip, Link as MuiLink, Stack, TableCell, Typography } from "@mui/material";
import Link from "next/link";
import { type ReactNode, useCallback, useMemo } from "react";
import useSWR from "swr";

/**
 * The project's groups beyond its PI and Members groups, as three tables:
 *
 * - Sub-groups: members of the project group at any depth (their users are project members).
 * - Collaborations: every group the project's managers group owns, other than the project group.
 *   Sub-groups the managers own show up here too; a collaboration proper is not in the project group.
 * - Access: staff only, the unix groups that contain any of the above or the project group.
 *
 * Owning is membership of the owner group, so the project's managers (and PIs, who are members of
 * the managers group) own every group the managers group owns and can open its page.
 */

const subGroupsKey = (projectId: number) => `/projects/${projectId}/sub_groups`;
const collaborationsKey = (projectId: number) => `/projects/${projectId}/collaborations`;
const accessGroupsKey = (projectId: number) => `/projects/${projectId}/access_groups`;

export const useSubGroups = (projectId: number) =>
  useSWR(subGroupsKey(projectId), () => fetchJson<GroupPaths[]>(subGroupsKey(projectId)));

/** Staff, or the owners of a group owned by the project's managers group, may open its page */
function useCanOpen(project: Project) {
  const { currentUser } = useAuthClient();
  const isStaff = !!currentUser?.is_admin;
  // The project group's owner is the managers group; PIs and managers may read the project group
  const managersId = useReadableGroup(project.project_group_id)?.owner_group_id ?? null;
  const canOpen = useCallback(
    (group: Group) => isStaff || (managersId !== null && group.owner_group_id === managersId),
    [isStaff, managersId],
  );
  return { isStaff, canOpen };
}

const GroupName = ({ group, canOpen }: { group: Group; canOpen: boolean }) =>
  canOpen ? (
    <MuiLink component={Link} href={`/groups/details/?id=${group.id}`}>
      {group.display_name}
    </MuiLink>
  ) : (
    <>{group.display_name}</>
  );

/**
 * One chip per path, naming the groups between the two ends ("via A › B"), or "Direct" when
 * there are none. Paths run from the containing group down to the contained one.
 */
const Through = ({ row }: { row: GroupPaths }) => (
  <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
    {row.path_names.map((names, i) => {
      const between = names.slice(1, -1);
      return between.length === 0 ? (
        <Chip key={row.paths[i].join("-")} size="small" color="primary" label="Direct" />
      ) : (
        <Chip key={row.paths[i].join("-")} size="small" variant="outlined" label={`via ${between.join(" › ")}`} />
      );
    })}
  </Stack>
);

const GidCell = ({ row }: CellComponentProps<GroupPaths, keyof GroupPaths>) => (
  <TableCell>{row.group.unix_gid}</TableCell>
);

const ThroughCell = ({ row }: CellComponentProps<GroupPaths, keyof GroupPaths>) => (
  <TableCell>
    <Through row={row} />
  </TableCell>
);

const forbiddenOr = (error: unknown, table: ReactNode) =>
  error instanceof ForbiddenError ? (
    <Typography color="error">You do not have access to this project</Typography>
  ) : (
    table
  );

interface TableProps {
  project: Project;
}

/** Groups in the project group at any depth, and how */
export const SubGroupsTable = ({ project }: TableProps) => {
  const { data, error, isLoading } = useSubGroups(project.id);
  const { isStaff, canOpen } = useCanOpen(project);

  const columns = useMemo((): ColumnConfig<GroupPaths>[] => {
    const NameCell = ({ row }: CellComponentProps<GroupPaths, keyof GroupPaths>) => (
      <TableCell>
        <GroupName group={row.group} canOpen={canOpen(row.group)} />
      </TableCell>
    );
    return [
      { id: "group", name: "Name", CellComponent: NameCell },
      { id: "paths", name: "Member of the project", CellComponent: ThroughCell },
      ...(isStaff ? [{ id: "path_names" as const, name: "GID", CellComponent: GidCell }] : []),
    ];
  }, [canOpen, isStaff]);

  return forbiddenOr(
    error,
    <StaticTable data={data ?? []} columns={columns} isLoading={isLoading} emptyMessage="No sub-groups" />,
  );
};

/** Every group the managers group owns besides the project group */
export const CollaborationsTable = ({ project }: TableProps) => {
  const { data, error, isLoading } = useSWR(collaborationsKey(project.id), () =>
    fetchJson<Group[]>(collaborationsKey(project.id)),
  );
  const subGroups = useSubGroups(project.id);
  const { isStaff, canOpen } = useCanOpen(project);

  const columns = useMemo((): ColumnConfig<Group>[] => {
    const inProject = new Set((subGroups.data ?? []).map((row) => row.group.id));
    const NameCell = ({ row }: CellComponentProps<Group, keyof Group>) => (
      <TableCell>
        <GroupName group={row} canOpen={canOpen(row)} />
      </TableCell>
    );
    const SubGroupCell = ({ row }: CellComponentProps<Group, keyof Group>) => (
      <TableCell>{inProject.has(row.id) && <Check aria-label="Sub-group" color="success" />}</TableCell>
    );
    return [
      { id: "display_name", name: "Name", CellComponent: NameCell },
      { id: "id", name: "Sub-group", CellComponent: SubGroupCell },
      { id: "description", name: "Description", CellComponent: TruncatedTextCell },
      ...(isStaff ? [{ id: "unix_gid" as const, name: "GID" }] : []),
    ];
  }, [canOpen, isStaff, subGroups.data]);

  return forbiddenOr(
    error,
    <StaticTable data={data ?? []} columns={columns} isLoading={isLoading} emptyMessage="No collaborations" />,
  );
};

/** Staff only: the unix groups that wrap the project's groups */
export const AccessGroupsTable = ({ project }: TableProps) => {
  const { data, error, isLoading } = useSWR(accessGroupsKey(project.id), () =>
    fetchJson<GroupPaths[]>(accessGroupsKey(project.id)),
  );

  const columns = useMemo((): ColumnConfig<GroupPaths>[] => {
    const NameCell = ({ row }: CellComponentProps<GroupPaths, keyof GroupPaths>) => (
      <TableCell>
        <GroupName group={row.group} canOpen={true} />
      </TableCell>
    );
    // The project's group each path ends at, and the groups between
    const WrapsCell = ({ row }: CellComponentProps<GroupPaths, keyof GroupPaths>) => (
      <TableCell>
        <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
          {row.path_names.map((names, i) => (
            <Chip key={row.paths[i].join("-")} size="small" variant="outlined" label={names.slice(1).join(" › ")} />
          ))}
        </Stack>
      </TableCell>
    );
    return [
      { id: "group", name: "Name", CellComponent: NameCell },
      { id: "path_names", name: "GID", CellComponent: GidCell },
      { id: "paths", name: "Wraps", CellComponent: WrapsCell },
    ];
  }, []);

  return forbiddenOr(
    error,
    <StaticTable data={data ?? []} columns={columns} isLoading={isLoading} emptyMessage="No access groups" />,
  );
};
