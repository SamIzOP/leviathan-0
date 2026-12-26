import type { Arch, Facade, Tier } from '../builder';
import type { FinishName, WindowTile } from '../finishes';
/** Shared pieces of the Vesper Core plant: battered masonry, lattice steel,
 * rounded vessels and wrecked structure. */
export type P3 = [number, number, number];
type Bar = { tier?: Tier; tone?: number };
/** Battered buttress: a solid foot too high to climb, then a slope that dies
 * into the wall at `h`. */
export function buttress(
  f: Facade,
  u: number,
  w: number,
  h: number,
  depth: number,
  finish: FinishName,
  {
    foot = 5.2,
    tone,
    core = true,
  }: { foot?: number; tone?: number; core?: boolean } = {},
) {
  f.mass('buttress', 'box', u, 0, w, foot, depth, finish, { tone });
  // No solid core where its top would be a step in a climb.
  if (core)
    f.mass(
      'buttress-core',
      'box',
      u,
      foot,
      w * 0.9,
      (h - foot) * 0.5,
      depth * 0.42,
      finish,
      { tone },
    );
  f.shape('shedN', u, foot, w, h - foot, depth, finish, { tier: 0, tone });
  f.trim(u, 0, w + 0.36, 0.7, depth + 0.18, 'concreteDark');
  f.trim(u, foot - 0.12, w + 0.16, 0.24, depth + 0.1, 'concrete', {
    tone: 0.8,
  });
}
/** Ground-floor door on the face of its own frame block: a door drawn on the
 * wall would lose its foot behind the plinth course (0.3 proud). */
