import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { wallFrame } from '../registry';
import {
  blindArch,
  brokenCrest,
  buttress,
  door,
  gableRoof,
  ladder,
  range,
  rebar,
  trestle,
  wallMain,
  lancet,
} from './core-kit';
/** Perimeter frontages on the cold side of the plant (walls 26 m high). */
export function buildEastWalls(k: LevelKit) {
  const e = wallFrame(k, 'core-east-wall', 'core', 206, 0, 3);
  switchHouse(e);
  ribWall(e);
  sinterGallery(e);
  shiftOffices(e);
  southEast(e);
  const s = wallFrame(k, 'core-south-wall', 'core', 0, 86, 2);
  cokeTower(s);
  behindStoves(s);
}
// East wall frame: local x is world z, local z is metres off the wall.
/** z -68..-53: substation block in the corner by the gate. */
function switchHouse(e: Arch) {
  const f = range(e, -61.4, 13.6, 7.4, 15.4, 'render', {
    bays: 3,
    tone: 0.78,
    trim: 'concreteDark',
    pierFinish: 'concreteDark',
    rows: [
      { y: 5, h: 3.4, w: 2.8, tiles: ['louvre', 'louvre', 'shutter'] },
      { y: 10.4, h: 2, w: 2.8, tiles: ['ribbon', undefined, 'gridBroken'] },
    ],
  });
  const a = e.at(-61.4, 0, 0);
  a.box('switch-attic', -1.6, 15.4, 3, 8.6, 13, 6, 'render', { tone: 0.85 });
  a.box('switch-cap', -1.6, 28.4, 3, 9.6, 0.8, 7, 'concreteDark');
  const up = a.face('front', 6);
  for (const u of [-4, -1.6, 0.8])
    up.trim(u, 16, 0.6, 12, 0.5, 'concreteDark', { tier: 0 });
  up.window(-2.8, 21, 1.6, 5.4, 'louvre');
  up.window(-0.4, 21, 1.6, 5.4, 'bricked');
  up.decal(-1.8, 15.8, 6, 5, 'streakA');
  door(f, 0, 2.8, 3.2, 'steelDoor', { width: 3.6 });
  f.trim(0, 8.8, 9, 1.35, 0.4, 'iron', { tier: 0 });
  f.text(0, 8.9, 8.6, 1.2, 'SWITCH HOUSE', { tone: 1.1, out: 0.42 });
  f.decal(-4.6, 1, 1.6, 1.6, 'cross');
  // Insulator arms and cables slung to the rib wall.
  for (const [i, x] of [-4.6, -1.6, 1.4].entries()) {
    a.trim('cylinder', x, 29.2, 3, 0.4, 1.4 + i * 0.3, 0.4, 'render', {
      tier: 0,
    });
    a.bar([x, 30.5 + i * 0.3, 3], [14.9, 28.2, 1.4], 0.06, 'iron');
  }
  e.model('transformers', 'transformer-bank', -58.4, 0, 9.6, { quarter: 1 });
  e.stain(-58, 0, 10, 7, 7, 'oilA');
}
/** z -50..-15: uneven concrete ribs holding the bank, tall blind arches and a
 * broken crest. */
function ribWall(e: Arch) {
  const ribs = [-50.4, -45, -37.6, -30.4, -21.6, -15.4],
    heights = [22, 25, 20.5, 25, 23, 19];
  const f = e.face('front', 0);
  ribs.forEach((x, i) => {
    buttress(f, x, i % 2 ? 2.6 : 2, heights[i]!, i % 2 ? 4 : 3.2, 'render', {
      tone: 0.8,
    });
    if (i % 2 === 0) return;
    e.box('rib-head', x, 25, 0.9, 3, 4.4 + i * 0.4, 1.8, 'render', {
      tone: 0.75,
    });
    e.trim('box', x, 29.4 + i * 0.4, 0.9, 3.6, 0.6, 2.4, 'concreteDark', {
      tier: 0,
    });
  });
  blindArch(f, -41.3, 0, 4.6, 12.4, {
    fill: 'bricked',
    frame: 'brickSoot',
    proud: 0.34,
  });
  blindArch(f, -34, 1, 4.2, 14.6, {
    fill: 'void',
    frame: 'brickSoot',
    proud: 0.34,
  });
  blindArch(f, -26, 0, 5.6, 10.2, {
    fill: 'shutter',
    frame: 'brickSoot',
    proud: 0.34,
  });
  f.opening(-47.7, 5, 2, 7, 'sashBoarded', { frame: 'concreteDark' });
  f.opening(-18.5, 7, 2.6, 3, 'louvre', { frame: 'concreteDark' });
  for (const [x, y, t] of [
    [-41.3, 13.4, 'streakA'],
    [-34, 16.6, 'rustStreak'],
    [-26, 12, 'streakA'],
    [-18.5, 2.4, 'spall'],
  ] as const)
    f.decal(x, y, 4.4, 5, t);
  f.trim(-33, 20.4, 36, 0.6, 0.5, 'concreteDark', { tier: 0 });
  brokenCrest(e, -35.8, -32, 25.8, 0.8, 1.6, [2.6, 1.7, 2.2], 'brickSoot');
  brokenCrest(
    e,
    -28,
    -17,
    25.8,
    0.7,
    1.4,
    [1.4, 2, 0.6, 1.2, 0.4],
    'brickSoot',
  );
  wallMain(e, -52.5, -14, 17, 3.2, 1.7, 'rust', 7.5);
  e.model('pumps', 'pump-set', -26, 0, 2.2);
  e.stain(-26, 0, 3.4, 6, 4, 'oilB');
  e.stain(-41, 0, 2.6, 6, 4, 'damp');
}
/** z -13..11: sheeted gallery oversailing the wall on stanchions, sawtooth
 * roofs against the sky, black bays underneath. */
