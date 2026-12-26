import type { Level } from '../level';
import type { Vec3 } from '../types';
import { MOVE } from '../config';
import { spatialWorld } from '../spatial-grid';
import { matrixBounds, skinMatrix } from './matrix';
export interface Element {
  id: string;
  zone: string;
  min: Vec3;
  max: Vec3;
  /** Row-major 3 x 4 unit-cube transform. */
  m: number[];
  solid: boolean;
}
const FLAT = /\/(decal|window|text)$/;
const CONTACT = 0.15,
  CELL = 6;
export function elements(level: Level): Element[] {
  // A solid touches what its collision boxes touch. Its bounding box would let
  // the empty wedge beside a roof slope carry things.
  const zones = new Map((level.solids ?? []).map((s) => [s.id, s.zone])),
    solids = level.colliders.map((c): Element => {
      const id = c.visualId ?? c.id ?? '',
        m = [
          ...[c.max.x - c.min.x, 0, 0, (c.min.x + c.max.x) / 2],
          ...[0, c.max.y - c.min.y, 0, (c.min.y + c.max.y) / 2],
          ...[0, 0, c.max.z - c.min.z, (c.min.z + c.max.z) / 2],
        ];
      return {
        id,
        zone: zones.get(id) ?? 'boundary',
        m,
        solid: true,
        ...matrixBounds(m),
      };
    });
  const skins = (level.skins ?? []).map((s, i): Element => {
    const m = skinMatrix(s);
    return {
      id: `${s.owner}#${i}:${s.shape}/${s.finish}`,
      zone: s.zone,
      m,
      solid: false,
      ...matrixBounds(m),
    };
  });
  // Dressing models hung overhead must be carried by something as well.
  const hung = level.decor
    .filter((d) => d.prop && ['overhead', 'cable'].includes(d.reason ?? ''))
    .map((d): Element => {
      const m = [
        ...[d.size.x, 0, 0, d.position.x],
        ...[0, d.size.y, 0, d.position.y],
        ...[0, 0, d.size.z, d.position.z],
      ];
      return {
        id: d.id,
        zone: d.zone ?? 'boundary',
        m,
        solid: false,
        ...matrixBounds(m),
      };
    });
  return [...solids, ...skins, ...hung];
}
export const point = (m: number[], x: number, y: number, z: number): Vec3 => ({
  x: m[0]! * x + m[1]! * y + m[2]! * z + m[3]!,
  y: m[4]! * x + m[5]! * y + m[6]! * z + m[7]!,
  z: m[8]! * x + m[9]! * y + m[10]! * z + m[11]!,
});
/** Is `p` within `slack` metres of the element's oriented box? */
export function near(e: Element, p: Vec3, slack: number) {
  const dx = p.x - e.m[3]!,
    dy = p.y - e.m[7]!,
    dz = p.z - e.m[11]!;
  for (let axis = 0; axis < 3; axis++) {
    const ax = e.m[axis]!,
      ay = e.m[axis + 4]!,
      az = e.m[axis + 8]!,
      length = Math.hypot(ax, ay, az) || 1e-9;
    if (Math.abs((dx * ax + dy * ay + dz * az) / length) > length / 2 + slack)
      return false;
  }
  return true;
}
/** Lattice of surface samples: corners, edge midpoints, face and body centres. */
const SAMPLES = [-0.5, 0, 0.5].flatMap((x) =>
  [-0.5, -0.25, 0, 0.25, 0.5].flatMap((y) =>
    [-0.5, 0, 0.5].map((z) => [x, y, z] as const),
  ),
);
/** Everything drawn must be connected, contact by contact, to the ground.
 * Returns the unsupported pieces, grouped by owner. */
