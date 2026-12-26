import type { LevelKit } from '../../level-kit';
import { oculus } from './pumps-kit';
import type { Facade } from '../builder';
import { building } from '../registry';
import {
  closets,
  crowSteps,
  door,
  dormer,
  downpipe,
  gable,
  grime,
  oriel,
  pane,
  PLINTH,
  row,
  stack,
  wall,
  washing,
} from './tenements-kit';
export function buildHouses(k: LevelKit) {
  cornerBlock(k);
  washHouse(k);
  missionHall(k);
  backToBacks(k);
}
/** Boarded shopfront: stall riser, dark glass or shutter, fascia and cornice. */
export function shopfront(
  f: Facade,
  u: number,
  w: number,
  name: string,
  tile: 'grid' | 'gridBroken' | 'shutter' | 'sashBoarded',
) {
  const lights = w > 4.6 ? 2 : 1,
    glass = (w - 1.7) / lights;
  f.trim(u, 0, w, 0.75, 0.2, 'timber', { tier: 0 });
  for (let i = 0; i < lights; i++)
    f.window(
      u - w / 2 + 0.2 + glass * (i + 0.5),
      0.75,
      glass - 0.15,
      2.3,
      i ? 'sashBoarded' : tile,
    );
  f.trim(u + w / 2 - 0.8, 0.75, 1.05, 1.85, 0.2, 'timber');
  f.window(u + w / 2 - 0.8, 0.1, 1.05, 2.5, 'plankDoor', { out: 0.22 });
  for (const s of [-1, 1])
    f.trim(u + s * (w / 2 - 0.12), 0, 0.26, 3.2, 0.26, 'timber');
  f.trim(u, 3.1, w + 0.2, 0.75, 0.32, 'timber', { tier: 0 });
  f.trim(u, 3.85, w + 0.5, 0.16, 0.55, 'slate', { tier: 0 });
  f.text(u, 3.16, w - 0.5, 0.62, name, { plate: true, out: 0.35 });
}
/** CORNER BLOCK: shops below, flats above, hipped mansard and a corner turret
 * over a cut-away doorway. It closes the south court and flanks gate 01. */
