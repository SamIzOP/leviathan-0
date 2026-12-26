import { Facade, type Arch, type Tier, type TrimShape } from '../builder';
import type { DecalTile, FinishName, WindowTile } from '../finishes';
/** Shared vocabulary of the Vale works: round walls, round arches, fat mains. */
export type P3 = [number, number, number];
export const TAU = Math.PI * 2;
/** Below this height every drawn piece needs collision within arm's reach. */
export const HEAD = 2.7;
interface DrumOptions {
  tone?: number;
  /** false = only the solid fill, for bodies skinned by something else. */
  skin?: boolean;
  /** Finish of a projecting plinth around the part within reach. */
  foot?: FinishName;
}
/** Round body: a smooth skin over crossed boxes, which cost a tenth of the
 * colliders of a true cylinder. Within reach the skin is made of flat staves,
 * one per facet of the rounder skin above. */
export function drum(
  a: Arch,
  name: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  finish: FinishName,
  options: DrumOptions = {},
): void {
  const sides = r >= 4 ? 24 : 12,
    flat = r * Math.cos(Math.PI / sides),
    inner = flat - 0.01,
    low = y < 1 ? Math.min(h, HEAD - y) : 0,
    { tone, foot } = options,
    proud = foot ? 0.12 : 0,
    fill = (r0: number, n: number, y0: number, high: number) => {
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n) * (Math.PI / 2);
        a.box(
          name,
          x,
          y0,
          z,
          2 * r0 * Math.cos(t),
          high,
          2 * r0 * Math.sin(t),
          finish,
          { tone },
        );
      }
    };
  if (low) fill(inner + proud, Math.max(3, Math.ceil(inner * 2.7)), y, low);
  if (h > low)
    fill(inner, Math.max(2, Math.ceil(inner / 1.9)), y + low, h - low - 0.05);
  if (options.skin === false) return;
  if (h > low)
    a.trim('cylinder', x, y + low, z, r * 2, h - low, r * 2, finish, {
      tier: 0,
      tone,
    });
  if (!low) return;
  for (let i = 0; i < sides; i++)
    facet(a, x, z, flat, ((i + 0.5) * TAU) / sides).trim(
      'box',
      0,
      y,
      2 * (flat + proud) * Math.tan(Math.PI / sides),
      low,
      0.02 + proud,
      foot ?? finish,
      { tier: 2, tone },
    );
  if (foot) hoop(a, x, y + low - 0.02, z, r + 0.2, 0.26, 'trim');
}
/** Thin band hugging a round body. */
export const hoop = (
  a: Arch,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  finish: FinishName,
  tier: Tier = 2,
) => a.trim('cylinder', x, y, z, r * 2, h, r * 2, finish, { tier });
/** Archivolt of separate voussoirs following a half-ellipse `w` wide and `h`
 * high from its springing line. Works on flat walls and on round facets. */
export function archBand(
  f: Facade | ReturnType<typeof facet>,
  u: number,
  y: number,
  w: number,
  h: number,
  depth: number,
  finish: FinishName,
  options: { tier?: Tier; thick?: number } = {},
): void {
  const { tier = w < 2.6 ? 2 : 1, thick = Math.min(w / 2, h) * 0.18 } = options,
    n = w > 7 ? 11 : w > 4 ? 9 : w > 1.8 ? 7 : 5,
    point = (i: number): [number, number] => [
      -Math.cos((i * Math.PI) / n) * (w / 2 - thick / 2),
      Math.sin((i * Math.PI) / n) * (h - thick / 2),
    ];
  for (let i = 0; i < n; i++) {
    const [x0, y0] = point(i),
      [x1, y1] = point(i + 1),
      stone = [
        'box',
        u + (x0 + x1) / 2,
        y + (y0 + y1) / 2 - thick / 2,
        Math.hypot(x1 - x0, y1 - y0) + thick * 0.3,
        thick,
        // Alternate stones stand a little prouder, so no two faces coincide.
        depth + (i % 2) * 0.03,
        finish,
        { tier, rz: Math.atan2(y1 - y0, x1 - x0) },
      ] as const;
    if (f instanceof Facade) f.shape(...stone);
    else f.trim(...stone);
  }
}
/** Round arch cut through a slab of relief: spandrels, lintel up to `top`,
 * voussoir band and jambs. `w` is the clear bay; the band sits inside it. */