export function supportAudit(level: Level): string[] {
  const list = elements(level),
    grid = new Map<string, number[]>(),
    cells = (e: Element) => {
      const keys: string[] = [];
      for (
        let x = Math.floor((e.min.x - CONTACT) / CELL);
        x <= Math.floor((e.max.x + CONTACT) / CELL);
        x++
      )
        for (
          let z = Math.floor((e.min.z - CONTACT) / CELL);
          z <= Math.floor((e.max.z + CONTACT) / CELL);
          z++
        )
          keys.push(`${x},${z}`);
      return keys;
    };
  const held = new Uint8Array(list.length),
    queue: number[] = [];
  list.forEach((e, i) => {
    // Ground slabs would touch every cell; standing on them is the seed test.
    if (/^(ground-|sunken-)/.test(e.id)) {
      held[i] = 1;
      return;
    }
    if (e.min.y <= 0.1) {
      held[i] = 1;
      queue.push(i);
    }
    for (const key of cells(e)) {
      const bucket = grid.get(key);
      if (bucket) bucket.push(i);
      else grid.set(key, [i]);
    }
  });
  const touching = (a: Element, b: Element) => {
    if (
      a.min.x > b.max.x + CONTACT ||
      a.max.x < b.min.x - CONTACT ||
      a.min.y > b.max.y + CONTACT ||
      a.max.y < b.min.y - CONTACT ||
      a.min.z > b.max.z + CONTACT ||
      a.max.z < b.min.z - CONTACT
    )
      return false;
    // Two axis-aligned solids: overlapping bounds are already contact.
    if (a.solid && b.solid) return true;
    return (
      SAMPLES.some(([x, y, z]) => near(b, point(a.m, x, y, z), CONTACT)) ||
      SAMPLES.some(([x, y, z]) => near(a, point(b.m, x, y, z), CONTACT)) ||
      crossing(a, b)
    );
  };
  for (let q = 0; q < queue.length; q++) {
    const a = list[queue[q]!]!;
    for (const key of cells(a))
      for (const j of grid.get(key) ?? [])
        if (!held[j] && touching(a, list[j]!)) {
          held[j] = 1;
          // Paint, lettering and glass are carried; they carry nothing.
          if (!FLAT.test(list[j]!.id)) queue.push(j);
        }
  }
  const carried = new Set(list.filter((_, i) => held[i]).map((e) => e.id)),
    loose = new Map(
      list
        .filter((e, i) => !held[i] && !(e.solid && carried.has(e.id)))
        .map((e) => [e.id, e]),
    );
  return [...loose.values()].map(
    (e) =>
      `${e.zone} | ${e.id}: nothing carries it at (${[e.m[3]!, e.m[7]!, e.m[11]!].map((n) => n.toFixed(1)).join(', ')})`,
  );
}
/** Long elevated decks need a column, wall or bracket at least every 10 m. */
export function spanAudit(level: Level): string[] {
  const solids = level.solids ?? [],
    errors: string[] = [];
  for (const s of solids) {
    const along = s.size.x >= s.size.z ? 'x' : 'z',
      across = along === 'x' ? 'z' : 'x',
      bottom = s.position.y - s.size.y / 2;
    // Parapets, beams and pipes are not decks.
    if (
      s.size.y > 1.6 ||
      s.size[across] < 1.2 ||
      s.size[along] < 12 ||
      bottom < 2
    )
      continue;
    const spans = solids
      .filter(
        (o) =>
          o !== s &&
          o.position.y - o.size.y / 2 < bottom - 1 &&
          o.position.y + o.size.y / 2 > bottom - CONTACT &&
          Math.abs(o.position[across] - s.position[across]) <
            (o.size[across] + s.size[across]) / 2 + CONTACT &&
          Math.abs(o.position[along] - s.position[along]) <
            (o.size[along] + s.size[along]) / 2 + CONTACT,
      )
      .map((o) => [
        o.position[along] - o.size[along] / 2,
        o.position[along] + o.size[along] / 2,
      ]);
    for (let t = -s.size[along] / 2; t <= s.size[along] / 2; t += 2) {
      const at = s.position[along] + t,
        gap = Math.min(
          ...spans.map(([lo, hi]) => Math.max(0, lo! - at, at - hi!)),
        );
      if (gap <= 10) continue;
      errors.push(
        `${s.zone} | ${s.id}: no support within 10 m at ${along}=${at.toFixed(0)}, y=${bottom.toFixed(1)}`,
      );
      break;
    }
  }
  return errors;
}
/** Long members can cross mid-span without any lattice sample landing inside. */
function crossing(a: Element, b: Element) {
  for (const [p, q] of [
    [a, b],
    [b, a],
  ] as const) {
    const length = Math.max(
      ...[0, 1, 2].map((i) => Math.hypot(p.m[i]!, p.m[i + 4]!, p.m[i + 8]!)),
    );
    if (length < 2) continue;
    const axis = [0, 1, 2].findIndex(
        (i) => Math.hypot(p.m[i]!, p.m[i + 4]!, p.m[i + 8]!) > length - 1e-6,
      ),
      steps = Math.min(200, Math.ceil(length / 0.25));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps - 0.5,
        c = [0, 0, 0];
      c[axis] = t;
      if (near(q, point(p.m, c[0]!, c[1]!, c[2]!), CONTACT)) return true;
    }
  }
  return false;
}
const HEADROOM = 2.6,
  // A nanometre over, so that rounding never decides a piece set at the limit.
  ATTACHED = 0.360000001;
