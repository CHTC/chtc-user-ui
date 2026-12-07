"use client";

import { Box } from "@mui/material";
import { createContext, useCallback, useContext, useEffect, useId, useState, type ReactNode } from "react";

/** A table's state: true when loaded with no rows, false when it has rows, null while loading or failed */
type Report = (id: string, empty: boolean | null | undefined) => void;

const ReportContext = createContext<Report | null>(null);

/**
 * Called by a table to say whether it has rows. Does nothing outside a HideWhenEmpty, so tables
 * on other pages are unaffected.
 */
export function useReportEmpty(empty: boolean | null) {
  const report = useContext(ReportContext);
  const id = useId();
  useEffect(() => {
    report?.(id, empty);
  }, [report, id, empty]);
  // Unmounting withdraws the report, so a section whose table gave way to a message shows again
  useEffect(() => () => report?.(id, undefined), [report, id]);
}

/**
 * Hides its contents once every table inside has loaded with no rows. Contents without a table
 * (a message, an error, a skeleton) keep it shown. It hides with display: none rather than
 * unmounting, so the tables keep fetching and it reappears when one gains a row.
 *
 * A root always hides when empty; a nested one hides only inside another HideWhenEmpty, so a
 * panel can use it for its sub-sections and still show them in full on its own page.
 */
const HideWhenEmpty = ({ root = false, children }: { root?: boolean; children: ReactNode }) => {
  const parent = useContext(ReportContext);
  const [states, setStates] = useState<Record<string, boolean | null>>({});

  const report = useCallback<Report>((id, empty) => {
    setStates((current) => {
      if (empty === undefined) {
        if (!(id in current)) return current;
        const { [id]: _removed, ...rest } = current;
        return rest;
      }
      return current[id] === empty ? current : { ...current, [id]: empty };
    });
  }, []);

  const values = Object.values(states);
  const empty = values.length > 0 && values.every((value) => value === true);
  const hidden = empty && (root || parent !== null);

  // Pass the verdict up, so a section whose sub-sections are all empty hides too
  useReportEmpty(values.length === 0 ? null : empty);

  return (
    <ReportContext.Provider value={report}>
      <Box sx={hidden ? { display: "none" } : undefined}>{children}</Box>
    </ReportContext.Provider>
  );
};

export default HideWhenEmpty;
