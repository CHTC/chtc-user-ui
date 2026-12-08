import makeDeleteCell from "@/src/components/Table/DeleteCell/makeDeleteCell";
import ServerTable, { ServerTableColumns, useServerTableRefresh } from "@/src/components/Table/ServerTable";
import type { SortState } from "@chtc/web-components";
import { DateCell, makeLinkedTextCell, TruncatedTextCell } from "@/src/components/TableCells/TableCells";
import { Note } from "@/types";
import { useMemo } from "react";

interface ProjectNoteTableProps {
  projectId: number;
  /** No edit link on the date and no delete column, for the project's Details page */
  readOnly?: boolean;
}

const defaultSort: SortState<keyof Note & string> = { columnId: "date", direction: "desc" };

const searchFields = ["note", "ticket"];

const tiebreakers: SortState[] = [{ columnId: "id", direction: "desc" }];

const ProjectNoteTable = ({ projectId, readOnly = false }: ProjectNoteTableProps) => {
  const endpoint = `/projects/${projectId}/notes`;
  const refresh = useServerTableRefresh(endpoint);

  const columns = useMemo(
    (): ServerTableColumns<Note> => ({
      // The API sorts author by user id, not name, so this column isn't sortable
      author: { id: "author", name: "Author", value: (note) => note.author?.name ?? "" },
      ticket: { id: "ticket", name: "Ticket", sortable: true },
      note: { id: "note", name: "Note", CellComponent: TruncatedTextCell },
      // A note has no name, so its date is the link to edit it; read-only tables show the date alone
      date: {
        id: "date",
        name: "Date",
        sortable: true,
        firstSortDirection: "desc",
        ...(readOnly
          ? { CellComponent: DateCell }
          : {
              value: (note: Note) => (note.date ? new Date(note.date).toLocaleString() : `Note ${note.id}`),
              CellComponent: makeLinkedTextCell<Note>({
                href: (note) => `/projects/notes/edit/?projectId=${projectId}&noteId=${note.id}`,
                ariaLabel: "Edit note",
              }),
            }),
      },
      // Users without a NetID show their name instead of an empty entry
      users: {
        id: "users",
        name: "Users",
        value: (note) => note.users.map((user) => user.netid || user.name).join(", "),
      },
      ...(!readOnly && {
        delete: {
          id: "delete",
          name: "Delete",
          CellComponent: makeDeleteCell<Note>({
            mutate: refresh,
            deleteUrl: (note) => `/projects/${projectId}/notes/${note.id}`,
            ariaLabel: "Delete Note",
          }),
        },
      }),
    }),
    [projectId, readOnly, refresh],
  );

  return (
    <ServerTable
      endpoint={endpoint}
      columns={columns}
      defaultSort={defaultSort}
      tiebreakers={tiebreakers}
      defaultPageSize={10}
      urlPrefix="notes."
      searchLabel="Search by Note or Ticket"
      searchFields={searchFields}
      emptyMessage="No notes"
    />
  );
};

export default ProjectNoteTable;
