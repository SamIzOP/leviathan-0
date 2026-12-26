import type { Level } from '@leviathan/shared';
import { template } from './arch-geometry';
import { openFaces, roundSides, solidTier } from './arch-detail';
import { skinMatrix } from '../../shared/src/arch/matrix';
/** Per-district ceilings: triangles by detail tier, and colliders. */
export const DISTRICT_BUDGET = {
  tiers: [26_000, 45_000, 50_000],
  colliders: 3_000,
} as const;
/** What one district's authored architecture costs at each detail tier. */
export function districtCost(level: Level, zone: string) {
  const seen = openFaces(level),
    tiers = [0, 0, 0],
    masses = level.solids!.filter((s) => s.owner && !s.prop && s.zone === zone);
  for (const s of masses)
    tiers[solidTier(s.size)]! +=
      template(
        s.shape === 'box'
          ? seen(
              [
                [s.size.x, 0, 0, s.position.x],
                [0, s.size.y, 0, s.position.y],
                [0, 0, s.size.z, s.position.z],
              ].flat(),
              s.id,
            )
          : s.shape,
      ).index.length / 3;
  for (const s of level.skins!) {
    if (s.zone !== zone || s.finish === 'decal' || s.finish === 'text')
      continue;
    tiers[s.tier]! +=
      s.finish === 'window'
        ? 2
        : template(
            s.shape === 'box' ? seen(skinMatrix(s)) : s.shape,
            roundSides(s.size, s.shape),
          ).index.length / 3;
  }
  return {
    tiers,
    masses: masses.length,
    colliders: masses.reduce((n, s) => n + s.colliderIds.length, 0),
  };
}
