import type { Arch, Facade, Tier, Turn } from '../builder';
import type { DecalTile, FinishName, WindowTile } from '../finishes';
/** Shared vocabulary of the workers' housing: rows of small windows, pots,
 * slate slopes, galleries, closet wings. Compositions live in the callers. */
export type Point = [number, number, number];
/** How far plinth courses stand off a wall. Doors and damp sit just proud. */
export const PLINTH = 0.07;
const TILE: Record<string, WindowTile> = {
  p: 'pair',
  P: 'pairBoarded',
  s: 'sash',
  S: 'sashBroken',
  B: 'sashBoarded',
  x: 'bricked',
  v: 'void',
  l: 'louvre',
  g: 'grid',
  G: 'gridBroken',
  d: 'plankDoor',
  D: 'steelDoor',
  h: 'shutter',
};
/** The wall facing quarter `q` of `a`, `plane` metres from its origin. The
 * returned facade is always a 'front', so sloped shapes keep their meaning. */
export const wall = (a: Arch, q: Turn, plane: number): Facade =>
  a.at(0, 0, 0, q).face('front', plane);
export interface RowOptions {
  w?: number;
  h?: number;
  frame?: FinishName;
  /** Continuous sill course under the whole row (default), or none. */
  sill?: boolean;
  /** Lintel over every window (default), a round arch, or nothing. */
  head?: 'flat' | 'arch' | 'none';
  /** Jambs as well: for the rows a player looks straight at. */
  full?: boolean;
  /** Top of a course below the row; the streaks stop there. */
  foot?: number;
  tone?: number;
  tier?: Tier;
}
/** Framed opening: head and sill carry to mid distance, jambs are close detail. */
export function pane(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  tile: WindowTile,
  o: { frame?: FinishName; arch?: boolean; tone?: number; proud?: number } = {},
) {
  const { frame = 'trim', proud = 0.15 } = o,
    jamb = Math.min(0.26, w * 0.15);
  f.window(u, y, w, h, tile, { tone: o.tone });
  for (const s of [-1, 1])
    f.trim(u + (s * (w + jamb)) / 2, y, jamb, h, proud, frame, { tier: 2 });
  if (o.arch) {
    f.shape('archFill', u, y + h, w, w * 0.5, 0.03, 'iron');
    f.shape('archRing', u, y + h, w * 1.22, w * 0.61, proud + 0.05, frame);
  } else f.trim(u, y + h, w + jamb * 2, 0.28, proud + 0.05, frame);
  f.trim(u, y - 0.2, w + jamb * 2.6, 0.2, proud + 0.1, frame, { tier: 2 });
}
/** One storey of openings, written as a pattern: one character per bay (see
 * TILE), a dot for a blind bay. */
