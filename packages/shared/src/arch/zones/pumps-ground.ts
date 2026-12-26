import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { wallFrame } from '../registry';
import { TAU, drum, facet } from './pumps-kit';
import { saddle } from './pumps-pipes';
/** Yard furniture of the works, in world coordinates: settling basins between
 * the two western roads, drains along the gutters. */
export function buildGround(k: LevelKit): void {
  const a = wallFrame(k, 'pumps/yard', 'pumps', 0, 0, 0);
  basin(a, -31.5, -201.5, 3.6, false);
  basin(a, -31.5, -155, 3.6, true);
  // A length of main waits on blocks for a repair that never came.
  a.box('spare-main', -32.2, 0.57, -188, 0.76, 0.76, 8.7, 'rust');
  a.trim('cylinderZ', -32.2, 0.4, -188, 1.1, 1.1, 8.8, 'rust');
  a.trim('cylinderZ', -32.2, 0.53, -188, 0.84, 0.84, 8.84, 'iron', { tier: 2 });
  for (const z of [-192.3, -188, -183.7])
    a.trim('cylinderZ', -32.2, 0.31, z, 1.28, 1.28, 0.14, 'iron', { tier: 2 });
  for (const z of [-190.6, -185.4]) saddle(a, -32.2, 0.95, z, 1.1, 'z');
  a.stain(-31.6, 0, -188, 5, 9, 'oilB', { spin: 0.2 });
  for (const [x, z, spin] of [
    [-34.9, -209, 0],
    [-34.9, -178, 0],
    [-34.9, -147, 0],
    [-21.4, -160, 0],
    [9.4, -206, 0],
    [9.4, -182, 0],
    [45.4, -211, 0],
    [12, -131, Math.PI / 2],
    [30, -131, Math.PI / 2],
  ] as const) {
    a.stain(x, 0, z, 3, 5, 'damp', { spin });
    a.stain(x, 0.012, z, 0.8, 0.8, 'grille');
  }
}
/** Low round basin, brim-full of settled sludge or decked over with plate,
 * and the scraper bridge that used to turn on its centre pier. */
function basin(a: Arch, x: number, z: number, r: number, decked: boolean) {
  const side = decked ? -1 : 1,
    // The decked basin keeps only a stump of its girder.
    span = decked ? r * 0.6 : r + 0.4;
  drum(a, 'basin', x, 0, z, r, 0.92, decked ? 'plate' : 'iron', {
    skin: false,
  });
  for (let i = 0; i < 12; i++) {
    const f = facet(a, x, z, r * 0.966, ((i + 0.5) * TAU) / 12),
      wide = 2 * (r * 0.966 + 0.1) * Math.tan(TAU / 24);
    f.trim('box', 0, 0, wide, 0.96, 0.1, 'concrete', { tier: 2 });
    f.trim('box', 0, 0.94, wide + 0.08, 0.16, 0.14, 'trim', {
      tier: 2,
      sink: 0.34,
    });
    if (i % 3 === 0)
      facet(a, x, z, r * 0.966 + 0.08, ((i + 0.5) * TAU) / 12).decal(
        0,
        0.05,
        1.5,
        0.8,
        'streakB',
      );
  }
  a.box('basin-pier', x, 0, z, 0.9, 1.7, 0.9, 'concrete');
  a.trim('cylinder', x, 1.7, z, 1.2, 0.3, 1.2, 'rust');
  a.box(
    'basin-bridge',
    x,
    1.4,
    z + (side * span) / 2,
    0.8,
    0.14,
    span,
    'plate',
  );
  // The short scraper arm over a decked basin rests on a post at its tip.
  if (decked)
    a.box('basin-rest', x, 0.9, z + side * (span - 0.2), 0.5, 0.5, 0.3, 'iron');
  for (const dx of [-0.42, 0.42])
    a.box(
      'basin-girder',
      x + dx,
      1.05,
      z + (side * span) / 2,
      0.1,
      0.6,
      span,
      'rust',
    );
  a.stain(x, 0.92, z - side * 1.2, 3.4, 2.4, decked ? 'oilB' : 'damp');
  a.stain(x + 1, 0, z + side * (r + 1.2), 5.5, 3, 'damp');
}