export function roundArch(
  f: Facade,
  u: number,
  foot: number,
  spring: number,
  top: number,
  w: number,
  depth: number,
  finish: FinishName,
  options: {
    band?: FinishName;
    tier?: Tier;
    bandTier?: Tier;
    proud?: number;
  } = {},
) {
  const r = w / 2,
    { band = 'trim', tier = 1, bandTier = 1, proud = 0.07 } = options;
  for (const s of [-1, 1]) {
    f.trim(
      u + s * r * 0.8635,
      spring + r * 0.42,
      r * 0.273,
      r * 0.307,
      depth,
      finish,
      { tier },
    );
    f.trim(
      u + s * r * 0.71,
      spring + r * 0.727,
      r * 0.58,
      r * 0.193,
      depth,
      finish,
      { tier },
    );
    if (spring <= foot) continue;
    // Jambs within reach are solid.
    const x = u + s * r * 0.91,
      deep = depth + proud,
      low = Math.min(spring, HEAD);
    if (foot < low)
      f.mass('jamb', 'box', x, foot, r * 0.18, low - foot, deep, band);
    if (spring > low)
      f.trim(
        x,
        Math.max(foot, low),
        r * 0.18,
        spring - Math.max(foot, low),
        deep,
        band,
        {
          tier: bandTier,
        },
      );
  }
  f.trim(u, spring + r * 0.92, w, top - spring - r * 0.92, depth, finish, {
    tier,
  });
  archBand(f, u, spring, w, r, depth + proud, band, { tier: bandTier });
}
/** Glazing for a round arch: stacked sashes to the crown, transoms, fan bars.
 * Draw it on the recessed plane; `roundArch` trims the corners. */
export function archGlass(
  f: Facade,
  u: number,
  sill: number,
  spring: number,
  w: number,
  tiles: WindowTile[],
) {
  const r = w / 2,
    clear = r * 0.84,
    h = (spring + clear - sill) / tiles.length,
    bar = 'iron';
  tiles.forEach((tile, i) => {
    f.window(u, sill + i * h, clear * 2, h, tile);
    if (i)
      f.trim(u, sill + i * h - 0.09, clear * 2, 0.18, 0.12, bar, { tier: 2 });
  });
  for (const s of [-1, 1])
    f.trim(
      u + s * clear * 0.36,
      sill,
      0.12,
      spring + clear * 0.92 - sill,
      0.1,
      bar,
      { tier: 2 },
    );
}
/** Door whose foot stands in front of a plinth: a leaf frame `proud` of the wall
 * carries it, so nothing gapes behind. */
export function plinthDoor(
  f: Facade,
  u: number,
  w: number,
  h: number,
  tile: WindowTile,
  proud: number,
) {
  f.trim(u, 0, w + 0.24, h, proud, 'iron');
  f.window(u, 0, w, h, tile, { out: proud + 0.02 });
}
/** Local x and z of a point on a wall face, `out` metres off it. */
export function onFace(f: Facade, u: number, out: number): [number, number] {
  const n = f.plane + out;
  if (f.side === 'front') return [u, n];
  if (f.side === 'back') return [-u, -n];
  return f.side === 'right' ? [n, -u] : [-n, u];
}
const HEADING = {
  front: 0,
  right: Math.PI / 2,
  back: Math.PI,
  left: -Math.PI / 2,
} as const;
/** Round shape (disc, ring, dome, frustum) whose axis points out of the wall.
 * `y` is its centre; it reaches from `from` to `from + deep` off the face. */
export function boss(
  f: Facade,
  shape: TrimShape,
  u: number,
  y: number,
  d: number,
  from: number,
  deep: number,
  finish: FinishName,
  tier: Tier = 0,
) {
  const [x, z] = onFace(f, u, from + deep / 2);
  f.arch.trim(shape, x, y - deep / 2, z, d, deep, d, finish, {
    tier,
    rx: Math.PI / 2,
    ry: HEADING[f.side],
  });
}
/** Round window: dark disc, glass, moulded surround. `y` is its centre. */
export function oculus(
  f: Facade,
  u: number,
  y: number,
  d: number,
  tile: WindowTile,
  options: { frame?: FinishName; proud?: number; tier?: Tier } = {},
) {
  const { frame = 'trim', proud = 0.24, tier = d < 2.4 ? 2 : 1 } = options,
    side = d * 0.8;
  boss(f, 'cylinder', u, y, d * 1.02, -0.02, 0.05, 'iron', 2);
  f.window(u, y - side / 2, side, side, tile, { out: 0.06 });
  boss(f, 'ring', u, y, d * 1.14, -0.02, proud, frame, tier);
}
/** Two-step cornice, optionally on brackets. `y` is the soffit. */
export function cornice(
  f: Facade,
  u: number,
  y: number,
  w: number,
  depth: number,
  finish: FinishName,
  brackets = 0,
) {
  f.trim(u, y, w + depth * 0.8, 0.32, depth * 0.55, finish, { tier: 0 });
  f.trim(u, y + 0.32, w + depth * 1.9, 0.36, depth, finish, { tier: 0 });
  if (!brackets) return;
  const n = Math.max(2, Math.round(w / brackets));
  for (let i = 0; i < n; i++)
    f.trim(
      u + ((i + 0.5) / n - 0.5) * w,
      y - 0.62,
      0.28,
      0.72,
      depth * 0.78,
      finish,
      { tier: 2 },
    );
}
/** Pier with a base block and an impost, all colliding as one. */
export function pier(
  f: Facade,
  u: number,
  w: number,
  h: number,
  depth: number,
  finish: FinishName,
  options: { base?: number; cap?: boolean; trim?: FinishName } = {},
) {
  const { base = 1.1, cap = true, trim = 'trim' } = options;
  f.mass('pier', 'box', u, 0, w, h, depth, finish);
  if (base) f.trim(u, 0, w + 0.24, base, depth + 0.14, 'concrete', { tier: 2 });
  if (cap) f.trim(u, h - 0.45, w + 0.22, 0.45, depth + 0.14, trim, { tier: 2 });
}
/** Stains that follow water: under a sill, coping or joint at height `y`. */
export function run(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  tile: DecalTile = 'streakA',
  out = 0.035,
) {
  f.decal(u, y - h, w, h, tile, { out });
}
/** One facet of a round building: pieces facing outwards at `angle` radians
 * from local +z, `u` metres sideways and standing on radius `r`. */
