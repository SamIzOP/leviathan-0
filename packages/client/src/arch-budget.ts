import type { Level } from '@leviathan/shared';
import { template } from './arch-geometry';
import { roundSides, solidTier } from './arch-detail';
/** Per-district ceilings: triangles by detail tier, and colliders. */
export const DISTRICT_BUDGET = {
  tiers: [26_000, 45_000, 50_000],
  colliders: 3_000,
} as const;
/** What one district's authored architecture costs at each detail tier. */
export function districtCost(level: Level, zone: string) {
  const tiers = [0, 0, 0],
    masses = level.solids!.filter((s) => s.owner && !s.prop && s.zone === zone);
  for (const s of masses)
    tiers[solidTier(s.size)]! += template(s.shape).index.length / 3;
  for (const s of level.skins!) {
    if (s.zone !== zone || s.finish === 'decal' || s.finish === 'text')
      continue;
    tiers[s.tier]! +=
      s.finish === 'window'
        ? 2
        : template(s.shape, roundSides(s.size, s.shape)).index.length / 3;
  }
  return {
    tiers,
    masses: masses.length,
    colliders: masses.reduce((n, s) => n + s.colliderIds.length, 0),
  };
}