function cornerBlock(k: LevelKit) {
  const b = building(k, 'tenements', {
      id: 'bracken-corner',
      name: 'CORNER BLOCK / TURRET MANSARD',
      x: -70.25,
      z: -6.75,
      w: 17.5,
      d: 18.5,
      h: 24,
      roof: 'stepped',
      damage: 0.35,
    }),
    W = 8.75,
    D = 9.25,
    south = wall(b, 0, D),
    west = wall(b, 3, W),
    north = wall(b, 2, D);
  // The ground floor leaves the corner open under the turret.
  b.box('shops', 1.575, 0, 0, 14.35, 4.4, 18.5, 'brickSoot');
  b.box('shops', -7.175, 0, -1.575, 3.15, 4.4, 15.35, 'brickSoot');
  b.box('column', -8.2, 0, 8.7, 0.42, 4.4, 0.42, 'iron');
  b.box('flats', 0, 4.4, 0, 17.5, 13.6, 18.5, 'brick');
  b.trim('box', 0, 4.25, 0, 17.8, 0.4, 18.8, 'trim', { tier: 0 });
  b.trim('box', 0, 17.3, 0, 17.9, 0.3, 18.9, 'trim', { tier: 0 });
  b.trim('box', 0, 17.7, 0, 18.5, 0.55, 19.5, 'brickSoot', { tier: 0 });
  b.mass('mansard', 'taper', 0, 18.2, 0, 17.9, 4.4, 18.9, 'slate');
  b.trim('box', 0, 22.56, 0, 11, 0.24, 11.6, 'trim', { tier: 0 });
  // Turret: corbelled out over the door, banded, with a tall slate cone.
  const tx = -8.45,
    tz = 8.95;
  b.trim('frustum:0.35', tx, 3.2, tz, 4.5, 1.3, 4.5, 'trim', {
    tier: 0,
    rx: Math.PI,
  });
  b.mass('turret', 'cylinder', tx, 4.5, tz, 4.6, 16.2, 4.6, 'brick');
  for (const y of [4.5, 11.3, 17.6, 20.5])
    b.trim(
      'cylinder',
      tx,
      y,
      tz,
      4.95,
      0.32,
      4.95,
      y > 20 ? 'brickSoot' : 'trim',
      { tier: 0 },
    );
  b.trim('cone', tx, 20.8, tz, 5.2, 5.6, 5.2, 'slate', { tier: 0 });
  b.trim('cylinder', tx, 25.8, tz, 0.12, 2, 0.12, 'iron', { tier: 0 });
  for (const [n, y] of [5.7, 9, 12.5, 15.4, 18.3].entries())
    for (const [i, face] of [-15, -45, -75].entries()) {
      const r = (face * Math.PI) / 180,
        out = 2.24;
      b.quad(
        tx + Math.sin(r) * out,
        y + 0.85,
        tz + Math.cos(r) * out,
        0.86,
        n === 4 ? 1.4 : 1.75,
        r,
        'window',
        { tier: 0 },
        { tile: (n + i) % 4 === 3 ? 'sashBoarded' : 'sash' },
      );
    }
  pane(
    b.at(-5.6, 0, 7.6, 3).face('front', 0.02),
    0,
    0.1,
    1.7,
    2.6,
    'steelDoor',
  );
  b.stain(-7.4, 0, 8, 4, 4, 'damp');
  // South front: two shops with the stair door between them.
  shopfront(south, -2.3, 6.2, 'PROVISIONS', 'grid');
  door(south, 1.75, { tile: 'plankDoor' });
  // Kept short of the gate portal, which stands across the end of the front.
  shopfront(south, 4.7, 4.2, 'PAWNBROKER', 'shutter');
  oriel(south, 5.6, 5.9, 2.5, 10.4, 0.95, 'brickSoot', [
    'pair',
    'pairBoarded',
    'pair',
  ]);
  for (const [i, y] of [5.7, 9.1, 12.5].entries()) {
    row(south, -1.6, 9, y, ['pp.p', 'pPxp', 'ppxp'][i]!, {
      w: 1.2,
      h: 1.8,
      full: i < 1,
    });
    row(south, 8, 1.3, y, i === 1 ? 'x' : 'p', { w: 0.8, h: 1.5, sill: false });
  }
  row(south, -1.6, 9, 15.4, 'pvpp', { w: 1.1, h: 1.45, sill: false });
  // Three balls of the pawnbroker, on an iron bracket.
  b.bar([3.6, 5.1, D], [3.6, 5.1, D + 1.3], 0.09, 'iron');
  b.bar([3.6, 5.9, D], [3.6, 5.1, D + 1.2], 0.05, 'iron');
  for (const [x, y] of [
    [3.6, 4.35],
    [3.35, 4.72],
    [3.85, 4.72],
  ] as const)
    b.trim('ball', x, y, D + 1.15, 0.4, 0.4, 0.4, 'rust');
  // West front, seen straight on from the courts.
  shopfront(west, 1.6, 6.4, 'COAL ORDERS', 'gridBroken');
  pane(west, -4.2, 1.2, 1.4, 1.9, 'pairBoarded');
  pane(west, -7.4, 1.2, 1.4, 1.9, 'pair');
  for (const [i, y] of [5.7, 9.1, 12.5].entries())
    row(west, -1.4, 14.4, y, ['pp.p.p', 'pP.x.p', 'px.pvp'][i]!, {
      w: 1.2,
      h: 1.8,
      full: i < 1,
    });
  row(west, -1.4, 14.4, 15.4, 'pppPp.', { w: 1.05, h: 1.45, sill: false });
  for (const u of [-9, -1.4, 3.6])
    west.trim(u, 4.6, 0.6, 12.8, 0.24, 'brickSoot', { tier: 0 });
  west.text(-5.2, 11.2, 5.4, 0.8, 'BRACKEN COURTS');
  // Back: closets, a soot-black breast and an escape gallery.
  closets(north, 4.8, 2.6, 1.6, 14.4, 'brickSoot');
  north.mass('breast', 'box', -5.6, 0, 2.6, 18.4, 0.8, 'brickSoot');
  for (const [i, y] of [1.6, 5.7, 9.1, 12.5].entries())
    row(north, -0.4, 6, y, ['px', 'pp', 'Pp', 'pp'][i]!, {
      w: 1.1,
      h: 1.6,
      sill: false,
    });
  for (const [f, us] of [
    [b.face('front', D - 2.3), [-2.4, 1.6, 5.6]],
    [b.at(0, 0, 0, 3).face('front', W - 2.2), [-5.4, -1, 3.2]],
  ] as const)
    for (const [i, u] of us.entries())
      dormer(f, u, 18.9, 1.7, 1.9, 2.1, i === 1 ? 'pairBoarded' : 'pair');
  // The house behind was taller: its scarred flank still masks the gate wall.
  b.trim('box', W + 0.1, 17.8, 0, 0.7, 8.4, 18.6, 'brickSoot', { tier: 0 });
  for (const [z, w, h] of [
    [-5.2, 6.4, 2.6],
    [4.6, 4, 1.4],
  ] as const) {
    b.trim('box', W + 0.1, 26.2, z, 0.7, h, w, 'brickSoot', { tier: 0 });
    b.trim('box', W + 0.1, 26.2 + h, z, 0.95, 0.2, w + 0.3, 'trim');
  }
  stack(b, 5.4, 21.6, -4, 1.1, 4.6, 3, 5, 'brickSoot', 0);
  stack(b, -3.6, 21.6, -5, 2.8, 4.2, 1.1, 5, 'brickSoot', 0);
  stack(b, 6.4, 20, 5, 1.1, 5.4, 2.6, 4, 'brickSoot', 0);
  for (const [f, u, w, skip] of [
    [south, 2.6, 12, [2]],
    [west, -4, 10, []],
    [north, 0, 16, [0, 3]],
  ] as [Facade, number, number, number[]][])
    grime(f, u, w, Math.round(u) + 6, 0.05, skip);
  downpipe(south, 2.95, 4.6, 17);
  downpipe(west, 2.2, 0, 17);
}
/** WASH HOUSE: a single tall room under a louvred lantern, its boiler flue
 * the slimmest thing in the courts. */
