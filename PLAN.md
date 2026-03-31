# Agent Productivity Dashboard - Implementation Plan

## Problem
Ryan runs a solo business through agents with 295+ active sessions. He cannot easily see which agents are productive vs wasting cycles. This is core question #5: "Which agents are doing useful work vs wasting cycles?"

## Solution
Add a 4th lane "Active Agents" to the Mission Control homepage showing agent session health.

## Data Source
- `openclaw sessions list` provides session data with agent labels
- Group sessions by agentId from session metadata
- Session properties: agentId, label, activeMinutes, messageCount, toolCalls

## Files to Modify

### 1. src/types/index.ts
Add AgentProductivityItem type:
```typescript
export interface AgentProductivityItem {
  agentId: string
  agentLabel: string
  sessionCount: number
  totalMinutes: number
  status: 'active' | 'idle' | 'blocked'
  lastActivity: string
}
```

### 2. src/lib/homepage.ts
Add `buildAgentProductivityModel()` function that:
- Fetches sessions via CLI/API
- Groups by agentId
- Calculates productivity status based on recent activity
- Returns up to MAX_ITEMS_PER_LANE agents sorted by session count

Update HomepageModel to include:
```typescript
export interface HomepageModel {
  needsAttention: HomepageItem[]
  waitingOnRyan: HomepageItem[]
  recentlyShipped: HomepageItem[]
  activeAgents: AgentProductivityItem[]  // NEW
}
```

### 3. src/App.tsx
- Update buildHomepageModel call to include agent data
- Pass activeAgents to Homepage component

### 4. src/components/homepage.tsx
- Add "Active Agents" lane alongside existing lanes
- Display agent cards with status indicators:
  - Green dot: active (sessions in last 5 min)
  - Yellow dot: idle (sessions 5-30 min ago)
  - Red dot: blocked (no recent activity)
- Show session count and total runtime

## UI Design
- Compact lane similar to existing lanes
- Agent name, session count badge
- Status dot (color-coded)
- Total runtime

## Edge Cases
- No active sessions: show "No active agents" message
- Single agent: still show as lane
- Many agents: cap at MAX_ITEMS_PER_LANE (6)

## QA Plan
1. Verify lane appears on homepage
2. Check status indicators update correctly
3. Test with 0, 1, and multiple agents
4. Verify responsive layout

## Scope Boundaries (intentionally left out)
- Detailed per-session breakdown (use sessions page)
- Token usage metrics (not available in current API)
- Historical productivity trends (future feature)