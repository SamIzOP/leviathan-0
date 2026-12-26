import type { LevelKit } from '../../level-kit';
import type { Arch, Face, Facade, Tier } from '../builder';
import type { DecalTile, FinishName, WindowTile } from '../finishes';
import { building, type BuildingSpec } from '../registry';
/** Repeated steelwork of Ash Transfer. Everything here is authored in world
 * coordinates: x east, z south, so `front` faces south and `left` faces west. */
export type Span = readonly [number, number];
export type P = [number, number, number];
export const ZONE = 'slag';
/** Register a building and hand back a frame whose local axes are the world. */
export function site(k: LevelKit, spec: BuildingSpec): Arch {
  return building(k, ZONE, spec).at(-spec.x, 0, -spec.z);
}
export interface Block {
  c: Arch;
  w: number;
  d: number;
  y0: number;
  y1: number;
  front: Facade;
  back: Facade;
  left: Facade;
  right: Facade;
}
/** Box mass given by its extents, with a facade on every side. Facade `u` is
 * measured from the middle of that side. */
export function block(
  a: Arch,
  name: string,
  x: Span,
  y: Span,
  z: Span,
  finish: FinishName,
  tone = 1.25,
): Block {
  const w = x[1] - x[0],
    d = z[1] - z[0],
    c = a.at((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2);
  c.box(name, 0, y[0], 0, w, y[1] - y[0], d, finish, { tone });
  return {
    c,
    w,
    d,
    y0: y[0],
    y1: y[1],
    front: c.face('front', d / 2),
    back: c.face('back', d / 2),
    left: c.face('left', w / 2),
    right: c.face('right', w / 2),
  };
}
const length = (b: Block, side: Face) =>
  side === 'left' || side === 'right' ? b.d : b.w;
/** Sheeted steel: lap joints at every `step`, corner flashings, a drip at the
 * foot and an eaves gutter, so a big corrugated wall reads as built in lifts. */
export function clad(
  b: Block,
  sides: Face[],
  step: number,
  finish: FinishName = 'iron',
) {
  for (const side of sides) {
    const f = b[side],
      w = length(b, side);
    for (let y = b.y0 + step; y < b.y1 - 0.6; y += step)
      f.trim(0, y, w, 0.12, 0.07, finish, { tone: 0.8 });
    f.trim(0, b.y0, w + 0.1, 0.28, 0.14, finish);
    f.trim(0, b.y1 - 0.3, w + 0.2, 0.34, 0.24, finish, { tier: 0 });
    for (const s of [-1, 1])
      f.trim(s * (w / 2 - 0.14), b.y0, 0.28, b.y1 - b.y0, 0.09, finish);
  }
}
/** A short band of small sashes with one shared sill and head. */
export function strip(
  f: Facade,
  u: number,
  y: number,
  tiles: WindowTile[],
  w = 1.3,
  h = 1.7,
  gap = 0.5,
  frame: FinishName = 'iron',
) {
  const n = tiles.length,
    total = n * w + (n - 1) * gap;
  tiles.forEach((tile, i) => {
    const at = u - total / 2 + w / 2 + i * (w + gap);
    // Clear of the lap joints that `clad` runs across the wall.
    f.window(at, y, w, h, tile, { out: 0.08 });
    if (i) f.trim(at - (w + gap) / 2, y, gap, h, 0.1, frame);
  });
  f.trim(u, y - 0.18, total + 0.4, 0.18, 0.2, frame);
  f.trim(u, y + h, total + 0.4, 0.2, 0.26, frame);
  for (const s of [-1, 1])
    f.trim(u + s * (total / 2 + 0.1), y, 0.2, h, 0.12, frame);
}
/** Run-off and grime in one call: [tile, u, y, w, h]. */
export function age(
  f: Facade,
  marks: [DecalTile, number, number, number, number][],
) {
  for (const [tile, u, y, w, h] of marks) f.decal(u, y, w, h, tile);
}
/** Inverted hopper: full mouth at the top, narrow outlet at `y`. */
export function hopper(
  a: Arch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  finish: FinishName,
  tone = 1,
) {
  a.trim('pyramid', x, y, z, w, h, d, finish, { rx: Math.PI, tier: 0, tone });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      a.bar(
        [x + (sx * w) / 2, y + h, z + (sz * d) / 2],
        [x + sx * w * 0.06, y + 0.15, z + sz * d * 0.06],
        0.16,
        'iron',
      );
  // Outlet box with its slide gate and hand lever.
  a.trim('box', x, y - 0.35, z, w * 0.2, 0.8, d * 0.2, 'iron');
  a.trim('box', x, y - 0.05, z, w * 0.32, 0.1, d * 0.24, 'rust', { tier: 2 });
}
/** Straight box member between two points that share x or share z, keeping its
 * own width and height: gallery walls, roofs and floors on an incline. */
export function slab(
  a: Arch,
  from: P,
  to: P,
  w: number,
  h: number,
  finish: FinishName,
  options: { tier?: Tier; tone?: number } = {},
) {
  const alongX = Math.abs(to[0] - from[0]) > Math.abs(to[2] - from[2]),
    i = alongX ? 0 : 2,
    [p, q] = from[i] < to[i] ? [from, to] : [to, from],
    rise = q[1] - p[1],
    len = Math.hypot(q[i] - p[i], rise),
    pitch = Math.asin(rise / len);
  a.trim(
    'box',
    (p[0] + q[0]) / 2,
    (p[1] + q[1]) / 2 - h / 2,
    (p[2] + q[2]) / 2,
    alongX ? len : w,
    h,
    alongX ? w : len,
    finish,
    { ...options, ...(alongX ? { rz: pitch } : { rx: -pitch }) },
  );
}
/** Enclosed conveyor gallery between two points on its floor line: sheeted
 * walls, an overhanging roof, a lattice floor truss and dirty side lights. */
export function gallery(
  a: Arch,
  from: P,
  to: P,
  options: {
    w?: number;
    h?: number;
    finish?: FinishName;
    /** Panel numbers whose sheeting has gone, showing the frame. */
    open?: number[];
  } = {},
) {
  const { w = 3, h = 2.9, finish = 'corrugatedDark', open = [] } = options,
    alongX = Math.abs(to[0] - from[0]) > Math.abs(to[2] - from[2]),
    run = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]),
    n = Math.max(2, Math.round(run / 4)),
    at = (t: number, up: number, side = 0): P => [
      from[0] + (to[0] - from[0]) * t + (alongX ? 0 : side),
      from[1] + (to[1] - from[1]) * t + up,
      from[2] + (to[2] - from[2]) * t + (alongX ? side : 0),
    ];
  slab(a, at(0, 0), at(1, 0), w, 0.3, 'iron', { tier: 0 });
  slab(a, at(-0.004, h + 0.1), at(1.004, h + 0.1), w + 0.5, 0.18, 'iron', {
    tier: 0,
    tone: 0.8,
  });
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n,
      mid = (t0 + t1) / 2;
    if (!open.includes(i))
      slab(a, at(t0, h / 2), at(t1, h / 2), w, h, finish, {
        tier: 0,
        tone: 0.9 + ((i * 7) % 4) * 0.06,
      });
    for (const s of [-1, 1]) {
      const e = s * (w / 2 + 0.04);
      a.bar(at(t0, -0.1, e), at(t0, h, e), 0.16, 'iron');
      // Truss below the floor.
      a.bar(at(t0, -0.1, e), at(mid, -1.1, e), 0.12, 'iron');
      a.bar(at(mid, -1.1, e), at(t1, -0.1, e), 0.12, 'iron');
      if (open.includes(i)) {
        a.bar(at(t0, 0, e), at(t1, h, e), 0.1, 'rust');
        continue;
      }
      if (i % 3 !== 2)
        slab(
          a,
          at(t0 + 0.2 / n, h * 0.6, e),
          at(t1 - 0.2 / n, h * 0.6, e),
          0.06,
          0.8,
          'iron',
          { tone: 0.35 },
        );
    }
    if (open.includes(i))
      slab(a, at(t0, 0.75), at(t1, 0.75), w * 0.45, 0.16, 'iron', {
        tone: 0.5,
      });
  }
  for (const s of [-1, 1])
    slab(
      a,
      at(0.5 / n, -1.1, s * (w / 2 + 0.04)),
      at(1 - 0.5 / n, -1.1, s * (w / 2 + 0.04)),
      0.16,
      0.16,
      'iron',
      { tier: 0 },
    );
}
/** Two-legged trestle bent under a gallery. `across` is the axis the legs are
 * spread on. Bracing starts above head height. */
