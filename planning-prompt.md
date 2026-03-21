# Skill Radar Panel - Implementation Planning

## Context
- Repo: /Users/clarkopenclaw/.openclaw/workspace-clark-workspace/_repos/OpenClaw-Mission-Control
- This is a worktree at: /Users/clarkopenclaw/.openclaw/workspace-clark-workspace/_repos/_worktrees/mission-control-skill-radar

## Problem to Solve
Ryan needs visibility into which OpenClaw skills are:
1. Available and working (eligible: true, disabled: false)
2. Installed but disabled (disabled: true)
3. Missing requirements (has "missing" fields with non-empty bins/env/config arrays)

This helps answer: "What capabilities exist vs what's not working?" and "What should be installed or fixed next?"

## Current Data Flow
1. refresh.sh runs OpenClaw CLI commands and saves JSON to public/data/
2. React App.tsx fetches JSON files and displays them
3. Homepage has 3 lanes: needs attention, waiting on Ryan, recently shipped

## Data Source
Run: `openclaw skills list --json`
Returns structure like:
```json
{
  "skills": [
    {
      "name": "acp-router",
      "description": "...",
      "eligible": true,
      "disabled": false,
      "missing": { "bins": [], "anyBins": [], "env": [], "config": [], "os": [] }
    }
  ]
}
```

## Requirements
1. Add skill data collection to refresh.sh (use `openclaw skills list --json`)
2. Create a new "Skill Gaps" panel in Mission Control showing:
   - Count of skills by status (available/disabled/missing)
   - List of skills with issues (disabled or missing requirements)
   - Click to see details of what's missing
3. Integrate with existing homepage or add as new panel
4. Keep it exception-focused - only show skills with issues prominently

## Constraints
- Solve ONE primary problem: skill gap visibility
- Stay consistent with existing Mission Control patterns
- Don't create dashboard bloat - exception-first approach
- Add minimal new files

## Deliverable
Please propose the implementation plan with:
- Files to change
- UI approach (new panel, tab, or homepage integration)
- Data flow from CLI -> JSON -> React component
- Edge cases to handle
- Keep it simple and actionable