/** Render-only pieces a player could walk or shoot through: any part lower than
 * 2.6 m above a walkable top must hug a solid (within 0.36 m). */
export function clearanceAudit(level: Level): string[] {
  const walkable = level.colliders.filter(
      (c) =>
        c.platform &&
        c.max.x - c.min.x > 1.5 &&
        c.max.z - c.min.z > 1.5 &&
        c.max.y > -4,
    ),
    floors = spatialWorld(0, walkable, 16),
    world = spatialWorld(0, level.colliders, 4),
    errors = new Map<string, number>();
  for (const [i, s] of (level.skins ?? []).entries()) {
    if (s.finish === 'decal') continue;
    const m = skinMatrix(s),
      { min, max } = matrixBounds(m),
      tops = floors.query!(min.x, min.z, max.x, max.z).filter(
        (c) =>
          c.max.y < max.y - 0.35 &&
          c.max.y + HEADROOM > min.y &&
          c.max.x > min.x &&
          c.min.x < max.x &&
          c.max.z > min.z &&
          c.min.z < max.z,
      );
    if (!tops.length) continue;
    const size = [s.size.x, s.size.y, s.size.z],
      steps = size.map((n) => Math.min(24, Math.max(1, Math.ceil(n / 0.6))));
    let bad: Vec3 | undefined;
    for (let ix = 0; ix <= steps[0]! && !bad; ix++)
      for (let iy = 0; iy <= steps[1]! && !bad; iy++)
        for (let iz = 0; iz <= steps[2]! && !bad; iz++) {
          const p = point(
            m,
            ix / steps[0]! - 0.5,
            iy / steps[1]! - 0.5,
            iz / steps[2]! - 0.5,
          );
          if (
            !tops.some(
              (c) =>
                p.y > c.max.y + 0.35 &&
                p.y < c.max.y + HEADROOM &&
                p.x > c.min.x &&
                p.x < c.max.x &&
                p.z > c.min.z &&
                p.z < c.max.z,
            )
          )
            continue;
          const hugged = world.query!(
            p.x - ATTACHED,
            p.z - ATTACHED,
            p.x + ATTACHED,
            p.z + ATTACHED,
          ).some(
            (c) =>
              c.min.x - ATTACHED < p.x &&
              c.max.x + ATTACHED > p.x &&
              c.min.y - ATTACHED < p.y &&
              c.max.y + ATTACHED > p.y &&
              c.min.z - ATTACHED < p.z &&
              c.max.z + ATTACHED > p.z,
          );
          if (!hugged) bad = p;
        }
    if (bad)
      errors.set(
        `${s.zone} | ${s.owner}#${i}:${s.shape}/${s.finish}: walk-through piece at (${bad.x.toFixed(1)}, ${bad.y.toFixed(1)}, ${bad.z.toFixed(1)})`,
        1,
      );
  }
  return [...errors.keys()];
}
/** Longest flight (s) of a jump plus a well-timed second jump that lands
 * `rise` metres higher, or -1 when no timing gets there. */
function airTime(rise: number) {
  const g = MOVE.gravity,
    first = Math.sqrt(2 * g * MOVE.jumpHeight),
    second = MOVE.doubleJump;
  let best = -1;
  for (let t = 0.02; t < 3; t += 0.02) {
    const y = first * t - (g * t * t) / 2,
      drop = second ** 2 + 2 * g * (y - rise);
    if (drop < 0 || y + second ** 2 / (2 * g) < rise) continue;
    best = Math.max(best, t + (second + Math.sqrt(drop)) / g);
  }
  return best;
}
const BOUNDARY = /^(perimeter-|partition-|gate-0\d\/)/;
/** Search for a climb onto the walls that keep the districts in order: slide
 * jumps with a double jump and mantles, from top to top, at the real movement
 * values. Anything between two tops except a boundary wall is ignored, so it
 * errs towards reporting. A wall-run lifts the player a little up a runnable
 * face; walls of one room cannot be climbed in turns, its ceiling ends that.
 * Returns "zone | chain". */
