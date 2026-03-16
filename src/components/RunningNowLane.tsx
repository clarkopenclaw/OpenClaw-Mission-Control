import { useState, useEffect, useMemo } from 'react';
import type { CronJob } from '../types';
import { getRunningJobs, formatElapsed } from '../utils/runningJobs';

type Props = {
  jobs: CronJob[];
};

export default function RunningNowLane({ jobs }: Props) {
  const [nowMs, setNowMs] = useState(Date.now);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const running = useMemo(() => getRunningJobs(jobs, nowMs), [jobs, nowMs]);

  return (
    <section className="section">
      <div className="section-header">
        <span className="section-title">Running Now</span>
        <span className="section-count">{running.length} active</span>
      </div>
      <div className="running-now-list">
        {running.length === 0 ? (
          <div className="empty-state">No jobs running</div>
        ) : (
          running.map((r) => (
            <div
              key={r.job.id || r.job.name}
              className={`running-now-row${r.overrun ? ' running-now-overrun' : ''}`}
            >
              <span className="running-now-elapsed mono">
                {formatElapsed(r.elapsedMs)}
              </span>
              <span className="running-now-name">{r.job.name || '--'}</span>
              <span className="mono small">{r.job.agentId || '(default)'}</span>
              {r.expectedMs != null ? (
                <span className={`running-now-badge${r.overrun ? ' running-now-badge-overrun' : ''}`}>
                  {r.overrun ? 'overrun' : `~${formatElapsed(r.expectedMs)}`}
                </span>
              ) : null}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
