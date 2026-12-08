"use client";

import type { CellComponentProps, TableData } from "@chtc/web-components";
import TruncatedCell from "@/src/components/TruncatedCell/TruncatedCell";
import { Link as MuiLink, TableCell } from "@mui/material";
import Link from "next/link";

const toText = (value: unknown) => (value === null || value === undefined ? "" : String(value));

export const DateCell = <R extends TableData>({ value }: CellComponentProps<R, keyof R>) => {
  const date = typeof value === "string" || typeof value === "number" ? new Date(value) : null;
  return <TableCell>{date && !isNaN(date.getTime()) ? date.toLocaleString() : ""}</TableCell>;
};

export const EmailCell = <R extends TableData>({ value }: CellComponentProps<R, keyof R>) => (
  <TableCell>{value ? <Link href={`mailto:${toText(value)}`}>{toText(value)}</Link> : null}</TableCell>
);

export const UrlCell = <R extends TableData>({ value }: CellComponentProps<R, keyof R>) => (
  <TableCell>
    {value ? (
      <Link
        href={toText(value)}
        target="_blank"
        rel="noopener noreferrer"
        style={{ display: "block", maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
      >
        {toText(value)}
      </Link>
    ) : null}
  </TableCell>
);

export const TruncatedTextCell = <R extends TableData>({ value }: CellComponentProps<R, keyof R>) => (
  <TableCell>{value ? <TruncatedCell text={toText(value)} /> : null}</TableCell>
);

interface LinkCellOptions<R> {
  href: (row: R) => string;
  ariaLabel: string;
}

/** The value as an underlined link to the row's page; plain text for rows the reader may not open (`canOpen`) */
export function makeLinkedTextCell<R extends TableData>({
  href,
  ariaLabel,
  canOpen,
}: LinkCellOptions<R> & { canOpen?: (row: R) => boolean }) {
  const LinkedTextCell = ({ row, value }: CellComponentProps<R, keyof R>) => (
    <TableCell>
      {(canOpen?.(row) ?? true) ? (
        <MuiLink component={Link} href={href(row)} underline="always" title={ariaLabel}>
          {toText(value)}
        </MuiLink>
      ) : (
        toText(value)
      )}
    </TableCell>
  );
  LinkedTextCell.displayName = "LinkedTextCell";
  return LinkedTextCell;
}
