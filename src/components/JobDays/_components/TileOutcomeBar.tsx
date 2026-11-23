"use client";

import { useState } from "react";
import { Box, Tooltip } from "@mui/material";

import type { ScaleKind } from "./binModel";
import BinReadout, { READOUT_PLACEMENT, READOUT_SLOT_PROPS, type ReadoutRow } from "./BinReadout";
import { finishedShare, formatDayShort, type DayOutcome } from "./dayCards";
import {
  LEVEL_DOT_COLOR,
  OUTCOME_ORDER_TOP_DOWN,
  OUTCOME_STYLES,
  RATIO_UNFINISHED_COLOR,
  RATIO_COMPLETED_COLOR,
} from "./palette";

/**
 * Width of the bar. Straddling the boundary, half of this sits in each day, so
 * it reads as belonging to the day that just ended rather than to a bin.
 */
const BAR_WIDTH = 11;

/**
 * True when the day ended with none of its jobs still open -- every one it held,
 * inherited and placed alike, completed or was removed. A removed job counts as
 * finished (see finishedShare). The bar is solid red and the
 * tile's header carries a star (see TileHeader), so a month can be scanned for
 * the days that finished everything they touched.
 */
export function isCleanSweep(outcome: DayOutcome): boolean {
  return outcome.inPlay > 0 && outcome.active === 0;
}

interface TileOutcomeBarProps {
  outcome: DayOutcome;
  /** The day whose close this is. */
  day: string;
  /** The following day, for the readout's title. Null at the end of the window. */
  nextDay: string | null;
  /** Lights up the percentage scale down the right while this bar is hovered. */
  onHoverScale?: (kind: ScaleKind | null) => void;
  /** Distance from the tile's top edge to the column's top: the header's height. */
  top?: number;
}

/**
 * Calendar v2's end-of-day ratio bar: what became of every job the day had in
 * hand, as a 100%-stacked column astride midnight.
 *
 * Its population is everything that could have finished during the day -- open
 * when the day began, or placed into it while the day ran. A day that inherited
 * 200 jobs, took on 200 more and finished 100 of the 400 reads as a quarter
 * completed. The six bars in the tile beside it count every state change in the
 * day; this one asks what share of the day's own workload came out finished.
 *
 * Not drawn at all on a day nothing happened on (see JobCalendar): both sides
 * of the ratio are painted here, so an idle day would be a full-height yellow
 * column -- the loudest thing on the tile, saying only that the queue sat
 * still, which the flat level trace already says.
 *
 * It runs the full height of the tile, header to bottom edge, rather than
 * the bar slot's: being a share it has no height of its own to encode, and
 * spanning the cell is what marks it as a boundary between days rather than a
 * seventh bar. The border says the same thing without colour.
 *
 * Two segments rather than the three it carried as v2's boundary bar. The
 * question this calendar asks of a day is how much of its backlog it cleared,
 * which is a ratio with two sides: finished at the base -- completed or removed
 * alike -- and everything still open at the day's end in the
 * highlighter yellow above it. The three-way split is not lost, only moved: the
 * hover readout still breaks the red into completed and removed.
 *
 * Two flat colours, bright red on highlighter yellow: at this width the
 * reading is where the boundary between them falls, and the loudest pair the
 * calendar has is what makes that boundary findable at a glance across a
 * month. The completed segment was once coloured by its own size as well, on
 * the queue line's ramp, which said the ratio a second time at the cost of
 * eight colours to learn.
 *
 * Calendar v1 does not draw the ratio on its tiles; its day dialog has the
 * numbers.
 */
export default function TileOutcomeBar({
  outcome,
  day,
  nextDay,
  onHoverScale,
  top = 0,
}: TileOutcomeBarProps) {
  const [hovered, setHovered] = useState(false);
  const cleanSweep = isCleanSweep(outcome);
  const share = finishedShare(outcome);
  const finished = outcome.completed + outcome.removed;

  // The readout keeps v2's three-way split: the bar merges removed into
  // "finished", and this is where that detail goes rather than being dropped.
  const rows: ReadoutRow[] = OUTCOME_ORDER_TOP_DOWN.filter((state) => outcome[state] > 0).map(
    (state) => ({
      label: OUTCOME_STYLES[state].label.toLowerCase(),
      // Completed takes the bar's own red, so the swatch in the readout is the
      // segment the reader is pointing at rather than the teal the rest of the
      // page uses for the same state.
      color: state === "completed" ? RATIO_COMPLETED_COLOR : OUTCOME_STYLES[state].color,
      value: outcome[state],
      share: outcome.inPlay > 0 ? (outcome[state] / outcome.inPlay) * 100 : null,
      lead: "share" as const,
    }),
  );

  return (
    <Tooltip
      arrow
      followCursor
      disableInteractive
      placement={READOUT_PLACEMENT.queue}
      slotProps={READOUT_SLOT_PROPS}
      open={hovered}
      title={
        <BinReadout
          title={
            nextDay
              ? `Jobs ${formatDayShort(day)} had in hand · by midnight`
              : `Jobs ${formatDayShort(day)} had in hand · by its end`
          }
          subtitle={`${Math.round(share * 100)}% of ${outcome.inPlay.toLocaleString()} completed or were removed before the day ended`}
          rows={rows}
          footer={[
            ...(cleanSweep
              ? ["A clean sweep: the day ended with none of its jobs still open."]
              : []),
            "The red of the bar is completed and removed together; the yellow is what was still queued or running.",
            "The jobs already open when the day began plus everything placed during it: every job the day could have finished.",
          ]}
        />
      }
    >
      <Box
        role="img"
        aria-label={`Of ${outcome.inPlay.toLocaleString()} jobs ${formatDayShort(day)} had open or took on: ${finished.toLocaleString()} finished (${outcome.completed.toLocaleString()} completed, ${outcome.removed.toLocaleString()} removed), ${outcome.active.toLocaleString()} still active when the day ended`}
        onMouseEnter={() => {
          setHovered(true);
          onHoverScale?.("queue");
        }}
        onMouseLeave={() => {
          setHovered(false);
          onHoverScale?.(null);
        }}
        sx={{
          position: "absolute",
          right: 0,
          // The whole tile under its header, down to the bottom edge.
          top,
          bottom: 0,
          // Half in this day, half in the next.
          transform: "translateX(50%)",
          width: BAR_WIDTH,
          display: "flex",
          // Finished at the base, what is still open above it.
          flexDirection: "column-reverse",
          borderRadius: "2px",
          overflow: "hidden",
          // A thin dark border tells it apart from the day bars, which have
          // none. It sits outside the content box, so the segments still share
          // the full height between them.
          border: "1px solid",
          borderColor: LEVEL_DOT_COLOR,
          boxSizing: "content-box",
          // Lifts the overhanging half above the following tile, which paints
          // after this one and would otherwise cover it on hover.
          zIndex: 2,
          cursor: "default",
        }}
      >
        <Box
          sx={{
            flexGrow: finished,
            flexBasis: 0,
            backgroundColor: RATIO_COMPLETED_COLOR,
          }}
        />
        <Box
          sx={{
            flexGrow: outcome.active,
            flexBasis: 0,
            backgroundColor: RATIO_UNFINISHED_COLOR,
          }}
        />
      </Box>
    </Tooltip>
  );
}