export function trestle(
  a: Arch,
  x: number,
  z: number,
  top: number,
  spread: number,
  across: 'x' | 'z',
  base = 0,
) {
  const p = (s: number, y: number): P =>
    across === 'x' ? [x + s * spread, y, z] : [x, y, z + s * spread];
  for (const s of [-0.5, 0.5]) {
    const [lx, , lz] = p(s, 0);
    a.box('footing', lx, base, lz, 1.2, 0.5, 1.2, 'concrete');
    a.box('leg', lx, base + 0.5, lz, 0.5, top - base - 0.5, 0.5, 'iron');
  }
  const rows = Math.max(1, Math.round((top - base - 3.4) / 4.5)),
    step = (top - base - 3.4) / rows;
  for (let i = 0; i <= rows; i++) {
    const y = base + 3.4 + i * step;
    a.bar(p(-0.5, y), p(0.5, y), 0.26, 'iron', { tier: 0 });
    if (i === rows) break;
    a.bar(p(-0.5, y), p(0.5, y + step), 0.14, 'iron');
    a.bar(p(0.5, y), p(-0.5, y + step), 0.14, 'iron');
  }
}
/** Bare steel frame where sheeting has gone: posts, floor beams, bracing. */
export function skeleton(
  a: Arch,
  x: Span,
  y: Span,
  z: Span,
  posts: number,
  floors: number,
  finish: FinishName = 'rust',
) {
  const at = (s: Span, i: number, n: number) => s[0] + ((s[1] - s[0]) * i) / n,
    rows = Math.max(1, Math.round((z[1] - z[0]) / 4));
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= posts; i++)
      a.bar(
        [at(x, i, posts), y[0], at(z, j, rows)],
        [at(x, i, posts), y[1], at(z, j, rows)],
        0.32,
        finish,
        { tier: 0 },
      );
  for (let f = 1; f <= floors; f++) {
    const h = at(y, f, floors);
    for (let j = 0; j <= rows; j++)
      a.bar(
        [x[0], h, at(z, j, rows)],
        [x[1], h, at(z, j, rows)],
        0.28,
        finish,
        { tier: 0 },
      );
    for (let i = 0; i <= posts; i++)
      a.bar(
        [at(x, i, posts), h, z[0]],
        [at(x, i, posts), h, z[1]],
        0.24,
        finish,
        { tier: 0 },
      );
    a.bar(
      [x[0], at(y, f - 1, floors), z[1]],
      [at(x, 1, posts), h, z[1]],
      0.12,
      finish,
    );
    a.bar([x[0], at(y, f - 1, floors), z[0]], [x[0], h, z[1]], 0.12, finish);
  }
}
/** The same facade moved `d` metres away from its wall. */
export const off = (f: Facade, d: number): Facade =>
  f.arch.face(f.side, f.plane + d);
