import type { CronJob } from '../types';

/** Threshold multiplier — a job is "overrun" when elapsed > lastDuration * this. */
export const OVERRUN_MULTIPLIER = 1.5;

export type RunningJob = {
  job: CronJob;
  elapsedMs: number;
  expectedMs: number | null;
  overrun: boolean;
};

/** Return elapsed milliseconds since runningAtMs, clamped to >= 0. */
export function getElapsedMs(runningAtMs: number, nowMs: number): number {
  return Math.max(0, nowMs - runningAtMs);
}

/** Is the job overrunning its expected duration? */
export function isOverrun(elapsedMs: number, lastDurationMs: number | undefined | null): boolean {
  if (!lastDurationMs || lastDurationMs <= 0) return false;
  return elapsedMs > lastDurationMs * OVERRUN_MULTIPLIER;
}

/** Extract currently-running jobs from a list. */
export function getRunningJobs(jobs: CronJob[], nowMs: number): RunningJob[] {
  const result: RunningJob[] = [];
  for (const job of jobs) {
    const runningAtMs = job.state?.runningAtMs;
    if (!runningAtMs || runningAtMs <= 0) continue;
    const elapsedMs = getElapsedMs(runningAtMs, nowMs);
    const lastDurationMs = job.state?.lastDurationMs;
    const expectedMs = lastDurationMs && lastDurationMs > 0 ? lastDurationMs : null;
    result.push({
      job,
      elapsedMs,
      expectedMs,
      overrun: isOverrun(elapsedMs, lastDurationMs),
    });
  }
  return result;
}

/** Format milliseconds as human-readable elapsed time (e.g. "2m 30s", "1h 5m"). */
export function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return `${mins}m ${secs}s`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins}m`;
}
