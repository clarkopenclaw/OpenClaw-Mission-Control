import { describe, it, expect } from 'vitest';
import {
  classifySeverity,
  suggestNextStep,
  truncateError,
  timeSinceSuccess,
  buildTriageItems,
  severityRank,
} from './triage-utils';
import type { CronJob } from '../../types';

// ── classifySeverity ──

describe('classifySeverity', () => {
  it('returns null for 0 consecutive errors', () => {
    expect(classifySeverity(0)).toBeNull();
  });
  it('returns null for negative values', () => {
    expect(classifySeverity(-1)).toBeNull();
  });
  it('returns "new" for 1 consecutive error', () => {
    expect(classifySeverity(1)).toBe('new');
  });
  it('returns "recurring" for 2 consecutive errors', () => {
    expect(classifySeverity(2)).toBe('recurring');
  });
  it('returns "recurring" for 3 consecutive errors', () => {
    expect(classifySeverity(3)).toBe('recurring');
  });
  it('returns "persistent" for 4 consecutive errors', () => {
    expect(classifySeverity(4)).toBe('persistent');
  });
  it('returns "persistent" for 10 consecutive errors', () => {
    expect(classifySeverity(10)).toBe('persistent');
  });
});

// ── suggestNextStep ──

describe('suggestNextStep', () => {
  it('suggests transient for timeout errors', () => {
    expect(suggestNextStep('Request timeout after 30s', 1)).toContain('transient');
  });
  it('suggests transient for ETIMEDOUT', () => {
    expect(suggestNextStep('connect ETIMEDOUT 1.2.3.4:443', 2)).toContain('transient');
  });
  it('suggests credentials for 401 errors', () => {
    expect(suggestNextStep('HTTP 401 Unauthorized', 1)).toContain('credentials');
  });
  it('suggests credentials for 403 errors', () => {
    expect(suggestNextStep('HTTP 403 Forbidden', 1)).toContain('credentials');
  });
  it('suggests credentials for auth errors', () => {
    expect(suggestNextStep('Authentication failed', 1)).toContain('credentials');
  });
  it('suggests resource moved for 404 errors', () => {
    expect(suggestNextStep('HTTP 404 Not Found', 1)).toContain('moved');
  });
  it('suggests resource moved for "not found" text', () => {
    expect(suggestNextStep('Resource not found', 1)).toContain('moved');
  });
  it('suggests rate limiting for 429 errors', () => {
    expect(suggestNextStep('HTTP 429 Too Many Requests', 1)).toContain('Rate limited');
  });
  it('suggests rate limiting for "rate limit" text', () => {
    expect(suggestNextStep('rate limit exceeded', 2)).toContain('Rate limited');
  });
  it('suggests manual investigation for persistent with no pattern match', () => {
    expect(suggestNextStep('Unknown error occurred', 5)).toContain('manual investigation');
  });
  it('suggests monitoring for first failure with no pattern match', () => {
    expect(suggestNextStep('Unknown error occurred', 1)).toContain('transient');
  });
  it('returns default fallback for mid-range with no pattern', () => {
    expect(suggestNextStep('Unknown error occurred', 2)).toContain('Review error details');
  });
  it('handles undefined error text', () => {
    expect(suggestNextStep(undefined, 1)).toContain('transient');
  });
  it('handles empty error text for persistent', () => {
    expect(suggestNextStep('', 5)).toContain('manual investigation');
  });
});

// ── truncateError ──

describe('truncateError', () => {
  it('returns "No error details captured" for undefined', () => {
    const result = truncateError(undefined);
    expect(result.summary).toBe('No error details captured');
    expect(result.isTruncated).toBe(false);
  });
  it('returns full text when under 120 chars', () => {
    const text = 'Short error';
    const result = truncateError(text);
    expect(result.summary).toBe(text);
    expect(result.isTruncated).toBe(false);
  });
  it('returns full text when exactly 120 chars', () => {
    const text = 'x'.repeat(120);
    const result = truncateError(text);
    expect(result.summary).toBe(text);
    expect(result.isTruncated).toBe(false);
  });
  it('truncates text over 120 chars', () => {
    const text = 'x'.repeat(200);
    const result = truncateError(text);
    expect(result.summary.length).toBe(121); // 120 + ellipsis
    expect(result.summary.endsWith('…')).toBe(true);
    expect(result.isTruncated).toBe(true);
  });
});

// ── timeSinceSuccess ──