export function climbAudit(level: Level): string[] {
  const SPEED = MOVE.slideMaxEntry + MOVE.slideJumpBoost,
    JUMP = MOVE.jumpHeight + MOVE.doubleJump ** 2 / (2 * MOVE.gravity),
    MANTLE = JUMP + MOVE.mantleMax,
    DROP = 14,
    flight = Array.from({ length: Math.ceil((DROP + JUMP) * 10) + 1 }, (_, i) =>
      airTime(Math.min(JUMP - 0.01, i / 10 - DROP)),
    ),
    reach = (rise: number) =>
      SPEED *
      flight[
        Math.max(0, Math.floor((Math.min(rise, JUMP - 0.1) + DROP) * 10))
      ]!,
    farthest = reach(-DROP),
    ledge = new Map<string, number>(),
    grip = new Set<string>(),
    runnable = new Set<string>();
  for (const c of level.colliders) {
    const id = c.visualId ?? c.id ?? '';
    ledge.set(id, Math.max(ledge.get(id) ?? 0, c.max.y - c.min.y));
    if (c.mantleable) grip.add(id);
    if (c.wallRunnable) runnable.add(id);
  }
  const tops = (level.solids ?? []).map((s) => {
      const base = s.position.y - s.size.y / 2,
        top = s.position.y + s.size.y / 2;
      return {
        id: s.id,
        zone: s.zone,
        x0: s.position.x - s.size.x / 2,
        x1: s.position.x + s.size.x / 2,
        z0: s.position.z - s.size.z / 2,
        z1: s.position.z + s.size.z / 2,
        top,
        // Slopes are entered from their foot unless every step is out of reach.
        foot: ledge.get(s.id)! >= JUMP ? top : base + (ledge.get(s.id) ?? 0),
        rise: grip.has(s.id) ? MANTLE : JUMP,
      };
    }),
    walls = tops.filter((t) => BOUNDARY.test(t.id)),
    SIZE = 16,
    grid = new Map<string, number[]>();
  type Top = (typeof tops)[number];
  /** One take-off, and the one before it. */
  interface Step {
    top: Top;
    at: number;
    previous?: Step;
  }
  const cells = (t: Top, margin: number) => {
      const keys: string[] = [];
      for (
        let x = Math.floor((t.x0 - margin) / SIZE);
        x <= Math.floor((t.x1 + margin) / SIZE);
        x++
      )
        for (
          let z = Math.floor((t.z0 - margin) / SIZE);
          z <= Math.floor((t.z1 + margin) / SIZE);
          z++
        )
          keys.push(`${x},${z}`);
      return keys;
    },
    nearest = (a0: number, a1: number, b0: number, b1: number) =>
      b0 > a1
        ? [a1, b0]
        : b1 < a0
          ? [a0, b1]
          : [Math.max(a0, b0), Math.max(a0, b0)],
    /** Does the shortest hop from a to b pass through wall w? */
    crosses = (w: Top, a: Top, b: Top) => {
      const [ax, bx] = nearest(a.x0, a.x1, b.x0, b.x1),
        [az, bz] = nearest(a.z0, a.z1, b.z0, b.z1);
      let t0 = 0,
        t1 = 1;
      for (const [o, d, lo, hi] of [
        [ax!, bx! - ax!, w.x0, w.x1],
        [az!, bz! - az!, w.z0, w.z1],
      ] as const) {
        if (Math.abs(d) < 1e-9) {
          if (o <= lo || o >= hi) return false;
          continue;
        }
        t0 = Math.max(t0, Math.min((lo - o) / d, (hi - o) / d));
        t1 = Math.min(t1, Math.max((lo - o) / d, (hi - o) / d));
      }
      return t0 < t1;
    };
  tops.forEach((t, i) => {
    for (const key of cells(t, 0)) {
      const bucket = grid.get(key);
      if (bucket) bucket.push(i);
      else grid.set(key, [i]);
    }
  });
  // Inside a roofed room the way out is a doorway or a broken window. Those are
  // lower than any jump from the ground outside, which is searched anyway, so a
  // hop from the furniture through the wall or the ceiling is not a route.
  const closed = (level.rooms ?? []).flatMap((r) => {
      const roof = level.solids?.find((s) => s.id === `${r.id}/roof`),
        { min, max } = r.bounds;
      if (!roof) return [];
      // A gallery that runs through the walls keeps the room open aloft.
      const pierced = tops.some(
        (t) =>
          t.top > 3.6 &&
          t.top < max.y - 1 &&
          t.x0 < max.x - 1 &&
          t.x1 > min.x + 1 &&
          t.z0 < max.z - 1 &&
          t.z1 > min.z + 1 &&
          (t.x0 < min.x - 1 ||
            t.x1 > max.x + 1 ||
            t.z0 < min.z - 1 ||
            t.z1 > max.z + 1),
      );
      return pierced ? [] : [{ min, max }];
    }),
    room = tops.map((t) =>
      closed.findIndex(
        ({ min, max }) =>
          t.x0 > min.x - 0.1 &&
          t.x1 < max.x + 0.1 &&
          t.z0 > min.z - 0.1 &&
          t.z1 < max.z + 0.1 &&
          t.top < max.y - 0.1,
      ),
    );
  // Height a player can jump off from: a solid's top, or a point on its face.
  const launch = new Float64Array(tops.length).fill(-Infinity),
    from: (Step | undefined)[] = [],
    queue: number[] = [],
    found: string[] = [];
  const visit = (j: number, height: number, previous?: Step) => {
    const b = tops[j]!,
      onTop = b.foot - height <= b.rise,
      face =
        runnable.has(b.id) && !onTop
          ? Math.min(b.top - 0.5, height + JUMP + MOVE.wallRunRise)
          : -Infinity,
      next = onTop ? b.top : face;
    if (next === -Infinity || next < launch[j]! + 0.25) return;
    launch[j] = next;
    from[j] = { top: b, at: next, previous };
    queue.push(j);
  };
  tops.forEach((_, i) => visit(i, 0));
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!,
      a = tops[i]!;
    if (BOUNDARY.test(a.id)) {
      const chain: Step[] = [];
      for (let n = from[i]; n; n = n.previous) chain.push(n);
      found.push(
        `${chain[1]?.top.zone ?? a.zone} | ${chain
          .reverse()
          .map((t) => `${t.top.id}@${t.at.toFixed(1)}`)
          .join(' -> ')}`,
      );
      continue;
    }
    const height = launch[i]!,
      barriers = walls.filter((w) => w.top > height + JUMP);
    for (const key of cells(a, farthest))
      for (const j of grid.get(key) ?? []) {
        const b = tops[j]!;
        if (j === i || launch[j]! >= b.top) continue;
        if (room[i]! >= 0 && room[j] !== room[i]) continue;
        // Hanging on one wall of a room, the next wall of it is no way up.
        if (height < a.top && a.id.split('/')[0] === b.id.split('/')[0])
          continue;
        const rise = b.foot - height,
          gap = Math.hypot(
            Math.max(0, b.x0 - a.x1, a.x0 - b.x1),
            Math.max(0, b.z0 - a.z1, a.z0 - b.z1),
          );
        if (gap > reach(Math.min(rise, runnable.has(b.id) ? 0 : rise)))
          continue;
        if (rise > b.rise && !runnable.has(b.id)) continue;
        if (gap > 0.01 && barriers.some((w) => w !== b && crosses(w, a, b)))
          continue;
        visit(j, height, from[i]);
      }
  }
  return found;
}
/** Hand-placed equipment may stand on things but never inside them. Reports
 * every authored prop or fitting that cuts into another solid. */
