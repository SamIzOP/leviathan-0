import type { Level, Vec3 } from '@leviathan/shared';
import { spatialWorld } from '../../shared/src/spatial-grid';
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
/** Face normals of a unit box in the order `box:<mask>` templates use. */
const FACES = [
  [0, 0, 1],
  [0, 0, -1],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
] as const;
/** Finds box faces nobody can see: those lying wholly inside, or flat against,
 * one drawn box of the level. The box is convex, so four corners decide it.
 * Returns the template name for the box whose 3 x 4 matrix is given. */
export function openFaces(level: Pick<Level, 'solids'>) {
  const boxes = (level.solids ?? [])
      .filter((s) => s.shape === 'box' && !s.prop)
      .map((s) => ({
        id: s.id,
        min: {
          x: s.position.x - s.size.x / 2,
          y: s.position.y - s.size.y / 2,
          z: s.position.z - s.size.z / 2,
        },
        max: {
          x: s.position.x + s.size.x / 2,
          y: s.position.y + s.size.y / 2,
          z: s.position.z + s.size.z / 2,
        },
      })),
    world = spatialWorld(0, boxes, 6);
  return (m: number[], self = '') => {
    const cx = m[3]!,
      cz = m[11]!,
      rx = (Math.abs(m[0]!) + Math.abs(m[1]!) + Math.abs(m[2]!)) / 2,
      rz = (Math.abs(m[8]!) + Math.abs(m[9]!) + Math.abs(m[10]!)) / 2,
      near = world.query!(
        cx - rx - 0.01,
        cz - rz - 0.01,
        cx + rx + 0.01,
        cz + rz + 0.01,
      ) as unknown as typeof boxes;
    let mask = 0;
    FACES.forEach((n, bit) => {
      const axis = n.findIndex(Boolean),
        [u, v] = [0, 1, 2].filter((i) => i !== axis) as [number, number],
        length = Math.hypot(m[axis]!, m[axis + 4]!, m[axis + 8]!) || 1,
        // Two millimetres out: flush faces count, a gap does not.
        out = n[axis]! * (0.5 + 0.002 / length),
        corners = [
          [-0.499, -0.499],
          [0.499, -0.499],
          [0.499, 0.499],
          [-0.499, 0.499],
        ].map(([a, b]) => {
          const p = [0, 0, 0];
          p[axis] = out;
          p[u] = a!;
          p[v] = b!;
          return [0, 4, 8].map(
            (r) =>
              m[r]! * p[0]! + m[r + 1]! * p[1]! + m[r + 2]! * p[2]! + m[r + 3]!,
          );
        });
      if (
        near.some(
          (b) =>
            b.id !== self &&
            corners.every(
              ([x, y, z]) =>
                x! > b.min.x &&
                x! < b.max.x &&
                y! > b.min.y &&
                y! < b.max.y &&
                z! > b.min.z &&
                z! < b.max.z,
            ),
        )
      )
        mask |= 1 << bit;
    });
    return mask ? `box:${mask}` : 'box';
  };
}