function sinterGallery(e: Arch) {
  const w = 24,
    a = e.at(-1.2, 0, 0),
    under = a.face('front', 0.02);
  a.box('gallery', 0, 10, 2.3, w, 18, 4.6, 'corrugatedDark', { tone: 1.05 });
  a.box('gallery-sill', 0, 9.2, 2.4, w + 0.4, 0.9, 5, 'iron');
  for (const x of [-11.4, -5.6, 0.2, 6, 11.4]) {
    a.box('stanchion', x, 0, 4.3, 0.8, 9.2, 0.8, 'iron');
    a.trim('box', x, 0, 4.3, 1.3, 0.6, 1.3, 'concreteDark');
    a.bar([x, 6.6, 4.3], [x, 9.2, 1.2], 0.3, 'iron', { tier: 1 });
  }
  a.bar([-11.4, 3.2, 4.3], [-5.6, 9, 4.3], 0.24, 'rust', { tier: 0 });
  a.bar([-5.6, 3.2, 4.3], [-11.4, 9, 4.3], 0.24, 'rust', { tier: 0 });
  a.bar([6, 3.2, 4.3], [11.4, 9, 4.3], 0.24, 'rust', { tier: 0 });
  for (const x of [-8, 0, 8]) {
    a.mass('saw', 'shedE', x, 28, 2.3, 8, 3.2, 5, 'slate');
    a.face('right', x + 4).window(-2.3, 28.5, 4, 2, 'skylight');
  }
  const f = a.face('front', 4.6);
  for (const [x, y, ww, hh, tile] of [
    [-8.4, 20.6, 5, 3.4, 'gridBroken'],
    [-1.8, 20.6, 5, 3.4, 'grid'],
    [7.8, 20.6, 5, 3.4, 'louvre'],
    [-8.4, 13, 3, 2.4, 'void'],
    [3, 12.4, 4.4, 3.4, 'gridBroken'],
  ] as const)
    f.opening(x, y, ww, hh, tile, { frame: 'iron', proud: 0.12 });
  for (const x of [-12, -4.9, 2.4, 12])
    f.trim(x, 10, 0.35, 18, 0.25, 'iron', { tier: 0 });
  f.trim(0, 18.4, w, 0.4, 0.3, 'iron', { tier: 0 });
  f.trim(8, 12, 4.4, 4.2, 0.1, 'rust', { tier: 0 });
  for (const x of [-6, 1, 9]) f.decal(x, 14, 4, 5, 'rustStreak', { out: 0.13 });
  for (const [x, tile] of [
    [-8.5, 'void'],
    [-2.7, 'bricked'],
    [3.1, 'void'],
    [8.7, 'shutter'],
  ] as const)
    under.window(x, 0, 4.6, 6.4, tile);
  // Two chutes drop through the floor into the bays.
  for (const x of [-8.5, 3.1]) {
    a.trim('frustum:0.5', x, 6.4, 2.4, 3, 2.9, 3, 'rust', {
      tier: 0,
      rx: Math.PI,
    });
    a.trim('cylinder', x, 5.2, 2.4, 1.3, 1.4, 1.3, 'iron');
    a.stain(x, 0, 2.6, 4.4, 4, 'soot');
  }
  a.model('spill', 'rubble', -8.4, 0, 1.9);
}
/** z 13..46: brick offices and wash house, three storeys and two gables that
 * break the wall line. */