export function facet(
  a: Arch,
  cx: number,
  cz: number,
  r: number,
  angle: number,
) {
  const s = Math.sin(angle),
    c = Math.cos(angle),
    at = (u: number, out: number): [number, number] => [
      cx + s * (r + out) + c * u,
      cz + c * (r + out) - s * u,
    ];
  return {
    trim(
      shape: TrimShape,
      u: number,
      y: number,
      w: number,
      h: number,
      depth: number,
      finish: FinishName,
      options: {
        tier?: Tier;
        tone?: number;
        rx?: number;
        rz?: number;
        sink?: number;
      } = {},
    ) {
      const { sink = 0.12, ...rest } = options,
        [x, z] = at(u, (depth - sink) / 2);
      a.trim(shape, x, y, z, w, h, depth + sink, finish, {
        ...rest,
        ry: angle,
      });
    },
    window(u: number, y: number, w: number, h: number, tile: WindowTile) {
      const [x, z] = at(u, 0.03);
      a.quad(x, y + h / 2, z, w, h, angle, 'window', { tier: 0 }, { tile });
    },
    decal(
      u: number,
      y: number,
      w: number,
      h: number,
      tile: DecalTile,
      tilt = 0,
    ) {
      const [x, z] = at(u, 0.05);
      a.quad(
        x,
        y + h / 2,
        z,
        w,
        h,
        angle,
        'decal',
        { tier: 1, tilt },
        { tile },
      );
    },
    text(u: number, y: number, w: number, h: number, text: string) {
      const [x, z] = at(u, 0.06);
      a.quad(
        x,
        y + h / 2,
        z,
        w,
        h,
        angle,
        'text',
        { tier: 0 },
        { text, tile: 'paint' },
      );
    },
  };
}
/** Point on a circle, as every ring of columns, ribs and staves needs it. */
export const onRing = (r: number, angle: number, y: number): P3 => [
  Math.sin(angle) * r,
  y,
  Math.cos(angle) * r,
];
/** Half-round cover stone for walls: dome, rolled cap and finial. */
export function domeCap(
  a: Arch,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  finish: FinishName,
  tier: Tier = 1,
) {
  a.trim('cylinder', x, y, z, r * 2.16, 0.4, r * 2.16, 'trim');
  a.trim('dome', x, y + 0.4, z, r * 2, h, r * 2, finish, { tier });
  a.trim('cylinder', x, y + h + 0.3, z, 0.9, 0.7, 0.9, 'iron');
  a.trim('cone', x, y + h + 1, z, 1.2, 0.8, 1.2, 'iron');
}
/** Caged ladder flat against a wall face, from `y` up. */
export function ladder(f: Facade, u: number, y: number, h: number) {
  for (const s of [-1, 1])
    f.trim(u + s * 0.26, y, 0.07, h, 0.24, 'iron', { tier: 2 });
  for (let i = 0; i < h / 0.6; i++)
    f.trim(u, y + 0.3 + i * 0.6, 0.5, 0.05, 0.22, 'iron', { tier: 2 });
  for (let i = 0; i < (h - 3) / 2.4; i++)
    f.shape('ring', u, y + 3 + i * 2.4, 0.95, 0.08, 0.9, 'iron', { tier: 2 });
}
