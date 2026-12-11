"use client";

// The fetching half of the job viewer.
//
// DaysView is the page as it was when its two payloads were baked to disk at
// build time: given the data, it paints. This wrapper is everything that became
// true once the same numbers started arriving per-user over the network -- a
// wait that can genuinely last minutes on a cold window, an error vocabulary
// with seven distinct meanings, a queue figure that can arrive under-counted,
// and a user who may simply have no jobs.
//
// It takes `owner` so one component serves both routes: /users/me/jobs passes
// nothing and gets the caller's own jobs, /users/jobs/calendar passes a netid an
// admin picked or arrived with. The API enforces that distinction regardless;
// the parameter only decides what is asked for.

import { apiFetch } from "@/src/components/AuthProvider";
import { Alert, AlertTitle, Box, Button, LinearProgress, Skeleton, Stack, Typography } from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";

import DaysView from "./DaysView";
import {
  addDays,
  defaultRange,
  mergeDaySummaries,
  mergeSeries,
  monthRange,
  todayKey,
  unionRange,
  weekChunks,
  type DayRange,
} from "./_components/chunks";
import { parseDayKey, type DayData } from "./_components/dayCards";
import type { CalendarVersion } from "./_components/VersionSwitch";
import type { StackedBarData } from "./types";

export type { DayRange } from "./_components/chunks";

/** The API's marker for an account with access to no submit node at all. */
const NO_SUBMIT_NODE = "no submit node on record";

export interface JobsViewProps {
  /**
   * Netid whose jobs to report. Omit (or null) for the caller's own; only an
   * admin may name anyone else, and the API answers 403 if a non-admin tries.
   */
  owner?: string | null;
  /**
   * Window to report on. Omit (or null) for the API's own default, which is the
   * days leading up to today -- right for "my jobs", wrong for a user opened
   * from a range in the past, where it would answer a different question than
   * the one that was asked.
   */
  range?: DayRange | null;
  /**
   * Which calendar to draw once the data lands. Both versions consume the same
   * two payloads; only the page beneath differs. Defaults to v1.
   */
  variant?: CalendarVersion;
}

/** An error carrying the status that produced it, so the page can explain it. */
class JobsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "JobsApiError";
    this.status = status;
  }
}

function withParams(
  endpoint: string,
  owner: string | null,
  range: DayRange | null,
  byCluster = true,
): string {
  const params = new URLSearchParams();
  if (owner) params.set("owner", owner);
  if (range) {
    params.set("start", range.start);
    params.set("end", range.end);
  }
  // Only said when off, so a per-cluster request is the same URL it always was.
  if (!byCluster) params.set("by_cluster", "false");
  const query = params.toString();
  return query ? `${endpoint}?${query}` : endpoint;
}

async function getJson<T>(
  endpoint: string,
  owner: string | null,
  range: DayRange | null,
  byCluster = true,
): Promise<T> {
  const response = await apiFetch(withParams(endpoint, owner, range, byCluster));
  if (!response.ok) {
    // The API's `detail` strings are written to be read by a person; prefer them
    // to statusText, which says nothing useful about why the request failed.
    const body = await response.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : null;
    throw new JobsApiError(detail ?? response.statusText, response.status);
  }
  return response.json() as Promise<T>;
}

/**
 * Weeks already fetched this session, keyed by endpoint, owner and window.
 *
 * A week that has ended is settled history: once read it is the same answer
 * for as long as the page is open, so paging back to a month re-reads nothing.
 * The week containing today is not held here -- it changes as the day goes on
 * -- and comes back through the API's own short cache instead. A failed fetch
 * is dropped so a retry asks again.
 */
const settledWeeks = new Map<string, Promise<unknown>>();