export function row(
  f: Facade,
  u: number,
  width: number,
  y: number,
  pattern: string,
  o: RowOptions = {},
) {
  const { w = 1.1, h = 1.65, frame = 'trim', head = 'flat', tier = 1 } = o,
    step = width / pattern.length;
  [...pattern].forEach((c, i) => {
    const tile = TILE[c];
    if (!tile) return;
    const at = u - width / 2 + (i + 0.5) * step,
      tone = (o.tone ?? 1) * (0.82 + ((i * 7 + Math.round(y)) % 5) * 0.09);
    if (o.full && tile === 'plankDoor') {
      door(f, at, { w: Math.min(w, 1.15), frame, tone });
      return;
    }
    if (o.full) {
      pane(f, at, y, w, h, tile, { frame, tone, arch: head === 'arch' });
      return;
    }
    f.window(at, y, w, h, tile, { tone });
    if (head === 'flat')
      f.trim(at, y + h, w + 0.34, 0.24, 0.13, frame, { tier });
    if (head === 'arch')
      f.shape('archRing', at, y + h - 0.02, w + 0.4, w / 2, 0.14, frame, {
        tier,
      });
    if ((i * 5 + Math.round(y * 3)) % 4 === 0) {
      const low = Math.max(o.foot ?? 0, y - 2);
      f.decal(
        at,
        low,
        w * 1.3,
        y - 0.1 - low,
        (i + Math.round(y)) % 3 ? 'streakA' : 'streakB',
      );
    }
  });
  if (o.sill !== false && !o.full)
    f.trim(u, y - 0.18, width - 0.1, 0.18, 0.16, frame, { tier });
}
/** Slate slab laid on one side of a gable whose ridge runs along z (`side` +-1). */
function slope(
  a: Arch,
  side: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  finish: FinishName,
  over: number,
  t: number,
) {
  const angle = Math.atan2(h, w / 2),
    length = Math.hypot(w / 2, h) + over,
    cx = w / 4 + (Math.cos(angle) * over) / 2 + (Math.sin(angle) * t) / 2,
    cy = h / 2 - (Math.sin(angle) * over) / 2 + (Math.cos(angle) * t) / 2;
  a.trim('box', x + side * cx, y + cy - t / 2, z, length, t, d, finish, {
    tier: 0,
    rz: -side * angle,
  });
}
/** Masonry gable (ridge along z) under two overhanging slate slopes. */
export function gable(
  a: Arch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  finish: FinishName,
  slate: FinishName = 'slate',
  o: { over?: number; t?: number; lap?: number; far?: boolean } = {},
) {
  // Roofs on the boundary walls are scenery: no colliders up there to climb.
  if (o.far) a.trim('prismZ', x, y, z, w, h, d, finish, { tier: 0 });
  else a.mass('gable', 'prismZ', x, y, z, w, h, d, finish);
  for (const s of [-1, 1])
    slope(
      a,
      s,
      x,
      y,
      z,
      w,
      h,
      d + (o.lap ?? 0.35) * 2,
      slate,
      o.over ?? 0.35,
      o.t ?? 0.16,
    );
}
/** Chimney stack with corbelled cap and a line of clay pots. */
export function stack(
  a: Arch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  pots: number,
  finish: FinishName = 'brickSoot',
  tier: Tier = 1,
) {
  a.box('stack', x, y, z, w, h, d, finish);
  if (tier)
    a.trim('box', x, y + h - 0.75, z, w + 0.22, 0.28, d + 0.22, finish, {
      tier,
    });
  a.trim('box', x, y + h - 0.02, z, w + 0.3, 0.2, d + 0.3, 'concrete', {
    tier,
  });
  const along = w >= d,
    run = (along ? w : d) - 0.4;
  for (let i = 0; i < pots; i++) {
    const t = pots === 1 ? 0 : (i / (pots - 1) - 0.5) * run,
      tall = 0.8 + ((i * 3 + Math.round(x)) % 3) * 0.18;
    a.trim(
      tier ? 'frustum:0.72' : 'taper',
      x + (along ? t : 0),
      y + h + 0.16,
      z + (along ? 0 : t),
      0.38,
      tall,
      0.38,
      i % 3 === 1 ? 'brickPale' : 'brick',
      // Every other pot is dropped in the distance.
      { tier: tier || ((i % 2) as Tier) },
    );
  }
}
/** Lead-cheeked dormer standing `depth` proud of the plane of `f`. */
export function dormer(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  depth: number,
  tile: WindowTile = 'pair',
) {
  f.trim(u, y, w, h, depth, 'slate', { tier: 0 });
  f.window(u, y + 0.25, w - 0.45, h - 0.4, tile, { out: depth + 0.03 });
  f.shape('prismZ', u, y + h, w + 0.4, w * 0.42, depth + 0.3, 'slate', {
    tier: 0,
  });
}
/** `lean` shifts the rust off the pipe where a pier or neighbour hides it. */
export function downpipe(
  f: Facade,
  u: number,
  y0: number,
  y1: number,
  lean = 0,
) {
  f.trim(u, y0, 0.13, y1 - y0, 0.17, 'iron');
  f.trim(u, y1 - 0.3, 0.4, 0.36, 0.3, 'iron', { tier: 2 });
  f.decal(u + lean, y0 + (y1 - y0) * 0.35, 1.1, 3.2, 'rustStreak');
}
/** Iron railing between two points (level or sloping), feet at the given y. */
export function railing(
  a: Arch,
  from: Point,
  to: Point,
  o: { h?: number; post?: number; bars?: number; tier?: Tier } = {},
) {
  const { h = 1.05, post = 2, bars = 0, tier = 1 } = o,
    run = Math.hypot(to[0] - from[0], to[2] - from[2]),
    at = (t: number, up: number): Point => [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t + up,
      from[2] + (to[2] - from[2]) * t,
    ];
  a.bar(at(0, h), at(1, h), 0.08, 'iron', { tier });
  a.bar(at(0, h * 0.52), at(1, h * 0.52), 0.05, 'iron', { tier: 2 });
  const n = Math.max(1, Math.round(run / post));
  for (let i = 0; i <= n; i++)
    a.bar(at(i / n, 0), at(i / n, h), 0.07, 'iron', { tier: 2 });
  const m = bars ? Math.round(run / bars) : 0;
  for (let i = 1; i < m; i++)
    a.bar(at(i / m, 0.04), at(i / m, h), 0.026, 'iron', { tier: 2 });
}
/** Access gallery: slab, channel edge, wall brackets and a front railing. */
export function gallery(
  f: Facade,
  u: number,
  width: number,
  y: number,
  depth: number,
  o: { bay?: number; bars?: number; brackets?: boolean } = {},
) {
  const a = f.arch,
    z = f.plane + depth,
    bay = o.bay ?? 3.6;
  f.mass('gallery', 'box', u, y - 0.2, width, 0.2, depth, 'concreteDark');
  a.trim('box', u, y - 0.34, z, width, 0.3, 0.12, 'iron', { tier: 0 });
  railing(a, [u - width / 2, y, z - 0.06], [u + width / 2, y, z - 0.06], {
    bars: o.bars,
    post: bay / 2,
  });
  if (o.brackets === false) return;
  const n = Math.max(1, Math.round(width / bay));
  for (let i = 0; i <= n; i++) {
    const x = u - width / 2 + 0.12 + (i * (width - 0.24)) / n;
    a.bar([x, y - 1.35, f.plane], [x, y - 0.24, z - 0.2], 0.1, 'iron');
  }
}
/** Narrow projecting closet stack: one tiny window per half landing. */
export function closets(
  f: Facade,
  u: number,
  w: number,
  depth: number,
  h: number,
  finish: FinishName,
  first = 2.4,
) {
  f.mass('closets', 'box', u, 0, w, h, depth, finish);
  f.shape('shedN', u, h, w + 0.3, 1.2, depth + 0.25, 'slate', { tier: 0 });
  const front = f.arch.face('front', f.plane + depth);
  for (let y = first, i = 0; y < h - 1.4; y += 3.45, i++) {
    front.window(u - w * 0.18, y, 0.55, 0.85, i % 3 === 1 ? 'louvre' : 'pair');
    front.trim(u - w * 0.18, y - 0.14, 0.8, 0.14, 0.12, 'trim', { tier: 2 });
    if (i % 2) front.decal(u, y - 2, w * 0.9, 2.2, 'streakA');
  }
  front.trim(u, 0, w + 0.16, 0.7, PLINTH, 'concreteDark');
  front.decal(u, 0.05, w, 2.1, 'damp', { out: PLINTH + 0.03 });
  downpipe(front, u + w * 0.32, 0, h - 0.2);
}
/** Projecting window stack on corbels with a lead roof. */
export function oriel(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  depth: number,
  finish: FinishName,
  tiles: WindowTile[],
) {
  const a = f.arch,
    front = a.face('front', f.plane + depth),
    step = h / tiles.length;
  f.mass('oriel', 'box', u, y, w, h, depth, finish);
  f.shape('shedN', u, y + h, w + 0.3, 1, depth + 0.2, 'slate', { tier: 0 });
  // Two oversailing courses carry it.
  for (const i of [0, 2])
    f.trim(
      u,
      y - 0.75 + i * 0.25,
      w - 0.7 + i * 0.3,
      0.27,
      depth * (0.3 + i * 0.28),
      'trim',
      { tier: 0 },
    );
  tiles.forEach((tile, i) => {
    const at = y + i * step + 0.75;
    front.window(u, at, w - 0.7, step - 1.35, tile);
    front.trim(u, at - 0.16, w + 0.12, 0.16, 0.12, 'trim');
    front.trim(u, at + step - 1.35, w + 0.12, 0.2, 0.1, 'trim');
  });
}
/** Front door: step, jambs, lintel and an optional hood on brackets. */
export function door(
  f: Facade,
  u: number,
  o: {
    w?: number;
    h?: number;
    tile?: WindowTile;
    hood?: 'slab' | 'gable';
    frame?: FinishName;
    tone?: number;
    /** How far the leaf stands off the wall, to clear a deeper plinth. */
    out?: number;
  } = {},
) {
  const {
    w = 1.05,
    h = 2.25,
    tile = 'plankDoor',
    frame = 'trim',
    out = PLINTH + 0.02,
  } = o;
  f.mass('step', 'box', u, 0, w + 0.7, 0.16, 0.55, 'concrete');
  f.window(u, 0.16, w, h, tile, { tone: o.tone, out });
  if (o.out) f.trim(u, 0.16, w, h, out - 0.02, frame);
  for (const s of [-1, 1])
    f.trim(u + s * (w / 2 + 0.11), 0.16, 0.22, h, out + 0.05, frame, {
      tier: 2,
    });
  f.trim(u, 0.16 + h, w + 0.5, 0.3, out + 0.09, frame);
  if (!o.hood) return;
  if (o.hood === 'slab')
    f.trim(u, 2.98, w + 0.9, 0.12, 0.75, 'slate', { tier: 1 });
  else f.shape('prismZ', u, 2.98, w + 1, 0.6, 0.85, 'slate', { tier: 1 });
  for (const s of [-1, 1])
    f.arch.bar(
      [u + s * (w / 2 + 0.2), 2.66, f.plane + 0.1],
      [u + s * (w / 2 + 0.2), 3, f.plane + 0.6],
      0.09,
      'timber',
      { tier: 2 },
    );
}
/** Washing left out in the rain: a sagging line with a few grey sheets. */
export function washing(a: Arch, from: Point, to: Point, sheets: string) {
  const sag = 0.35,
    n = 4,
    at = (t: number): Point => [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t),
      from[2] + (to[2] - from[2]) * t,
    ],
    heading = Math.atan2(to[0] - from[0], to[2] - from[2]) - Math.PI / 2;
  for (let i = 0; i < n; i++) a.bar(at(i / n), at((i + 1) / n), 0.045, 'iron');
  [...sheets].forEach((c, i) => {
    if (c === '.') return;
    const t = (i + 0.7) / (sheets.length + 0.4),
      [x, y, z] = at(t),
      long = c === 'l',
      h = long ? 1.7 : 0.95;
    a.trim('box', x, y - h, z, long ? 1.25 : 0.7, h, 0.04, 'render', {
      ry: heading,
      tone: 0.62 + ((i * 3) % 4) * 0.1,
      rz: 0.03 * ((i % 3) - 1),
    });
  });
}
/** Slab of mansard: steep slate front, flat behind, optional second slope. */
export function mansard(
  a: Arch,
  x: number,
  y: number,
  w: number,
  h: number,
  back: number,
  front: number,
  run: number,
  both = false,
  far = false,
) {
  const inner = back + (both ? run : 0);
  if (far) {
    a.trim(
      'box',
      x,
      y,
      (inner + front - run) / 2,
      w - 0.02,
      h,
      front - run - inner,
      'slate',
      { tier: 0 },
    );
    a.trim('shedN', x, y, front - run / 2, w, h, run, 'slate', { tier: 0 });
  } else {
    a.box(
      'roof-core',
      x,
      y,
      (inner + front - run) / 2,
      w - 0.02,
      h,
      front - run - inner,
      'slate',
    );
    a.mass('mansard', 'shedN', x, y, front - run / 2, w, h, run, 'slate');
  }
  if (both)
    a.mass('mansard', 'shedS', x, y, back + run / 2, w, h, run, 'slate');
  a.trim(
    'box',
    x,
    y + h - 0.06,
    front - run - 0.05,
    w + 0.1,
    0.24,
    0.4,
    'trim',
    { tier: 0 },
  );
  if (both)
    a.trim(
      'box',
      x,
      y + h - 0.06,
      back + run + 0.05,
      w + 0.1,
      0.24,
      0.4,
      'trim',
      { tier: 0 },
    );
}
/** Crow-stepped gable parapet of `n` steps on top of a wall `w` wide. */
export function crowSteps(
  a: Arch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  n: number,
  finish: FinishName,
) {
  for (let i = 0; i < n; i++) {
    const width = w * (1 - i / n);
    a.box('crow-step', x, y + (i * h) / n, z, width, h / n, d, finish);
    a.trim(
      'box',
      x,
      y + ((i + 1) * h) / n - 0.02,
      z,
      width + 0.14,
      0.14,
      d + 0.16,
      'trim',
      { tier: 1 },
    );
  }
}
/** Soot, damp and patches along the foot of a wall. `skip` lists the patches,
 * from the left, that would lie behind something standing there. */