/** Railed walkway on brackets along a facade, high above reach. */
export function catwalk(
  f: Facade,
  u: Span,
  y: number,
  depth = 1.1,
  finish: FinishName = 'iron',
) {
  const w = u[1] - u[0],
    mid = (u[0] + u[1]) / 2,
    n = Math.max(1, Math.round(w / 3)),
    edge = off(f, depth - 0.08);
  f.trim(mid, y, w, 0.12, depth, finish, { tier: 0 });
  for (const h of [0.55, 1.05]) edge.trim(mid, y + h, w, 0.06, 0.05, finish);
  for (let i = 0; i <= n; i++) {
    const at = u[0] + (w * i) / n;
    f.trim(at, y - 0.7, 0.12, 0.7, depth * 0.4, finish);
    f.trim(at, y - 0.25, 0.1, 0.26, depth * 0.9, finish);
    edge.trim(at, y, 0.06, 1.1, 0.06, finish);
  }
}
/** Bolted pilaster row: brick or concrete strips with a base block and cap. */
export function pilasters(
  f: Facade,
  at: number[],
  y: Span,
  w: number,
  proud: number,
  finish: FinishName,
  cap: FinishName = 'trim',
) {
  for (const u of at) {
    f.trim(u, y[0], w, y[1] - y[0], proud, finish, { tier: 0 });
    f.trim(u, y[0], w + 0.3, 1.1, Math.min(0.34, proud + 0.1), cap);
    f.trim(u, y[1] - 0.5, w + 0.3, 0.5, proud + 0.14, cap);
  }
}
/** Damp plinth course, broken at each door [u, width] (left to right) so that
 * the leaf reaches the ground. */
