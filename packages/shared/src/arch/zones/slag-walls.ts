import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { wallFrame } from '../registry';
import {
  arcade,
  breast,
  counterforts,
  gableFront,
  leanTo,
  oriel,
  risers,
  shaft,
} from './slag-fronts';
import {
  age,
  block,
  board,
  catwalk,
  clad,
  hopper,
  ladder,
  rivets,
  strip,
  ZONE,
} from './slag-kit';
/** Soot-dark render over the pale gate walls, just behind the frontage plane. */
function lining(
  a: Arch,
  x: readonly [number, number],
  y: readonly [number, number],
) {
  a.face('front', -0.05).trim(
    (x[0] + x[1]) / 2,
    y[0],
    x[1] - x[0],
    y[1] - y[0],
    0.04,
    'concreteDark',
    { tier: 0, tone: 1.1 },
  );
}
function northWall(k: LevelKit) {
  const a = wallFrame(k, 'slag/wall-north', ZONE, 0, -108.44, 0);
  lining(a, [-58.5, 34.95], [0, 25]);
  lining(a, [45.05, 58.5], [0, 25]);
  board(
    gableFront(
      a,
      -50.6,
      14,
      2.4,
      22.6,
      29.4,
      ['grid', 'gridBroken', 'bricked'],
      0.97,
    ),
    0,
    19.9,
    9.6,
    1.3,
    'RAVEL ASH Co.',
  );
  counterforts(a, -36.6, 10.4, 2, [17, 14.6, 17]);
  shaft(a, -36.6, 4, 3.4, 30.4, 'corrugated', 0.84, 'shedE');
  // Above the gutted store: the neighbour's scorched party wall and breasts.
  const f = a.face('front', 0);
  a.box('party-head', -19, 9.2, 0.3, 16, 13, 0.6, 'brickSoot', { tone: 1.01 });
  a.mass('party-gable', 'prismZ', -19, 22.2, 0.3, 16.4, 6, 0.6, 'brickSoot', {
    tone: 1.01,
  });
  for (const s of [-1, 1])
    a.bar(
      [-19 + s * 8.4, 12.4, 0.66],
      [-19, 19.6, 0.66],
      0.34,
      'concreteDark',
      { tier: 0, tone: 0.81 },
    );
  for (const [u, y] of [
    [-23.4, 10.4],
    [-15, 10.4],
  ] as const) {
    a.at(0, 0, 0.6)
      .face('front', 0)
      .opening(u, y, 1.8, 2.8, 'bricked', { frame: 'brick' });
    a.at(0, 0, 0.6).face('front', 0).decal(u, 12.6, 3.4, 6, 'soot');
  }
  breast(a, -7.4, 3.4, 29, 3);
  breast(a, -28.6, 2.6, 27.4, 2);
  risers(a, -1.4, [
    [-1.6, 24.4, 0.5, 'rust'],
    [-0.6, 18, 0.35, 'iron'],
    [0.9, 24.4, 0.6, 'plate'],
  ]);
  f.opening(1.8, 5, 2, 4, 'sashBoarded', { frame: 'trim' });
  f.trim(-1, 12, 8, 0.6, 0.4, 'concreteDark', { tier: 0 });
  // Behind the silos.
  board(
    arcade(a, 15, 16.6, ['bricked', 'sash', 'sashBroken'], [6.4, 7.8, 4.4]),
    5.4,
    16.5,
    4.6,
    0.9,
    'HOT ASH',
    0.44,
  );
  shaft(a, 29.3, 4.6, 3.2, 27.4, 'corrugated', 0.95, 'prismX');
  // East corner past the gate.
  counterforts(a, 52.6, 9, 2, [19, 16.4, 13]);
  oriel(a, 52.4, 6.4, 17.4, 9.4, 3, ['sash', 'sashBroken', 'sash']);
}
/** Steel and concrete portal: battered piers, a riveted girder and a sheeted
 * bridge house over the opening. */
