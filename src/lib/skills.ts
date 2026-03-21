export type SkillMissing = {
  bins: string[];
  anyBins: string[];
  env: string[];
  config: string[];
  os: string[];
};

export type Skill = {
  name?: string;
  description?: string;
  eligible?: boolean;
  disabled?: boolean;
  missing?: SkillMissing;
};

export type SkillRadarItem = {
  key: string;
  name: string;
  description: string;
  reason: string;
  missing: string[];
  disabled: boolean;
};

export type SkillRadarModel = {
  issues: SkillRadarItem[];
  totalSkills: number;
};

function flattenMissing(missing: SkillMissing | undefined): string[] {
  if (!missing) return [];
  const items: string[] = [];
  for (const bin of missing.bins) items.push(`bin:${bin}`);
  for (const bin of missing.anyBins) items.push(`anyBin:${bin}`);
  for (const key of missing.env) items.push(`env:${key}`);
  for (const key of missing.config) items.push(`config:${key}`);
  for (const os of missing.os) items.push(`os:${os}`);
  return items;
}

export function buildSkillRadarModel(skills: Skill[]): SkillRadarModel {
  const issues: SkillRadarItem[] = [];

  for (const skill of skills) {
    const name = skill.name || 'Unnamed skill';
    const missingItems = flattenMissing(skill.missing);
    const hasMissing = missingItems.length > 0;
    const isDisabled = Boolean(skill.disabled);

    if (!isDisabled && !hasMissing) continue;

    const reasons: string[] = [];
    if (isDisabled) reasons.push('Disabled');
    if (hasMissing) reasons.push(`Missing: ${missingItems.join(', ')}`);

    issues.push({
      key: name,
      name,
      description: skill.description || '',
      reason: reasons.join(' · '),
      missing: missingItems,
      disabled: isDisabled,
    });
  }

  // Sort: disabled first, then by number of missing items descending, then alphabetically.
  issues.sort((a, b) => {
    if (a.disabled !== b.disabled) return a.disabled ? -1 : 1;
    if (a.missing.length !== b.missing.length) return b.missing.length - a.missing.length;
    return a.name.localeCompare(b.name);
  });

  return { issues, totalSkills: skills.length };
}
