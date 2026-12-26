import type { LevelKit } from '../../level-kit';
import { oculus } from './pumps-kit';
import type { Arch, Facade } from '../builder';
import { building } from '../registry';
import {
  closets,
  door,
  dormer,
  downpipe,
  gallery,
  grime,
  mansard,
  pane,
  PLINTH,
  railing,
  row,
  stack,
  wall,
  washing,
} from './tenements-kit';
import { EAVES, FACE, FLOORS, ruin } from './tenements-ruin';
const GALLERY = 2.4;
/** BRACKEN BUILDINGS: a gallery-access model dwelling grown around the court
 * firebreak. South: arcade, stacked galleries and stair towers under a deep
 * mansard. North: closet stacks, a stair tower and washing. East: a ruin. */
export function buildBracken(k: LevelKit) {
  const b = building(k, 'tenements', {
    id: 'bracken-buildings',
    name: 'BRACKEN BUILDINGS / GALLERY DWELLING',
    x: -135,
    z: 30,
    w: 80,
    d: 17,
    h: 32,
    roof: 'collapsed',
    hero: true,
    damage: 0.8,
  });
  const south = wall(b, 0, FACE),
    north = wall(b, 2, FACE);
  westPavilion(b);
  galleryRun(b, south, -22.6, 18, 'open');
  stairTower(south, -10.9, 5.4, 4.3, 25.4, 'gable');
  galleryRun(b, south, 0.8, 18, 'glazed');
  stairTower(south, 12.5, 5.4, 4.3, 27.2, 'pyramid');
  roofs(b);
  courtSide(b, north);
  ruin(b, south, north);
}
/** Full-depth west pavilion: closes the end of the wall and turns the corner. */
function westPavilion(b: Arch) {
  const w = 7,
    d = 12.4,
    h = 25.4,
    p = b.at(-35.1, 0, 0.9);
  p.box('plinth', 0, 0, 0, w + 0.4, 1.1, d + 0.4, 'concreteDark');
  p.box('pavilion', 0, 1.1, 0, w, h - 1.1, d, 'brick');
  for (const y of [4.6, 11.5, 18.4])
    p.trim('box', 0, y, 0, w + 0.24, 0.34, d + 0.24, 'trim', { tier: 0 });
  p.trim('box', 0, h - 0.9, 0, w + 0.5, 0.35, d + 0.5, 'brickSoot', {
    tier: 0,
  });
  p.trim('box', 0, h - 0.55, 0, w + 1, 0.55, d + 1, 'trim', { tier: 0 });
  p.mass('pavilion-roof', 'taper', 0, h, 0, w + 0.6, 5, d + 0.6, 'slate');
  p.trim('box', 0, h + 4.95, 0, 4.7, 0.22, 8.1, 'trim', { tier: 0 });
  stack(p, -1.2, h + 1.2, -4.2, 2.6, 5.6, 1.1, 4, 'brickSoot', 0);
  stack(p, 2.1, h + 1.6, 3.7, 1.1, 5, 2.6, 4, 'brickSoot', 0);
  // West end: a stair climbs behind staggered lights beside a painted gable.
  const west = wall(p, 3, w / 2),
    front = wall(p, 0, d / 2),
    back = wall(p, 2, d / 2);
  for (let i = 0; i < 6; i++) {
    pane(west, -3.9, 3 + i * 3.45, 1.15, 1.9, i === 2 ? 'sashBroken' : 'sash', {
      arch: i === 5,
      frame: 'brickPale',
    });
    if (i < 5)
      west.window(
        4.2,
        5.6 + i * 3.45,
        0.95,
        1.4,
        i % 2 ? 'pairBoarded' : 'pair',
      );
  }
  west.trim(4.2, 5.42, 1.3, 0.18, 0.16, 'trim');
  west.trim(-2.6, 1.1, 0.5, 23.2, 0.22, 'brickSoot', { tier: 0 });
  west.trim(3, 1.1, 0.5, 23.2, 0.22, 'brickSoot', { tier: 0 });
  west.text(0.2, 19.4, 5, 1.3, 'BRACKEN');
  west.text(0.2, 17, 5, 1.1, 'BUILDINGS');
  west.text(0.2, 14.4, 2.6, 1.1, '1887');
  west.decal(0.2, 8.2, 5, 5.6, 'streakA');
  west.decal(0.3, 1.2, 4.6, 4, 'bills');
  door(west, 0.2, { w: 1.5, h: 2.6, hood: 'gable', out: 0.22 });
  downpipe(west, 5.6, 0, 24);
  grime(west, 0, d, 2, 0.24);
  // Street front: three tight bays of paired sashes, one bricked for the tax.
  row(front, 0, 6, 1.9, 'pxp', { w: 1.15, h: 1.8, full: true });
  for (const [i, pattern] of ['ppP', 'pxp', 'pvp', 'Ppp', 'ppp'].entries())
    row(front, 0, 6, 5.7 + i * 3.45 + (i > 3 ? 0.35 : 0), pattern, {
      w: 1.15,
      h: 1.75,
      full: i < 2,
    });
  for (const s of [-1, 1])
    front.trim(s * 3.2, 1.1, 0.6, 23.2, 0.2, 'brickSoot', { tier: 0 });
  grime(front, 0, w, 1, 0.24);
  for (const [i, pattern] of ['p.', '.p', 'P.', '.p', 'x.', '.p'].entries())
    row(back, 0, 5, 2.4 + i * 3.45, pattern, { sill: false });
  downpipe(back, 2.9, 0, 24);
  dormer(wall(p, 3, 1.9), 0, h + 1, 1.7, 1.7, 1.65);
  dormer(wall(p, 0, 4.4), 0, h + 1, 1.7, 1.7, 1.65);
}
/** Five bays of arcade and stacked galleries between two stair towers. */
function galleryRun(
  b: Arch,
  f: Facade,
  u: number,
  width: number,
  kind: 'open' | 'glazed',
) {
  const bays = 5,
    bay = width / bays,
    edge = FACE + GALLERY,
    front = b.face('front', edge),
    open = kind === 'open';
  // Ground: real recesses behind brick piers; the ring hides the square head.
  for (let i = 0; i <= bays; i++) {
    const x = u - width / 2 + i * bay,
      end = i === 0 || i === bays;
    f.mass(
      'pier',
      'box',
      x + (i === 0 ? 0.25 : i === bays ? -0.25 : 0),
      0,
      end ? 0.5 : 0.95,
      3.8,
      GALLERY,
      'brickSoot',
    );
    if (!end)
      f.trim(x, 0, 1.15, 0.9, GALLERY + 0.1, 'concreteDark', { tier: 0 });
    // Cast-iron columns carry the galleries up from every pier.
    b.box(
      'column',
      x + (i === 0 ? 0.15 : i === bays ? -0.15 : 0),
      FLOORS[0]!,
      edge - 0.12,
      0.2,
      EAVES - FLOORS[0]!,
      0.2,
      'iron',
    );
  }
  f.mass('spandrel', 'box', u, 3.78, width, 0.82, GALLERY, 'brickSoot');
  front.trim(u, 4.55, width, 0.25, 0.14, 'trim', { tier: 0 });
  for (let i = 0; i < bays; i++) {
    const x = u + (i - 2) * bay;
    front.shape('archRing', x, 2.62, bay - 0.55, 1.45, 0.16, 'brickPale');
    const back = open ? 'dvxdp'[i] : 'xdPvd'[i];
    if (back === 'p' || back === 'P' || back === 'x')
      row(f, x, 1.8, 1.1, back, { w: 1.3, h: 1.6, full: true });
    else f.window(x, 0.02, 1.25, 2.4, back === 'v' ? 'void' : 'plankDoor');
    if (back === 'd') f.trim(x, 2.42, 1.7, 0.3, 0.14, 'trim');
  }
  f.decal(u - 3, 0.05, 6, 2.6, 'streakB');
  f.decal(u + 5, 0.05, 5, 2.6, 'damp');
  // Flats behind: a door and a window each, handed about the party walls.
  const flats = open
    ? ['dpdPd', 'dxdpv', 'dpdpd', 'dpvxd', 'dPdpd']
    : ['dpdxd', 'dpdpd', 'vPdpd', 'dpdpd', 'xpdpx'];
  FLOORS.forEach((y, n) => {
    if (n) gallery(f, u, width, y, GALLERY, { bay, bars: n < 3 ? 0.17 : 0 });
    else
      railing(
        b,
        [u - width / 2, y, edge - 0.08],
        [u + width / 2, y, edge - 0.08],
        { bars: 0.17, post: bay / 2 },
      );
    for (let i = 0; i < bays; i++) {
      const x = u + (i - 2) * bay,
        hand = i % 2 ? 1 : -1,
        c = flats[n]![i]!;
      f.window(
        x + hand * 0.95,
        y + 0.02,
        0.95,
        2.1,
        c === 'v' ? 'void' : c === 'x' ? 'bricked' : 'plankDoor',
        { tone: 0.8 + ((i + n) % 3) * 0.12 },
      );
      f.window(
        x - hand * 0.55,
        y + 0.95,
        1.25,
        1.35,
        c === 'P'
          ? 'pairBoarded'
          : (i + n * 2) % 5 === 3
            ? 'pairBoarded'
            : 'pair',
      );
      f.trim(x, y + 2.3, bay - 0.5, 0.2, 0.1, 'trim', { tier: 2 });
    }
  });
  if (!open) {
    // The top gallery was glazed in later: tired sashes between timber posts.
    const y = FLOORS[4]!;
    front.trim(u, y, width, 1, 0.06, 'timber', { tier: 0 });
    for (let i = 0; i < 10; i++)
      if (i !== 3 && i !== 7)
        front.window(
          u + (i - 4.5) * (width / 10),
          y + 1,
          1.6,
          2,
          i === 5 ? 'gridBroken' : 'grid',
          { out: 0.04 },
        );
    front.trim(u, y + 3, width, 0.4, 0.08, 'timber', { tier: 0 });
    front.text(u, 3.72 + 0.12, 9, 0.8, 'BRACKEN BUILDINGS', {
      plate: true,
      out: 0.2,
    });
  }
  washing(b, [u - 5.2, 14.1, edge + 0.1], [u + 1.9, 14.1, edge + 0.1], 's.lsl');
}
/** Projecting stair tower: open landings step up half a storey off the floors. */
function stairTower(
  f: Facade,
  u: number,
  w: number,
  depth: number,
  h: number,
  roof: 'gable' | 'pyramid',
) {
  const a = f.arch,
    front = a.face('front', f.plane + depth);
  f.mass('stair-foot', 'box', u, 0, w + 0.4, 1, depth + 0.2, 'concreteDark');
  f.mass('stair-tower', 'box', u, 1, w, h - 1, depth, 'brick');
  for (const s of [-1, 1])
    front.trim(u + s * (w / 2 - 0.35), 1, 0.7, h - 1.4, 0.2, 'brickSoot', {
      tier: 0,
    });
  for (const y of [5, 11.9, 18.8])
    front.trim(u, y, w + 0.1, 0.3, 0.28, 'trim', { tier: 0 });
  // Entry arch, then open half-landings with iron guards.
  front.window(u, 0.05, 1.9, 2.5, 'void', { out: 0.22 });
  front.trim(u, 1, 1.9, 1.55, 0.2, 'iron');
  front.shape('archFill', u, 2.55, 1.9, 0.95, 0.22, 'iron', { tier: 0 });
  front.shape('archRing', u, 2.5, 2.7, 1.35, 0.26, 'trim', { tier: 0 });
  for (const s of [-1, 1])
    front.trim(u + s * 1.15, 0, 0.36, 2.55, 0.26, 'trim');
  for (let i = 0; i < 5; i++) {
    const y = 6.1 + i * 3.45 + (i > 3 ? 0.25 : 0),
      last = i === 4;
    front.window(
      u,
      y,
      1.9,
      2.1,
      i === 1 && roof === 'gable' ? 'sashBoarded' : 'void',
    );
    front.trim(u, y + 0.95, 2, 0.08, 0.1, 'iron', { tier: 2 });
    front.trim(u, y + 0.45, 2, 0.05, 0.1, 'iron', { tier: 2 });
    for (const s of [-1, 1])
      front.trim(u + s * 1.06, y, 0.2, 2.1, 0.16, 'brickPale', { tier: 2 });
    front.trim(u, y - 0.22, 2.6, 0.22, 0.28, 'trim');
    if (last) {
      front.shape('archFill', u, y + 2.1, 1.9, 0.95, 0.03, 'iron', { tier: 0 });
      front.shape('archRing', u, y + 2.05, 2.6, 1.3, 0.2, 'brickPale');
    } else front.trim(u, y + 2.1, 2.5, 0.26, 0.2, 'brickPale');
    if (i % 2 === 0) front.decal(u, y - 2.1, 2.4, 2, 'streakA');
  }
  const hand = roof === 'gable' ? -1 : 1;
  downpipe(front, u + hand * (w / 2 - 0.9), 0.5, h - 0.8, -hand * 0.2);
  front.text(u, 3.95, 2.6, 0.7, roof === 'gable' ? 'STAIR B' : 'STAIR C');
  const cz = f.plane + depth / 2;
  a.trim('box', u, h - 0.5, cz, w + 0.7, 0.5, depth + 0.7, 'trim', { tier: 0 });
  // Both roofs run back into the mansard, so nothing is left hovering.
  if (roof === 'gable') {
    a.mass(
      'tower-gable',
      'prismZ',
      u,
      h,
      cz - 1.4,
      w + 0.2,
      4.6,
      depth + 2.8,
      'brick',
    );
    for (const s of [-1, 1]) {
      const angle = Math.atan2(4.6, w / 2 + 0.1);
      a.trim(
        'box',
        u + s * (w / 4 + 0.22),
        h + 2.22,
        cz - 1.3,
        5.7,
        0.18,
        depth + 3.4,
        'slate',
        { tier: 0, rz: -s * angle },
      );
    }
    oculus(front, u, h + 1.55, 1.5, 'louvre', { tier: 1 });
  } else {
    a.mass(
      'tower-cap',
      'pyramid',
      u,
      h,
      cz,
      w + 0.9,
      5.2,
      depth + 0.9,
      'slate',
    );
    a.trim('cylinder', u, h + 4.9, cz, 0.12, 2, 0.12, 'iron', { tier: 0 });
    a.trim('ball', u, h + 5.6, cz, 0.42, 0.42, 0.42, 'iron', { tier: 0 });
    for (const s of [-1, 1]) {
      const side = a.at(u, 0, cz, s > 0 ? 1 : 3).face('front', w / 2);
      side.window(0, h - 3.6, 1.1, 1.8, 'louvre');
      side.trim(0, h - 1.8, 1.6, 0.24, 0.14, 'trim');
    }
  }
}
/** Deep mansard with dormers, and paired stacks marching along the ridge. */
function roofs(b: Arch) {
  const runs: [number, number, number][] = [
    [-22.6, 18, 4.9],
    [-10.9, 5.4, 4.9],
    [0.8, 18, 4.3],
    [12.5, 5.4, 4.3],
  ];
  for (const [x, w, h] of runs) {
    b.box('eaves', x, EAVES, 0.7, w, 0.5, 10.8, 'trim');
    mansard(b, x, EAVES + 0.5, w, h, -4.4, 5.8, 2.6, true);
    b.mass('ridge', 'prismX', x, EAVES + 0.5 + h, 0.7, w, 1.4, 5.2, 'slate');
  }
  const south = b.face('front', 4.6),
    north = wall(b, 2, 3.2);
  for (const [x, tile] of [
    [-28.6, 'pair'],
    [-24.6, 'pair'],
    [-20.6, 'pairBoarded'],
    [-16.6, 'pair'],
    [-5.6, 'pair'],
    [-1.4, 'void'],
    [2.8, 'pair'],
    [7, 'pairBoarded'],
  ] as const) {
    dormer(south, x, EAVES + 1.1, 1.8, 1.9, 1.1, tile);
    dormer(
      north,
      -x - 1,
      EAVES + 1.1,
      1.5,
      1.7,
      1,
      tile === 'pair' ? 'pairBoarded' : 'pair',
    );
  }
  // Pairs of stacks, each on a party wall, unevenly decayed.
  for (const [x, h, pots] of [
    [-29.6, 4.4, 5],
    [-22.6, 4.8, 5],
    [-15.4, 4.4, 4],
    [-6.6, 4.9, 5],
    [0.8, 4.5, 5],
    [8.2, 3.9, 3],
  ] as const)
    for (const z of [-1.5, 2.9])
      stack(
        b,
        x,
        EAVES + 4.4,
        z,
        2.7,
        h + (z > 0 ? 0 : 0.5),
        1,
        pots,
        'brickSoot',
        0,
      );
}
/** North side: closet stacks crowd the court, linked by two short galleries. */
function courtSide(b: Arch, f: Facade) {
  // u runs west here: positive u is towards the pavilion.
  f.trim(8.5, 0, 45.6, 1, PLINTH, 'concreteDark', { tier: 0 });
  for (const y of [8.1, 15, 21.4])
    f.trim(8.5, y, 45.6, 0.3, 0.18, 'trim', { tier: 0 });
  closets(f, 28.4, 2.6, 1.9, 18.2, 'brickSoot');
  closets(f, 19.4, 2.6, 2.1, 21, 'brick');
  closets(f, 11.8, 2.4, 1.8, 17.4, 'brickSoot', 4.1);
  closets(f, -2.2, 2.4, 1.9, 19.6, 'brick');
  const galleries: [number, number, number][] = [
    [23.9, 6.4, 8.25],
    [23.9, 6.4, 15.15],
    [15.55, 5.1, 11.7],
    [4.8, 11.6, 8.25],
    [4.8, 11.6, 15.15],
  ];
  for (const [u, w, y] of galleries)
    gallery(f, u, w, y, 1.6, { bay: 3, bars: y < 9 ? 0.2 : 0 });
  const storeys: [number, number, string[]][] = [
    [23.9, 6, ['dp', 'pp', 'dP', 'px', 'dp', 'pp']],
    [15.55, 4.8, ['xv', 'pp', 'Pp', 'dp', 'pp', 'xp']],
    [4.8, 11, ['pd.p', 'pPxp', 'dppd', 'xppp', 'pdPp', 'pppx']],
    [-6.6, 5.4, ['pd', 'px', 'pp', 'Pp', 'pv', 'pp']],
    [-12.2, 4, ['p', 'p', 'x', 'p', 'P', 'p']],
  ];
  for (const [u, w, rows] of storeys)
    rows.forEach((pattern, i) =>
      row(f, u, w, 1.2 + i * 3.45 + (i ? 0.15 : 0), pattern, {
        w: 1.05,
        h: 1.6,
        full: i < 2,
        sill: i > 1,
      }),
    );
  // A shallow round-headed passage, long since gated.
  f.window(6.2, 0.02, 2.2, 2.6, 'void', { out: PLINTH + 0.02 });
  f.shape('archRing', 6.2, 2.55, 3, 1.5, 0.2, 'brickPale');
  for (let i = -3; i <= 3; i++)
    f.trim(6.2 + i * 0.3, 0.05, 0.05, 2.6, 0.14, 'iron', { tier: 2 });
  for (const u of [30.4, 21.2, 9.8, -4, -9.4]) downpipe(f, u, 0, 21.4);
  grime(f, 8.5, 44, 3, PLINTH + 0.03, [3, 7, 9, 12]);
  f.decal(17, 9, 5, 7, 'soot');
  // Lines run across the court between the galleries and hooks opposite.
  washing(b, [-24, 9.2, -5], [-15.6, 9.6, -5], 'sl.s');
  washing(b, [-8, 16.1, -5], [0.9, 16.1, -5], 'l.ssl');
}
