import type { Level } from '../level';
import type { Box, Vec3 } from '../types';
/** Sight lines to a landmark over the shared colliders, so this runs in tests and
 * in the client without a renderer. It knows nothing of fog or of render-only
 * steelwork: scripts/landmark-solve.ts measures what really shows on screen. */
export interface LandmarkView {
  id: string;
  distance: number;
  probes: number;
  visibleSamples: number;
  /** Highest visible point above the horizon, and visible angular height (deg). */
  elevation: number;
  angularHeight: number;
}
const CELL = 12;
type Grid = Map<number, Box[]>;
const grids = new WeakMap<object, Grid>();
const cellKey = (x: number, z: number) => (x + 512) * 4096 + (z + 512);
/** Occluders bucketed per cell. Boxes under 2 m tall never hide a landmark. */
function occluders(level: Level): Grid {
  let grid = grids.get(level.colliders);
  if (grid) return grid;
  grid = new Map();
  for (const b of level.colliders) {
    if (b.max.y < 2) continue;
    for (
      let x = Math.floor(b.min.x / CELL);
      x <= Math.floor(b.max.x / CELL);
      x++
    )
      for (
        let z = Math.floor(b.min.z / CELL);
        z <= Math.floor(b.max.z / CELL);
        z++
      ) {
        const key = cellKey(x, z),
          list = grid.get(key);
        if (list) list.push(b);
        else grid.set(key, [b]);
      }
  }
  grids.set(level.colliders, grid);
  return grid;
}
/** Does anything other than `owner` block the segment from a to b? */
function blocked(grid: Grid, a: Vec3, b: Vec3, owner: string) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    steps = Math.ceil(Math.hypot(dx, dz) / (CELL / 24));
  let last = -1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      key = cellKey(
        Math.floor((a.x + dx * t) / CELL),
        Math.floor((a.z + dz * t) / CELL),
      );
    if (key === last) continue;
    last = key;
    for (const c of grid.get(key) ?? []) {
      if ((c as Box & { visualId?: string }).visualId?.startsWith(owner + '/'))
        continue;
      let t0 = 0.0005,
        t1 = 0.999;
      for (const [o, d, lo, hi] of [
        [a.x, dx, c.min.x, c.max.x],
        [a.y, dy, c.min.y, c.max.y],
        [a.z, dz, c.min.z, c.max.z],
      ] as const) {
        if (Math.abs(d) < 1e-9) {
          if (o < lo || o > hi) t0 = 2;
          continue;
        }
        const p = (lo - o) / d,
          q = (hi - o) / d;
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
      if (t0 <= t1) return true;
    }
  }
  return false;
}
/** Points up a landmark's axis: the same measure for a lattice and a tank. */
const PROBES = 16;
export function landmarkView(
  level: Level,
  id: string,
  eye: Vec3,
): LandmarkView {
  const lm = level.landmarks!.find((l) => l.id === id)!,
    points = Array.from({ length: PROBES }, (_, i) => ({
      x: lm.position.x,
      y: (lm.height * (i + 1)) / PROBES,
      z: lm.position.z,
    })),
    grid = occluders(level),
    degrees = (p: Vec3) =>
      (Math.atan2(p.y - eye.y, Math.hypot(p.x - eye.x, p.z - eye.z)) * 180) /
      Math.PI,
    seen = points.filter((p) => !blocked(grid, eye, p, id)).map(degrees);
  return {
    id,
    distance: Math.hypot(eye.x - lm.position.x, eye.z - lm.position.z),
    probes: points.length,
    visibleSamples: seen.length,
    elevation: seen.length ? Math.max(...seen) : 0,
    angularHeight: seen.length ? Math.max(...seen) - Math.min(...seen) : 0,
  };
}