export function door(
  f: Facade,
  u: number,
  w: number,
  h: number,
  tile: WindowTile,
  {
    frame = 'concreteDark',
    width = w + 0.8,
    head = 0.35,
    tier,
  }: { frame?: FinishName; width?: number; head?: number; tier?: Tier } = {},
) {
  f.trim(u, 0, width, h + head, 0.32, frame, { tier });
  f.window(u, 0, w, h, tile, { out: 0.34 });
}
/** Blind or black arch: rectangle to the springing, half-round head, ring. */
export function blindArch(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  options: {
    fill?: WindowTile;
    frame?: FinishName;
    proud?: number;
    tone?: number;
    /** Leave the rectangle out where a real recess sits below the springing. */
    headOnly?: boolean;
    key?: boolean;
    tier?: Tier;
  } = {},
) {
  const { fill = 'void', frame = 'concrete', proud = 0.24, tone } = options,
    r = w / 2,
    spring = y + h - r,
    bar = Math.min(0.7, w * 0.11),
    tier = options.tier ?? 1;
  if (!options.headOnly) {
    f.window(u, y, w, spring - y, fill, { tone });
    for (const s of [-1, 1])
      f.trim(u + (s * (w + bar)) / 2, y, bar, spring - y, proud, frame, {
        tier: 1,
      });
  }
  f.shape('archFill', u, spring, w, r, 0.05, 'iron', { tier, tone: 0.22 });
  f.shape('archRing', u, spring, w + bar * 2, r + bar, proud, frame, { tier });
  for (const s of [-1, 1])
    f.trim(
      u + (s * (w + bar)) / 2,
      spring - 0.3,
      bar * 1.5,
      0.45,
      proud + 0.12,
      frame,
    );
  if (options.key !== false)
    f.trim(u, y + h - bar * 0.3, bar * 1.1, bar * 1.7, proud + 0.14, frame);
}
/** Closed polygon of bars: hoops, bustle pipes, handrails round a vessel. */
export function hoop(
  a: Arch,
  x: number,
  y: number,
  z: number,
  r: number,
  n: number,
  t: number,
  finish: FinishName,
  o: Bar & { round?: boolean; from?: number; to?: number } = {},
) {
  const at = (i: number): P3 => {
    const q = ((i + 0.5) / n) * Math.PI * 2;
    return [x + Math.sin(q) * r, y, z + Math.cos(q) * r];
  };
  for (let i = o.from ?? 0; i < (o.to ?? n); i++)
    a.bar(at(i), at(i + 1), t, finish, o);
}
/** Riveted band standing proud of a round shell. */
export const band = (
  a: Arch,
  x: number,
  y: number,
  z: number,
  d: number,
  h: number,
  finish: FinishName,
  tier: Tier = 1,
) => a.trim('cylinder', x, y, z, d, h, d, finish, { tier });
/** Service gallery round a vessel: deck, brackets, rails. */
export function ringPlatform(
  a: Arch,
  x: number,
  y: number,
  z: number,
  shell: number,
  out: number,
  options: { tier?: Tier; n?: number; finish?: FinishName } = {},
) {
  const d = shell + out * 2,
    n = options.n ?? 10,
    r = d / 2 - 0.1;
  a.trim('cylinder', x, y, z, d, 0.28, d, options.finish ?? 'plate', {
    tier: options.tier ?? 0,
  });
  hoop(a, x, y + 1.3, z, r, n, 0.09, 'iron');
  hoop(a, x, y + 0.8, z, r, n, 0.06, 'iron', { tier: 2 });
  for (let i = 0; i < n; i++) {
    const q = ((i + 0.5) / n) * Math.PI * 2,
      sx = Math.sin(q),
      sz = Math.cos(q);
    a.bar(
      [x + sx * r, y + 0.2, z + sz * r],
      [x + sx * r, y + 1.35, z + sz * r],
      0.08,
      'iron',
    );
    if (i % 2)
      a.bar(
        [x + (sx * d) / 2.1, y, z + (sz * d) / 2.1],
        [x + (sx * shell) / 2.05, y - out * 1.1, z + (sz * shell) / 2.05],
        0.18,
        'iron',
      );
  }
}
/** Handrail along a polyline standing on `y`. */
export function handrail(a: Arch, points: [number, number][], y: number) {
  points.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = points[i]!,
      n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4));
    for (const h of [0.6, 1.15])
      a.bar([x0, y + h, z0], [x1, y + h, z1], 0.07, 'iron', { tier: 2 });
    for (let j = 0; j <= n; j++) {
      const x = x0 + ((x1 - x0) * j) / n,
        z = z0 + ((z1 - z0) * j) / n;
      a.bar([x, y - 0.05, z], [x, y + 1.18, z], 0.07, 'iron', { tier: 2 });
    }
  });
}
/** Caged ladder against a wall or shell; starts above reach. */
export function ladder(
  a: Arch,
  x: number,
  y0: number,
  y1: number,
  z: number,
  /** Unit direction away from the wall. */
  [ox, oz]: [number, number] = [0, 1],
) {
  const [sx, sz] = [oz, -ox];
  for (const s of [-0.28, 0.28])
    a.bar(
      [x + sx * s, y0, z + sz * s],
      [x + sx * s, y1, z + sz * s],
      0.08,
      'rust',
    );
  for (let y = y0 + 0.4; y < y1; y += 0.6)
    a.bar(
      [x - sx * 0.28, y, z - sz * 0.28],
      [x + sx * 0.28, y, z + sz * 0.28],
      0.05,
      'iron',
      { tier: 2 },
    );
  for (let y = y0 + 2.4; y < y1; y += 2.2) {
    const c: P3[] = [
      [x + sx * 0.4, y, z + sz * 0.4],
      [x + sx * 0.36 + ox * 0.7, y, z + sz * 0.36 + oz * 0.7],
      [x - sx * 0.36 + ox * 0.7, y, z - sz * 0.36 + oz * 0.7],
      [x - sx * 0.4, y, z - sz * 0.4],
    ];
    for (let i = 1; i < 4; i++)
      a.bar(c[i - 1]!, c[i]!, 0.06, 'iron', { tier: 2 });
  }
}
/** Four solid legs with X bracing on every side, above head height. */
export function trestle(
  a: Arch,
  x: number,
  z: number,
  w: number,
  d: number,
  y0: number,
  y1: number,
  leg: number,
  finish: FinishName,
  options: { panel?: number; tier?: Tier; from?: number; tone?: number } = {},
) {
  const { panel = 5, tier = 0, from = y0 + 3, tone } = options,
    n = Math.max(1, Math.round((y1 - from) / panel)),
    t = leg * 0.42;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      a.box(
        'leg',
        x + (sx * w) / 2,
        y0,
        z + (sz * d) / 2,
        leg,
        y1 - y0,
        leg,
        finish,
        { tone },
      );
  for (let i = 0; i < n; i++) {
    const lo = from + ((y1 - from) * i) / n,
      hi = from + ((y1 - from) * (i + 1)) / n;
    for (const s of [-1, 1]) {
      const q = (s * d) / 2,
        p = (s * w) / 2;
      a.bar([x - w / 2, lo, z + q], [x + w / 2, hi, z + q], t, finish, {
        tier,
        tone,
      });
      a.bar([x + w / 2, lo, z + q], [x - w / 2, hi, z + q], t, finish, {
        tier,
        tone,
      });
      a.bar([x + p, lo, z - d / 2], [x + p, hi, z + d / 2], t, finish, {
        tier,
        tone,
      });
      a.bar([x - w / 2, hi, z + q], [x + w / 2, hi, z + q], t * 1.2, finish, {
        tone,
      });
      a.bar([x + p, hi, z - d / 2], [x + p, hi, z + d / 2], t * 1.2, finish, {
        tone,
      });
    }
  }
}
/** Planar truss from p to q with a parallel top chord `depth` above. */
export function truss(
  a: Arch,
  p: P3,
  q: P3,
  depth: number,
  panels: number,
  t: number,
  finish: FinishName,
  o: Bar = {},
) {
  const at = (i: number, up: number): P3 => [
    p[0] + ((q[0] - p[0]) * i) / panels,
    p[1] + ((q[1] - p[1]) * i) / panels + up,
    p[2] + ((q[2] - p[2]) * i) / panels,
  ];
  a.bar(p, q, t, finish, o);
  a.bar(at(0, depth), at(panels, depth), t, finish, o);
  for (let i = 0; i <= panels; i++) {
    a.bar(at(i, 0), at(i, depth), t * 0.7, finish, o);
    if (i < panels)
      a.bar(
        at(i, i % 2 ? depth : 0),
        at(i + 1, i % 2 ? 0 : depth),
        t * 0.7,
        finish,
        o,
      );
  }
}
/** Two thick roof slopes with an overhang on top of a prism of masonry, so the
 * gable stays wall and the roof has an edge. Ridge along local z or x. */
