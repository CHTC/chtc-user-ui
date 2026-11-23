"use client";

import { Box, Stack, Typography } from "@mui/material";

import { RATIO_COMPLETED_COLOR, RATIO_UNFINISHED_COLOR } from "./palette";

/** Swatch plus caption. */
function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.75 }}>
      <Box
        aria-hidden
        sx={{
          width: 22,
          height: 10,
          borderRadius: "2px",
          flexShrink: 0,
          backgroundColor: color,
          border: "1px solid",
          borderColor: "divider",
        }}
      />
      <Typography variant="caption" sx={{ color: "text.secondary" }}>
        {label}
      </Typography>
    </Stack>
  );
}

/**
 * The key to v2's end-of-day ratio column, which paints both sides: bright red
 * for the part that finished (completed or removed), highlighter yellow for the
 * part still open. Both at full strength, as the column draws them -- a key is
 * read on its own, not under a tile's worth of bars.
 *
 * v1 does not draw the ratio on its tiles, so it has no key.
 */
export default function RatioLegend() {
  return (
    <Box sx={{ mt: 1.5 }}>
      <Typography
        variant="caption"
        sx={{ color: "text.secondary", display: "block", fontWeight: 700 }}
      >
        The end-of-day ratio
      </Typography>
      <Swatch color={RATIO_COMPLETED_COLOR} label="Completed or removed by the day's end" />
      <Swatch color={RATIO_UNFINISHED_COLOR} label="Still open: queued or running" />
    </Box>
  );
}
