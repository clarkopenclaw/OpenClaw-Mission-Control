import { useState } from 'react';
import type { TriageItem } from './triage-utils';

type Props = {
  item: TriageItem;
  onDismiss: (key: string) => void;
};

const SEVERITY_COLORS: Record<string, { color: string; bg: string }> = {
  new: { color: 'var(--accent)', bg: 'var(--accent-dim)' },
  recurring: { color: '#fb923c', bg: 'rgba(251, 146, 60, 0.12)' },
  persistent: { color: 'var(--err)', bg: 'var(--err-dim)' },
};

export default function TriageCard({ item, onDismiss }: Props) {
  const [expanded, setExpanded] = useState(false);
  const style = SEVERITY_COLORS[item.severity];

  return (
    <div className="triage-card">
      <div className="triage-card-header">
        <span className="triage-card-name">{item.job.name || item.job.id || '--'}</span>
        <span
          className="triage-severity-badge"
          style={{ color: style.color, background: style.bg }}
        >
          {item.severity}
          {item.consecutiveErrors > 1 && ` ×${item.consecutiveErrors}`}
        </span>
      </div>

      <div className="triage-card-meta">
        <span className="triage-meta-item mono small">
          Last success: {item.timeSinceSuccess}
        </span>
        {item.isCurrentlyRunning && (
          <span className="triage-meta-item triage-running mono small">
            Currently running — may resolve
          </span>
        )}
      </div>

      <div className="triage-card-error">
        <span className="triage-error-text mono small">
          {expanded ? item.errorText : item.errorSummary}
        </span>
        {item.isErrorTruncated && (
          <button
            type="button"
            className="triage-expand-btn small"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        )}
      </div>

      <div className="triage-card-suggestion">
        <span className="triage-suggestion-label">Next step:</span>
        <span className="triage-suggestion-text">{item.nextStep}</span>
      </div>

      <div className="triage-card-actions">
        <button
          type="button"
          className="triage-dismiss-btn small"
          onClick={() => onDismiss(item.dismissKey)}
          title="Dismiss until error changes"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