export function gableRoof(
  a: Arch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  length: number,
  gable: FinishName,
  roof: FinishName,
  options: {
    axis?: 'x' | 'z';
    over?: number;
    thick?: number;
    tone?: number;
  } = {},
) {
  const { axis = 'z', over = 0.8, thick = 0.32, tone } = options,
    slope = Math.atan2(h, w / 2),
    run = Math.hypot(h, w / 2) + over,
    // Slab centre: halfway down the slope, lifted by half its thickness.
    cx = Math.cos(slope) * (run / 2) - Math.sin(slope) * -(thick / 2),
    cy = h - Math.sin(slope) * (run / 2) + Math.cos(slope) * (thick / 2);
  a.mass(
    'gable',
    axis === 'z' ? 'prismZ' : 'prismX',
    x,
    y,
    z,
    axis === 'z' ? w : length,
    h,
    axis === 'z' ? length : w,
    gable,
    { tone },
  );
  for (const s of [-1, 1])
    if (axis === 'z')
      a.trim(
        'box',
        x + s * cx,
        y + cy - thick / 2,
        z,
        run,
        thick,
        length + over * 2,
        roof,
        { tier: 0, rz: -s * slope, tone },
      );
    else
      a.trim(
        'box',
        x,
        y + cy - thick / 2,
        z + s * cx,
        length + over * 2,
        thick,
        run,
        roof,
        { tier: 0, rx: s * slope, tone },
      );
  // Ridge capping.
  if (axis === 'z')
    a.trim('box', x, y + h + 0.1, z, 0.9, 0.3, length + over * 2 + 0.1, 'iron');
  else
    a.trim('box', x, y + h + 0.1, z, length + over * 2 + 0.1, 0.3, 0.9, 'iron');
}
/** Bent reinforcement sprouting from a broken concrete edge. */
export function rebar(
  a: Arch,
  x: number,
  y: number,
  z: number,
  spread: [number, number],
  n: number,
  seed = 0,
) {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) - 0.5 : 0,
      k = ((i * 7 + seed * 3) % 5) / 5,
      px = x + spread[0] * t,
      pz = z + spread[1] * t,
      mid: P3 = [px + (k - 0.4) * 0.5, y + 0.7 + k * 0.7, pz + (0.5 - k) * 0.5];
    a.bar([px, y - 0.2, pz], mid, 0.07, 'rust', { tier: 1 });
    a.bar(
      mid,
      [mid[0] + (k - 0.5) * 1.3, mid[1] + 0.5 - k * 0.8, mid[2] + (0.6 - k)],
      0.06,
      'rust',
      { tier: 2 },
    );
  }
}
/** Masonry course wrapped round a rectangular block, `out` proud of it. */
export function course(
  a: Arch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  out: number,
  finish: FinishName,
  o: Bar = {},
) {
  a.trim('box', x, y, z, w + out * 2, h, d + out * 2, finish, {
    tier: o.tier ?? 0,
    tone: o.tone,
  });
}
export interface Row {
  y: number;
  h: number;
  w: number;
  /** One entry per bay, left to right; undefined leaves the bay blind. */
  tiles: (WindowTile | undefined)[];
  arched?: boolean;
  frame?: FinishName;
}
/** Shallow building range standing against a boundary wall: body, plinth,
 * piers, courses and authored window rows. Returns its front face. */