function washHouse(k: LevelKit) {
  const b = building(k, 'tenements', {
      id: 'bracken-wash-house',
      name: 'WASH HOUSE / LOUVRED LANTERN',
      x: -116,
      z: -44,
      w: 22,
      d: 12,
      h: 13,
      roof: 'pitched',
      damage: 0.5,
    }),
    south = wall(b, 0, 6),
    north = wall(b, 2, 6);
  b.box('dado', 0, 0, 0, 22.3, 2.3, 12.3, 'brickPale');
  b.box('hall', 0, 2.3, 0, 22, 4.3, 12, 'brick');
  b.trim('box', 0, 2.2, 0, 22.4, 0.22, 12.4, 'trim', { tier: 0 });
  b.trim('box', 0, 6.2, 0, 22.5, 0.45, 12.6, 'trim', { tier: 0 });
  b.mass('roof', 'prismX', 0, 6.6, 0, 21.4, 4.6, 12.9, 'slate');
  // End gables stand a brick above the slates, with kneelers.
  for (const s of [-1, 1]) {
    b.mass('end-gable', 'prismX', s * 10.9, 6.6, 0, 0.6, 5, 12.9, 'brickSoot');
    const f = wall(b, s > 0 ? 1 : 3, 11);
    pane(f, 0, 2.9, 1.9, 2.4, 'sash', { arch: true, frame: 'brickPale' });
    row(f, 0, 9.6, 3.2, 'p.p', { w: 1.2, h: 1.6, foot: 2.42 });
    f.window(0, 7.7, 1.5, 1.5, 'louvre', { out: 0.32 });
    grime(f, 0, 11, s + 3, 0.18);
  }
  // Lantern: louvres both sides, its own little roof, vent cowls.
  b.box('lantern', 0, 9.6, 0, 15, 2.7, 2.6, 'timber');
  b.mass('lantern-roof', 'prismX', 0, 12.3, 0, 15.8, 1.2, 3.8, 'slate');
  for (const f of [wall(b, 0, 1.3), wall(b, 2, 1.3)]) {
    for (let i = 0; i < 6; i++)
      if (!(i === 4 && f.arch.turn === 0))
        f.window((i - 2.5) * 2.42, 10.75, 2.05, 1.35, 'louvre');
      else f.window((i - 2.5) * 2.42, 10.75, 2.05, 1.35, 'void');
    f.trim(0, 12.1, 15.2, 0.2, 0.14, 'trim', { tier: 0 });
  }
  for (const x of [-4.4, 4.4]) {
    b.trim('cylinder', x, 13.1, 0, 0.6, 1.2, 0.6, 'rust', { tier: 0 });
    b.trim('cone', x, 14.3, 0, 1, 0.5, 1, 'rust', { tier: 0 });
  }
  // Front: two doors, men and women apart, high lights for privacy between.
  for (const [u, name] of [
    [-8.9, 'MEN'],
    [8.9, 'WOMEN'],
  ] as const) {
    south.mass('porch', 'box', u, 0, 3.4, 4.6, 0.9, 'brickSoot');
    south.mass('porch-roof', 'prismZ', u, 4.6, 3.9, 1.5, 1.3, 'slate');
    const f = b.face('front', 6.9);
    f.window(u, 0.05, 1.5, 2.5, u < 0 ? 'void' : 'plankDoor');
    f.shape('archFill', u, 2.55, 1.5, 0.75, 0.03, 'iron');
    f.shape('archRing', u, 2.62, 2.2, 1.1, 0.14, 'trim');
    f.text(u, 3.85, 2.6, 0.55, name);
  }
  for (const u of [-6.3, -3.4, 3.4, 6.3])
    south.trim(u, 0.4, 0.7, 5.9, 0.3, 'brickSoot', { tier: 0 });
  for (const [i, u] of [-4.85, 4.85].entries())
    row(south, u, 2.6, 3.3, i ? 'pP' : 'pp', {
      w: 0.95,
      h: 2,
      full: true,
      head: 'arch',
      frame: 'brickPale',
    });
  // Centre gablet with the name cut under a round vent.
  south.mass('gablet', 'box', 0, 0, 5.8, 7.4, 0.5, 'brick');
  south.mass('gablet-top', 'prismZ', 0, 7.4, 6, 2.6, 0.7, 'brick');
  const mid = b.face('front', 6.5);
  mid.trim(0, 7.2, 6.2, 0.26, 0.2, 'trim', { tier: 0 });
  mid.text(0, 5.35, 5.4, 0.8, 'WASH HOUSE');
  row(mid, 0, 5, 2.9, 'BpS', {
    w: 1.1,
    h: 2.1,
    full: true,
    frame: 'brickPale',
  });
  oculus(b.face('front', mid.plane + 0.2), 0, 8.4, 1.1, 'void', { tier: 1 });
  mid.decal(0, 0.3, 5, 2.4, 'streakB');
  // Boiler house behind, and the flue.
  b.box('boiler-house', 6.6, 0, -7.9, 8, 3.8, 3.8, 'brickSoot');
  b.mass(
    'boiler-roof',
    'shedS',
    6.6,
    3.8,
    -7.9,
    8.5,
    1.5,
    4.3,
    'corrugatedDark',
  );
  const flue = b.at(0.2, 0, -7.6);
  flue.box('flue-base', 0, 0, 0, 2.8, 5.2, 2.8, 'brickSoot');
  flue.trim('box', 0, 5.1, 0, 3.1, 0.35, 3.1, 'trim', { tier: 0 });
  flue.box('flue', 0, 5.2, 0, 1.9, 12, 1.9, 'brick');
  flue.box('flue', 0, 17.2, 0, 1.55, 11.2, 1.55, 'brick');
  flue.trim('box', 0, 27.2, 0, 2, 0.4, 2, 'brickPale', { tier: 0 });
  flue.trim('box', 0, 28.3, 0, 2.2, 0.35, 2.2, 'trim', { tier: 0 });
  for (const y of [8, 11, 14, 17, 20.5, 24])
    flue.trim(
      'box',
      0,
      y,
      0,
      y > 17 ? 1.68 : 2.04,
      0.16,
      y > 17 ? 1.68 : 2.04,
      'rust',
    );
  flue.face('back', 0.78).decal(0, 21, 1.4, 7, 'soot');
  wall(b, 2, 9.8).window(-7.6, 1.1, 1, 1.4, 'louvre');
  row(north, 6, 9, 3.2, 'pxp', { w: 1.3, h: 1.9, foot: 2.42 });
  b.model('boiler', 'vertical-boiler', -5.2, 0, -8.1);
  b.pipe(
    [
      [-5.2, 4.2, -7.9],
      [-5.2, 5.4, -7.9],
      [-1.2, 5.4, -7.2],
    ],
    0.3,
    'rust',
  );
  // Drying ground: tall poles, lines well above head height.
  const xs = [-8, -1, 6];
  for (const z of [13, 19.5])
    for (const x of xs) {
      b.box('pole', x, 0, z, 0.18, 5.3, 0.18, 'iron');
      b.box('pole-arm', x, 5, z, 0.12, 0.12, 2, 'iron');
      b.box('pole-foot', x, 0, z, 0.5, 0.2, 0.5, 'concrete');
    }
  for (const [z, i, sheets] of [
    [12.1, 0, 's.ls'],
    [13.9, 1, 'll.'],
    [18.6, 1, 's.s'],
    [20.4, 0, '.ls'],
  ] as const)
    washing(b, [xs[i]!, 5.1, z], [xs[i + 1]!, 5.1, z], sheets);
  for (const x of [-9, -3, 3, 9]) b.stain(x, 0, 7.6, 1, 0.6, 'grille');
  b.trim('box', 0, 0, 7.4, 21, 0.05, 0.4, 'concreteDark');
  b.stain(-4, 0, 10, 9, 5, 'damp');
  b.stain(6.6, 0, -11, 6, 4, 'oilB');
  grime(south, 0, 12, 2, 0.53);
}
/** MISSION HALL: a small steep chapel, buttressed, with an empty bellcote. */
function missionHall(k: LevelKit) {
  const b = building(k, 'tenements', {
      id: 'bracken-mission',
      name: 'MISSION HALL / EMPTY BELLCOTE',
      x: -80,
      z: -45,
      w: 11,
      d: 21,
      h: 21.5,
      roof: 'pitched',
      damage: 0.6,
    }),
    W = 5,
    D = 10,
    front = wall(b, 0, D);
  b.box('plinth', 0, 0, 0, W * 2 + 0.6, 1, D * 2 + 0.6, 'concreteDark');
  b.box('nave', 0, 1, 0, W * 2, 7.6, D * 2, 'brickSoot');
  gable(b, 0, 8.6, 0, W * 2 + 0.3, 7.4, D * 2, 'brickSoot', 'slate', {
    over: 0.55,
    lap: -0.4,
  });
  // Coped west gable: two raking stones and a shoulder either side.
  const rake = Math.atan2(7.4, W + 0.15);
  for (const s of [-1, 1]) {
    b.trim('box', s * 2.75, 12.05, D - 0.05, 9.4, 0.42, 0.75, 'trim', {
      tier: 0,
      rz: -s * rake,
    });
    b.box('shoulder', s * 5.1, 7.8, D - 0.3, 0.9, 1.5, 1.2, 'trim');
    const side = wall(b, s > 0 ? 1 : 3, W);
    for (const [i, u] of [-9.4, -4.7, 0, 4.7, 9.4].entries()) {
      side.mass('buttress', 'box', u, 0, 0.8, 3.6, 1.3, 'brick');
      side.mass('buttress', 'box', u, 3.6, 0.8, 2.6, 0.75, 'brick');
      side.shape('shedN', u, 6.2, 0.8, 1.2, 0.75, 'trim', { tier: 0 });
      side.trim(u, 3.55, 0.95, 0.2, 1.4, 'trim');
      if (i < 4)
        lancet(
          side,
          u + 2.35,
          2.7,
          1.1,
          3.3,
          (i * 2 + (s > 0 ? 1 : 0)) % 5 === 2
            ? 'sashBoarded'
            : i === 3
              ? 'sashBroken'
              : 'sash',
        );
    }
    side.trim(0, 8.2, D * 2, 0.4, 0.3, 'trim', { tier: 0 });
    grime(side, 0, 19, s + 2, 0.34);
  }
  // Front: porch, stepped triple lancet, roundel.
  front.mass('porch', 'box', 0, 0, 4.2, 3.3, 2.6, 'brick');
  const porch = b.face('front', D + 2.6);
  gable(b, 0, 3.3, D + 1.3, 4.4, 2.6, 2.6, 'brick', 'slate', {
    over: 0.3,
    lap: 0.2,
  });
  porch.window(0, 0.05, 1.8, 2.3, 'plankDoor');
  porch.shape('archFill', 0, 2.35, 1.8, 1.3, 0.03, 'timber');
  porch.shape('archRing', 0, 2.62, 2.5, 1.7, 0.16, 'trim');
  for (const s of [-1, 1]) porch.trim(s * 1.72, 0, 0.6, 3.4, 0.35, 'trim');
  lancet(front, 0, 6.6, 1.2, 4.2, 'sash');
  lancet(front, -1.75, 6.6, 1, 2.9, 'sashBroken');
  lancet(front, 1.75, 6.6, 1, 2.9, 'sash');
  for (const s of [-1, 1])
    lancet(front, s * 3.6, 2.6, 0.9, 2.7, s > 0 ? 'bricked' : 'sash');
  front.text(0, 12.05, 4.8, 0.45, 'BRACKEN MISSION');
  front.decal(0, 5, 5, 6, 'streakA');
  // Bellcote on the gable: two piers, an arch and nothing hanging in it.
  const c = b.at(0, 0, D - 0.55);
  c.box('cote-base', 0, 14.6, 0, 3, 2, 1.3, 'brick');
  for (const s of [-1, 1])
    c.box('cote-pier', s * 1.02, 16.6, 0, 0.62, 2.7, 1.1, 'trim');
  c.box('cote-head', 0, 19.1, 0, 2.66, 0.55, 1.1, 'trim');
  c.mass('cote-gable', 'prismZ', 0, 19.65, 0, 3.1, 1.6, 1.4, 'slate');
  c.trim('box', 0, 21.1, 0, 0.14, 1.3, 0.14, 'iron', { tier: 0 });
  c.trim('box', 0, 21.75, 0, 0.7, 0.14, 0.14, 'iron', { tier: 0 });
  c.trim('cylinderX', 0, 18.7, 0, 1.5, 0.16, 0.16, 'rust', { tier: 0 });
  for (const f of [c.face('front', 0.55), c.face('back', 0.55)])
    f.shape('archRing', 0, 18.3, 1.76, 0.88, 0.1, 'trim', { tier: 0 });
  // Vestry behind, lean-to on the sheltered side, stove flue.
  b.box('vestry', -1.4, 0, -D - 1.9, 6, 3.9, 3.8, 'brick');
  b.mass('vestry-roof', 'prismZ', -1.4, 3.9, -D - 1.9, 6.5, 2.6, 4.2, 'slate');
  const back = b.at(-1.4, 0, -D - 1.9, 2).face('front', 1.9);
  pane(back, 1.2, 1.4, 1.1, 1.5, 'pairBoarded');
  door(back, -1.3, {});
  stack(b, 3.6, 0, -D - 0.55, 1.2, 14.6, 1.1, 2, 'brick', 0);
  // A hole in the slates on the west slope, battens showing.
  const nx = Math.sin(rake),
    ny = Math.cos(rake);
  for (const [t, z, w, d] of [
    [0.45, -3.4, 2.6, 3.2],
    [0.62, -1.4, 1.5, 1.8],
  ] as const) {
    const x = -(W + 0.15) * (1 - t) - nx * 0.17,
      y = 8.6 + 7.4 * t + ny * 0.17;
    b.trim('box', x, y - 0.03, z, w, 0.06, d, 'iron', {
      tier: 0,
      rz: rake,
      tone: 0.4,
    });
    for (let i = 0; i < 4; i++)
      b.trim(
        'box',
        x - nx * 0.05,
        y,
        z - d / 2 + (i + 0.5) * (d / 4),
        w,
        0.1,
        0.12,
        'timber',
        { rz: rake },
      );
  }
  b.stain(0, 0, D + 4.6, 6, 4, 'damp');
}
/** Tall narrow light with a drawn-up head. */
function lancet(
  f: Facade,
  u: number,
  y: number,
  w: number,
  h: number,
  tile: 'sash' | 'sashBroken' | 'sashBoarded' | 'bricked',
) {
  f.window(u, y, w, h, tile);
  f.shape('archFill', u, y + h, w, w * 0.95, 0.03, 'iron');
  f.shape('archRing', u, y + h - 0.02, w * 1.36, w * 1.28, 0.2, 'trim');
  for (const s of [-1, 1])
    f.trim(u + s * w * 0.59, y, w * 0.18, h, 0.2, 'trim', { tier: 2 });
  f.trim(u, y - 0.28, w * 1.6, 0.28, 0.3, 'trim');
}
/** BACK-TO-BACK ROW: ten narrow houses against the south wall. Every eaves,
 * roof turn and frontage line differs from its neighbour's. */
