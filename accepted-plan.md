# Accepted Plan: Data Freshness Warning

## Problem Statement (1 sentence)
Mission Control doesn't warn users when the dashboard data (cron-jobs.json, agents.json) is stale or outdated, making it hard to know if the data they're viewing is current.

## User-Facing Behavior
1. The "Data" card on the homepage shows when data was last generated
2. If data is older than 30 minutes, show an "Aging" yellow banner
3. If data is older than 2 hours, show a "Stale" orange banner  
4. If data is older than 8 hours, show a "Critical" red banner
5. Each banner shows relative time (e.g., "35 min ago") and prompts to run `./refresh.sh`
6. Banner can be dismissed with an X button

## File Changes

### `src/App.tsx`
- Add `StalenessTier` type: `'fresh' | 'aging' | 'stale' | 'critical'`
- Add `formatRelativeTime(epochMs)` function - shows "just now", "X min ago", "X hours ago", "yesterday", "X days ago"
- Add `getStalenessTier(epochMs)` function - returns tier based on age thresholds
- Add `stalenessMeta` object with label, template, and CSS class for each tier
- Add state: `generatedAtMs` (number | null), `stalenessDismissed` (boolean)
- In data loading, extract and store `generatedAtMs` from meta.json
- In Data card UI, show relative time and conditionally render staleness banner

### `src/App.css`
- Add `.staleness-banner` base styles (flex, padding, border-radius, margin-top)
- Add `.staleness-aging` styles (yellow/amber)
- Add `.staleness-stale` styles (orange)  
- Add `.staleness-critical` styles (red)
- Add `.staleness-dismiss` styles (button reset, cursor pointer)

## Edge Cases to Handle
- `meta.json` doesn't exist or has no `generatedAt` - show "No data found" as before
- `generatedAt` is invalid/NaN - treat as no data
- User dismisses banner - stay dismissed for session (useState)
- Fresh data (<30 min) - don't show any banner

## QA Validation Steps
1. Verify Data card shows relative time ("X min ago") instead of absolute datetime
2. Test with fixture data at different ages to see each tier
3. Verify banner shows correct color and message for each tier
4. Verify dismiss button hides the banner
5. Verify refresh.sh prompt is shown in all cases
6. Run `npm run build` - must pass
7. Run `npm run lint` - must pass
8. Run `npm run typecheck` - must pass

## What's Intentionally NOT Included
- No auto-refresh (would require backend changes)
- No persistent dismissal (banner returns on page reload)
- No different threshold configuration UI
- No sound/notification - just visual banner
- No changes to other views (calendar, history, etc.)
- No changes to data fetching logic, only display

---

## Implementation Notes
- The meta.json contains `generatedAt` as Unix epoch seconds (not ms)
- Need to convert: `epochMs = generated > 1_000_000_000_000 ? generated : generated * 1000`
- Reference: existing pattern in `formatGeneratedAt()` function