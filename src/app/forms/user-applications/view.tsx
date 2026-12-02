"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import ServerTable, { ServerTableColumns } from "@/src/components/Table/ServerTable";
import { dateRangeFilter, optionsFilter, textFilter, type SortState } from "@chtc/web-components";
import { positionOptions } from "@/src/components/Forms/UserApplicationForm/UserApplicationCreateForm";
import { DateCell, makeIconLinkCell } from "@/src/components/TableCells/TableCells";
import type { UserForm } from "@/types";
import { Edit } from "@mui/icons-material";
import { Box, Link, Typography } from "@mui/material";

function formatPosition(position: string) {
  return position
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const columns: ServerTableColumns<UserForm> = {
  edit: {
    id: "edit",
    name: "",
    CellComponent: makeIconLinkCell<UserForm>({
      href: (application) => `/forms/user-applications/edit?id=${application.id}`,
      icon: <Edit />,
      ariaLabel: "Edit application",
    }),
  },
  // The API sorts created_by by user id, not name, so this column isn't sortable
  created_by: {
    id: "created_by",
    name: "Created By",
    value: (application) => application.created_by?.name ?? application.created_by?.email1 ?? "",
    FilterComponent: textFilter(),
    // created_by is the user's id; the API has the requester's name as its own field
    filterField: "created_by_name",
  },
  status: {
    id: "status",
    name: "Status",
    sortable: true,
    FilterComponent: optionsFilter([
      { value: "PENDING", label: "Pending" },
      { value: "APPROVED", label: "Approved" },
      { value: "DENIED", label: "Denied" },
    ]),
  },
  pi_name: {
    id: "pi_name",
    name: "PI",
    sortable: true,
    value: (application) => application.pi_name ?? application.pi_email ?? application.pi_id ?? "",
    FilterComponent: textFilter(),
  },
  position: {
    id: "position",
    name: "Position",
    sortable: true,
    value: (application) => formatPosition(application.position),
    FilterComponent: optionsFilter(positionOptions.map(({ value }) => ({ value, label: formatPosition(value) }))),
  },
  created_at: {
    id: "created_at",
    name: "Created At",
    sortable: true,
    firstSortDirection: "desc",
    CellComponent: DateCell,
    FilterComponent: dateRangeFilter(),
  },
};

// Newest first
const defaultSort: SortState<keyof UserForm & string> = { columnId: "id", direction: "desc" };

const searchFields = ["created_by_name", "created_by_netid", "created_by_email1", "email"];

const tiebreakers: SortState[] = [{ columnId: "id", direction: "desc" }];

function View() {
  return (
    <Box>
      <Typography variant={"h3"} component="h1" sx={{ mb: 2, display: "flex", justifyContent: "space-between" }}>
        <Link href="/users/" style={{ textDecoration: "none", color: "inherit" }}>
          User Applications
        </Link>
      </Typography>
      <AuthGuard message="You must be logged in to view user applications.">
        <ServerTable
          endpoint="/forms/user-applications"
          columns={columns}
          defaultSort={defaultSort}
          tiebreakers={tiebreakers}
          defaultPageSize={50}
          searchLabel="Search by Requester Name, NetID, or Email"
          searchFields={searchFields}
          emptyMessage="No applications found."
        />
      </AuthGuard>
    </Box>
  );
}

export default View;