function fetchWeek<T>(
  endpoint: string,
  owner: string | null,
  week: DayRange,
  today: string,
  byCluster: boolean,
): Promise<T> {
  const settled = week.end <= today;
  const key = `${endpoint}|${owner ?? ""}|${week.start}|${week.end}|${byCluster}`;
  const held = settled ? (settledWeeks.get(key) as Promise<T> | undefined) : undefined;
  if (held) return held;
  const pending = getJson<T>(endpoint, owner, week, byCluster);
  if (settled) {
    settledWeeks.set(key, pending);
    pending.catch(() => settledWeeks.delete(key));
  }
  return pending;
}

/** Every week of the range, fetched together and stitched into one payload. */
async function fetchRange<T>(
  endpoint: string,
  owner: string | null,
  weeks: DayRange[],
  today: string,
  byCluster: boolean,
  merge: (parts: T[]) => T,
): Promise<T | null> {
  if (weeks.length === 0) return null;
  const parts = await Promise.all(
    weeks.map((week) => fetchWeek<T>(endpoint, owner, week, today, byCluster)),
  );
  return merge(parts);
}

/** What /jobs/cluster-count answers. */
export interface ClusterCount {
  clusters: number;
  /** Above this many, the payloads are asked for without per-cluster detail. */
  limit: number;
}

/** A range cut off at the end of today, or null when it lies wholly ahead. */
function clipRange(range: DayRange, today: string): DayRange | null {
  const limit = addDays(today, 1);
  const end = range.end < limit ? range.end : limit;
  return range.start < end ? { start: range.start, end } : null;
}

/** The first of the month holding `day`. */
function monthOf(day: string): Date {
  const date = parseDayKey(day);
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * What is loaded, and how it was asked for. The two go together: weeks asked
 * for with and without per-cluster detail have different shapes and cannot be
 * merged, so a change of mode replaces the range rather than widening it.
 */
interface Loaded {
  range: DayRange;
  byCluster: boolean;
}

/**
 * What each failure means to the reader, and whether trying again could help.
 *
 * Retrying is offered only where it is honest: an unreachable Adstash may well
 * answer a second later, but no number of retries will give an account a netid.
 */
function explain(error: unknown): { title: string; note?: string; body: string; retryable: boolean } {
  const status = error instanceof JobsApiError ? error.status : 0;
  const detail = error instanceof Error ? error.message : String(error);

  switch (status) {
    case 401:
      return {
        title: "Your session has expired",
        body: "Sign in again to see your jobs.",
        retryable: false,
      };
    case 403:
      return {
        title: "Not allowed",
        body: "Only an admin may look at another user's jobs. If you reached this page from the menu, that is a bug worth reporting.",
        retryable: false,
      };
    case 404:
      return {
        title: "No user with that netid",
        body: detail,
        retryable: false,
      };
    case 409:
      return {
        title: "This account has no netid on record",
        body:
          "HTCondor records the submitter of a job as their netid, so without one there is " +
          "no way to tell which jobs belong to this account. Retrying will not help; the " +
          "netid has to be added to the account first.",
        retryable: false,
      };
    case 422:
      return {
        title: "That window will not fit",
        body: detail,
        // Reachable without anything being broken: the user table summarises
        // ranges far longer than this view can draw, so clicking through from a
        // long one lands here legitimately.
        note: "Narrow the range on the user table and open the calendar again.",
        retryable: false,
      };
    case 502:
      return {
        title: "The job history service did not answer",
        body: detail,
        note: "This is usually temporary.",
        retryable: true,
      };
    case 507:
      return {
        title: "Too many clusters in this window",
        body: detail,
        note: "A shorter window would fit.",
        retryable: false,
      };
    default:
      return {
        title: "Could not load jobs",
        body: detail,
        retryable: true,
      };
  }
}

function JobsError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { title, body, note, retryable } = explain(error);
  return (
    <Alert
      severity="error"
      action={
        retryable ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      <AlertTitle>{title}</AlertTitle>
      {body}
      {note && (
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          {note}
        </Typography>
      )}
    </Alert>
  );
}

/**
 * A skeleton shaped like the page rather than a spinner.
 *
 * The first request for a given user and window costs seconds of Adstash time
 * and up to minutes of schedd time (the API caches the answer for 60s, so the
 * second load is fast). A bare spinner for that long reads as broken, so this
 * says what is being waited on and lays out the two blocks that will replace it.
 */
function JobsSkeleton() {
  return (
    <Box sx={{ py: { xs: 3, md: 4 } }}>
      {/* Same shape as DaysView: a full-width heading over a constrained body. */}
      <Stack spacing={0.5} sx={{ mb: 3, px: { xs: 2, md: 4 } }}>
        <Skeleton variant="text" width="40%" height={48} />
      </Stack>
      <Box sx={{ px: { xs: 2, md: 4 }, maxWidth: 1100, mx: "auto" }}>
        <Stack spacing={3}>
          <Skeleton variant="rectangular" height={520} sx={{ borderRadius: 1 }} />
          <Skeleton variant="text" width="90%" />
          <Skeleton variant="text" width="75%" />
        </Stack>
        <Typography
          variant="caption"
          component="p"
          sx={{ color: "text.secondary", mt: 2, textAlign: "center" }}
        >
          Reading the job history and querying the submit nodes. The first look at a window
          can take a minute; reloading soon afterwards is fast.
        </Typography>
      </Box>
    </Box>
  );
}

/**
 * A partial answer is a 200, not an error: if a submit node did not respond the
 * rest of the payload still arrives, with the jobs that node is holding missing
 * from it. The visibly wrong parts are the queue markers and openingActive, and
 * the page's whole claim is that it accounts for every job -- so this is said out
 * loud rather than swallowed, though it can be dismissed once read.
 *
 * Rendered below the calendar rather than above it. The node that did not answer
 * is usually one the pool does not really own -- a departmental or grid
 * submitter that this application knows about but cannot reach -- so it is a
 * footnote about completeness, not a reason to push the answer down the page.
 */
function DegradedQueueAlert({ errors }: { errors: string[] }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || errors.length === 0) return null;

  return (
    <Alert severity="warning" onClose={() => setDismissed(true)} sx={{ mt: 3 }}>
      <AlertTitle>
        {errors.length === 1 ? "A submit node did not answer" : `${errors.length} submit nodes did not answer`}
      </AlertTitle>
      Jobs still in the queue are under-counted above — the queue markers and the opening
      figures are the affected parts; finished jobs come from the history index and are
      unaffected.
      <Box component="ul" sx={{ mt: 1, mb: 0, pl: 3 }}>
        {errors.map((message) => (
          <Box component="li" key={message}>
            <Typography variant="caption">{message}</Typography>
          </Box>
        ))}
      </Box>
    </Alert>
  );
}