describe('timeSinceSuccess', () => {
  it('returns "Never delivered" for undefined', () => {
    expect(timeSinceSuccess(undefined, Date.now())).toBe('Never delivered');
  });
  it('returns "Never delivered" for 0', () => {
    expect(timeSinceSuccess(0, Date.now())).toBe('Never delivered');
  });
  it('returns minutes for recent success', () => {
    const nowMs = Date.now();
    const result = timeSinceSuccess(nowMs - 5 * 60_000, nowMs);
    expect(result).toBe('5m ago');
  });
  it('returns hours for older success', () => {
    const nowMs = Date.now();
    const result = timeSinceSuccess(nowMs - 3 * 3600_000 - 15 * 60_000, nowMs);
    expect(result).toBe('3h 15m ago');
  });
  it('returns days for very old success', () => {
    const nowMs = Date.now();
    const result = timeSinceSuccess(nowMs - 2 * 86_400_000 - 5 * 3600_000, nowMs);
    expect(result).toBe('2d 5h ago');
  });
  it('returns "Just now" for future timestamp', () => {
    const nowMs = Date.now();
    expect(timeSinceSuccess(nowMs + 10_000, nowMs)).toBe('Just now');
  });
});

// ── severityRank ──

describe('severityRank', () => {
  it('persistent ranks lowest (first)', () => {
    expect(severityRank('persistent')).toBeLessThan(severityRank('recurring'));
  });
  it('recurring ranks before new', () => {
    expect(severityRank('recurring')).toBeLessThan(severityRank('new'));
  });
});

// ── buildTriageItems ──

describe('buildTriageItems', () => {
  const nowMs = Date.now();

  function makeJob(overrides: Partial<CronJob> & { state?: CronJob['state'] }): CronJob {
    return {
      id: 'test-job',
      name: 'Test Job',
      enabled: true,
      ...overrides,
    };
  }

  it('excludes healthy jobs (consecutiveErrors === 0)', () => {
    const jobs = [makeJob({ state: { consecutiveErrors: 0 } })];
    expect(buildTriageItems(jobs, nowMs)).toHaveLength(0);
  });

  it('excludes disabled jobs', () => {
    const jobs = [makeJob({ enabled: false, state: { consecutiveErrors: 3 } })];
    expect(buildTriageItems(jobs, nowMs)).toHaveLength(0);
  });

  it('excludes jobs with no state', () => {
    const jobs = [makeJob({})];
    expect(buildTriageItems(jobs, nowMs)).toHaveLength(0);
  });

  it('includes jobs with consecutiveErrors > 0', () => {
    const jobs = [makeJob({ state: { consecutiveErrors: 2, lastError: 'fail' } })];
    const items = buildTriageItems(jobs, nowMs);
    expect(items).toHaveLength(1);
    expect(items[0].severity).toBe('recurring');
  });

  it('sorts persistent before recurring before new', () => {
    const jobs = [
      makeJob({ id: 'a', name: 'New', state: { consecutiveErrors: 1 } }),
      makeJob({ id: 'b', name: 'Persistent', state: { consecutiveErrors: 5 } }),
      makeJob({ id: 'c', name: 'Recurring', state: { consecutiveErrors: 2 } }),
    ];
    const items = buildTriageItems(jobs, nowMs);
    expect(items.map((i) => i.severity)).toEqual(['persistent', 'recurring', 'new']);
  });

  it('within same severity, sorts by higher consecutiveErrors first', () => {
    const jobs = [
      makeJob({ id: 'a', name: 'Two', state: { consecutiveErrors: 2 } }),
      makeJob({ id: 'b', name: 'Three', state: { consecutiveErrors: 3 } }),
    ];
    const items = buildTriageItems(jobs, nowMs);
    expect(items[0].consecutiveErrors).toBe(3);
    expect(items[1].consecutiveErrors).toBe(2);
  });

  it('uses lastError for error text', () => {
    const jobs = [makeJob({ state: { consecutiveErrors: 1, lastError: 'Something broke' } })];
    const items = buildTriageItems(jobs, nowMs);
    expect(items[0].errorText).toBe('Something broke');
  });

  it('falls back to lastDeliveryError when lastError is absent', () => {
    const jobs = [makeJob({ state: { consecutiveErrors: 1, lastDeliveryError: 'Delivery fail' } })];
    const items = buildTriageItems(jobs, nowMs);
    expect(items[0].errorText).toBe('Delivery fail');
  });

  it('handles missing error text', () => {
    const jobs = [makeJob({ state: { consecutiveErrors: 1 } })];
    const items = buildTriageItems(jobs, nowMs);
    expect(items[0].errorSummary).toBe('No error details captured');
  });

  it('detects currently running jobs', () => {
    const jobs = [makeJob({ state: { consecutiveErrors: 1, runningAtMs: nowMs } })];
    const items = buildTriageItems(jobs, nowMs);
    expect(items[0].isCurrentlyRunning).toBe(true);
  });

  it('returns empty array when all jobs healthy', () => {
    const jobs = [
      makeJob({ id: 'a', state: { consecutiveErrors: 0 } }),
      makeJob({ id: 'b', state: { lastRunStatus: 'ok' } }),
    ];
    expect(buildTriageItems(jobs, nowMs)).toHaveLength(0);
  });
});
