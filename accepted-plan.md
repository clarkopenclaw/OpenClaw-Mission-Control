# Skill Radar Panel - Accepted Implementation Plan

## Problem Solved
Add a Skill Radar panel to Mission Control showing skills with issues (disabled or missing requirements).

## Plan
1. **refresh.sh**: Add skill data collection using `openclaw skills list --json > public/data/skills.json`

2. **src/lib/skills.ts** (new file): Define types and build function for skill data
   - Type: `Skill` with name, description, eligible, disabled, missing fields
   - Function: `buildSkillRadarModel(skills: Skill[])` - filters to only skills with issues

3. **src/components/SkillRadar.tsx** (new file): React component
   - Shows count of skills with issues
   - Lists skills that are disabled OR have non-empty missing arrays
   - Exception-focused: only shows problematic skills

4. **src/App.tsx**: 
   - Import and load skills.json
   - Add SkillRadar component to the UI (new tab or integrated panel)

## UI Approach
- New "Skills" tab or integrated panel on homepage
- Shows count badge if there are issues
- Lists skill name, status (disabled/missing), and what's missing
- Keep it minimal - one primary purpose only

## Data Flow
```
openclaw skills list --json 
  -> refresh.sh 
  -> public/data/skills.json 
  -> App.tsx fetch 
  -> SkillRadar component
```

## Edge Cases
- Empty skills list: show "No skills found"
- All skills healthy: show "All skills operational"
- Missing data: show error state
