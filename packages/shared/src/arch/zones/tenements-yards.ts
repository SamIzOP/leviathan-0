import type { LevelKit } from '../../level-kit';
import { Arch } from '../builder';
import { debris, washing } from './tenements-kit';
/** Damp courts between the houses: privies, yard walls, standpipe, kerbs. */
export function buildYards(k: LevelKit) {
  const a = new Arch(k, 'bracken-yards', 'tenements', -135, 0);
  privies(a);
  yardWalls(a);
  runWall(a);
  kerbs(a);
  // Lines between the lane lamps and the court, well over head height.
  for (const x of [14, 21, 28]) {
    a.box('pole', x, 0, 56.6, 0.18, 5.2, 0.18, 'iron');
    a.box('pole-foot', x, 0, 56.6, 0.5, 0.2, 0.5, 'concrete');
  }
  washing(a, [14, 5, 56.6], [21, 5, 56.6], 'l.s');
  washing(a, [21, 5, 56.6], [28, 5, 56.6], '.sl.');
  // Standpipe and stone trough at the tenement corner.
  a.box('trough', 18.6, 0, 22.8, 2.2, 0.7, 0.9, 'concrete');
  a.model('standpipe', 'valve', 17, 0, 22.8);
  a.stain(18, 0, 24, 5, 3.4, 'damp');
  a.stain(19.6, 0, 24, 0.8, 0.6, 'grille');
}
/** Five shared closets under one slate, one door gone, one nailed up. */
function privies(a: Arch) {
  const b = a.at(-29, 0, 56.4, 2),
    f = b.face('front', 1);
  b.box('privies', 0, 0, 0, 7.6, 2.5, 2, 'brickSoot');
  b.mass('privy-roof', 'shedN', 0, 2.5, 0.1, 8, 1, 2.6, 'slate');
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 1.48;
    f.window(
      u,
      0.06,
      0.85,
      2,
      i === 1 ? 'void' : i === 3 ? 'sashBoarded' : 'plankDoor',
      { tone: 0.8 + (i % 3) * 0.12 },
    );
    f.trim(u, 2.08, 1.1, 0.18, 0.12, 'trim');
    if (i) f.trim(u - 0.74, 0, 0.2, 2.3, 0.14, 'brick');
  }
  b.box('privy-screen', 5.2, 0, 1.2, 0.3, 2.1, 2.6, 'brick');
  b.trim('box', 5.2, 2.1, 1.2, 0.42, 0.12, 2.7, 'concrete');
  b.stain(-1, 0, 2, 6, 3, 'damp');
  b.stain(2, 0, 2.2, 0.8, 0.6, 'grille');
}
/** Low broken yard walls: cover in the open courts, leading nowhere. */
function yardWalls(a: Arch) {
  for (const [x, z, w, d, h] of [
    [31, -24.4, 8.4, 0.36, 1.25],
    [35.4, -22.2, 0.36, 4.6, 1.25],
    [40.4, -24.4, 3.4, 0.36, 0.8],
    [-40, -14, 0.36, 7.4, 1.25],
    [-37.2, -17.6, 5.6, 0.36, 1.25],
    [38, 22.6, 7.2, 0.36, 1.2],
    [-4, 56.6, 8, 0.36, 1.2],
    [-8, 55.4, 0.36, 2.8, 1.2],
  ] as const) {
    a.box('yard-wall', x, 0, z, w, h, d, 'brick');
    a.trim('box', x, h, z, w + 0.1, 0.1, d + 0.14, 'concrete');
    const along = w > d;
    for (const s of [-1, 1])
      a.box(
        'yard-pier',
        x + (along ? (s * w) / 2 : 0),
        0,
        z + (along ? 0 : (s * d) / 2),
        0.55,
        h + 0.25,
        0.55,
        'brickSoot',
      );
  }
  debris(a, 43, -23.6, 2, 12);
  debris(a, 42.6, 22.4, 1.8, 10);
  debris(a, 1.4, 56.4, 1.8, 10);
}
/** The yard wall players run along: coped and piered, its face left smooth. */
function runWall(a: Arch) {
  a.trim('box', -65, 6, -15, 1, 0.2, 48.3, 'concrete', { tier: 0 });
  for (const z of [-39.3, 9.3]) {
    a.box('run-pier', -65, 0, z, 1.1, 6.6, 0.9, 'brickSoot');
    a.trim('box', -65, 6.6, z, 1.4, 0.3, 1.2, 'concrete', { tier: 0 });
  }
  const back = a.at(-65, 0, -15, 3).face('front', 0.35),
    face = a.at(-65, 0, -15, 1).face('front', 0.35);
  for (let i = 0; i < 5; i++)
    back.trim(-18 + i * 9, 0, 0.8, 5.6, 0.34, 'brickSoot', { tier: 0 });
  face.text(6, 3.2, 15, 1.7, 'BRACKEN COURTS');
  for (const [u, tile] of [
    [-19, 'streakA'],
    [-10, 'bills'],
    [-4, 'streakB'],
    [16, 'streakA'],
    [20.5, 'bills'],
  ] as const)
    face.decal(
      u,
      tile === 'bills' ? 0.9 : 2.6,
      tile === 'bills' ? 2.4 : 6,
      tile === 'bills' ? 2 : 3.3,
      tile,
    );
}
/** Kerbs, gutters and drains along the street fronts. */
function kerbs(a: Arch) {
  const kerb = (x: number, z: number, w: number, d: number) =>
    a.trim('box', x, 0, z, w, 0.13, d, 'concrete');
  kerb(-22, 40.4, 52, 0.28);
  kerb(69, 48, 0.28, 60);
  kerb(-65.6, 34, 0.28, 44);
  kerb(10, -61.6, 66, 0.28);
  for (const [x, z] of [
    [68.6, 24],
    [68.6, 44],
    [68.6, 60],
    [-65.2, 24],
    [-65.2, 46],
    [-40, 40.9],
    [-14, 40.9],
    [6, 40.9],
    [20, -61.1],
    [-6, -61.1],
  ] as const)
    a.stain(x, 0, z, 0.8, 0.8, 'grille');
  for (const [x, z, w, d] of [
    [-22, 43, 9, 5],
    [2, 44, 7, 4],
    [40, 4, 10, 7],
    [-30, -20, 8, 6],
    [24, -26, 9, 6],
    [-62, 44, 5, 9],
    [66, 36, 5, 8],
  ] as const)
    a.stain(x, 0, z, w, d, 'damp');
}
