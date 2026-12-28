import type { Level } from './level';
import type { Box } from './types';
/** Is (x, z) within `clear` metres of any route's centre line? */
export function nearRoutes(x: number, z: number, clear: number, level: Level) {
  return level.routes!.some((r) => nearRoute(r.points, x, z, clear));
}
export function nearRoute(
  points: { x: number; z: number }[],
  x: number,
  z: number,
  clear: number,
) {
  // Called for every free square metre of the level, so it allocates nothing.
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    if (
      x < Math.min(a.x, b.x) - clear ||
      x > Math.max(a.x, b.x) + clear ||
      z < Math.min(a.z, b.z) - clear ||
      z > Math.max(a.z, b.z) + clear
    )
      continue;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      t = Math.max(
        0,
        Math.min(
          1,
          ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1),
        ),
      );
    if (Math.hypot(x - a.x - t * dx, z - a.z - t * dz) < clear) return true;
  }
  return false;
}
const CELL = 8,
  indexes = new WeakMap<Level, { size: number; cells: Map<number, Box[]> }>();
/** Does any collider in the grid cells within `r` of (x, z) pass the test? One
 * box may be tested twice. The index grows with the level while it is being
 * built, and is rebuilt if anything was taken out. */
function someNear(
  level: Level,
  x: number,
  z: number,
  r: number,
  test: (b: Box) => boolean,
): boolean {
  let index = indexes.get(level);
  if (!index || index.size > level.colliders.length)
    indexes.set(level, (index = { size: 0, cells: new Map() }));
  for (; index.size < level.colliders.length; index.size++) {
    const b = level.colliders[index.size]!;
    eachCell(b.min.x, b.max.x, b.min.z, b.max.z, (key) => {
      const list = index.cells.get(key);
      if (list) list.push(b);
      else index.cells.set(key, [b]);
    });
  }
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (
      let j = Math.floor((z - r) / CELL);
      j <= Math.floor((z + r) / CELL);
      j++
    ) {
      const list = index.cells.get(i * 4096 + j);
      if (list?.some(test)) return true;
    }
  return false;
}
function eachCell(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  visit: (key: number) => void,
) {
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++)
      visit(i * 4096 + j);
}
const slabs = new WeakMap<Level, NonNullable<Level['solids']>>();
/** Is (x, z) on the level ground, at least `margin` from a yard or pit edge? */
export function onGround(level: Level, x: number, z: number, margin = 0) {
  let list = slabs.get(level);
  if (!list?.length)
    slabs.set(
      level,
      (list = level.solids!.filter((s) => s.id.startsWith('ground-'))),
    );
  return list.some(
    ({ position: p, size: s }) =>
      Math.abs(p.x - x) <= s.x / 2 - margin &&
      Math.abs(p.z - z) <= s.z / 2 - margin,
  );
}
/** Nothing solid within `r` of (x, z) between ankle height and `top`. */
export const free = (x: number, z: number, r: number, level: Level, top = 3) =>
  !someNear(
    level,
    x,
    z,
    r,
    (b) =>
      b.max.y > 0.1 &&
      b.min.y < top &&
      x + r > b.min.x &&
      x - r < b.max.x &&
      z + r > b.min.z &&
      z - r < b.max.z,
  );
/** Is there a ledge near (x, z) within one climb of height `y`? */
export const ledgeNear = (
  x: number,
  z: number,
  y: number,
  level: Level,
  r: number,
) =>
  someNear(
    level,
    x,
    z,
    r,
    (b) =>
      Math.abs(b.max.y - y) < 3 &&
      x + r > b.min.x &&
      x - r < b.max.x &&
      z + r > b.min.z &&
      z - r < b.max.z &&
      // Other posts of the same line stand further apart than a jump.
      !b.id?.startsWith('network/'),
  );
