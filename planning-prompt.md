# Mission Control Data Freshness Warning - Planning Prompt

You are in PLAN MODE. Your role is to design a solution, not to implement it.

## Problem
Mission Control doesn't warn users when the dashboard data (cron-jobs.json, agents.json) is stale or outdated. This is a visibility gap - Ryan can't tell if the data he's looking at is fresh or if there's a problem with data collection.

## Context
- Mission Control loads data from JSON files in `/public/data/`: `cron-jobs.json`, `agents.json`, `meta.json`
- The `meta.json` likely contains timestamps but there's no warning UI when data is old
- There's already a partial worktree for "staleness-indicator" with some commits, but we're starting fresh
- The solution should be simple, focused, and fit Mission Control's dashboard style

## Requirements
1. Add a data freshness indicator/warning to the Mission Control UI
2. Show when data was last generated (from meta.json timestamp)
3. Show a warning state when data is "stale" (configurable threshold, e.g., >30 minutes old)
4. Keep scope tight - this is a single focused feature, not a dashboard overhaul

## Files to consider
- `src/App.tsx` - main app component
- `src/lib/homepage.ts` - homepage model builder  
- `public/data/meta.json` - contains timestamp data
- `src/App.css` - existing styles

## Output format
Provide your implementation plan as a clear, structured document. Include:
- Problem statement (1 sentence)
- User-facing behavior description
- File changes list
- Edge cases to handle
- QA validation steps
- What's intentionally NOT included

Think carefully and propose a focused plan.