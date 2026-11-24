"use client";

import { Box, Tooltip } from "@mui/material";
import Star from "@mui/icons-material/Star";

import BinReadout, { READOUT_SLOT_PROPS, type ReadoutRow } from "./BinReadout";
import { formatDayShort, shortCount, type DayOutcome, type DaySlice } from "./dayCards";
import { ACTIVITY_STYLES, OUTCOME_STYLES, RATIO_COMPLETED_COLOR } from "./palette";

/** Height of the header strip, in px. The bars and the ratio column start under it. */
export const TILE_HEADER_HEIGHT = 18;

/**
 * Room kept clear on the header's right: the half of the ratio column that
 * straddles the boundary into this tile, plus a little air.
 */
const RIGHT_CLEARANCE = 9;

interface TileHeaderProps {
  /** Day of the month, as the date in the middle. */
  date: number;
  /** The day's counts; the header's number is its `changed`. Nothing shows without one. */
  slice: DaySlice | undefined;
  /**
   * The day's outcome when it ended with none of its jobs still open: the star
   * on the right, with its counts on hover. Null for any other day.
   */
  cleanSweep: DayOutcome | null;
}

/**
 * Calendar v2's tile header: a black strip across the top of the tile with the
 * state-changed count on the left, the date in the middle and the clean-sweep
 * star on the right. The count is kept to four characters (see shortCount) so
 * the three never collide at tile width.
 */
export default function TileHeader({ date, slice, cleanSweep }: TileHeaderProps) {
  const changed = slice?.changed ?? 0;
  return (
    <Box
      className="day-header"
      sx={{
        width: "100%",
        height: TILE_HEADER_HEIGHT,
        flexShrink: 0,
        display: "grid",
        // Equal side columns keep the date centred whatever the count's width.
        gridTemplateColumns: "1fr auto 1fr",
        alignItems: "center",
        pl: "4px",
        pr: `${RIGHT_CLEARANCE}px`,
        backgroundColor: "#000",
        color: "#fff",
        fontSize: "0.68rem",
        fontWeight: 700,
        lineHeight: `${TILE_HEADER_HEIGHT}px`,
        position: "relative",
        zIndex: 1,
      }}
    >
      {slice && changed > 0 ? (
        <ChangedCount slice={slice} />
      ) : (
        <Box component="span" className="day-header-side" />
      )}
      <Box component="span">{date}</Box>
      <Box
        component="span"
        className="day-header-side"
        sx={{ justifySelf: "end", display: "flex", alignItems: "center" }}
      >
        {cleanSweep && slice && <CleanSweepStar day={slice.day} outcome={cleanSweep} />}
      </Box>
    </Box>
  );
}

/**
 * The header's count with its readout: the exact figure the four characters
 * stand for, what it counts, and the per-state lines behind it.
 */
function ChangedCount({ slice }: { slice: DaySlice }) {
  const rows: ReadoutRow[] = [
    { label: "started running", color: ACTIVITY_STYLES.placed.color, value: slice.started },
    { label: "completed", color: ACTIVITY_STYLES.completed.color, value: slice.completed },
    { label: "removed", color: ACTIVITY_STYLES.removed.color, value: slice.removed },
  ].filter((row) => row.value > 0);

  return (
    <Tooltip
      arrow
      disableInteractive
      placement="top-start"
      slotProps={READOUT_SLOT_PROPS}
      title={
        <BinReadout
          title={`${formatDayShort(slice.day)} · jobs changed state`}
          subtitle={`${slice.changed.toLocaleString()} distinct jobs started running, completed or were removed`}
          rows={rows}
          footer={[
            "Each job is counted once in the header, however many of these it did that day, so a job that started and completed is in two lines above and once in the total.",
            "Placing a job is not a state change here: a day whose only event was a submission has no number.",
          ]}
        />
      }
    >
      <Box
        component="span"
        className="day-header-side"
        sx={{ justifySelf: "start", cursor: "default" }}
        aria-label={`${slice.changed.toLocaleString()} jobs changed state`}
      >
        {shortCount(slice.changed)}
      </Box>
    </Tooltip>
  );
}

/**
 * The clean-sweep star with its readout: what the star means, and the jobs the
 * day held broken into where they came from.
 */
function CleanSweepStar({ day, outcome }: { day: string; outcome: DayOutcome }) {
  return (
    <Tooltip
      arrow
      disableInteractive
      placement="top-end"
      slotProps={READOUT_SLOT_PROPS}
      title={
        <BinReadout
          title={`${formatDayShort(day)} · clean sweep`}
          subtitle={`All ${outcome.inPlay.toLocaleString()} jobs the day held completed or were removed before it ended`}
          rows={[
            { label: "completed", color: RATIO_COMPLETED_COLOR, value: outcome.completed },
            { label: "removed", color: OUTCOME_STYLES.removed.color, value: outcome.removed },
          ]
            .filter((row) => row.value > 0)
            .map((row) => ({ ...row, share: (row.value / outcome.inPlay) * 100 }))}
          footer={[
            "The jobs a day holds are the ones already open when it began plus everything placed during it.",
            "A removed job counts as finished. None were still queued or running at midnight, which is why the column beside it is solid red.",
          ]}
        />
      }
    >
      <Box
        component="span"
        role="img"
        aria-label={`Clean sweep: all ${outcome.inPlay.toLocaleString()} jobs completed or were removed`}
        sx={{ display: "flex", alignItems: "center", cursor: "default" }}
      >
        <Star sx={{ fontSize: 13, color: RATIO_COMPLETED_COLOR }} />
      </Box>
    </Tooltip>
  );
}
