import HideWhenEmpty from "@/src/components/HideWhenEmpty/HideWhenEmpty";
import { ChevronRight } from "@mui/icons-material";
import { Box, Grid, Link as MuiLink, Stack, Typography } from "@mui/material";
import Link from "next/link";
import type { ReactNode } from "react";

interface DetailSectionProps {
  title: string;
  /** The page where this section is edited; the heading links there. Left out when the reader may not open it. */
  href?: string | null;
  children: ReactNode;
}

/**
 * One section of a read-only Details page. The heading links to the page that edits what the
 * section shows, so the Details page doubles as a way to get around. A section whose tables are
 * all empty is hidden.
 */
export const DetailSection = ({ title, href, children }: DetailSectionProps) => (
  <HideWhenEmpty root>
    <Box component="section" sx={{ mb: 4 }}>
      <Typography variant="h6" component="h2" mb={1}>
        {href ? (
          <MuiLink
            component={Link}
            href={href}
            underline="hover"
            color="inherit"
            sx={{ display: "inline-flex", alignItems: "center" }}
          >
            {title}
            <ChevronRight fontSize="small" color="action" aria-hidden />
          </MuiLink>
        ) : (
          title
        )}
      </Typography>
      {children}
    </Box>
  </HideWhenEmpty>
);

export interface DetailField {
  label: string;
  value: ReactNode;
  /** Grid columns out of 12 from md up; defaults to 4 */
  span?: number;
}

const isEmpty = (value: ReactNode) => value === null || value === undefined || value === "";

/** Labelled values in a compact grid; an empty value shows a dash */
export const DetailFields = ({ fields }: { fields: DetailField[] }) => (
  <Grid container spacing={2}>
    {fields.map(({ label, value, span = 4 }) => (
      <Grid key={label} size={{ xs: 12, sm: 6, md: span }}>
        <Stack spacing={0.25}>
          <Typography variant="caption" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="body2" component="div" sx={{ overflowWrap: "anywhere" }}>
            {isEmpty(value) ? "—" : value}
          </Typography>
        </Stack>
      </Grid>
    ))}
  </Grid>
);

export default DetailSection;