function backToBacks(k: LevelKit) {
  const b = building(k, 'tenements', {
    id: 'bracken-back-to-backs',
    name: 'BACK-TO-BACK ROW / STEPPED GABLES',
    x: -130,
    z: 82.4,
    turn: 2,
    w: 50,
    d: 7.2,
    h: 16.6,
    roof: 'stepped',
    damage: 0.55,
  });
  // width, eaves, front line, roof (gable height; negative = eaves front),
  // ground and upper patterns, finish
  type House = [
    number,
    number,
    number,
    number,
    string,
    string[],
    'brick' | 'brickSoot' | 'brickPale',
  ];
  const houses: House[] = [
    [5.4, 12.4, 3.9, 3.9, 'P', ['pp', 'px', 'pp'], 'brickSoot'],
    [4.8, 8.4, 3.2, -3, 'p', ['pp'], 'brick'],
    [4.6, 9.2, 3.6, 3.6, 'p', ['Pp', 'p'], 'brick'],
    [5.2, 11.2, 3.3, -3.4, 'x', ['pp', 'pp'], 'brickPale'],
    [5.2, 11.2, 3.3, -3.4, 'p', ['pP', 'pp'], 'brickPale'],
    [4.6, 8.8, 4.1, 4, 'P', ['pp', 'x'], 'brickSoot'],
    [5, 7.4, 3, -2.8, 'v', ['pv'], 'brick'],
    [4.8, 10.2, 3.5, 4.4, 'p', ['pp', 'p'], 'brick'],
    [5.4, 8.6, 3.2, -3.2, 'p', ['Pp'], 'brickSoot'],
    [5, 10.6, 3.8, 4, 'P', ['px', 'pp'], 'brick'],
  ];
  let x = -25;
  for (const [
    i,
    [w, eaves, line, roof, ground, upper, finish],
  ] of houses.entries()) {
    const cx = x + w / 2,
      back = -3.6,
      d = line - back,
      cz = (line + back) / 2,
      f = b.at(cx, 0, 0).face('front', line),
      hand = i % 2 ? 1 : -1;
    b.box('house', cx, 0, cz, w, eaves, d, finish);
    f.trim(0, 0, w, 0.7, PLINTH, 'concreteDark');
    door(f, hand * (w / 2 - 1.05), {
      hood: i % 3 === 0 ? 'gable' : i % 3 === 1 ? 'slab' : undefined,
      tone: 0.8 + (i % 3) * 0.12,
    });
    row(f, -hand * (w / 2 - 1.75), 1.6, 1.15, ground, {
      w: 1.4,
      h: 1.55,
      full: true,
    });
    for (const [n, pattern] of upper.entries())
      row(f, 0, w - 0.5, 4.5 + n * 3.1, pattern, {
        w: 1.1,
        h: 1.5,
        full: n === 0 && i % 2 === 0,
        sill: n > 0 || i % 2 > 0,
      });
    if (roof > 0) {
      gable(b, cx, eaves, cz, w, roof, d, finish, 'slate', {
        over: 0.05,
        lap: 0.3,
      });
      f.window(0, eaves + 0.5, 0.75, 1.05, i === 5 ? 'void' : 'pair');
      f.trim(0, eaves + 0.32, 1.1, 0.18, 0.14, 'trim');
    } else {
      b.mass(
        'roof',
        'prismX',
        cx,
        eaves,
        cz,
        w,
        -roof,
        d + 0.7,
        i === 6 ? 'rust' : 'slate',
      );
      f.trim(0, eaves - 0.35, w, 0.35, 0.26, 'trim', { tier: 0 });
      f.trim(0, eaves + 0.02, w, 0.12, 0.42, 'iron');
      if (i === 3 || i === 4)
        dormer(
          b.at(cx, 0, 0).face('front', line - 1.7),
          0,
          eaves + 0.5,
          1.6,
          1.4,
          1.5,
        );
    }
    // Shared stack on the party wall, as high as the taller neighbour needs.
    const next = houses[i + 1];
    if (next) {
      const top =
        Math.max(eaves + Math.abs(roof), next[1] + Math.abs(next[3])) + 0.6;
      stack(
        b,
        x + w,
        0.2,
        cz - 0.6 - (i % 2) * 0.5,
        0.95,
        top,
        2 + (i % 3) * 0.5,
        3 + (i % 3),
        'brickSoot',
        1,
      );
    }
    if (i % 2) downpipe(f, w / 2 - 0.15, 0, eaves - 0.2, -0.45);
    f.decal(0, eaves - 2.6, w - 0.6, 2.4, i % 2 ? 'streakA' : 'soot');
    if (i % 3 === 1) f.decal(hand * 0.4, 0.8, 1.4, 1.5, 'bills', { out: 0.06 });
    x += w;
  }
  // The tall end house keeps a crow-stepped flank to the open yard.
  const end = b.at(-25, 0, 0.1, 3).face('front', 0.02);
  crowSteps(
    b.at(-24.75, 0, 0.1, 1),
    0,
    12.4,
    0,
    7.4,
    4.4,
    0.55,
    5,
    'brickSoot',
  );
  for (const [i, y] of [1.4, 4.6, 7.8].entries())
    row(end, 0.4, 5, y, ['x.', 'p.', '.P'][i]!, { w: 1.1, h: 1.5 });
  // Raised flags along the frontage, a gutter and yard drains.
  b.trim('box', 0, 0, 5.3, 50, 0.07, 2.6, 'concrete');
  b.trim('box', 0, 0, 6.75, 50, 0.13, 0.28, 'concreteDark');
  for (let i = 0; i < 6; i++)
    b.stain(-21 + i * 8.4, 0, 7.4, 0.8, 0.5, 'grille');
  for (const [i, u] of [-17, -4, 9, 20].entries())
    b.stain(u, 0.06, 5, 4.6, 2.2, i % 2 ? 'crack' : 'damp');
  b.model('bins', 'wheelie-bin', -14.2, 0, 4.9);
  b.model('coal', 'crate', 8.9, 0, 4.7);
}
