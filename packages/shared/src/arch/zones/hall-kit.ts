import type { Arch, Facade, Tier } from '../builder';
import type { FinishName, WindowTile } from '../finishes';
/** Structural vocabulary of Narrow Iron: riveted stanchions, lattice girders,
 * sloped sheeting and glazing. Sloped sheets are render-only and stay aloft. */
export type P3 = [number, number, number];
const add = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mix = (a: P3, b: P3, t: number): P3 => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
/** Parallel-chord lattice girder. `up` offsets the second chord. */
export function lattice(
  a: Arch,
  from: P3,
  to: P3,
  up: P3,
  panels: number,
  thick: number,
  finish: FinishName,
  options: { tier?: Tier; web?: Tier; posts?: boolean; cross?: boolean } = {},
) {
  const { tier = 0, web = 1, posts = true, cross = false } = options;
  a.bar(from, to, thick, finish, { tier });
  a.bar(add(from, up), add(to, up), thick, finish, { tier });
  for (let i = 0; i <= panels; i++) {
    const p = mix(from, to, i / panels),
      q = mix(from, to, (i + 1) / panels);
    if (posts)
      a.bar(p, add(p, up), thick * 0.62, finish, {
        tier: Math.min(2, web + 1) as Tier,
      });
    if (i === panels) break;
    if (i % 2 || cross)
      a.bar(add(p, up), q, thick * 0.55, finish, { tier: web });
    if (!(i % 2) || cross)
      a.bar(p, add(q, up), thick * 0.55, finish, { tier: web });
  }
}
/** Sloped sheet spanning two points of the local x-y plane, `len` along z. */
export function sheetX(
  a: Arch,
  p: [number, number],
  q: [number, number],
  z: number,
  len: number,
  thick: number,
  finish: FinishName,
  options: { tier?: Tier; tone?: number } = {},
) {
  const dx = q[0] - p[0],
    dy = q[1] - p[1];
  a.trim(
    'box',
    (p[0] + q[0]) / 2,
    (p[1] + q[1]) / 2 - thick / 2,
    z,
    Math.hypot(dx, dy),
    thick,
    len,
    finish,
    { tier: options.tier ?? 0, tone: options.tone, rz: Math.atan2(dy, dx) },
  );
}
/** Two-sided glazing between two points of the local x-y plane. */
export function glassX(
  a: Arch,
  p: [number, number],
  q: [number, number],
  z: number,
  len: number,
  tile: WindowTile,
  tier: Tier = 0,
) {
  const dx = q[0] - p[0],
    dy = q[1] - p[1],
    rise = Math.atan2(dx, -dy);
  for (const flip of [0, Math.PI])
    a.quad(
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2,
      z,
      len,
      Math.hypot(dx, dy),
      Math.PI / 2,
      'window',
      { tier, tilt: -(rise + flip) },
      { tile },
    );
}
/** Upright two-sided pane in the local x-y plane at depth z. */
export function pane(
  a: Arch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  tile: WindowTile,
  tier: Tier = 0,
) {
  for (const heading of [0, Math.PI])
    a.quad(
      x,
      y + h / 2,
      z,
      w,
      h,
      heading,
      'window',
      { tier, tone: 1.12 },
      { tile },
    );
}
/** Riveted box stanchion: solid web, flange plates, battens, shoe and cap. */
export function stanchion(
  a: Arch,
  name: string,
  x: number,
  z: number,
  h: number,
  w: number,
  d: number,
  finish: FinishName = 'steel',
) {
  a.box(name, x, 0, z, w, h, d, finish);
  a.box(`${name}-shoe`, x, 0, z, w + 0.5, 0.3, d + 0.5, 'concrete');
  dressStanchion(a, x, z, h, w, d, finish);
}
/** Plates, battens, gussets and rivets for a column that already exists. */
export function dressStanchion(
  a: Arch,
  x: number,
  z: number,
  h: number,
  w: number,
  d: number,
  finish: FinishName = 'steel',
) {
  for (const s of [-1, 1]) {
    a.trim('box', x + s * (w / 2), 0.3, z, 0.1, h - 0.3, d + 0.24, 'iron');
    // Splayed foot gussets take the moment into the shoe.
    a.trim('box', x, 0.3, z + s * (d / 2 + 0.03), w + 0.36, 1.1, 0.06, 'iron');
    for (let y = 2.6, i = 0; y < h - 1; y += y < 9 ? 2.6 : 4.4, i++) {
      a.trim(
        'box',
        x,
        y,
        z + s * (d / 2 + 0.03),
        w - 0.12,
        0.36,
        0.07,
        finish,
        { tier: y > 9 ? 1 : 2, tone: 0.9 },
      );
      if (y > 9) continue;
      for (const r of [-0.36, 0.36])
        a.trim(
          'box',
          x + r * w,
          y + 0.14,
          z + s * (d / 2 + 0.08),
          0.07,
          0.07,
          0.05,
          'iron',
          { tier: 2 },
        );
      a.bar(
        [x - w * 0.42, y + 0.36, z + s * (d / 2 + 0.03)],
        [x + w * 0.42, y + 2.6, z + s * (d / 2 + 0.03)],
        0.07,
        'iron',
        { tier: 2 },
      );
    }
  }
}
/** Door in a slab surround that breaks through a wall course standing `course`
 * proud: drawn on the wall itself, its foot would disappear behind the course. */
export function doorway(
  f: Facade,
  u: number,
  w: number,
  h: number,
  tile: WindowTile,
  course: number,
) {
  f.trim(u, 0, w + 0.3, h + 0.15, course + 0.04, 'trim');
  f.window(u, 0, w, h, tile, { out: course + 0.06 });
}
/** Round-headed blind recess: dark filling, voussoirs, jambs and impost. */
export function blindArch(
  f: Facade,
  u: number,
  y: number,
  w: number,
  rise: number,
  fill: FinishName,
  ring: FinishName,
  proud = 0.3,
) {
  f.trim(u, y, w, rise, 0.05, fill);
  f.shape('archFill', u, y + rise, w, w / 2, 0.05, fill);
  f.shape('archRing', u, y + rise, w / 0.82, w / 2 / 0.82, proud + 0.06, ring);
  for (const s of [-1, 1]) {
    const band = w * 0.11;
    f.trim(u + s * (w / 2 + band / 2), y, band, rise, proud, ring, { tier: 1 });
    f.trim(
      u + s * (w / 2 + band / 2),
      y + rise - 0.3,
      band + 0.2,
      0.3,
      proud + 0.08,
      'trim',
      { tier: 2 },
    );
  }
}
/** Pipe along local x at depth `z`, on brackets back to the wall face `z0`. */
export function wallPipe(
  a: Arch,
  x0: number,
  x1: number,
  y: number,
  z: number,
  z0: number,
  dia: number,
  finish: FinishName = 'rust',
  step = 6,
) {
  a.pipe(
    [
      [x0, y + dia / 2, z],
      [x1, y + dia / 2, z],
    ],
    dia,
    finish,
    { joint: step },
  );
  const n = Math.max(1, Math.round(Math.abs(x1 - x0) / step)),
    reach = Math.abs(z - z0) + dia * 0.55,
    mid = z0 + (Math.sign(z - z0) * reach) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    a.trim('box', x + 0.5, y - 0.22, mid, 0.16, 0.22, reach, 'iron');
    a.bar(
      [x + 0.5, y - 1, z0],
      [x + 0.5, y - 0.12, z0 + Math.sign(z - z0) * reach * 0.85],
      0.1,
      'iron',
      { tier: 2 },
    );
  }
}
