"use client";

import { groupMemberHref, useManagesGroup } from "@/src/utils/groupCache";
import type { MembershipPath, MembershipPathNames } from "@/types";
import { ArrowOutward } from "@mui/icons-material";
import { Box, Chip, Stack, Tooltip } from "@mui/material";
import Link from "next/link";

interface MembershipPathsProps {
  /** The user whose access this is, so a chip can open their row in the group they are in */
  userId: number;
  direct: boolean;
  paths: MembershipPath[];
  path_names: MembershipPathNames[];
}

/**
 * The "how does this user have access" column of every members table: "Direct" when the
 * user was added to the group itself, otherwise one chip per path through other groups.
 * Paths start at the group being viewed, so that first hop is dropped from the label.
 *
 * A path ends at the group the user was added to. When the viewer manages that group the chip
 * carries an outgoing-link icon and opens that group's Members page at the user's row.
 */
export const MembershipPaths = ({ userId, direct, paths, path_names }: MembershipPathsProps) => {
  const managesGroup = useManagesGroup();
  const indirect = paths
    .map((path, i) => ({ ids: path.slice(1), names: path_names[i]?.slice(1) ?? [] }))
    .filter(({ ids }) => ids.length > 0);

  return (
    <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
      {direct && <Chip size="small" color="primary" label="Direct" />}
      {indirect.map(({ ids, names }) => {
        const label = names.join(" › ");
        const memberOf = ids[ids.length - 1];
        const key = ids.join("-");
        if (!managesGroup(memberOf)) {
          return (
            <Tooltip key={key} title={`Member through ${label}`}>
              <Chip size="small" variant="outlined" label={label} />
            </Tooltip>
          );
        }
        return (
          <Tooltip key={key} title={`Member through ${label}. Open their membership in ${names[names.length - 1]}`}>
            <Chip
              size="small"
              variant="outlined"
              label={
                <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
                  {label}
                  <ArrowOutward sx={{ fontSize: 14 }} aria-hidden />
                </Box>
              }
              component={Link}
              href={groupMemberHref(memberOf, userId)}
              clickable
            />
          </Tooltip>
        );
      })}
    </Stack>
  );
};

export default MembershipPaths;
