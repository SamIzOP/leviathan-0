import type { Arch, Tier } from '../builder';
import type { FinishName } from '../finishes';
import { HEAD, type P3 } from './pumps-kit';
/** Lying round vessel along local x or z: smooth skin over crossed boxes. */
export function vessel(
  a: Arch,
  name: string,
  x: number,
  y: number,
  z: number,
  r: number,
  length: number,
  axis: 'x' | 'z',
  finish: FinishName,
  options: { tone?: number; tier?: Tier } = {},
) {
  for (const t of [0.35, 1.2]) {
    const across = 2 * r * 0.95 * Math.cos(t),
      high = 2 * r * 0.95 * Math.sin(t);
    a.box(
      name,
      x,
      y + r - high / 2,
      z,
      axis === 'x' ? length - 0.05 : across,
      high,
      axis === 'x' ? across : length - 0.05,
      finish,
      options,
    );
  }
  a.trim(
    axis === 'x' ? 'cylinderX' : 'cylinderZ',
    x,
    y,
    z,
    axis === 'x' ? length : r * 2,
    r * 2,
    axis === 'x' ? r * 2 : length,
    finish,
    { tier: options.tier ?? 0, tone: options.tone },
  );
}
/** Straight raking member. The part people can reach is filled with small
 * boxes hidden inside it. */
export function strut(
  a: Arch,
  p: P3,
  q: P3,
  t: number,
  finish: FinishName,
  options: { tier?: Tier; tone?: number } = {},
) {
  const [lo, hi] = p[1] < q[1] ? [p, q] : [q, p],
    rise = hi[1] - lo[1],
    lean = Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / rise,
    top = Math.min(rise, HEAD - lo[1]),
    n = Math.ceil(top / Math.min(1.2, 0.34 / Math.max(lean, 0.05)));
  a.bar(p, q, t, finish, { tier: 0, ...options });
  for (let i = 0; i < n; i++) {
    const at = ((i + 0.5) * top) / n / rise;
    a.box(
      'strut',
      lo[0] + (hi[0] - lo[0]) * at,
      lo[1] + (i * top) / n,
      lo[2] + (hi[2] - lo[2]) * at,
      t * 0.55,
      top / n,
      t * 0.55,
      finish,
      { tone: options.tone },
    );
  }
}
interface PipeOptions {
  tier?: Tier;
  tone?: number;
  /** Spacing of the flanges; 0 leaves them out. */
  joint?: number;
}
/** `Arch.pipe` with its bends and flanges one tier finer than the barrel. */
export function pipeRun(
  a: Arch,
  points: P3[],
  dia: number,
  finish: FinishName,
  options: PipeOptions = {},
): void {
  const { tier = 1, tone, joint = 5 } = options,
    finer = Math.min(2, tier + 1) as Tier;
  points.slice(1).forEach((b, i) => {
    const p = points[i]!,
      length = Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]),
      n = joint ? Math.floor(length / joint) : 0,
      at = (t: number): P3 => [
        p[0] + ((b[0] - p[0]) * t) / length,
        p[1] + ((b[1] - p[1]) * t) / length,
        p[2] + ((b[2] - p[2]) * t) / length,
      ];
    a.bar(p, b, dia, finish, { tier, tone, round: true });
    // A flanged elbow box closes the notch at every bend.
    if (i < points.length - 2)
      a.bar(
        at(length - dia * 0.62),
        at(length + dia * 0.62),
        dia * 1.14,
        finish,
        {
          tier: finer,
          tone,
          round: true,
        },
      );
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) / n) * length;
      a.bar(at(t - 0.06), at(t + 0.06), dia * 1.36, 'iron', {
        tier: 2,
        round: true,
      });
    }
  });
}
/** Fat pipe main. Axis-aligned runs within reach get a hidden solid core. */
export function main(
  a: Arch,
  points: P3[],
  dia: number,
  finish: FinishName,
  options: PipeOptions = {},
): void {
  pipeRun(a, points, dia, finish, { tier: 0, ...options });
  points.slice(1).forEach((q, i) => {
    const p = points[i]!;
    if (Math.min(p[1], q[1]) - dia / 2 > HEAD) return;
    const s = dia * 0.72,
      size = [0, 1, 2].map((n) => Math.abs(q[n]! - p[n]!) + s),
      low = Math.min(p[1], q[1]) - s / 2;
    a.box(
      'main',
      (p[0] + q[0]) / 2,
      Math.max(0, low),
      (p[2] + q[2]) / 2,
      size[0]!,
      size[1]! + Math.min(0, low),
      size[2]!,
      finish,
    );
  });
}
/** Concrete saddle under a main whose axis runs along x or z at height y. */
export function saddle(
  a: Arch,
  x: number,
  y: number,
  z: number,
  dia: number,
  axis: 'x' | 'z',
  finish: FinishName = 'concrete',
) {
  const w = dia * 1.15,
    t = 0.45;
  a.box(
    'saddle',
    x,
    0,
    z,
    axis === 'x' ? t : w,
    y - dia * 0.28,
    axis === 'x' ? w : t,
    finish,
  );
}
/** Main carried along a wall on brackets, `out` from the face. */
export function wallMain(
  a: Arch,
  u0: number,
  u1: number,
  y: number,
  dia: number,
  out: number,
  finish: FinishName,
  options: { every?: number; tier?: Tier } = {},
) {
  const { every = 4.5, tier = 0 } = options,
    n = Math.max(1, Math.round(Math.abs(u1 - u0) / every));
  pipeRun(
    a,
    [
      [u0, y, out],
      [u1, y, out],
    ],
    dia,
    finish,
    { tier, joint: every },
  );
  for (let i = 0; i < n; i++) {
    const u = u0 + ((i + 0.5) / n) * (u1 - u0);
    a.trim('box', u, y - dia / 2 - 0.22, out / 2, 0.2, 0.22, out, 'iron', {
      tier: 2,
    });
    a.bar(
      [u, y - dia / 2 - 1.1, 0.05],
      [u, y - dia / 2 - 0.2, out],
      0.1,
      'iron',
      { tier: 2 },
    );
  }
}