export function overlapAudit(level: Level): string[] {
  const AUTHORED = /\/fitout$|^(story|network|pit|tunnel|run)\//,
    DEPTH = 0.05,
    solids = new Map((level.solids ?? []).map((s) => [s.id, s])),
    world = spatialWorld(0, level.colliders, 6),
    errors = new Set<string>();
  for (const c of level.colliders) {
    const s = solids.get(c.visualId ?? c.id);
    if (!s?.owner || !AUTHORED.test(s.owner)) continue;
    for (const o of world.query!(c.min.x, c.min.z, c.max.x, c.max.z)) {
      const other = solids.get(
        (o as (typeof level.colliders)[number]).visualId ?? o.id ?? '',
      );
      if (!other || other === s) continue;
      // Joinery of one piece of furniture may interlock.
      if (other.owner === s.owner && !s.prop && !other.prop) continue;
      const deep = (['x', 'y', 'z'] as const).every(
        (axis) =>
          Math.min(c.max[axis], o.max[axis]) -
            Math.max(c.min[axis], o.min[axis]) >
          DEPTH,
      );
      if (deep && !errors.has(`${other.zone} | ${other.id} cuts into ${s.id}`))
        errors.add(`${s.zone} | ${s.id} cuts into ${other.id}`);
    }
  }
  return [...errors];
}
