import type { Level } from './level';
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
  return points.slice(1).some((b, i) => {
    const a = points[i]!,
      dx = b.x - a.x,
      dz = b.z - a.z,
      t = Math.max(
        0,
        Math.min(
          1,
          ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1),
        ),
      );
    return Math.hypot(x - a.x - t * dx, z - a.z - t * dz) < clear;
  });
}
export function free(x: number, z: number, r: number, level: Level) {
  return !level.colliders.some(
    (b) =>
      b.max.y > 0.1 &&
      b.min.y < 3 &&
      x + r > b.min.x &&
      x - r < b.max.x &&
      z + r > b.min.z &&
      z - r < b.max.z,
  );
}
