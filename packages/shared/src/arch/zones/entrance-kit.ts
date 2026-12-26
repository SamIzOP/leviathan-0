import type { Arch, Facade, Tier, TrimOptions } from '../builder';
import type { FinishName } from '../finishes';
/** Repeated masonry and ironwork of the Ravel works. */
export interface Block {
  x: number;
  z: number;
  w: number;
  d: number;
}
export type P3 = [number, number, number];
/** One course wrapped round a rectangular block: plinths, strings, copings. */
export function course(
  a: Arch,
  b: Block,
  y: number,
  h: number,
  proud: number,
  finish: FinishName,
  options: TrimOptions = {},
): void {
  a.trim('box', b.x, y, b.z, b.w + 2 * proud, h, b.d + 2 * proud, finish, {
    tier: 0,
    ...options,
  });
}
/** Three-step stone cornice with a shadow line below it (0.87 m tall). */
export function cornice(
  a: Arch,
  b: Block,
  y: number,
  proud = 0.6,
  finish: FinishName = 'trim',
  tone = 1,
): void {
  course(a, b, y - 0.28, 0.28, 0.05, 'iron', { tone: 0.5, tier: 2 });
  course(a, b, y, 0.3, proud * 0.4, finish, { tone: tone * 0.82, tier: 2 });
  course(a, b, y + 0.3, 0.35, proud * 0.75, finish, { tone: tone * 0.92 });
  course(a, b, y + 0.65, 0.22, proud, finish, { tone });
}
/** Machicolation: stepped brackets with dark pockets between them. */
export function corbels(
  f: Facade,
  u: number,
  y: number,
  w: number,
  spacing: number,
  proud: number,
  h: number,
  finish: FinishName,
  tier: Tier = 1,
): void {
  f.trim(u, y, w, h, 0.04, 'iron', { tone: 0.4, tier });
  for (const du of f.bays(w, spacing)) {
    f.trim(u + du, y + h * 0.45, spacing * 0.4, h * 0.55, proud, finish, {
      tier,
    });
    f.trim(u + du, y, spacing * 0.4, h * 0.45, proud * 0.5, finish, {
      tier: 2,
      tone: 0.85,
    });
  }
}
/** Arch that reads as recessed: dark inset between jambs and a ring.
 * `w` is the clear width, `h` the height of the springing above `y`. */
export function blindArch(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  options: {
    inset?: FinishName;
    tone?: number;
    frame?: FinishName;
    frameTone?: number;
    proud?: number;
    tier?: Tier;
  } = {},
): void {
  const {
      inset = 'brickSoot',
      tone = 0.55,
      frame = 'brickPale',
      frameTone = 0.9,
      proud = 0.3,
      tier = 1,
    } = options,
    band = w * 0.11;
  f.trim(u, y, w, h, 0.05, inset, { tone, tier });
  f.shape('archFill', u, y + h, w, w / 2, 0.06, inset, { tone, tier });
  f.shape('archRing', u, y + h, w / 0.82, w / 1.64, proud, frame, {
    tone: frameTone,
    tier,
  });
  for (const s of [-1, 1])
    f.trim(u + (s * (w + band)) / 2, y, band, h, proud, frame, {
      tone: frameTone,
      tier,
    });
}
/** Round plate on a facade; `y` is its centre. It is a drum let 1.3 m into the
 * wall, so it needs that much solid behind it. */
export function disc(
  f: Facade,
  u: number,
  y: number,
  r: number,
  depth: number,
  finish: FinishName,
  options: TrimOptions = {},
): void {
  f.arch
    .face(f.side, f.plane + depth - 1.3)
    .shape('cylinderZ', u, y - r, r * 2, r * 2, 1.3, finish, options);
}
/** Round plate with a 20-sided edge and nothing behind it, for close looks. */
export function plaque(
  f: Facade,
  u: number,
  y: number,
  r: number,
  depth: number,
  finish: FinishName,
  options: TrimOptions = {},
): void {
  f.shape('archFill', u, y, r * 2, r, depth, finish, options);
  f.shape('archFill', u, y - r, r * 2, r, depth, finish, {
    ...options,
    rz: Math.PI,
  });
}
export function hoop(
  f: Facade,
  u: number,
  y: number,
  r: number,
  depth: number,
  finish: FinishName,
  options: TrimOptions = {},
): void {
  f.shape('archRing', u, y, r * 2, r, depth, finish, options);
  f.shape('archRing', u, y - r, r * 2, r, depth, finish, {
    ...options,
    rz: Math.PI,
  });
}
/** Box on a facade lying along a clock angle (radians clockwise from noon),
 * its centre `r` from the pivot: voussoirs, hands, hour marks, fan ribs. */