function shiftOffices(e: Arch) {
  const f = range(e, 29.6, 32, 3.2, 18.6, 'brickSoot', {
    bays: 8,
    pier: 0.8,
    tone: 0.85,
    rows: [
      {
        y: 1.8,
        h: 2.6,
        w: 1.8,
        tiles: [
          'pairBoarded',
          undefined,
          'pair',
          'bricked',
          undefined,
          'pairBoarded',
          'pair',
          'louvre',
        ],
      },
      {
        y: 6.6,
        h: 2.8,
        w: 1.8,
        arched: true,
        tiles: [
          'sash',
          'sashBroken',
          undefined,
          'sash',
          'sashBoarded',
          'sash',
          undefined,
          'sashBroken',
        ],
      },
      {
        y: 12.4,
        h: 2.4,
        w: 1.8,
        tiles: [
          'pair',
          'pair',
          'bricked',
          'pairBoarded',
          'pair',
          undefined,
          'pair',
          'pairBoarded',
        ],
      },
    ],
  });
  const a = e.at(29.6, 0, 0);
  f.trim(0, 5.4, 32, 0.4, 0.3, 'render', { tier: 0, tone: 0.8 });
  for (const [u, tile] of [
    [-10, 'plankDoor'],
    [2, 'steelDoor'],
  ] as const) {
    door(f, u, 1.8, 2.7, tile, { frame: 'render' });
    f.trim(u, 3.4, 3, 0.14, 1.2, 'corrugatedDark', { tier: 0 });
  }
  // Gables of unequal height carried up from the front wall.
  for (const [x, w, y, h, oculus] of [
    [-10, 8, 24.4, 4.6, true],
    [6, 12, 22.6, 6.4, false],
  ] as const) {
    a.box('gable-wall', x, 18.6, 1.4, w, y - 18.6, 2.8, 'brickSoot', {
      tone: 0.85,
    });
    gableRoof(a, x, y, 1.4, w, h, 2.8, 'brickSoot', 'slate', {
      over: 0.4,
      tone: 0.9,
    });
    const g = a.face('front', 2.8);
    if (oculus) {
      g.shape('cylinderZ', x, 23, 2.4, 2.4, 0.25, 'render');
      g.shape('cylinderZ', x, 23.35, 1.7, 1.7, 0.29, 'iron', { tone: 0.3 });
    } else
      for (const s of [-1, 0, 1])
        lancet(
          g,
          x + s * 3,
          19.8,
          1.6,
          s ? 2.6 : 4.4,
          s > 0 ? 'sashBroken' : 'sash',
          'render',
        );
    g.decal(x, 18.9, w - 1, 3.4, 'streakA', { out: 0.05 });
  }
  for (const x of [-14.6, -2.4, 14.4]) {
    a.box('chimney', x, 18.6, 1.3, 1.6, x > 0 ? 12 : 9.4, 1.4, 'brickSoot');
    a.trim('box', x, x > 0 ? 30 : 27.4, 1.3, 2, 0.6, 1.8, 'render', {
      tier: 0,
    });
    a.trim('cylinder', x, x > 0 ? 30.6 : 28, 1.3, 0.6, 1, 0.6, 'rust');
  }
  ladder(a, 13, 5, 18.8, 3.35, [0, 1]);
  a.pipe(
    [
      [-15.4, 0.2, 3.36],
      [-15.4, 17.8, 3.36],
    ],
    0.24,
    'iron',
    { joint: 0 },
  );
  a.stain(2, 0, 5, 5, 3, 'damp');
}
/** z 48..68: wall bays around the end of the loop, with a water tank up top. */
function southEast(e: Arch) {
  const f = e.face('front', 0);
  for (const x of [47.6, 54.6, 61.4, 67])
    buttress(f, x, 1.8, 17.5, 2.2, 'render', { tone: 0.8 });
  blindArch(f, 51.1, 0, 4.4, 8.4, {
    fill: 'bricked',
    frame: 'brickSoot',
    proud: 0.34,
  });
  blindArch(f, 58, 0, 4.4, 8.4, {
    fill: 'void',
    frame: 'brickSoot',
    proud: 0.34,
  });
  f.opening(64.2, 9, 3.2, 3.2, 'louvre', { frame: 'concreteDark' });
  f.trim(57.3, 18, 22, 0.7, 0.6, 'concreteDark', { tier: 0 });
  f.decal(51, 9, 5, 7, 'rustStreak');
  f.decal(58, 10, 5, 7, 'streakA');
  trestle(e, 54.6, -1, 4, 3, 25.9, 28.6, 0.4, 'iron', { panel: 3, from: 26 });
  e.mass('tank', 'cylinder', 54.6, 28.6, -1, 5.4, 4.4, 5.4, 'rust');
  e.trim('cone', 54.6, 33, -1, 6.2, 1, 6.2, 'iron', { tier: 0 });
  wallMain(e, 47, 68, 14.8, 1.8, 1, 'steel', 7);
}
// South wall frame: local x is minus world x, local z is metres north of it.
/** x 143..161: concrete coke bin tower with a sheeted head above the wall. */
function cokeTower(s: Arch) {
  const a = s.at(-151.6, 0, 0),
    f = a.face('front', 8);
  a.box('bin', 0, 7, 4, 10, 16.4, 8, 'render', { tone: 0.8 });
  for (const x of [-4.2, 4.2])
    for (const z of [1, 7])
      a.box('bin-leg', x, 0, z, 1.6, 7, 1.8, 'render', { tone: 0.8 });
  a.box('bin-core', 0, 0, 2, 6.8, 7, 4, 'concreteDark');
  a.box('bin-head', 0, 23.4, 3.9, 11.4, 5, 9, 'corrugated', { tone: 0.8 });
  a.mass('bin-roof', 'prismX', 0, 28.4, 3.9, 12, 2.4, 9.8, 'slate');
  a.trim('pyramid', 0, 2.8, 6, 6, 4.3, 3.6, 'rust', { tier: 0, rx: Math.PI });
  for (const x of [-4.6, 0, 4.6])
    f.trim(x, 7, 0.9, 16.4, 0.6, 'render', { tier: 0, tone: 0.85 });
  for (const y of [7, 12.4, 17.8, 22.8])
    f.trim(0, y, 10.4, 0.6, 0.75, 'concreteDark', { tier: 0 });
  f.decal(-2.3, 13, 3.4, 4.6, 'streakA');
  f.decal(2.3, 8, 3.4, 4.4, 'rustStreak');
  f.decal(2.3, 18.4, 2.6, 3, 'spall');
  const h = a.face('front', 8.4);
  h.opening(-2.8, 24.6, 3.6, 2, 'gridBroken', { frame: 'iron' });
  h.opening(2.8, 24.6, 3.6, 2, 'louvre', { frame: 'iron' });
  a.stain(0, 0, 9, 9, 7, 'soot');
  a.model('coke', 'rubble', 0.4, 0, 5.4, { scale: 1.2 });
  ladder(a, -5.3, 3, 23.4, 3, [-1, 0]);
  // Lower lean-to on its west side; the stove stack hides its west bay.
  const low = range(a, 9.4, 8.4, 4.4, 9.4, 'brickSoot', {
    bays: 2,
    rows: [
      {
        y: 3.4,
        h: 3.2,
        w: 2.4,
        tiles: ['gridBroken', undefined],
        arched: true,
      },
    ],
  });
  door(low, -2.1, 2, 2.6, 'steelDoor', { width: 2.6 });
  a.mass('lean-to', 'shedN', 9.4, 9.4, 2.4, 9, 2.4, 5.2, 'corrugatedDark');
}
/** x 62..142: pilasters, sky-line vents and the gas main feeding the stoves. */
function behindStoves(s: Arch) {
  const f = s.face('front', 0);
  for (const [i, x] of [
    -140.6, -131.8, -122.2, -112.4, -102.8, -93, -84, -76,
  ].entries()) {
    f.mass('pilaster', 'box', x, 0, 1.6, i % 3 ? 22 : 27.4, 1, 'render', {
      tone: 0.8,
    });
    if (i % 3 === 0)
      s.trim('box', x, 27.4, 0.5, 2.2, 0.6, 1.6, 'concreteDark', { tier: 0 });
    else f.shape('shedN', x, 22, 1.6, 1.6, 1, 'concreteDark', { tier: 0 });
  }
  f.trim(-108, 21, 66, 0.6, 0.5, 'concreteDark', { tier: 0 });
  f.trim(-108, 0, 66, 1.1, 0.3, 'concreteDark', { tier: 0 });
  for (const [x, tile, y] of [
    [-117.4, 'gridBroken', 12],
    [-107.6, 'louvre', 13],
    [-88.5, 'bricked', 9],
    [-80, 'sashBroken', 9],
  ] as const)
    f.opening(x, y, 4, 5, tile, { frame: 'concreteDark' });
  for (const [x, t] of [
    [-117, 'streakA'],
    [-98, 'rustStreak'],
    [-88, 'streakA'],
    [-80, 'rustStreak'],
  ] as const)
    f.decal(x, 3, 5, 6, t);
  // Ventilators ride the wall top between the stoves.
  for (const [x, w] of [
    [-126.8, 6],
    [-107.6, 4],
    [-88.4, 7],
  ] as const) {
    s.box('roof-vent', x, 26, -1.4, w, 2.6, 2.6, 'corrugatedDark');
    s.mass('roof-vent-cap', 'prismX', x, 28.6, -1.4, w + 0.8, 1.2, 3.4, 'iron');
    s.face('front', -0.1).window(x, 26.4, w - 1, 1.7, 'louvre');
  }
  rebar(s, -98, 26, -0.4, [2, 0.3], 4, 1);
}
