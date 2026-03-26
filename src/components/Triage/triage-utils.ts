import type { CronJob } from '../../types';

// ── Severity ──

export type Severity = 'new' | 'recurring' | 'persistent';

export function classifySeverity(consecutiveErrors: number): Severity | null {
  if (consecutiveErrors <= 0) return null;
  if (consecutiveErrors === 1) return 'new';
  if (consecutiveErrors <= 3) return 'recurring';
  return 'persistent';
}

export function severityRank(severity: Severity): number {
  switch (severity) {
    case 'persistent': return 0;
    case 'recurring': return 1;
    case 'new': return 2;
  }
}

// ── Next-step suggestions ──

export function suggestNextStep(errorText: string | undefined, consecutiveErrors: number): string {
  const lower = (errorText ?? '').toLowerCase();

  if (lower.includes('timeout') || lower.includes('etimedout'))
    return 'Likely transient — will auto-retry. Watch next run.';
  if (lower.includes('401') || lower.includes('403') || lower.includes('auth'))
    return 'Check credentials or API key for this integration.';
  if (lower.includes('404') || lower.includes('not found'))
    return 'Target resource may have moved or been deleted.';
  if (lower.includes('rate limit') || lower.includes('429'))
    return 'Rate limited — consider spacing out runs.';
  if (consecutiveErrors >= 4)
    return 'Persistent failure — needs manual investigation.';
  if (consecutiveErrors === 1)
    return 'First failure — likely transient, monitor next run.';
  return 'Review error details and check integration health.';
}

// ── Error summary ──

const ERROR_TRUNCATE_LENGTH = 120;

export function truncateError(text: string | undefined): { summary: string; isTruncated: boolean } {
  if (!text) return { summary: 'No error details captured', isTruncated: false };
  if (text.length <= ERROR_TRUNCATE_LENGTH) return { summary: text, isTruncated: false };
  return { summary: text.slice(0, ERROR_TRUNCATE_LENGTH) + '…', isTruncated: true };
}

// ── Time since last success ──

export function timeSinceSuccess(lastDelivered: number | undefined, nowMs: number): string {
  if (!lastDelivered) return 'Never delivered';
  const diffMs = nowMs - lastDelivered;
  if (diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h ago`;
}

// ── Triage item ──

export type TriageItem = {
  job: CronJob;
  severity: Severity;
  consecutiveErrors: number;
  errorText: string | undefined;
  errorSummary: string;
  isErrorTruncated: boolean;
  nextStep: string;
  timeSinceSuccess: string;
  isCurrentlyRunning: boolean;
  dismissKey: string;
};

export function buildTriageItems(jobs: CronJob[], nowMs: number): TriageItem[] {
  const items: TriageItem[] = [];

  for (const job of jobs) {
    if (!job.enabled) continue;

    const consErrors = job.state?.consecutiveErrors ?? 0;
    const severity = classifySeverity(consErrors);
    if (!severity) continue;

    const errorText = job.state?.lastError || job.state?.lastDeliveryError || undefined;
    const { summary, isTruncated } = truncateError(errorText);

    items.push({
      job,
      severity,
      consecutiveErrors: consErrors,
      errorText,
      errorSummary: summary,
      isErrorTruncated: isTruncated,
      nextStep: suggestNextStep(errorText, consErrors),
      timeSinceSuccess: timeSinceSuccess(job.state?.lastDelivered, nowMs),
      isCurrentlyRunning: Boolean(job.state?.runningAtMs),
      dismissKey: `triage-dismiss:${job.id ?? job.name ?? ''}:${simpleHash(errorText ?? '')}`,
    });
  }

  items.sort((a, b) => {
    const rankDiff = severityRank(a.severity) - severityRank(b.severity);
    if (rankDiff !== 0) return rankDiff;
    return b.consecutiveErrors - a.consecutiveErrors;
  });

  return items;
}

// ── Dismiss helpers ──

function simpleHash(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  }
  return hash.toString(36);
}

export function isDismissed(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function setDismissed(key: string, dismissed: boolean): void {
  try {
    if (dismissed) {
      localStorage.setItem(key, '1');
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // localStorage unavailable
  }
}
