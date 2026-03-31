import { AgentProductivityItem, isRecord } from '../types';

const MAX_ITEMS_PER_LANE = 6;
const ACTIVE_THRESHOLD_MS = 5 * 60 * 1000;
const IDLE_THRESHOLD_MS = 30 * 60 * 1000;

type SessionData = {
  agentId?: string;
  label?: string;
  activeMinutes?: number;
  messageCount?: number;
  lastActivityAt?: string | number;
};

function determineStatus(lastActivityMs: number, nowMs: number): 'active' | 'idle' | 'blocked' {
  const elapsed = nowMs - lastActivityMs;
  if (elapsed < ACTIVE_THRESHOLD_MS) return 'active';
  if (elapsed < IDLE_THRESHOLD_MS) return 'idle';
  return 'blocked';
}

function parseLastActivity(raw: string | number | undefined): number {
  if (!raw) return 0;
  if (typeof raw === 'number') return raw > 1_000_000_000_000 ? raw : raw * 1000;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function buildAgentProductivityModel(sessions: unknown[]): AgentProductivityItem[] {
  const nowMs = Date.now();
  const byAgent = new Map<string, { label: string; sessions: SessionData[] }>();

  for (const raw of sessions) {
    if (!isRecord(raw)) continue;
    const session = raw as unknown as SessionData;
    const agentId = session.agentId || 'unknown';
    const label = session.label || agentId;

    const existing = byAgent.get(agentId);
    if (existing) {
      existing.sessions.push(session);
    } else {
      byAgent.set(agentId, { label, sessions: [session] });
    }
  }

  const items: AgentProductivityItem[] = [];

  for (const [agentId, { label, sessions: agentSessions }] of byAgent) {
    let totalMinutes = 0;
    let latestActivityMs = 0;

    for (const s of agentSessions) {
      totalMinutes += s.activeMinutes || 0;
      const actMs = parseLastActivity(s.lastActivityAt);
      if (actMs > latestActivityMs) latestActivityMs = actMs;
    }

    items.push({
      agentId,
      agentLabel: label,
      sessionCount: agentSessions.length,
      totalMinutes: Math.round(totalMinutes),
      status: latestActivityMs ? determineStatus(latestActivityMs, nowMs) : 'blocked',
      lastActivity: latestActivityMs ? new Date(latestActivityMs).toLocaleString() : '--',
    });
  }

  items.sort((a, b) => b.sessionCount - a.sessionCount);
  return items.slice(0, MAX_ITEMS_PER_LANE);
}