export function plinth(
  f: Facade,
  w: number,
  h: number,
  proud: number,
  doors: readonly (readonly [number, number])[],
) {
  let from = -w / 2;
  for (const [u, gap] of [...doors, [w / 2, 0] as const]) {
    const to = u - gap / 2;
    f.trim((from + to) / 2, 0, to - from, h, proud, 'concreteDark', {
      tier: 0,
    });
    from = to + gap;
  }
}
/** Round roof ventilator with a conical hat. */
export function cowl(a: Arch, x: number, y: number, z: number, d = 1.5) {
  a.trim('cylinder', x, y, z, d, d * 1.1, d, 'iron', { tier: 0 });
  a.trim('cone', x, y + d * 1.1, z, d * 1.6, d * 0.6, d * 1.6, 'iron', {
    tier: 0,
    tone: 0.8,
  });
}
/** Straight ladder with safety hoops, standing off a wall from `y0` up. */
export function ladder(f: Facade, u: number, y0: number, y1: number) {
  const rail = off(f, 0.22);
  for (const s of [-1, 1])
    rail.trim(u + s * 0.25, y0, 0.07, y1 - y0, 0.07, 'iron');
  for (let y = y0 + 0.4; y < y1; y += 0.45)
    rail.trim(u, y, 0.5, 0.04, 0.05, 'iron', { tier: 2 });
  for (let y = y0 + 0.2; y < y1; y += 3)
    f.trim(u, y, 0.6, 0.08, 0.26, 'iron', { tier: 2 });
  for (const [s, d] of [
    [-0.4, 0.45],
    [0, 0.8],
    [0.4, 0.45],
  ] as const)
    off(f, d).trim(u + s, y0 + 2.2, 0.05, y1 - y0 - 2, 0.05, 'iron');
  for (let y = y0 + 2.2; y < y1; y += 1.6)
    off(f, 0.08).shape('ring', u, y, 0.84, 0.07, 0.84, 'iron', { tier: 2 });
}
/** Enamel sign on a timber board that stands clear of the pilasters. */
export function board(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  text: string,
  proud = 0.4,
) {
  f.trim(u, y - 0.12, w + 0.3, h + 0.24, proud, 'iron', { tier: 0 });
  f.text(u, y, w, h, text, { plate: true, out: proud + 0.02 });
}
/** Line of rivet heads, close detail only. */
export function rivets(f: Facade, u: Span, y: number, n: number) {
  for (let i = 0; i < n; i++)
    f.trim(
      n > 1 ? u[0] + ((u[1] - u[0]) * i) / (n - 1) : u[0],
      y,
      0.09,
      0.09,
      0.05,
      'iron',
      { tier: 2, tone: 1.3 },
    );
}
/** What makes a door tile read as a door up close: strap hinges, pull, worn
 * step, conduit and a caged bulkhead lamp over the head. */
export function doorset(f: Facade, u: number, w: number, h: number) {
  f.trim(u, 0, w + 0.5, 0.14, 0.34, 'concrete', { tone: 0.9 });
  for (const y of [0.45, h * 0.5, h - 0.5])
    f.trim(u - w * 0.27, y, w * 0.42, 0.08, 0.06, 'iron', { tier: 2 });
  f.trim(u + w * 0.34, 1, 0.06, 0.4, 0.1, 'steelPale', { tier: 2 });
  const lamp = h + 0.52;
  f.trim(u, lamp + 0.16, 0.1, 0.1, 0.34, 'iron', { tier: 2 });
  f.trim(u, lamp, 0.3, 0.18, 0.32, 'steelPale', { tier: 2 });
  f.trim(u + w / 2 + 0.55, 1.2, 0.05, h + 1.4, 0.06, 'iron', { tier: 2 });
  f.trim(u + w / 2 + 0.55, 1.1, 0.24, 0.34, 0.16, 'steel', { tier: 2 });
}
/** Bolted base plate and splice plates on a steel leg standing at (x, z). */
export function legIron(
  a: Arch,
  x: number,
  z: number,
  foot: number,
  w: number,
) {
  a.trim('box', x, foot, z, w + 0.3, 0.07, w + 0.3, 'rust', { tier: 2 });
  for (const side of ['front', 'back', 'left', 'right'] as const) {
    const f = a.at(x, 0, z).face(side, w / 2);
    f.trim(0, foot + 1.7, w * 0.8, 0.7, 0.03, 'plate', { tier: 2 });
    for (const y of [foot + 0.2, foot + 1.8, foot + 2.22])
      rivets(f, [-w * 0.3, w * 0.3], y, 2);
  }
}