/**
 * Distinct from the degraded warning above: nothing failed here. The account has
 * access to no submit node, so the live queue was never queried at all. Finished
 * jobs still come from the history index and the page below is real -- what is
 * missing is anything that has not finished yet.
 */
function NoSubmitNodeAlert({ owner }: { owner: string | null }) {
  return (
    <Alert severity="info" sx={{ mb: 2 }}>
      <AlertTitle>No submit node on record</AlertTitle>
      {owner ? `${owner} has` : "This account has"} access to no submit node, so the live queue
      was not queried. Finished jobs are shown in full from the job history; anything still
      queued or running is missing.
    </Alert>
  );
}

function NoJobs({ owner }: { owner: string | null }) {
  return (
    <Alert severity="info">
      <AlertTitle>No jobs in this window</AlertTitle>
      {owner
        ? `${owner} has submitted nothing to HTCondor in the window this page covers.`
        : "You have not submitted anything to HTCondor in the window this page covers."}{" "}
      Jobs appear here once they reach a submit node.
    </Alert>
  );
}

/**
 * The window is fetched a week at a time -- Sunday to Saturday -- and stitched
 * back together (see chunks.ts). Two endpoints rather than one: they are
 * independent aggregations on the API side, and keeping them separate means
 * neither waits on the other. Both are needed before the page can paint, so the
 * skeleton stands until both land.
 *
 * The window grows as the reader pages the calendar. Paging to a month outside
 * what is loaded widens the range to cover it, which fetches only the weeks not
 * already in hand; the page stays up meanwhile, with a progress bar over it.
 *
 * No refresh interval, deliberately. The API caches for 60s and the cold path
 * costs minutes of submit-node time, so this refetches on demand (a retry, a
 * remount, a change of owner, a new month) and never on a timer.
 */
