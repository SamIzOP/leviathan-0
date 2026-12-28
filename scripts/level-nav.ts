/** Test positions taken from level data, so scripts keep working when the level
 * changes: walkable waypoints, wall-run approaches and vaultable obstacles. */
import {
  BUTTON,
  levelWorld,
  PHYSICS,
  type Input,
  type Level,
  type Vec3,
} from '../packages/shared/src/index';
export type Point = readonly [number, number];
const STEP = 1;
/** Nothing between knee and head height in the rectangle, and level ground under
 * its centre. */
function clear(
  level: Level,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  top: number = PHYSICS.height,
) {
  const boxes = levelWorld(level).query!(x0, z0, x1, z1).filter(
    (b) => b.max.x > x0 && b.min.x < x1 && b.max.z > z0 && b.min.z < z1,
  );
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2;
  return (
    !boxes.some((b) => b.max.y > 0.05 && b.min.y < top) &&
    boxes.some(
      (b) =>
        Math.abs(b.max.y) <= 0.05 &&
        b.min.x <= x &&
        b.max.x >= x &&
        b.min.z <= z &&
        b.max.z >= z,
    )
  );
}
const standable = (level: Level, x: number, z: number, margin = 0.15) => {
  const r = PHYSICS.radius + margin;
  return clear(level, x - r, z - r, x + r, z + r);
};
function straight(level: Level, a: Point, b: Point) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.ceil(d / 0.4));
  for (let i = 0; i <= n; i++)
    if (
      !standable(
        level,
        a[0] + ((b[0] - a[0]) * i) / n,
        a[1] + ((b[1] - a[1]) * i) / n,
      )
    )
      return false;
  return true;
}
/** Ground-level waypoints from `from` to `to` (grid A*, then string-pulled), or
 * undefined when there is no level walk between them. */
export function walk(level: Level, from: Point, to: Point) {
  const { min, max } = level.bounds,
    w = Math.ceil((max.x - min.x) / STEP),
    key = (i: number, j: number) => j * w + i,
    cell = (p: Point) => [
      Math.round((p[0] - min.x) / STEP),
      Math.round((p[1] - min.z) / STEP),
    ],
    at = (i: number, j: number): Point => [min.x + i * STEP, min.z + j * STEP],
    [si, sj] = cell(from) as [number, number],
    [ti, tj] = cell(to) as [number, number];
  const cost = new Map([[key(si, sj), 0]]),
    back = new Map<number, number>(),
    ok = new Map<number, boolean>(),
    buckets: [number, number][][] = [];
  const push = (f: number, i: number, j: number) =>
    (buckets[Math.floor(f)] ??= []).push([i, j]);
  push(0, si, sj);
  let found = false;
  for (let f = 0; f < buckets.length && !found; f++)
    for (const [i, j] of buckets[f] ?? []) {
      if (i === ti && j === tj) {
        found = true;
        break;
      }
      const g = cost.get(key(i, j))!;
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          if (!di && !dj) continue;
          const a = i + di,
            b = j + dj,
            k = key(a, b),
            p = at(a, b);
          if (a < 0 || b < 0 || a >= w || p[1] > max.z) continue;
          if (!ok.has(k)) ok.set(k, standable(level, p[0], p[1]));
          const next = g + Math.hypot(di, dj);
          if (!ok.get(k) || next >= (cost.get(k) ?? Infinity) - 1e-6) continue;
          if (di && dj && !straight(level, at(i, j), p)) continue;
          cost.set(k, next);
          back.set(k, key(i, j));
          push(next + Math.hypot(a - ti, b - tj), a, b);
        }
    }
  if (!found) return undefined;
  const cells: Point[] = [to];
  for (let k = back.get(key(ti, tj)); k !== undefined; k = back.get(k))
    cells.push(at(k % w, Math.floor(k / w)));
  cells.push(from);
  cells.reverse();
  const out: Point[] = [];
  for (let i = 0; i < cells.length - 1;) {
    let j = cells.length - 1;
    while (j > i + 1 && !straight(level, cells[i]!, cells[j]!)) j--;
    out.push(cells[j]!);
    i = j;
  }
  return out;
}
export const length = (from: Point, points: readonly Point[]) =>
  points.reduce(
    (sum, p, i) =>
      sum +
      Math.hypot(
        p[0] - (points[i - 1] ?? from)[0],
        p[1] - (points[i - 1] ?? from)[1],
      ),
    0,
  );
/** Yaw that faces along a world direction. */
export const facing = (dx: number, dz: number) => Math.atan2(-dx, -dz);
export interface WallRun {
  id: string;
  /** Where the run-up starts: 4 m before the wall, 1 m of air beside it. */
  start: Point;
  yaw: number;
  /** Strafe input that steers into the wall: +1 right, -1 left. */
  side: 1 | -1;
}
/** Walls flagged for running, at least `span` m long, with a clear lane beside
 * them and a clear 4 m run-up: exactly what a player needs to use one. */
