"use client";

import { apiFetch } from "@/src/components/AuthProvider";
import { apiErrorMessage } from "@/src/utils/formErrors";
import type { GroupUserRemoval } from "@/types";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Stack,
} from "@mui/material";
import { type ReactNode, useEffect, useId, useState } from "react";

/** A user to remove, with the groups below the target group they are in (recursive removals) */
export interface RemovalTarget {
  userId: number;
  label: string;
  /** Recursive only: the groups the user is in below the target group, shown before confirming */
  subGroups?: string[];
}

type Outcome = { status: "removed"; removedFrom: string[]; remaining: string[] } | { status: "failed"; detail: string };

interface RemoveMembersDialogProps {
  open: boolean;
  onClose: () => void;
  /** "direct" removes each user's direct membership; "recursive" also removes them from the groups below */
  mode: "direct" | "recursive";
  /** The group or project the users are removed from, for the wording */
  fromLabel: string;
  targets: RemovalTarget[];
  /** The DELETE route for one user */
  url: (userId: number) => string;
  /** Shown above the list, e.g. users that were selected but cannot be removed this way */
  note?: ReactNode;
  /**
   * Called when the dialog is closed after the removals ran, successful or not, to refresh the
   * tables. Not before: the refresh can unmount whatever rendered this dialog (the removed row, or
   * the selection toolbar), which would take the results with it.
   */
  onDone: () => void | Promise<unknown>;
}

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;

/**
 * Confirms, runs and reports the removal of one or more users. Removals run one after another
 * (the API locks membership per change) and each user's result is listed when they are done, so
 * a partial failure, or a recursive removal that left the user a path in, is visible.
 */
const RemoveMembersDialog = ({
  open,
  onClose,
  mode,
  fromLabel,
  targets,
  url,
  note,
  onDone,
}: RemoveMembersDialogProps) => {
  const titleId = useId();
  const [phase, setPhase] = useState<"confirm" | "running" | "done">("confirm");
  const [outcomes, setOutcomes] = useState<Map<number, Outcome>>(new Map());

  useEffect(() => {
    if (open) {
      setPhase("confirm");
      setOutcomes(new Map());
    }
  }, [open]);

  const run = async () => {
    setPhase("running");
    for (const target of targets) {
      let outcome: Outcome;
      try {
        const response = await apiFetch(url(target.userId), { method: "DELETE" });
        if (!response.ok) {
          outcome = { status: "failed", detail: await apiErrorMessage(response, "Failed to remove") };
        } else if (mode === "recursive") {
          const result: GroupUserRemoval = await response.json();
          outcome = {
            status: "removed",
            removedFrom: result.removed_from.map((group) => group.display_name),
            remaining: result.remaining_path_names.map((names) => names.slice(1).join(" › ")),
          };
        } else {
          outcome = { status: "removed", removedFrom: [], remaining: [] };
        }
      } catch (e: unknown) {
        outcome = { status: "failed", detail: e instanceof Error ? e.message : "Failed to remove" };
      }
      setOutcomes((current) => new Map(current).set(target.userId, outcome));
    }
    setPhase("done");
  };

  const close = () => {
    if (phase === "running") return;
    onClose();
    if (phase === "done") void onDone();
  };

  const results = [...outcomes.values()];
  const removed = results.filter((o) => o.status === "removed").length;
  const failed = results.length - removed;
  const stillIn = results.filter((o) => o.status === "removed" && o.remaining.length > 0).length;

  const title =
    mode === "recursive"
      ? `Remove ${targets.length === 1 ? targets[0].label : plural(targets.length, "user")} from ${fromLabel} and its sub-groups`
      : `Remove ${targets.length === 1 ? targets[0].label : plural(targets.length, "user")} from ${fromLabel}`;

  const describe = (target: RemovalTarget): ReactNode => {
    const outcome = outcomes.get(target.userId);
    if (!outcome) {
      return mode === "recursive" && target.subGroups?.length ? (
        <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" component="span">
          {target.subGroups.map((name) => (
            <Chip key={name} size="small" variant="outlined" label={name} component="span" />
          ))}
        </Stack>
      ) : null;
    }
    if (outcome.status === "failed")
      return (
        <Box component="span" color="error.main">
          {outcome.detail}
        </Box>
      );
    if (mode === "direct") return "Removed";
    return (
      <>
        Removed from {outcome.removedFrom.join(", ")}
        {outcome.remaining.length > 0 && (
          <Box component="span" display="block" color="warning.main">
            Still a member through {outcome.remaining.join("; ")}
          </Box>
        )}
      </>
    );
  };

  return (
    <Dialog open={open} onClose={close} aria-labelledby={titleId} fullWidth maxWidth="sm">
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        {phase === "confirm" && (
          <DialogContentText mb={2}>
            {mode === "recursive"
              ? `Each user is removed from ${fromLabel} and from every group inside it, at any depth, that you administer. Groups you do not administer keep them, so they may still have access.`
              : `Each user's direct membership of ${fromLabel} is removed. Access through other groups is not changed.`}
          </DialogContentText>
        )}
        {phase === "confirm" && note && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {note}
          </Alert>
        )}
        {phase !== "confirm" && (
          <Box mb={2}>
            <LinearProgress
              variant="determinate"
              value={targets.length ? (results.length / targets.length) * 100 : 100}
              color={failed ? "warning" : "primary"}
            />
          </Box>
        )}
        {phase === "done" && (
          <Alert severity={failed ? "error" : stillIn ? "warning" : "success"} sx={{ mb: 2 }}>
            Removed {plural(removed, "user")}
            {failed > 0 && `; ${failed} failed`}
            {stillIn > 0 && `; ${plural(stillIn, "user")} still have access through groups you do not administer`}
          </Alert>
        )}
        <List dense disablePadding sx={{ maxHeight: 360, overflow: "auto" }}>
          {targets.map((target) => (
            <ListItem key={target.userId} disableGutters>
              <ListItemText
                primary={target.label}
                secondary={describe(target)}
                slotProps={{ secondary: { component: "div" } }}
              />
            </ListItem>
          ))}
        </List>
      </DialogContent>
      <DialogActions>
        {phase === "confirm" ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="contained" color="error" onClick={run} disabled={targets.length === 0}>
              {mode === "recursive" ? "Remove recursively" : "Remove"}
            </Button>
          </>
        ) : (
          <Button onClick={close} disabled={phase === "running"} loading={phase === "running"}>
            Close
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default RemoveMembersDialog;
