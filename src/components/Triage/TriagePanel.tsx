import { useMemo, useState, useCallback } from 'react';
import type { CronJob } from '../../types';
import { buildTriageItems, isDismissed, setDismissed } from './triage-utils';
import TriageCard from './TriageCard';

type Props = {
  jobs: CronJob[];
};

export default function TriagePanel({ jobs }: Props) {
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(() => new Set());

  const allItems = useMemo(() => buildTriageItems(jobs, Date.now()), [jobs]);

  const visibleItems = useMemo(
    () => allItems.filter((item) => !isDismissed(item.dismissKey) && !dismissedKeys.has(item.dismissKey)),
    [allItems, dismissedKeys],
  );

  const handleDismiss = useCallback((key: string) => {
    setDismissed(key, true);
    setDismissedKeys((prev) => new Set(prev).add(key));
  }, []);

  const dismissedCount = allItems.length - visibleItems.length;

  return (
    <div className="triage-panel">
      <div className="triage-header">
        <h2 className="triage-title">Exception Triage</h2>
        <div className="triage-header-meta">
          {visibleItems.length > 0 && (
            <span className="triage-count-badge" style={{ color: 'var(--err)', background: 'var(--err-dim)' }}>
              {visibleItems.length} need{visibleItems.length === 1 ? 's' : ''} attention
            </span>
          )}
          {dismissedCount > 0 && (
            <span className="triage-count-badge" style={{ color: 'var(--text-dim)', background: 'var(--idle-dim)' }}>
              {dismissedCount} dismissed
            </span>
          )}
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="triage-empty">
          <div className="triage-empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div className="triage-empty-text">All clear — no jobs need attention</div>
        </div>
      ) : (
        <div className="triage-list">
          {visibleItems.map((item) => (
            <TriageCard
              key={item.dismissKey}
              item={item}
              onDismiss={handleDismiss}
            />
          ))}
        </div>
      )}
    </div>
  );
}
