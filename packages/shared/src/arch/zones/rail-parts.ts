import type { Arch, Facade, Tier } from '../builder';
import type { FinishName, WindowTile } from '../finishes';
/** Repeated railway joinery and ironwork for the KAINOS FREIGHT district. */
export type P3 = [number, number, number];
/** Handrail on posts between two points; it may slope with a stair. */
export function railing(a: Arch, p: P3, q: P3, tier: Tier = 1, step = 2.6) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
    n = Math.max(1, Math.round(length / step)),
    at = (t: number, up: number): P3 => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t + up,
      p[2] + (q[2] - p[2]) * t,
    ];
  for (let i = 0; i <= n; i++)
    a.bar(at(i / n, -0.05), at(i / n, 1.1), 0.07, 'iron', { tier });
  for (const up of [0.55, 1.1])
    a.bar(at(0, up), at(1, up), 0.06, 'iron', { tier });
}
/** Verticals and alternating diagonals of an upright truss. `p` and `q` are the
 * bottom chord ends; the top chord may slope (`d0`, `d1` are end depths). */
export function lattice(
  a: Arch,
  p: P3,
  q: P3,
  d0: number,
  d1: number,
  panels: number,
  t: number,
  finish: FinishName,
  tier: Tier = 0,
) {
  const at = (i: number, top: boolean): P3 => {
    const s = i / panels;
    return [
      p[0] + (q[0] - p[0]) * s,
      p[1] + (q[1] - p[1]) * s + (top ? d0 + (d1 - d0) * s : 0),
      p[2] + (q[2] - p[2]) * s,
    ];
  };
  for (let i = 0; i <= panels; i++) {
    a.bar(at(i, false), at(i, true), t, finish, { tier });
    if (i < panels)
      a.bar(at(i, i % 2 === 0), at(i + 1, i % 2 === 1), t * 0.8, finish, {
        tier,
      });
  }
}
/** Standard-gauge track along local x. Rails stay flush enough to walk over;
 * sleepers are left out where a road crosses. */
export function track(
  a: Arch,
  x0: number,
  x1: number,
  z: number,
  options: { flush?: boolean; tier?: Tier } = {},
) {
  const { flush = false, tier = 1 } = options,
    length = x1 - x0,
    mid = (x0 + x1) / 2,
    base = flush ? -0.06 : 0.1;
  for (const s of [-0.78, 0.78])
    a.trim('box', mid, base, z + s, length, 0.13, 0.1, 'steelPale', { tier });
  if (flush) return;
  const n = Math.round(length / 1.5);
  for (let i = 0; i < n; i++)
    a.trim(
      'box',
      x0 + ((i + 0.5) * length) / n,
      -0.04,
      z,
      0.28,
      0.15,
      2.6,
      'timber',
      { tier: 2, tone: 0.6 + (i % 3) * 0.08 },
    );
}
/** Timber buffer beam on raking steel legs; blocks the end of a siding. */
export function bufferStop(a: Arch, x: number, z: number, facing: 1 | -1) {
  a.box('buffer', x, 0, z, 0.9, 1.35, 2.5, 'timber', { tone: 0.8 });
  for (const s of [-0.75, 0.75]) {
    a.trim('cylinderX', x + facing * 0.55, 0.85, z + s, 0.3, 0.4, 0.4, 'iron');
    a.trim('box', x - facing * 0.55, 0, z + s, 0.3, 1.1, 0.2, 'rust');
  }
}
/** A real walk-through brick arch. Ring and intrados are one extruded band, the
 * corners behind it are filled by stepped haunches that never show inside. The
 * wall above must start at `spring + 1.18 * r`. Returns that height. */
