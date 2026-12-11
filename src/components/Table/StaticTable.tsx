"use client";

import { useReportEmpty } from "@/src/components/HideWhenEmpty/HideWhenEmpty";
import { Table, type ActionConfig, type ColumnConfig, type TableData } from "@chtc/web-components";
import { Skeleton, Typography } from "@mui/material";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

/** The page size every StaticTable inside starts at, or null for no paging */
const PageSizeContext = createContext<number | null>(null);

/**
 * Pages every StaticTable inside it, starting at pageSize rows with the option to show more. A
 * table that must show one row, such as Members scrolling to a highlighted user, opens on its page
 * through StaticTable's focus.
 */
export const PagedTables = ({ pageSize = 10, children }: { pageSize?: number; children: ReactNode }) => (
  <PageSizeContext.Provider value={pageSize}>{children}</PageSizeContext.Provider>
);

interface StaticTableProps<R extends TableData> {
  data: R[];
  columns: (ColumnConfig<R> | ActionConfig<R>)[];
  isLoading?: boolean;
  emptyMessage: string;
  /**
   * A row to show: the table turns to the page holding data[index], then calls onFocusShown once
   * that page is rendered (e.g. to scroll the row into view). Applied once per key.
   */
  focus?: { key: string; index: number } | null;
  onFocusShown?: () => void;
}

/**
 * The generic Table for lists fetched whole (no server paging), with the same loading and empty
 * states as ServerTable. Inside PagedTables it pages in the browser, with the paging controls shown
 * once there is more than one page. Table keys rows by index, so buttons in its cells should carry
 * a per-row key.
 */
const StaticTable = <R extends TableData>({
  data,
  columns,
  isLoading = false,
  emptyMessage,
  focus = null,
  onFocusShown,
}: StaticTableProps<R>) => {
  useReportEmpty(isLoading ? null : data.length === 0);
  const initialPageSize = useContext(PageSizeContext);
  const [paging, setPaging] = useState({ page: 0, pageSize: initialPageSize ?? 0 });
  // Set with the page turn, so the effect below runs once the focused row's page is rendered
  const [focusPending, setFocusPending] = useState(false);

  const focusKey = focus?.key ?? null;
  const focusIndex = focus?.index ?? null;
  useEffect(() => {
    if (focusKey === null || focusIndex === null) return;
    if (initialPageSize !== null) {
      setPaging((current) => ({ ...current, page: Math.floor(focusIndex / current.pageSize) }));
    }
    setFocusPending(true);
  }, [focusKey, focusIndex, initialPageSize]);

  useEffect(() => {
    if (!focusPending) return;
    setFocusPending(false);
    onFocusShown?.();
  }, [focusPending, onFocusShown]);

  if (isLoading) return <Skeleton variant="rectangular" height={100} />;

  // A short list needs no controls; a list that shrank (a member removed) keeps the page in range
  const paged = initialPageSize !== null && data.length > initialPageSize;
  const lastPage = paged ? Math.max(0, Math.ceil(data.length / paging.pageSize) - 1) : 0;
  const page = Math.min(paging.page, lastPage);
  const rows = paged ? data.slice(page * paging.pageSize, (page + 1) * paging.pageSize) : data;

  return (
    <>
      <Table
        data={rows}
        columns={columns}
        pagination={
          paged
            ? {
                totalCount: data.length,
                page,
                pageSize: paging.pageSize,
                onPageChange: (next) => setPaging((current) => ({ ...current, page: next })),
                onPageSizeChange: (pageSize) => setPaging({ page: 0, pageSize }),
              }
            : undefined
        }
      />
      {data.length === 0 && (
        <Typography color="text.secondary" sx={{ p: 2, textAlign: "center" }}>
          {emptyMessage}
        </Typography>
      )}
    </>
  );
};

export default StaticTable;