export function grime(
  f: Facade,
  u: number,
  width: number,
  seed = 0,
  out = 0.04,
  skip: number[] = [],
) {
  const kinds: DecalTile[] = [
    'damp',
    'streakB',
    'damp',
    'spall',
    'damp',
    'crack',
  ];
  for (let i = 0; i * 3.4 < width - 2; i++) {
    if (skip.includes(i)) continue;
    const tile = kinds[(i * 5 + seed) % kinds.length]!,
      small = tile === 'spall';
    f.decal(
      u - width / 2 + 1.7 + i * 3.4,
      small ? 1.2 + ((i + seed) % 3) : 0.05,
      small ? 1.1 : 3.2,
      small ? 0.9 : tile === 'crack' ? 3.4 : 2.1,
      tile,
      { tier: small ? 2 : 1, out: small ? 0.04 : out },
    );
  }
}
/** Fallen masonry: low broken lumps scattered by the golden angle, all under
 * ankle height, so they need no collision. */
export function debris(a: Arch, x: number, z: number, r: number, n: number) {
  for (let i = 0; i < n; i++) {
    const t = i * 2.399 + x,
      q = r * Math.sqrt((i + 0.4) / n),
      s = 0.35 + ((i * 7) % 5) * 0.17;
    a.trim(
      'box',
      x + Math.sin(t) * q,
      0,
      z + Math.cos(t) * q,
      s,
      0.1 + ((i * 3) % 4) * 0.055,
      s * (0.5 + ((i * 5) % 3) * 0.22),
      (['brick', 'concreteDark', 'brickSoot', 'brickPale', 'timber'] as const)[
        i % 5
      ]!,
      { ry: i * 1.3, tier: i % 3 ? 2 : 1 },
    );
  }
}
