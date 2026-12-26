import type { LevelKit } from '../../level-kit';
import { oculus } from './pumps-kit';
import type { Arch } from '../builder';
import { wallFrame } from '../registry';
import { block } from './tenements-block';
import { shopfront } from './tenements-buildings';
import {
  closets,
  door,
  downpipe,
  gable,
  gallery,
  oriel,
  row,
  stack,
  washing,
} from './tenements-kit';
import {
  eastNorth,
  eastSouth,
  missingHouse,
  north,
} from './tenements-walls-north';
/** The streets that hide the boundary walls. Along every wall the depth, eaves
 * and roof change from house to house; bespoke pieces follow each block. */
export function buildStreets(k: LevelKit) {
  south(k);
  west(k);
  north(k);
  eastNorth(k);
  eastSouth(k);
}
/** South wall, facing the main route: u runs east to west, x = -135 - u. */
function south(k: LevelKit) {
  const a = wallFrame(k, 'south-street', 'tenements', -135, 86, 2);
  block(a, {
    u: -69.2,
    courses: 'both',
    w: 8.6,
    d: 5,
    h: 24.4,
    finish: 'brickSoot',
    roof: 'hip',
    rise: 4.6,
    // The end house of the gate street stands in front of the east bay.
    rows: ['.p', '.p', '.P', '.x', '.p', '.v', '.p'],
    skip: [0],
    stacks: [[2.6, 6.2, 3]],
  });
  courtArch(a);
  {
    const f = block(a, {
      u: -48.3,
      courses: 'heads',
      w: 9,
      d: 1.6,
      h: 27.2,
      finish: 'render',
      tone: 0.72,
      frame: 'concreteDark',
      roof: 'parapet',
      rise: 2.6,
      rows: ['..p', 'p.p', 'x.p', 'p.P', 'p.p', 'P.x', 'p.p'],
      stacks: [[3, 4.4, 3]],
    });
    oriel(f, 0, 5.4, 2.4, 13.6, 1, 'brickSoot', [
      'pair',
      'pair',
      'pairBoarded',
      'pair',
    ]);
    door(f, -2.6, { hood: 'gable' });
  }
  {
    // Gallery house: iron decks strung with washing over the row's gable end.
    const f = block(a, {
      u: -37.4,
      w: 12.6,
      d: 1.4,
      h: 25.2,
      finish: 'brickPale',
      roof: 'mansard',
      rise: 3.6,
      rows: ['dp.d', 'pdpd', 'dpxd', 'pdPd', 'dpdp', 'pdpv', 'pxpp'],
      stacks: [[-4.4, 7, 5]],
    });
    for (const y of [4.7, 8.2, 11.6, 15.1, 18.5])
      gallery(f, 0, 12, y, 1.5, { bay: 4 });
    for (const x of [-5.8, 0, 5.8])
      f.arch.trim('box', x, 4.5, f.plane + 1.42, 0.15, 17.4, 0.15, 'iron');
    washing(
      f.arch,
      [-5.6, 13.2, f.plane + 1.6],
      [0, 13.2, f.plane + 1.6],
      's.ls',
    );
    washing(f.arch, [0, 9.8, f.plane + 1.6], [5.6, 9.8, f.plane + 1.6], '.ls');
  }
  aboveTheRow(a);
  {
    const f = block(a, {
      u: 26.6,
      courses: 'both',
      w: 10.4,
      d: 4,
      h: 20.6,
      finish: 'brick',
      roof: 'mansard',
      rise: 4.2,
      rows: ['.', 'ppp', 'pPp', 'pxp', 'ppp', 'pvp'],
      skip: [1],
      piers: 'brickSoot',
      stacks: [
        [-3.4, 8, 5],
        [3.8, 7.2, 3],
      ],
    });
    shopfront(f, -1.4, 6.6, 'PROVISIONS', 'shutter');
    door(f, 3.7, { hood: 'slab' });
  }
  {
    const f = block(a, {
      u: 37,
      w: 10.4,
      d: 2.2,
      h: 25.8,
      finish: 'brickSoot',
      frame: 'brickPale',
      roof: 'twin',
      rise: 4.6,
      rows: ['p.d.p', 'p.p.p', '..Ppp', 'p.pp.', 'p.x.p', 'p..pp', 'pp.pp'],
      skip: [0],
      stacks: [[0, 5.6, 3]],
    });
    closets(f, -2, 2.2, 1.4, 19, 'brick');
    downpipe(f, 4.7, 0, 25);
  }
  {
    const f = block(a, {
      u: 48.2,
      courses: 'heads',
      w: 12,
      d: 3,
      h: 22.4,
      finish: 'brickPale',
      roof: 'crow',
      rise: 6,
      rows: ['pd.p', 'gg', 'pp.p', 'pPp.', 'pxp.', 'pp.p'],
      win: [1.2, 1.75],
    });
    f.text(0, 7.15, 7, 0.8, 'COAL ORDERS', { plate: true });
    oriel(f, 3.2, 11.4, 2.3, 7, 0.9, 'brickSoot', ['pairBoarded', 'pair']);
  }
  {
    // Corner pavilion: ends the view down the west lane.
    const f = block(a, {
      u: 62.6,
      courses: 'heads',
      w: 16.8,
      d: 7.6,
      h: 25.4,
      finish: 'brick',
      tone: 0.9,
      roof: 'hip',
      rise: 5.4,
      rows: ['...p', '.pPp', '.xpp', '.p.p', '.Ppp', '.ppv', 'pppp'],
      skip: [1, 4],
      piers: 'brickSoot',
      win: [1.25, 1.75],
      stacks: [
        [-5, 7.4, 5],
        [5, 6.6, 4],
      ],
    });
    f.mass('bay', 'box', -4.4, 0, 3.6, 18.4, 1.3, 'brickSoot');
    f.shape('pyramid', -4.4, 18.4, 3.9, 2.6, 1.8, 'slate', { tier: 0 });
    const g = f.arch.face('front', f.plane + 1.3);
    row(g, -4.4, 3.2, 1.3, 'pp', { full: true });
    for (const y of [5.2, 8.6, 12.1, 15.6])
      row(g, -4.4, 3.2, y, y > 12 ? 'Pp' : 'pp');
    door(f, 2.3, { hood: 'gable', w: 1.3 });
    f.text(2.4, 21.35, 7, 0.9, 'BRACKEN COURTS');
  }
}
/** Blind carriage arch facing down the first lane, once the way to the yards. */
function courtArch(a: Arch) {
  const f = block(a, {
      u: -59,
      courses: 'both',
      w: 11.6,
      d: 3,
      h: 24.6,
      finish: 'brick',
      roof: 'crow',
      rise: 6.8,
      rows: ['', '', '', 'p..p', 'pp.pp', 'p.x.p', 'ppppp'],
      skip: [0, 1, 2],
      piers: 'brickSoot',
      win: [1.05, 1.7],
    }),
    b = f.arch;
  f.mass('gate-pier', 'box', -4.1, 0, 1.3, 7.2, 0.9, 'trim');
  f.mass('gate-pier', 'box', 4.1, 0, 1.3, 7.2, 0.9, 'trim');
  f.window(0, 2.3, 6.8, 2.9, 'shutter', { out: 0.22 });
  f.trim(0, 0, 6.8, 2.3, 0.16, 'corrugatedDark', { tier: 0 });
  f.window(-1.9, 0.05, 1.1, 2.2, 'steelDoor', { out: 0.2 });
  f.decal(1.5, 0.05, 3.2, 2.1, 'damp', { out: 0.19 });
  f.shape('archFill', 0, 5.2, 6.8, 3.2, 0.06, 'iron', { tier: 0 });
  f.shape('archRing', 0, 5.2, 8.6, 4.2, 0.6, 'trim', { tier: 0 });
  for (let i = -2; i <= 2; i++)
    f.trim(i * 1.2, 5.2, 0.12, 3 - Math.abs(i) * 0.7, 0.14, 'rust');
  f.trim(0, 9.5, 11.2, 0.4, 0.5, 'trim', { tier: 0 });
  f.text(0, 10, 9.6, 1.3, 'BRACKEN COURTS', { out: 0.06 });
  f.trim(0, 11.5, 11.2, 0.25, 0.3, 'trim', { tier: 0 });
  for (const s of [-1, 1]) {
    b.bar([s * 4.1, 7.2, 3.6], [s * 4.1, 8, 4.4], 0.1, 'iron');
    b.trim('box', s * 4.1, 7.7, 4.4, 0.45, 0.7, 0.45, 'iron');
  }
  f.decal(0, 5, 7, 6, 'streakA', { out: 0.1 });
  b.stain(0, 0, 6, 8, 4, 'oilA');
}
/** Wall above the back-to-backs: their flues climb it between blind arches. */
function aboveTheRow(a: Arch) {
  const f = a.face('front', 0);
  f.trim(-5, 10, 50, 16, 0.3, 'brickSoot', { tier: 0 });
  for (const [i, u] of [-25.4, -15.6, -4.4, 5.2, 14.8].entries()) {
    a.box('breast', u, 6, 0.5, 2.8, 20 + (i % 3) * 0.9, 1.2, 'brick');
    stack(
      a,
      u,
      26 + (i % 3) * 0.9,
      0.4,
      2.5,
      3.6 + ((i * 2) % 3) * 0.7,
      1.1,
      3 + (i % 3),
      'brickSoot',
      0,
    );
    a.trim('box', u, 17.2, 0.6, 3.1, 0.35, 1.3, 'trim', { tier: 0 });
  }
  const g = a.face('front', 0.3);
  for (const [i, u] of [-20.5, -10, 0.4, 10].entries()) {
    g.shape('archRing', u, 21.2, 6, 2.7, 0.24, 'brickPale');
    row(g, u, 5.4, 19, i % 2 ? 'xpx' : 'pxP', { w: 1.1, h: 1.9 });
    if (i !== 2) row(g, u, 5.4, 14.8, i ? 'p.x' : '.pp', { w: 1.1, h: 1.6 });
    g.decal(u, 10, 6, 5, i % 2 ? 'streakA' : 'soot');
  }
  a.trim('box', -5, 25.9, 0.1, 50, 0.45, 0.9, 'trim', { tier: 0 });
  // Two lengths of party gable break the coping.
  for (const [u, w, h] of [
    [-20.5, 6.6, 3.4],
    [10, 6.2, 2.6],
  ] as const)
    gable(a, u, 26.3, -0.5, w, h, 1.6, 'brickSoot', 'slate', {
      over: 0.1,
      lap: 0.12,
      far: true,
    });
}
/** West wall, facing the long lane north: u runs south to north, z = 10 - u. */
function west(k: LevelKit) {
  const a = wallFrame(k, 'west-street', 'tenements', -206, 10, 1);
  {
    // Lodging house closes the view along the south lane.
    const f = block(a, {
      u: -56,
      courses: 'both',
      w: 15.4,
      d: 5,
      h: 23.4,
      finish: 'brickSoot',
      roof: 'gable',
      rise: 8,
      rows: ['pp..pp', 'ppppPp', 'pppppp', 'pxppPp', 'pppp.p', 'pvpppp'],
      win: [1, 1.55],
      skip: [1, 2],
      piers: 'brick',
      stacks: [
        [-6.2, 6, 3],
        [6.2, 5.4, 3],
      ],
    });
    f.mass('porch', 'box', 0, 0, 4.4, 4, 1.4, 'trim');
    const p = f.arch.face('front', f.plane + 1.4);
    p.window(0, 0.1, 2, 2.6, 'plankDoor');
    p.shape('archRing', 0, 2.66, 2.9, 1.2, 0.14, 'brickPale');
    p.trim(0, 3.9, 4.9, 0.3, 0.3, 'slate', { tier: 0 });
    f.text(0, 20.75, 10.4, 1.35, 'LODGING HOUSE', { out: 0.06 });
    f.text(0, 4.36, 2.6, 0.5, 'BEDS 4D', { plate: true, out: 0.24 });
    for (const y of [22.6, 13.9])
      f.trim(0, y, 15, 0.3, 0.26, 'trim', { tier: 0 });
    oculus(f, 0, 27.4, 1.9, 'louvre', { tier: 1 });
  }
  // Thin stair house squeezed into the corner of the two streets.
  block(a, {
    u: -66.1,
    courses: 'heads',
    w: 4.7,
    d: 2.2,
    h: 27.4,
    finish: 'brick',
    roof: 'lean',
    rise: 2.4,
    rows: ['p.', '.p', 'p.', '.P', 'p.', '.p', 'pp'],
    win: [1, 1.7],
    stacks: [[0.6, 3.6, 2]],
  });
  {
    const f = block(a, {
      u: -42.6,
      courses: 'heads',
      w: 10.8,
      d: 1.6,
      h: 27.6,
      finish: 'brick',
      frame: 'concreteDark',
      roof: 'parapet',
      rise: 2.4,
      rows: ['dp..p', 'pp.pp', 'pP.pp', 'xp..p', 'pp.Pv', 'pp.pp', 'pp.xp'],
      skip: [1],
      stacks: [[-3.6, 4.6, 3]],
    });
    f.mass('flue', 'box', 0, 0, 1.6, 26.6, 0.4, 'brickSoot');
    f.trim(2.1, 9.2, 2.3, 4.4, 0.08, 'corrugated', { tier: 0 });
    downpipe(f, -4.9, 0, 26.6);
  }
  {
    const f = block(a, {
      u: -30.2,
      w: 13.4,
      d: 3.6,
      h: 19.4,
      finish: 'brickPale',
      roof: 'mansard',
      rise: 4.4,
      rows: ['pdp.pdp', 'p.ppp.P', 'p.xpp.p', 'p.pPp.p', 'pp.pppx'],
      win: [1, 1.6],
      piers: 'brickSoot',
      stacks: [
        [-5, 8.2, 5],
        [2.4, 7.4, 4],
      ],
    });
    oriel(f, -3.7, 5.2, 1.8, 10.2, 0.9, 'brick', [
      'pair',
      'pairBoarded',
      'pair',
    ]);
    gallery(f, 3.2, 6, 8.2, 1.2, { bay: 3 });
  }
  missingHouse(a, -17.4, 10.6);
  block(a, {
    u: -5.6,
    courses: 'heads',
    w: 11.4,
    d: 2.6,
    h: 22.6,
    finish: 'brick',
    frame: 'brickPale',
    roof: 'crow',
    rise: 6.4,
    rows: ['ppd.', 'p.pp', 'pPpp', 'ppxp', '.ppp', 'pp.p'],
    piers: 'brickSoot',
    stacks: [[-4, 7.8, 3]],
  });
  // The back alley behind the run wall: shallow, high and close.
  {
    const f = block(a, {
      u: 8,
      w: 14.6,
      d: 0.9,
      h: 24.6,
      finish: 'brickSoot',
      frame: 'concreteDark',
      roof: 'lean',
      rise: 1.6,
      // Two flues stand in front of the upper floors.
      rows: ['xdxdx', 'l.l.l', 'pp.pp', '.xp.p', '.P..p', '.p..p', '.pp.p'],
    });
    for (const x of [-4.8, 1, 6.7]) downpipe(f, x, 0, 23.6);
    stack(f.arch, 4, 12, f.plane + 0.4, 2.4, 17.4, 1, 5, 'brick', 0);
    stack(f.arch, -5.4, 13, f.plane + 0.4, 1.6, 15.4, 1, 3, 'brick', 0);
    for (const x of [4, -5.4])
      f.trim(x, 11.2, 2, 0.9, 0.7, 'trim', { tier: 0 });
  }
  block(a, {
    u: 20.6,
    courses: 'heads',
    w: 10,
    d: 1.8,
    h: 25.6,
    finish: 'render',
    tone: 0.66,
    frame: 'concreteDark',
    roof: 'gable',
    rise: 5.6,
    rows: ['.xd.', '', 'p.pp', 'ppPp', 'p.xp', 'pp.p', '.pp.'],
  });
  {
    const f = block(a, {
      u: 32.9,
      w: 14,
      d: 0.7,
      h: 25.4,
      finish: 'brickPale',
      roof: 'parapet',
      rise: 3.4,
      rows: ['', '', '', '', '', '', 'p.x.p'],
    });
    // Three tall blind arches with one patched, one leaking.
    for (const [i, u] of [-4.6, 0, 4.6].entries()) {
      if (i === 1) f.window(u, 12, 3.2, 4.4, 'void');
      else f.window(u, 5.4, 3.2, 11, 'bricked', { tone: 0.8 });
      f.shape(
        'archFill',
        u,
        16.4,
        3.2,
        1.6,
        0.03,
        i === 1 ? 'iron' : 'brickSoot',
      );
      f.shape('archRing', u, 16.4, 4.2, 2.1, 0.24, 'brick');
      if (i === 1) f.trim(u, 5.4, 3.2, 6.6, 0.1, 'corrugatedDark', { tier: 0 });
      f.decal(u, 9, 3.4, 7, i === 2 ? 'rustStreak' : 'streakA', { out: 0.12 });
    }
    f.arch.pipe(
      [
        [-6.6, 0, f.plane + 0.14],
        [-6.6, 4.7, f.plane + 0.14],
        [6.6, 4.7, f.plane + 0.14],
        [6.6, 19, f.plane + 0.14],
      ],
      0.26,
      'rust',
      { joint: 5 },
    );
  }
  block(a, {
    u: 46.2,
    w: 12,
    d: 1.8,
    h: 23.6,
    finish: 'brickSoot',
    frame: 'brickPale',
    roof: 'twin',
    rise: 5.4,
    rows: ['xpdp', '', 'pppp', 'pP.p', 'p.pp', 'xppp'],
    stacks: [[0, 7.2, 4]],
  });
  {
    const f = block(a, {
      u: 58.6,
      courses: 'heads',
      w: 12,
      d: 4.2,
      h: 20.4,
      finish: 'brick',
      roof: 'mansard',
      rise: 4.2,
      rows: ['pd.p', 'pp.p', 'Pp.p', 'pp.p', 'xp.p'],
      piers: 'brickSoot',
      stacks: [
        [-4, 8.4, 5],
        [4.2, 7, 3],
      ],
    });
    oriel(f, 1.4, 5, 2.4, 13.4, 1, 'brickPale', [
      'pair',
      'pair',
      'pairBoarded',
      'pair',
    ]);
  }
  {
    const f = block(a, {
      u: 71.4,
      courses: 'both',
      w: 13.4,
      d: 5.4,
      h: 26,
      finish: 'brickSoot',
      roof: 'hip',
      rise: 5.2,
      rows: ['p.p.', 'p.pp', 'p..p', 'P.px', 'p.pp', 'p.Pp', 'pppp'],
      skip: [1],
      win: [1.15, 1.7],
      piers: 'brick',
      stacks: [[4, 7, 4]],
    });
    closets(f, -1.4, 2.4, 1.3, 20, 'brick');
  }
}