export function wallRuns(level: Level, span = 20): WallRun[] {
  const gap = PHYSICS.radius + 1,
    lane = gap + 1.6,
    out: WallRun[] = [];
  for (const b of level.colliders) {
    if (!b.wallRunnable || b.min.y > 0.1 || b.max.y < 4) continue;
    for (const axis of ['x', 'z'] as const) {
      const o = axis === 'x' ? 'z' : 'x',
        lo = b.min[o],
        hi = b.max[o];
      if (hi - lo < span) continue;
      for (const out_ of [1, -1] as const)
        for (const dir of [1, -1] as const) {
          const face = out_ > 0 ? b.max[axis] : b.min[axis],
            from = dir > 0 ? lo - 4 : hi + 4,
            // The wall-jump leaves the lane, so only the part before it counts.
            end = dir > 0 ? Math.min(hi, lo + 26) : Math.max(lo, hi - 26),
            rect = (a0: number, a1: number, b0: number, b1: number) =>
              axis === 'x'
                ? clear(level, a0, b0, a1, b1, 4)
                : clear(level, b0, a0, b1, a1, 4),
            near = face + out_ * 0.02,
            far = face + out_ * lane;
          if (
            !rect(
              Math.min(near, far),
              Math.max(near, far),
              Math.min(from - dir * 0.6, end),
              Math.max(from - dir * 0.6, end),
            )
          )
            continue;
          const at = face + out_ * gap,
            d = axis === 'x' ? { x: 0, z: dir } : { x: dir, z: 0 },
            right = { x: -d.z, z: d.x };
          out.push({
            id: b.id,
            start: axis === 'x' ? [at, from] : [from, at],
            yaw: facing(d.x, d.z),
            side: (axis === 'x' ? right.x : right.z) * -out_ > 0 ? 1 : -1,
          });
        }
    }
  }
  return out;
}
export interface Vault {
  id: string;
  /** 3.2 m in front of the face. */
  start: Point;
  yaw: number;
  face: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  top: number;
}
/** Obstacles to climb: mantleable, 0.9–2 m high, clear in front and on top. */
export function vaults(level: Level): Vault[] {
  const out: Vault[] = [],
    world = levelWorld(level);
  for (const b of level.colliders) {
    if (!b.mantleable || b.min.y > 0.1 || b.max.y < 0.9 || b.max.y > 2)
      continue;
    if (b.max.x - b.min.x < 1.2 || b.max.z - b.min.z < 1.2) continue;
    const mid = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 };
    for (const axis of ['x', 'z'] as const)
      for (const dir of [1, -1] as const) {
        const face = dir > 0 ? b.min[axis] : b.max[axis],
          a = face - dir * 3.8,
          c = face - dir * 0.02,
          o = axis === 'x' ? mid.z : mid.x,
          rect = [Math.min(a, c), Math.max(a, c), o - 0.55, o + 0.55] as const,
          open =
            axis === 'x'
              ? clear(level, rect[0], rect[2], rect[1], rect[3])
              : clear(level, rect[2], rect[0], rect[3], rect[1]),
          px = axis === 'x' ? face + dir * 0.6 : mid.x,
          pz = axis === 'z' ? face + dir * 0.6 : mid.z,
          r = PHYSICS.radius + 0.1;
        if (
          !open ||
          world.query!(px - 1, pz - 1, px + 1, pz + 1).some(
            (n) =>
              n.max.x > px - r &&
              n.min.x < px + r &&
              n.max.z > pz - r &&
              n.min.z < pz + r &&
              n.max.y > b.max.y + 0.01 &&
              n.min.y < b.max.y + PHYSICS.height,
          )
        )
          continue;
        const s = face - dir * 3.2;
        out.push({
          id: b.id,
          start: axis === 'x' ? [s, mid.z] : [mid.x, s],
          yaw: axis === 'x' ? facing(dir, 0) : facing(0, dir),
          face,
          axis,
          dir,
          top: b.max.y,
        });
      }
  }
  return out;
}
export interface Stairs {
  id: string;
  /** 1.5 m before the first tread. */
  start: Point;
  /** From one flight to the next: before its first tread and past its last one. */
  climb: Point[];
  top: number;
}
/** Staircases from the ground, made of one or more flights, at least `rise` m high. */
export function stairs(level: Level, rise: number): Stairs[] {
  const flights = new Map<string, NonNullable<Level['solids']>>();
  for (const s of level.solids ?? []) {
    const id = s.id.match(/^(.+)\/tread-\d+$/)?.[1];
    if (id) flights.set(id, [...(flights.get(id) ?? []), s]);
  }
  const top = (s: { position: Vec3; size: Vec3 }) =>
      s.position.y + s.size.y / 2,
    out = new Map<string, Stairs>();
  for (const [flight, treads] of flights) {
    treads.sort((a, b) => top(a) - top(b));
    const low = treads[0]!,
      high = treads.at(-1)!,
      dx = high.position.x - low.position.x,
      dz = high.position.z - low.position.z,
      run = Math.hypot(dx, dz),
      past = (s: typeof low, d: number): Point => [
        s.position.x + (dx / run) * d,
        s.position.z + (dz / run) * d,
      ],
      // A staircase names its flights flight-0, flight-1 and so on, from the ground up.
      [id, n] = flight.split('/flight-') as [string, string?],
      before = out.get(id);
    if (!Number(n ?? 0)) {
      if (low.position.y - low.size.y / 2 > 0.1) continue;
    } else if (!before) continue;
    out.set(id, {
      id,
      start: before?.start ?? past(low, -1.5),
      climb: [...(before?.climb ?? []), past(low, -0.7), past(high, 0.7)],
      top: top(high),
    });
  }
  return [...out.values()].filter((s) => s.top >= rise);
}
/** The candidate with the shortest walk from `from`, with its waypoints. */
export function nearest<T extends { start: Point }>(
  level: Level,
  from: Vec3,
  list: readonly T[],
): T & { route: Point[] } {
  const start: Point = [from.x, from.z],
    direct = (c: T) => Math.hypot(c.start[0] - from.x, c.start[1] - from.z);
  let best: (T & { route: Point[] }) | undefined,
    bestLength = Infinity;
  for (const c of [...list].sort((a, b) => direct(a) - direct(b))) {
    if (direct(c) >= bestLength) break;
    const route = walk(level, start, c.start);
    if (!route) continue;
    const d = length(start, route);
    if (d < bestLength) [best, bestLength] = [{ ...c, route }, d];
  }
  if (!best) throw new Error('No reachable candidate in the level');
  return best;
}
/** Page script that walks the player with injected input: goTo(x, z, yaw) and
 * follow(waypoints, yaw). Plain text, so bundler helpers do not leak into the page. */