export default function JobsView({ owner = null, range = null, variant = "v1" }: JobsViewProps) {
  const today = todayKey();
  const requested = useMemo(
    () => range ?? defaultRange(today),
    // Keyed on the dates, not the object: the parent may hand over a fresh
    // object each render for the same window.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range?.start, range?.end, today],
  );

  // The month the calendar opens on: the month of the window's last day, as
  // DaysView does.
  const openingMonth = useMemo(() => {
    const last = addDays(requested.end, -1);
    return monthOf(last < today ? last : today);
  }, [requested, today]);
  // The month the reader has paged to, or null until they page. Before then
  // what loads is the requested window, which reaches back into the previous
  // month, so that is what has to be counted -- counting only the opening
  // month let a light December send a heavy November per cluster.
  const [month, setMonth] = useState<Date | null>(null);

  // What is loaded so far, and whether per cluster. Null until the count has
  // said which. Reset whenever the question changes -- a different owner or a
  // different window is a different page, not an extension of this one.
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    setMonth(null);
    setLoaded(null);
  }, [owner, requested]);

  // How many clusters the range about to load holds, which decides whether its
  // weeks are asked for per cluster: the requested window first, then each
  // month the reader pages to. Past the API's limit, everything per cluster --
  // the rows htcondordb sends, the payloads, the merge here -- grows until the
  // page crawls, so the jobs are summed instead and the cluster and batch
  // pickers go away.
  const monthWindow = useMemo(
    () => (month ? monthRange(month, today) : clipRange(requested, today)),
    [month, requested, today],
  );
  const count = useSWR<ClusterCount, unknown>(
    monthWindow ? ["/jobs/cluster-count", owner, monthWindow.start, monthWindow.end] : null,
    () => getJson<ClusterCount>("/jobs/cluster-count", owner, monthWindow),
  );
  // A failed count falls back to summing: it costs the reader the pickers,
  // where guessing the other way could cost them the page.
  const byCluster =
    count.data !== undefined
      ? count.data.clusters <= count.data.limit
      : count.error !== undefined
        ? false
        : undefined;

  // Settle what to load once the count is in. Keyed on the answer itself, not
  // just the mode, so a new owner whose mode matches the last one's still loads.
  useEffect(() => {
    if (byCluster === undefined) return;
    setLoaded((current) => {
      // The first load is the window that was asked for.
      if (!current) return { range: requested, byCluster };
      // A new mode starts over on the month on screen: the weeks already
      // loaded cannot be merged with weeks of the other shape.
      if (current.byCluster !== byCluster) {
        return { range: monthWindow ?? current.range, byCluster };
      }
      // Same mode: widen to cover the month, if it is not covered already.
      const next = unionRange(current.range, monthWindow);
      return next && (next.start !== current.range.start || next.end !== current.range.end)
        ? { range: next, byCluster }
        : current;
    });
    // The question too: a new window in the same month gets the same count
    // back, and must still replace what the reset above cleared. This runs
    // after the reset in the same commit, so it sees the cleared state.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- monthWindow follows from the count's key
  }, [count.data, count.error, byCluster, owner, requested]);

  const weeks = useMemo(() => (loaded ? weekChunks(loaded.range, today) : []), [loaded, today]);
  const detail = loaded?.byCluster ?? true;

  // The weeks are the key, not just the request: a widened range asks a
  // different question and gets a new merge. keepPreviousData holds the page up
  // while the extra weeks arrive. No key until the count has decided the mode.
  const key = loaded
    ? [owner, detail, ...weeks.map((week) => `${week.start}/${week.end}`)]
    : null;
  const series = useSWR<StackedBarData | null, unknown>(
    key && ["/jobs/series", ...key],
    () => fetchRange<StackedBarData>("/jobs/series", owner, weeks, today, detail, mergeSeries),
    { keepPreviousData: true },
  );
  const dayData = useSWR<DayData | null, unknown>(
    key && ["/jobs/day-summary", ...key],
    () => fetchRange<DayData>("/jobs/day-summary", owner, weeks, today, detail, mergeDaySummaries),
    { keepPreviousData: true },
  );

  // A per-cluster load the API refused for having too many clusters -- a range
  // the count did not cover, or one that crossed the limit since -- is asked
  // for again summed. The API refuses before doing the expensive work, so this
  // costs a round trip, not the server.
  const refused = [series.error, dayData.error].some(
    (failure) => failure instanceof JobsApiError && failure.status === 507,
  );
  useEffect(() => {
    if (!refused) return;
    setLoaded((current) => (current && current.byCluster ? { ...current, byCluster: false } : current));
  }, [refused]);

  // Called by the calendar when the reader pages to a month. The month's
  // cluster count comes back, and the effect above widens or replaces what is
  // loaded to suit it. Landing back on the opening month before paging
  // anywhere (a deep link does) changes nothing: the window already covers it.
  const showMonth = useCallback(
    (monthStart: Date) => {
      const same = (a: Date) =>
        a.getFullYear() === monthStart.getFullYear() && a.getMonth() === monthStart.getMonth();
      setMonth((current) => (current ? (same(current) ? current : monthStart) : same(openingMonth) ? null : monthStart));
    },
    [openingMonth],
  );

  const retry = () => {
    void count.mutate();
    void series.mutate();
    void dayData.mutate();
  };

  // A refusal is not shown: it is already being asked for again, summed.
  const error = refused ? undefined : (series.error ?? dayData.error);
  const haveData = !!series.data && !!dayData.data;

  // Nothing to stand behind yet: an error is the whole page.
  if (error && !haveData) return <JobsError error={error} onRetry={retry} />;

  if (series.data === undefined || dayData.data === undefined) return <JobsSkeleton />;

  // A range entirely in the future has no weeks to ask for.
  if (series.data === null || dayData.data === null) return <NoJobs owner={owner} />;

  const condorQ = series.data.sources.condorQ;
  const queueErrors = condorQ.errors ?? [];
  const noSubmitNode = condorQ.schedd === NO_SUBMIT_NODE;
  const extending = series.isValidating || dayData.isValidating || count.isValidating;

  // A user with no jobs in the window gets a perfectly valid, entirely empty
  // payload. DaysView would render a blank calendar and a summary of nothing,
  // which reads as a broken page rather than as an answer.
  const empty = series.data.series.length === 0 && dayData.data.cohorts.length === 0;

  return (
    <Box>
      {/* Widening the window in progress: the page stays, this says why the
          calendar has blank months for a moment. */}
      { extending && <Box sx={{ height: 4, mb: 1 }}><LinearProgress /></Box> }
      {/* A failure while widening leaves the loaded weeks on screen and says so
          above them, rather than replacing a working page with an error. */}
      {error ? <JobsError error={error} onRetry={retry} /> : null}
      {/*
        An account with no submit node at all stays at the top: nothing failed,
        but the live queue was never asked, so a whole class of job is missing
        from everything below and the reader needs that before they read it.
        A node that failed to answer is a footnote and sits at the bottom.
      */}
      {
        // TODO: Remove when not in development
        // noSubmitNode && <NoSubmitNodeAlert owner={owner} />
      }
      {empty ? (
        <NoJobs owner={owner} />
      ) : (
        <DaysView
          data={series.data}
          dayData={dayData.data}
          variant={variant}
          onVisibleMonthChange={showMonth}
          clusterCount={count.data && count.data.clusters > count.data.limit ? count.data : null}
        />
      )}
      {!noSubmitNode && <DegradedQueueAlert errors={queueErrors} />}
    </Box>
  );
}
