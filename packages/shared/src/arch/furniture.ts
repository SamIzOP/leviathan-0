import type { Arch, Face } from './builder';
import type { DecalTile, FinishName } from './finishes';
/** Plain furniture built from masses, so that what is drawn is what blocks. */
export function bed(a: Arch, x: number, z: number, along: 'x' | 'z' = 'z') {
  const [w, d] = along === 'z' ? [0.95, 2] : [2, 0.95];
  a.box('bed', x, 0, z, w, 0.42, d, 'iron');
  a.trim('box', x, 0.42, z, w - 0.06, 0.16, d - 0.1, 'render', {
    tier: 2,
    tone: 0.8,
  });
  if (along === 'z') a.box('bed-head', x, 0, z - 0.97, w, 1, 0.06, 'iron');
  else a.box('bed-head', x - 0.97, 0, z, 0.06, 1, d, 'iron');
}
export function table(
  a: Arch,
  x: number,
  z: number,
  w = 1.8,
  d = 0.8,
  finish: FinishName = 'timber',
) {
  a.box('table', x, 0.7, z, w, 0.08, d, finish);
  for (const s of [-1, 1])
    a.box(
      'trestle',
      x + (s * (w - 0.3)) / 2,
      0,
      z,
      0.08,
      0.7,
      d - 0.15,
      'iron',
    );
}
export function bench(a: Arch, x: number, z: number, w = 1.8, d = 0.34) {
  a.box('bench', x, 0, z, w, 0.44, d, 'timber');
}
/** Worktop with an overhanging top and a back rail. */
export function counter(
  a: Arch,
  x: number,
  z: number,
  w: number,
  d = 0.8,
  h = 0.95,
  finish: FinishName = 'timber',
) {
  a.box('counter', x, 0, z, w, h, d, finish);
  a.trim('box', x, h, z, w + 0.12, 0.06, d + 0.12, 'trim', { tier: 2 });
}
/** Control desk with a sloped instrument face on the side of `face`. */
export function console(
  a: Arch,
  x: number,
  z: number,
  w: number,
  face: 'front' | 'back',
) {
  a.box('console', x, 0, z, w, 0.92, 0.9, 'steel');
  const s = face === 'front' ? 1 : -1;
  a.trim(s > 0 ? 'shedS' : 'shedN', x, 0.92, z, w, 0.3, 0.88, 'steelPale', {
    tier: 2,
  });
  const f = a.at(x, 0, z).face(face, 0.45);
  for (const u of f.bays(w, 0.8)) {
    f.trim(u, 0.12, 0.62, 0.62, 0.03, 'iron', { tier: 2 });
    f.decal(u, 0.5, 0.26, 0.26, 'ring', { tier: 2, out: 0.06 });
  }
}
/** Interior partition along one axis with real doorways: gaps are
 * [centre, width] and stay open to 3.1 m. Pieces never exceed the room. */
export function partition(
  a: Arch,
  axis: 'x' | 'z',
  at: number,
  from: number,
  to: number,
  gaps: readonly (readonly [number, number])[],
  finish: FinishName,
  options: { h?: number; dado?: FinishName; glazed?: boolean } = {},
) {
  const h = options.h ?? 3.6,
    T = 0.2,
    put = (u: number, y: number, length: number, height: number) => {
      if (axis === 'x') a.box('partition', u, y, at, length, height, T, finish);
      else a.box('partition', at, y, u, T, height, length, finish);
    };
  let start = from;
  for (const [centre, width] of [...gaps, [to + 0.5, 1] as const]) {
    const end = Math.min(to, centre - width / 2);
    if (end - start > 0.05) {
      const u = (start + end) / 2,
        length = end - start;
      put(u, 0, length, h);
      for (const s of [-1, 1] as const) {
        const face: Face =
            axis === 'x'
              ? s > 0
                ? 'front'
                : 'back'
              : s > 0
                ? 'right'
                : 'left',
          f = (axis === 'x' ? a.at(u, 0, at) : a.at(at, 0, u)).face(
            face,
            T / 2,
          );
        if (options.dado)
          f.trim(0, 0, length - 0.02, 1, 0.03, options.dado, { tier: 2 });
        if (options.glazed)
          for (const c of f.bays(length, 1.8))
            f.window(c, 1.25, Math.min(1.5, length - 0.3), 1.7, 'grid', {
              tier: 2,
              tone: 1.2,
            });
      }
    }
    if (centre + width / 2 < to) {
      put(centre, 3.1, width, h - 3.1);
      start = centre + width / 2;
    } else break;
  }
}
/** Enamel notice on one inner wall of a room. */
export function notice(
  a: Arch,
  face: Face,
  plane: number,
  u: number,
  y: number,
  text: string,
  w = 2.6,
) {
  a.face(face, plane).trim(u, y - 0.1, w + 0.3, 0.7, 0.24, 'timber', {
    tier: 2,
  });
  a.face(face, plane).text(u, y, w, 0.5, text, { plate: true, out: 0.27 });
}
export const floorMarks = (
  a: Arch,
  rows: readonly (readonly [number, number, number, number, DecalTile])[],
) =>
  rows.forEach(([x, z, w, d, tile]) =>
    a.stain(x, 0, z, w, d, tile, { tier: 2 }),
  );