export function range(
  a: Arch,
  x: number,
  w: number,
  d: number,
  h: number,
  finish: FinishName,
  options: {
    bays: number;
    rows?: Row[];
    pier?: number;
    pierFinish?: FinishName;
    trim?: FinishName;
    tone?: number;
    cornice?: boolean;
  },
) {
  const { bays, rows = [], pier = 0.9, trim = 'render', tone } = options,
    b = a.at(x, 0, 0),
    f = b.face('front', d);
  b.box('range', 0, 0, d / 2, w, h, d, finish, { tone });
  f.trim(0, 0, w + 0.3, 1, 0.3, 'concreteDark', { tier: 0 });
  if (options.cornice !== false) {
    f.trim(0, h - 0.7, w + 0.5, 0.7, 0.55, trim, { tier: 0, tone: 0.85 });
    f.trim(0, h - 1.3, w + 0.2, 0.25, 0.25, trim, { tone: 0.85 });
  }
  const step = w / bays;
  if (pier)
    for (let i = 0; i <= bays; i++)
      f.trim(
        -w / 2 + i * step + (i === 0 ? pier / 2 : i === bays ? -pier / 2 : 0),
        1,
        pier,
        h - 1.7,
        0.34,
        options.pierFinish ?? finish,
        { tier: 0, tone },
      );
  for (const row of rows)
    row.tiles.forEach((tile, i) => {
      if (!tile) return;
      const u = -w / 2 + (i + 0.5) * step;
      if (row.arched)
        lancet(f, u, row.y, row.w, row.h, tile, row.frame ?? trim);
      else
        f.opening(u, row.y, row.w, row.h, tile, {
          frame: row.frame ?? trim,
          proud: 0.2,
        });
      // Streaks stop at the plinth.
      const foot = Math.max(1, row.y - 1.9);
      if ((i + row.tiles.length) % 2)
        f.decal(
          u,
          foot,
          row.w + 0.6,
          row.y - 0.1 - foot,
          i % 4 ? 'streakA' : 'rustStreak',
        );
    });
  return f;
}
/** Large pipe on brackets along a wall frame (front only). */
export function wallMain(
  a: Arch,
  x0: number,
  x1: number,
  y: number,
  z: number,
  dia: number,
  finish: FinishName = 'rust',
  every = 6,
  wall = 0,
) {
  main(
    a,
    [
      [x0, y, z],
      [x1, y, z],
    ],
    dia,
    finish,
    every,
  );
  const n = Math.max(1, Math.round(Math.abs(x1 - x0) / every));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    a.trim(
      'box',
      x,
      y - dia / 2 - 0.4,
      (z + dia / 2 + wall) / 2,
      0.4,
      0.45,
      z + dia / 2 - wall,
      'iron',
      {
        tier: 1,
      },
    );
    a.bar(
      [x, y - dia / 2 - 0.3, z + dia * 0.3],
      [x, y - dia / 2 - z + wall, wall],
      0.26,
      'iron',
    );
  }
}
/** Wall line broken into uneven columns: [height, ...] from x0 to x1. */
export function brokenCrest(
  a: Arch,
  x0: number,
  x1: number,
  y: number,
  z: number,
  d: number,
  heights: number[],
  finish: FinishName,
  tone?: number,
) {
  const w = (x1 - x0) / heights.length;
  heights.forEach((h, i) => {
    if (h < 0.1) return;
    a.trim('box', x0 + w * (i + 0.5), y, z, w + 0.02, h, d, finish, {
      tier: 0,
      tone,
    });
    a.trim(
      'box',
      x0 + w * (i + 0.4),
      y + h - 0.2,
      z,
      w * 0.55,
      0.55,
      d * 0.9,
      finish,
      {
        tone,
        rz: i % 2 ? 0.3 : -0.25,
      },
    );
  });
}

/** Process main: always-drawn round runs, bends and flanges from mid range. */
export function main(
  a: Arch,
  points: P3[],
  dia: number,
  finish: FinishName,
  joint = 5,
) {
  points.slice(1).forEach((b, i) => {
    const p = points[i]!,
      length = Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]),
      n = joint ? Math.floor(length / joint) : 0,
      at = (t: number): P3 => [
        p[0] + ((b[0] - p[0]) * t) / length,
        p[1] + ((b[1] - p[1]) * t) / length,
        p[2] + ((b[2] - p[2]) * t) / length,
      ];
    a.bar(p, b, dia, finish, { tier: 0, round: true });
    if (i < points.length - 2)
      a.trim(
        'ball',
        b[0],
        b[1] - dia * 0.54,
        b[2],
        dia * 1.08,
        dia * 1.08,
        dia * 1.08,
        finish,
      );
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) / n) * length;
      a.bar(at(t - 0.07), at(t + 0.07), dia * 1.26, 'iron', { round: true });
    }
  });
}
/** Glazed opening with a half-round head; the transom sits on the springing. */
export function lancet(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  tile: WindowTile,
  frame: FinishName = 'render',
) {
  const bar = Math.min(0.28, w * 0.14);
  f.opening(u, y, w, h, tile, { frame });
  f.shape('archFill', u, y + h, w, w / 2, 0.06, 'iron', { tone: 0.35 });
  f.shape('archRing', u, y + h, w + bar * 2, w / 2 + bar, 0.2, frame);
}