export const STEERING = `
window.sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
window.testHook = () => window.leviathanTest;
window.selfState = () => window.leviathan.predicted;
window.goTo = async (x, z, face) => {
  for (let i = 0; i < 600; i++) {
    const p = selfState().position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.35) break;
    testHook().inject([{ ticks: 3, z: Math.min(1, d / 1.2 + 0.15), yaw: Math.atan2(-dx, -dz), buttons: d > 4 ? 2 : 0 }]);
    await sleepMs(50);
  }
  testHook().clear();
  testHook().inject([Object.assign({ ticks: 30, z: 0 }, face === undefined ? {} : { yaw: face })]);
  await sleepMs(600);
};
/** Sprint through waypoints without stopping, then settle at the last one. */
window.follow = async (points, face) => {
  for (const [x, z] of points.slice(0, -1))
    for (let i = 0; i < 1200; i++) {
      const p = selfState().position, dx = x - p.x, dz = z - p.z;
      if (Math.hypot(dx, dz) < 0.8) break;
      testHook().clear();
      testHook().inject([{ ticks: 6, z: 1, yaw: Math.atan2(-dx, -dz), buttons: 2 }]);
      await sleepMs(30);
    }
  const [x, z] = points[points.length - 1];
  await goTo(x, z, face);
};
`;
const J = BUTTON.jump,
  S = BUTTON.sprint,
  C = BUTTON.crouch;
/** Scripted input: hold `input` until the expression over the entity `s` and its
 * movement state `m` is true, for at most `max` ticks. */
export interface Step {
  until: string;
  input: Partial<Input>;
  max: number;
}
/** Slide, slide-jump, air jump into a wall, wall-run and wall-jump, heading along
 * `yaw` with the wall on `side` (+1 right). */
export const wallChain = (yaw: number, side: 1 | -1): Step[] => [
  { until: 'false', input: { z: 1, yaw, buttons: S }, max: 32 },
  {
    until: "m.mode === 'SLIDE' && m.slideTicks > 10",
    input: { z: 1, yaw, buttons: S | C },
    max: 40,
  },
  {
    until: "m.mode === 'AIR'",
    input: { z: 1, yaw, buttons: S | J },
    max: 4,
  },
  {
    until: 's.velocity.y <= 1.5',
    input: { z: 1, yaw, buttons: S },
    max: 60,
  },
  // Air jump while steering in: the latch happens on the way up, as a player would.
  {
    until: 'm.airJumps === 0',
    input: { z: 1, x: side, yaw, buttons: S | J },
    max: 4,
  },
  {
    until: "m.mode === 'WALLRUN'",
    input: { z: 1, x: side, yaw, buttons: S },
    max: 90,
  },
  {
    until: "m.mode === 'WALLRUN' && m.wall.ticks > 30",
    input: { z: 1, yaw, buttons: S },
    max: 90,
  },
  {
    until: "m.mode === 'AIR' && s.velocity.y > 4",
    input: { z: 1, yaw, buttons: S | J },
    max: 4,
  },
  { until: "m.mode !== 'AIR'", input: { z: 1, yaw, buttons: S }, max: 120 },
];