function gateNorth(k: LevelKit) {
  const a = wallFrame(k, 'slag/gate-pumps', ZONE, 40, -108.44, 0);
  lining(a, [-5, 5], [7.05, 25]);
  for (const s of [-1, 1]) {
    const b = block(
      a,
      'jamb',
      s < 0 ? [-8, -5.15] : [5.15, 8],
      [0, 8.4],
      [0, 2.6],
      'concrete',
      1.01,
    );
    b.front.trim(0, 0, 3, 1.2, 0.3, 'concreteDark', { tier: 0 });
    b.front.trim(0, 7.6, 3.1, 0.8, 0.3, 'concreteDark', { tier: 0 });
    b.front.decal(0, 1.3, 1.3, 2, 'hazard');
    b.front.decal(0.4, 3.4, 2, 4, s < 0 ? 'streakA' : 'spall');
    a.box('tower', s * 6.8, 8.4, 1.2, 2.6, 18.4, 2.4, 'brickSoot');
    a.mass('tower-cap', 'pyramid', s * 6.8, 26.8, 1.2, 3.3, 3, 3.1, 'slate');
    const t = a.at(s * 6.8, 0, 0).face('front', 2.4);
    for (const y of [11, 19.4])
      t.opening(0, y, 1, 2.6, y > 12 ? 'sash' : 'bricked', {
        frame: 'concrete',
      });
    t.trim(0, 26.2, 3.1, 0.6, 0.34, 'concreteDark', { tier: 0 });
    t.trim(0, 16.4, 2.7, 0.4, 0.2, 'concreteDark', { tier: 0 });
    t.decal(0, 21, 2, 5, 'soot');
  }
  a.box('girder', 0, 7.2, 1.2, 10.4, 1.7, 2.2, 'plate', { tone: 0.84 });
  const g = a.face('front', 2.3);
  for (const y of [7.2, 8.7])
    g.trim(0, y, 10.4, 0.22, 0.26, 'iron', { tier: 0 });
  for (let u = -4.6; u <= 4.7; u += 1.15)
    g.trim(u, 7.3, 0.14, 1.5, 0.18, 'iron');
  for (const y of [7.48, 8.56]) rivets(g, [-5, 5], y, 40);
  const h = block(
    a,
    'bridge-house',
    [-5.5, 5.5],
    [8.9, 16.6],
    [0, 2],
    'corrugatedDark',
    1.28,
  );
  a.mass('bridge-roof', 'prismX', 0, 16.6, 1.1, 11, 2, 2.8, 'iron');
  clad(h, ['front'], 2.5, 'iron');
  strip(h.front, 0, 13.2, ['sash', 'sashBroken', 'sash', 'sash'], 1.4, 1.9);
  h.front.text(0, 9.4, 9.4, 1.8, 'ASH TRANSFER');
  h.front.decal(-3.6, 9, 3, 4, 'rustStreak');
  const wall = a.face('front', 0);
  for (const u of [-3.6, 0, 3.6])
    wall.opening(u, 19.6, 2, 3, u ? 'bricked' : 'louvre', {
      frame: 'concrete',
    });
  a.at(-6.6, 0, 2.6)
    .face('front', 0)
    .text(0, 5.8, 2.4, 0.6, 'PUMP WORKS', { plate: true });
}
/** Brick portal with a deep segmental arch between turreted piers. */
function gateEast(k: LevelKit) {
  const a = wallFrame(k, 'slag/gate-hall', ZONE, 58.44, -85, 3),
    f = a.face('front', 0);
  lining(a, [-5, 5], [7.05, 25]);
  for (const s of [-1, 1]) {
    const b = block(
      a,
      'jamb',
      s < 0 ? [-7.4, -5.15] : [5.15, 7.4],
      [0, 13],
      [0, 2],
      'brick',
      0.97,
    );
    b.front.trim(0, 0, 2.5, 1.2, 0.3, 'concreteDark', { tier: 0 });
    b.front.trim(0, 6.6, 2.5, 0.5, 0.3, 'trim', { tier: 0, tone: 1.01 });
    b.front.trim(0, 12.4, 2.6, 0.6, 0.36, 'concreteDark', { tier: 0 });
    b.front.decal(0, 1.2, 1.2, 2, 'hazard');
    b.front.decal(0, 7.2, 2, 5, 'soot');
    a.mass('turret-cap', 'pyramid', s * 6.27, 13, 1, 2.7, 2.6, 2.4, 'slate');
  }
  // Arch ring stands on the lintel, above the opening.
  a.box('lintel', 0, 7.1, 0.8, 10.3, 0.9, 1.6, 'concreteDark');
  f.shape('archRing', 0, 8, 10.3, 4.6, 1.3, 'brickPale', {
    tier: 0,
    tone: 0.94,
  });
  f.shape('archFill', 0, 8, 8.8, 3.9, 0.4, 'brickSoot', {
    tier: 0,
    tone: 0.94,
  });
  a.face('front', 0.42).text(0, 8.7, 6.6, 1.4, 'ASH TRANSFER');
  a.face('front', 1.6).text(0, 7.25, 5.6, 0.6, 'TO FURNACE HALL', {
    plate: true,
  });
  // Attic with a stepped, broken parapet.
  for (const [x, w, top] of [
    [-3.4, 3.4, 26.6],
    [0, 3.4, 28.8],
    [3.4, 3.4, 27.4],
  ] as const) {
    a.box('attic', x, 14.6, 0.4, w, top - 14.6, 0.8, 'brick', { tone: 0.94 });
    a.trim('box', x, top, 0.4, w + 0.3, 0.4, 1.3, 'concreteDark', { tier: 0 });
  }
  const at = a.face('front', 0.8);
  at.trim(0, 14.6, 10.6, 0.6, 0.4, 'concreteDark', { tier: 0 });
  at.trim(0, 22.4, 10.4, 0.5, 0.3, 'concreteDark', { tier: 0 });
  for (const [u, tile] of [
    [-3.4, 'sashBroken'],
    [0, 'sash'],
    [3.4, 'bricked'],
  ] as const)
    at.opening(u, 16.8, 1.7, 3.2, tile, { arched: true, frame: 'concrete' });
  at.decal(0, 15.2, 9, 4, 'streakA');
  at.decal(0, 20, 6, 5, 'soot');
}
function eastWall(k: LevelKit) {
  // Local x is world z.
  const a = wallFrame(k, 'slag/wall-east', ZONE, 58.44, 0, 3);
  lining(a, [-108.5, -90.05], [0, 25]);
  lining(a, [-79.95, -1.5], [0, 25]);
  arcade(a, -99.6, 13.4, ['sash', 'bricked'], [7.4, 5.6], 0.9);
  risers(a, -77, [
    [-0.4, 24, 0.7, 'plate'],
    [0.8, 21, 0.4, 'rust'],
  ]);
  // Behind the bunkers only the upper half shows.
  gableFront(
    a,
    -66.6,
    13,
    1,
    23,
    27.4,
    ['bricked', 'gridBroken', 'louvre'],
    0.94,
  );
  counterforts(a, -52.6, 12, 3, [16.6, 18.4, 15, 18.4]);
  a.box('duct-riser', -50.6, 0, 1, 1.6, 28.6, 1.8, 'plate', { tone: 0.81 });
  a.trim('box', -50.6, 28.6, 1, 2.2, 0.4, 2.4, 'iron', { tier: 0 });
  gableFront(a, -40, 11, 1.2, 21.4, 28.6, ['grid', 'gridBroken'], 0.92);
  shaft(a, -30.4, 5.4, 4.4, 30, 'corrugatedDark', 1.28, 'shedW').front.text(
    0,
    22.1,
    4.4,
    1.1,
    'HOIST 4',
  );
  leanTo(a, -24, 6.4, 3.6, ['sashBoarded', 'plankDoor']);
  risers(
    a,
    -24,
    [
      [-2, 24.6, 0.5, 'iron'],
      [2.2, 24.6, 0.6, 'rust'],
    ],
    { x0: -3.4, x1: 3.4, y: 13, dia: 0.8 },
  );
  breast(a, -18.4, 3, 28.4, 2);
  arcade(a, -9.4, 14, ['sash', 'bricked', 'sashBroken'], [6.6, 5.6, 8.2]);
}
function southWall(k: LevelKit) {
  // Local x is minus world x.
  const a = wallFrame(k, 'slag/wall-south', ZONE, 0, -1.5, 2);
  shaft(a, 54.4, 6, 4.2, 29.4, 'corrugated', 0.81, 'prismZ');
  board(
    arcade(
      a,
      41,
      19,
      ['sashBroken', 'sash', 'bricked', 'sash'],
      [5.6, 6.8, 5.6, 0],
    ),
    0,
    16.4,
    6,
    0.9,
    'LAMP ROOM',
    0.44,
  );
  counterforts(a, 25, 11, 2, [15.6, 18, 15.6]);
  oriel(a, 25, 7, 19.6, 7, 2.4, ['sash', 'sashBroken', 'sash']);
  breast(a, 18.6, 1.7, 28, 1);
  board(
    arcade(a, -2, 17.4, ['bricked', 'sash', 'sashBoarded'], [0, 5.6, 0]),
    -5.8,
    16.3,
    4.4,
    0.9,
    'FLUE No.1',
    0.44,
  );
  risers(
    a,
    -12.4,
    [
      [0, 24.6, 0.8, 'rust'],
      [1.2, 24.6, 0.4, 'iron'],
    ],
    { x0: -1.4, x1: 1.8, y: 19, dia: 0.5 },
  );
  gableFront(a, -22, 15, 1.1, 22.8, 29.8, ['gridBroken', 'bricked', 'grid'], 1);
  counterforts(a, -39.6, 18, 3, [18.6, 16, 20, 16]);
  shaft(a, -53.6, 5, 3.6, 31, 'corrugatedDark', 1.22, 'shedE');
}
function westWall(k: LevelKit) {
  // Local x is minus world z.
  const a = wallFrame(k, 'slag/wall-west', ZONE, -58.5, 0, 1);
  const n = arcade(
    a,
    97.4,
    18,
    ['sash', 'bricked', 'sashBroken'],
    [5.6, 8.6, 6.6],
    1.2,
  );
  board(n, 0, 16.6, 6, 0.9, 'WASH HOUSE', 0.44);
  // Coke store: bins hung from the wall over a hard standing.
  const b = block(
    a,
    'coke-bins',
    [54.4, 70.6],
    [6.6, 14.6],
    [0, 5.2],
    'concrete',
    0.94,
  );
  for (const x of [54.9, 60.2, 64.8, 70.1]) {
    a.box('bin-leg', x, 0, 4.5, 1, 6.6, 1, 'concreteDark');
    b.front.trim(x - 62.5, 6.6, 0.5, 8, 0.26, 'concreteDark', { tier: 0 });
  }
  for (const x of [57.5, 62.5, 67.5])
    hopper(a, x, 3.6, 2.6, 4, 3, 4, 'plate', 0.74);
  b.front.trim(0, 14, 16.6, 0.6, 0.4, 'concreteDark', { tier: 0 });
  b.front.text(-4.95, 10.6, 4.6, 1.7, 'COKE');
  age(b.front, [
    ['streakA', 5, 7, 3.6, 6.6],
    ['spall', -6.4, 7.2, 2.2, 2.6],
    ['crack', 1.6, 7, 2, 6],
  ]);
  a.box('coke-loft', 62, 14.6, 1.8, 11, 5, 3.6, 'corrugated', { tone: 0.84 });
  a.mass('coke-roof', 'shedN', 62, 19.6, 1.9, 11.8, 2.6, 4.2, 'iron');
  const loft = a.at(62, 0, 0).face('front', 3.6);
  strip(loft, 0, 16.2, ['sash', 'sashBroken', 'sashBoarded', 'sash'], 1.4, 1.9);
  loft.trim(0, 17.1 - 2.5, 11.1, 0.3, 0.2, 'iron', { tier: 0 });
  board(
    gableFront(a, 45.4, 13, 2, 21.8, 28.8, ['gridBroken', 'grid'], 0.95),
    0,
    19,
    6.4,
    1.2,
    'STOKERS',
  );
  counterforts(a, 32.4, 11, 2, [18, 15.4, 18]);
  catwalk(a.at(32.4, 0, 0).face('front', 0.5), [-4.6, 4.6], 11.6, 1.6);
  ladder(a.at(27.5, 0, 0).face('front', 1.52), 0, 5, 17);
  breast(a, 23.6, 3.4, 29.6, 3);
  risers(a, 19.4, [
    [-1.2, 24.6, 0.5, 'iron'],
    [0, 24.6, 0.7, 'plate'],
    [1.2, 17, 0.35, 'rust'],
  ]);
  arcade(a, 9.8, 15, ['bricked', 'sash', 'sashBroken'], [6.8, 0, 5.8]);
}
export function frontages(k: LevelKit): void {
  northWall(k);
  gateNorth(k);
  eastWall(k);
  gateEast(k);
  southWall(k);
  westWall(k);
}