export function archway(
  a: Arch,
  u: number,
  z: number,
  r: number,
  spring: number,
  depth: number,
  ring: FinishName,
  haunch: FinishName,
) {
  a.trim(
    'archRing',
    u,
    spring,
    z,
    (2 * r) / 0.82,
    r / 0.82,
    depth + 0.24,
    ring,
    { tier: 0 },
  );
  for (const s of [-1, 1])
    for (const [x0, x1, y0, y1] of [
      [0.3, 0.62, 1.05, 1.18],
      [0.62, 1, 0.88, 1.18],
      [0.84, 1, 0.62, 0.88],
    ] as const)
      a.box(
        'haunch',
        u + (s * (x0 + x1) * r) / 2,
        spring + y0 * r,
        z,
        (x1 - x0) * r,
        (y1 - y0) * r,
        depth,
        haunch,
      );
  return spring + 1.18 * r;
}
/** Triangular wall bracket reaching out along +z from `z`. */
export function bracket(
  a: Arch,
  x: number,
  y: number,
  z: number,
  reach: number,
  drop: number,
  t: number,
  finish: FinishName,
  tier: Tier = 1,
) {
  a.bar([x, y, z - 0.1], [x, y, z + reach], t, finish, { tier });
  a.bar([x, y - drop, z], [x, y, z + reach * 0.92], t, finish, { tier });
  a.bar([x, y - drop - 0.3, z + 0.02], [x, y + 0.1, z + 0.02], t, finish, {
    tier,
  });
}
/** Ledged and braced timber wagon door hung from an overhead rail. */
export function wagonDoor(
  a: Arch,
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  options: { slide?: number; tone?: number } = {},
) {
  const { slide = 0, tone = 0.9 } = options,
    z = f.plane;
  f.trim(u, y, w, h, 0.14, 'timber', { tier: 0, tone });
  for (const v of [0.08, 0.5, 0.88])
    f.trim(u, y + h * v, w, 0.22, 0.2, 'timber', { tone: tone * 0.72 });
  for (const s of [-1, 1])
    f.trim(u + s * (w / 2 - 0.12), y, 0.24, h, 0.21, 'timber', {
      tier: 2,
      tone: tone * 0.72,
    });
  a.bar(
    [u - w / 2 + 0.2, y + h * 0.12, z + 0.17],
    [u + w / 2 - 0.2, y + h * 0.5, z + 0.17],
    0.16,
    'timber',
    { tier: 2, tone: tone * 0.7 },
  );
  a.bar(
    [u + w / 2 - 0.2, y + h * 0.55, z + 0.17],
    [u - w / 2 + 0.2, y + h * 0.88, z + 0.17],
    0.16,
    'timber',
    { tier: 2, tone: tone * 0.7 },
  );
  f.trim(u + slide / 2, y + h + 0.12, w + Math.abs(slide), 0.2, 0.3, 'iron');
  for (const s of [-1, 1])
    f.trim(u + s * w * 0.32, y + h - 0.3, 0.12, 0.5, 0.26, 'iron', { tier: 2 });
}
/** Cast downpipe with a hopper head and holderbats, standing off a wall. */
export function downpipe(
  a: Arch,
  x: number,
  z: number,
  y0: number,
  y1: number,
) {
  a.bar([x, y0, z + 0.14], [x, y1, z + 0.14], 0.2, 'iron', {
    tier: 2,
    round: true,
  });
  a.trim('frustum:1.6', x, y1 - 0.65, z + 0.18, 0.38, 0.55, 0.26, 'iron', {
    tier: 2,
  });
  for (let y = y0 + 1.5; y < y1; y += 3)
    a.trim('box', x, y, z + 0.1, 0.42, 0.12, 0.26, 'iron', { tier: 2 });
}
/** Riveted plate stiffeners along a girder face at plane `z`. */
export function stiffeners(
  a: Arch,
  x0: number,
  x1: number,
  y: number,
  h: number,
  z: number,
  step: number,
  finish: FinishName = 'steel',
) {
  const n = Math.round((x1 - x0) / step);
  for (let i = 0; i <= n; i++)
    a.trim('box', x0 + ((x1 - x0) * i) / n, y, z, 0.12, h, 0.22, finish, {
      tier: 2,
    });
}
/** Stone or brick strips rising up a wall face, with an optional cap block. */
export function piers(
  f: Facade,
  us: readonly number[],
  y0: number,
  y1: number,
  w: number,
  proud: number,
  finish: FinishName,
  options: { cap?: FinishName; tier?: Tier; tone?: number } = {},
) {
  const { cap, tier = 0, tone } = options;
  for (const u of us) {
    f.trim(u, y0, w, y1 - y0, proud, finish, { tier, tone });
    if (cap) f.trim(u, y1, w + 0.36, 0.45, proud + 0.22, cap);
  }
}
/** Moulded cornice: a deep course over a thin one. */
export function cornice(
  f: Facade,
  u: number,
  y: number,
  w: number,
  proud: number,
  finish: FinishName = 'trim',
) {
  f.trim(u, y, w, 0.5, proud, finish, { tier: 0 });
  f.trim(u, y - 0.42, w - 0.2, 0.42, proud * 0.55, finish, { tier: 1 });
}
/** Pipe run along a wall face on brackets every few metres. `ys` are heights. */
export function pipeRun(
  a: Arch,
  u0: number,
  u1: number,
  ys: readonly number[],
  z: number,
  dia: number,
  finish: FinishName = 'rust',
) {
  const out = z + 0.28 + dia / 2,
    lo = Math.min(...ys) - dia,
    hi = Math.max(...ys) + dia,
    n = Math.max(1, Math.round((u1 - u0) / 6));
  for (const [i, y] of ys.entries())
    a.pipe(
      [
        [u0, y, out],
        [u1, y, out],
      ],
      dia * (1 - i * 0.18),
      i % 2 ? 'steelPale' : finish,
      { joint: 6 },
    );
  for (let i = 0; i <= n; i++) {
    const x = u0 + ((u1 - u0) * i) / n;
    a.trim('box', x, lo, z + 0.12, 0.2, hi - lo, 0.24, 'iron');
    for (const y of ys)
      a.trim(
        'box',
        x,
        y - dia / 2 - 0.12,
        z + (0.3 + dia) / 2,
        0.16,
        0.12,
        0.35 + dia,
        'iron',
      );
  }
}
/** The same wall face, moved out to the front of a raised panel, so that windows
 * and doors set on the panel are not buried in it. */
