import { describe, it, expect } from 'vitest';
import { getElapsedMs, isOverrun, getRunningJobs, formatElapsed } from '../runningJobs';
import type { CronJob } from '../../types';

describe('getElapsedMs', () => {
  it('returns positive difference', () => {
    expect(getElapsedMs(1000, 5000)).toBe(4000);
  });

  it('clamps negative elapsed to zero', () => {
    expect(getElapsedMs(5000, 1000)).toBe(0);
  });
});

describe('isOverrun', () => {
  it('returns false when no lastDurationMs', () => {
    expect(isOverrun(10000, undefined)).toBe(false);
    expect(isOverrun(10000, null)).toBe(false);
    expect(isOverrun(10000, 0)).toBe(false);
  });

  it('returns false when within threshold', () => {
    expect(isOverrun(14000, 10000)).toBe(false); // 1.4x < 1.5x
  });

  it('returns true when over threshold', () => {
    expect(isOverrun(16000, 10000)).toBe(true); // 1.6x > 1.5x
  });

  it('returns false at exactly 1.5x', () => {
    expect(isOverrun(15000, 10000)).toBe(false); // exactly 1.5x, not >
  });
});

describe('getRunningJobs', () => {
  const now = 100_000;

  const runningJob: CronJob = {
    id: 'j1',
    name: 'running-job',
    agentId: 'a1',
    enabled: true,
    state: { runningAtMs: 90_000, lastDurationMs: 5_000 },
  };

  const stoppedJob: CronJob = {
    id: 'j2',
    name: 'stopped-job',
    enabled: true,
    state: { runningAtMs: 0 },
  };

  const noStateJob: CronJob = {
    id: 'j3',
    name: 'no-state',
    enabled: true,
  };

  const disabledRunningJob: CronJob = {
    id: 'j4',
    name: 'disabled-but-running',
    enabled: false,
    state: { runningAtMs: 95_000 },
  };

  it('returns only jobs with positive runningAtMs', () => {
    const result = getRunningJobs([runningJob, stoppedJob, noStateJob], now);
    expect(result).toHaveLength(1);
    expect(result[0].job.id).toBe('j1');
    expect(result[0].elapsedMs).toBe(10_000);
    expect(result[0].expectedMs).toBe(5_000);
    expect(result[0].overrun).toBe(true); // 10000 > 5000 * 1.5
  });

  it('includes disabled-but-still-running jobs', () => {
    const result = getRunningJobs([disabledRunningJob], now);
    expect(result).toHaveLength(1);
    expect(result[0].expectedMs).toBeNull();
    expect(result[0].overrun).toBe(false);
  });

  it('returns empty for no running jobs', () => {
    expect(getRunningJobs([stoppedJob, noStateJob], now)).toHaveLength(0);
  });
});

describe('formatElapsed', () => {
  it('formats seconds', () => {
    expect(formatElapsed(45_000)).toBe('45s');
  });

  it('formats minutes and seconds', () => {
    expect(formatElapsed(150_000)).toBe('2m 30s');
  });

  it('formats hours and minutes', () => {
    expect(formatElapsed(3_900_000)).toBe('1h 5m');
  });

  it('formats zero', () => {
    expect(formatElapsed(0)).toBe('0s');
  });
});