export function spoke(
  f: Facade,
  u: number,
  y: number,
  angle: number,
  r: number,
  w: number,
  length: number,
  depth: number,
  finish: FinishName,
  options: TrimOptions = {},
): void {
  f.shape(
    'box',
    u + Math.sin(angle) * r,
    y + Math.cos(angle) * r - length / 2,
    w,
    length,
    depth,
    finish,
    { ...options, rz: -angle },
  );
}
/** Cast-iron rainwater pipe with a hopper head and joint collars. Pipe and
 * collars stay within 0.25 m, so it may hang on a thin skin over a solid wall.
 * Its streak starts above the plinth and fits a 0.9 m pier. */
export function downpipe(
  f: Facade,
  u: number,
  y0: number,
  y1: number,
  finish: FinishName = 'iron',
): void {
  f.trim(u, y0, 0.18, y1 - y0, 0.2, finish, { tone: 0.8 });
  f.trim(u, y1 - 0.1, 0.56, 0.55, 0.42, finish, { tone: 0.9 });
  for (let y = y0 + 1.8; y < y1 - 1; y += 2.6)
    f.trim(u, y, 0.32, 0.14, 0.25, finish, { tier: 2 });
  const foot = Math.max(y0, 1.6);
  f.decal(u, foot, 0.9, Math.min(5, y1 - foot), 'streakA');
}
/** Handrail, knee rail and posts between two points at deck level. */
export function railing(a: Arch, p: P3, q: P3, tier: Tier = 1): void {
  const n = Math.max(
      1,
      Math.round(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 1.8),
    ),
    at = (t: number, up: number): P3 => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t + up,
      p[2] + (q[2] - p[2]) * t,
    ];
  a.bar(at(0, 1.1), at(1, 1.1), 0.07, 'iron', { tier });
  a.bar(at(0, 0.55), at(1, 0.55), 0.05, 'iron', { tier });
  for (let i = 0; i <= n; i++)
    a.bar(at(i / n, -0.05), at(i / n, 1.1), 0.07, 'iron', { tier });
}
/** Wall ladder standing on local x, rising from y0 to y1 at depth z. */
export function ladder(
  a: Arch,
  x: number,
  z: number,
  y0: number,
  y1: number,
): void {
  for (const s of [-0.24, 0.24])
    a.bar([x + s, y0, z], [x + s, y1, z], 0.07, 'iron', { tier: 1 });
  for (let y = y0 + 0.3; y < y1; y += 0.42)
    a.bar([x - 0.24, y, z], [x + 0.24, y, z], 0.045, 'iron', { tier: 2 });
}
/** Alternating long and short corner stones up one edge of a facade. */
export function quoins(
  f: Facade,
  u: number,
  y0: number,
  y1: number,
  inward: 1 | -1,
  finish: FinishName = 'trim',
): void {
  for (let i = 0, y = y0; y + 0.5 <= y1; i++, y += 1.05) {
    const w = i % 2 ? 0.55 : 0.95;
    f.trim(u + (inward * w) / 2, y, w, 0.5, 0.07, finish, {
      tone: 0.85,
      tier: 2,
    });
  }
}
/** Sloping member seen from the front: gable copings, bargeboards, hoods. */
export function rake(
  a: Arch,
  from: [number, number],
  to: [number, number],
  z: number,
  thickness: number,
  depth: number,
  finish: FinishName,
  options: TrimOptions = {},
): void {
  const dx = to[0] - from[0],
    dy = to[1] - from[1];
  a.trim(
    'box',
    (from[0] + to[0]) / 2,
    (from[1] + to[1] - thickness) / 2,
    z,
    Math.hypot(dx, dy) + thickness * 0.6,
    thickness,
    depth,
    finish,
    { tier: 0, ...options, rz: Math.atan2(dy, dx) },
  );
}
/** Sheet canopy on tie rods over a doorway in the front face at `plane`. */
export function canopy(
  a: Arch,
  face: 'front' | 'back',
  u: number,
  y: number,
  plane: number,
  w: number,
  reach: number,
): void {
  const f = a.face(face, plane),
    s = face === 'front' ? 1 : -1;
  f.trim(u, y, w, 0.12, reach, 'corrugated', { tier: 0, tone: 1.25 });
  for (const du of f.bays(w - 0.4, 1.1))
    f.trim(u + du, y - 0.1, 0.1, 0.12, reach - 0.1, 'iron', { tier: 2 });
  a.trim(
    'box',
    s * u,
    y - 0.12,
    s * (plane + reach),
    w + 0.16,
    0.3,
    0.1,
    'iron',
  );
  for (const e of [-1, 1])
    f.trim(u + (e * w) / 2, y - 0.12, 0.1, 0.3, reach, 'iron');
  for (const e of [-1, 1]) {
    const x = s * (u + e * (w / 2 - 0.25));
    a.bar(
      [x, y + 0.1, s * (plane + reach - 0.15)],
      [x, y + reach * 0.85, s * plane],
      0.07,
      'iron',
      { round: true },
    );
    a.trim(
      'box',
      x,
      y + reach * 0.85 - 0.2,
      s * plane,
      0.35,
      0.4,
      0.14,
      'rust',
      {
        tier: 2,
      },
    );
  }
}