export const over = (f: Facade, out: number) =>
  f.arch.face(f.side, f.plane + out);
/** Blind arch: a panel inside a prouder brick ring. The panel is deep enough to
 * cover any cladding (up to 0.16) it is set on. */
export function blindArch(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  ring: FinishName,
  panel: FinishName,
  proud = 0.3,
) {
  f.trim(u, y, w, h, 0.18, panel, { tier: 0, tone: 0.75 });
  f.shape('archFill', u, y + h, w, w / 2, 0.18, panel, { tier: 1, tone: 0.75 });
  f.shape('archRing', u, y + h, w / 0.82, w / 1.64, proud, ring);
  for (const s of [-1, 1])
    f.trim(u + s * w * 0.555, y, w * 0.11, h, proud, ring, { tier: 0 });
}
/** Round-headed light with jambs, sill and ring, drawn at mid distance only:
 * the far view keeps the plain window and saves the curved head. */
export function archedLight(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  tile: WindowTile,
  options: {
    frame?: FinishName;
    proud?: number;
    tone?: number;
    tier?: Tier;
  } = {},
) {
  const { frame = 'trim', proud = 0.14, tone } = options,
    bar = Math.min(0.28, w * 0.14),
    // Small heads only matter close up.
    tier: Tier = options.tier ?? (w < 1.8 ? 2 : 1);
  f.window(u, y, w, h, tile, { tone });
  for (const s of [-1, 1])
    f.trim(u + (s * (w + bar)) / 2, y, bar, h, proud, frame);
  f.shape('archFill', u, y + h, w, w / 2, 0.03, 'iron', { tier, tone: 0.8 });
  f.shape('archRing', u, y + h, w + bar * 2, w / 2 + bar, proud + 0.04, frame, {
    tier,
  });
  f.trim(u, y - 0.2, w + bar * 2.6, 0.2, proud + 0.1, frame);
}
