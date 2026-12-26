import type { Vec3 } from '@leviathan/shared';
/** Round pieces get only as many sides as their girth can show. */
export function roundSides(size: Vec3, shape = 'cylinder') {
  if (shape.startsWith('arch')) return size.x < 1.6 ? 8 : 12;
  // The two dimensions across the axis: a disc lying on its side is wide, not thin.
  const girth =
    shape === 'cylinderX'
      ? Math.min(size.y, size.z)
      : shape === 'cylinderZ'
        ? Math.min(size.x, size.y)
        : Math.min(size.x, size.z);
  return girth < 0.3 ? 5 : girth < 1.2 ? 8 : girth < 8 ? 12 : 24;
}
/** Drawn-only growth that settles which of two coplanar faces wins, in place of
 * depth flicker: masses first, trim over them, finer tiers over coarser ones.
 * Collision never sees it. `index` separates pieces of one rank. */
export const lift = (tier: -1 | 0 | 1 | 2, index: number) =>
  tier < 0 ? (index % 7) * 0.0006 : 0.005 + tier * 0.002 + (index % 3) * 0.0006;
export const grown = ({ x, y, z }: Vec3, by: number): Vec3 => ({
  x: x + by * 2,
  y: y + by * 2,
  z: z + by * 2,
});
/** Small masses are invisible beyond the middle distance. */
export const solidTier = (size: Vec3): 0 | 1 =>
  Math.max(size.x, size.y, size.z) < 3.2 ? 1 : 0;
