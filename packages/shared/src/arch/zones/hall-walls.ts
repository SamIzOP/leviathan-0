import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { wallFrame } from '../registry';
import type { FinishName, WindowTile } from '../finishes';
import { blindArch, doorway, wallPipe } from './hall-kit';
/** Frontages on the district's outer walls. Along each wall u equals world x
 * or z (sign as noted), so positions can be read straight off the plan. */
export function outerWalls(k: LevelKit): void {
  const west = wallFrame(k, 'hall-west-front', 'hall', 61.5, 0, 1), // u = -z
    north = wallFrame(k, 'hall-north-front', 'hall', 0, -246, 0), // u = x
    east = wallFrame(k, 'hall-east-front', 'hall', 206, 0, 3), // u = z
    south = wallFrame(k, 'hall-south-front', 'hall', 0, -71.5, 2); // u = -x
  smithyGables(west);
  platingShed(west);
  ventShafts(west);
  oreBunkers(north);
  northArcade(north);
  penWall(north);
  hallSide(east);
  lampRoom(east);
  timeOffice(south);
  southRemainder(south);
}
/** Skyline block hung on the wall head. Render-only on purpose: a solid one is
 * a stepping stone on to the boundary wall for anyone on a neighbour's roof. */
function parapet(
  a: Arch,
  u: number,
  w: number,
  top: number,
  finish: FinishName,
  d = 0.8,
  base = 19.6,
) {
  a.trim('box', u, base, d / 2, w, top - base, d, finish, { tier: 0 });
  a.trim('box', u, top, d / 2, w + 0.5, 0.45, d + 0.5, 'trim', { tier: 0 });
}
const pilaster = (
  f: Facade,
  u: number,
  h: number,
  w = 0.9,
  finish: FinishName = 'brickSoot',
  proud = 0.34,
) => f.trim(u, 0, w, h, proud, finish, { tier: 0 });
/** Three smithy gables of unequal width, each with its own great window. */
function smithyGables(a: Arch) {
  const wall = a.face('front', 0);
  for (const [i, [u, w, h, rise, finish]] of (
    [
      [225.6, 11, 25.4, 4.4, 'brickSoot'],
      [213.4, 12.4, 27.6, 5.4, 'brick'],
      [201.6, 10.2, 25.2, 3.6, 'brickSoot'],
    ] as const
  ).entries()) {
    const d = i === 1 ? 1.8 : 1.2,
      f = a.face('front', d);
    a.box('gable', u, 0, d / 2, w, h, d, finish);
    a.trim('prismZ', u, h, d / 2, w, rise, d, finish, { tier: 0 });
    for (const s of [-1, 1])
      a.bar([u + (s * w) / 2, h, d], [u, h + rise + 0.1, d], 0.5, 'trim', {
        tier: 0,
      });
    f.trim(u, 0, w + 0.1, 1, 0.16, 'concreteDark');
    blindArch(f, u, 4.6, w * 0.46, 7, 'iron', 'brickPale', 0.2);
    f.window(
      u,
      5,
      w * 0.44,
      6.4,
      (['gridBroken', 'grid', 'bricked'] as const)[i]!,
      { out: 0.08 },
    );
    f.trim(u, 4.3, w * 0.6, 0.3, 0.3, 'trim');
    for (const s of [-1, 1]) {
      f.window(u + s * w * 0.36, 5.4, 1.3, 3.4, s > 0 ? 'sash' : 'sashBoarded');
      f.trim(u + s * w * 0.36, 8.8, 1.8, 0.3, 0.18, 'trim');
    }
    f.trim(u, 15.6, w + 0.16, 0.4, 0.22, 'brickPale', { tier: 0 });
    f.shape('cylinderZ', u, h - 2.2, 2.6, 2.6, 0.24, 'brickPale');
    f.window(u, h - 1.7, 1.5, 1.5, 'louvre', { out: 0.25 });
    if (i === 2) doorway(f, u, 3.4, 3.4, 'plankDoor', 0.16);
    else {
      doorway(f, u, 3.6, 3.6, 'shutter', 0.16);
      f.trim(u, 3.6, 4.6, 0.4, 0.24, 'steel');
    }
    f.decal(u, 11, w * 0.8, 4.4, 'streakA');
    f.decal(u - w * 0.3, 1, 2.4, 3.4, 'rustStreak');
  }
  a.box('smith-stack', 219.6, 0, 1.1, 1.9, 31.4, 2.2, 'brick');
  a.trim('box', 219.6, 31.4, 1.1, 2.5, 0.7, 2.8, 'trim', { tier: 0 });
  a.stain(213, 0, 4.4, 8, 5, 'soot');
  a.model('hammer', 'power-hammer', 207.4, 0, 2.6);
  wall.trim(212, 24.4, 40, 0.6, 0.4, 'trim', { tier: 0 });
}
/** Steel cladding behind the run wall: panels of every age and height. */
function platingShed(a: Arch) {
  const f = a.face('front', 0),
    panels = [
      [189.4, 9.6, 17.6, 0.7, 'corrugated'],
      [178.6, 11.4, 28.6, 1.3, 'corrugatedDark'],
      [167, 11.4, 21.4, 0.7, 'steelPale'],
      [155.8, 10.6, 31, 1.6, 'corrugated'],
      [144.8, 11, 18.4, 0.7, 'rust'],
      [135.6, 7, 27.2, 1.2, 'corrugatedDark'],
    ] as const;
  for (const [i, [u, w, h, d, finish]] of panels.entries()) {
    a.box('cladding', u, 0, d / 2, w, h, d, finish);
    const g = a.face('front', d);
    g.trim(u, 0, w, 1.3, 0.12, 'brickSoot');
    g.trim(u, h - 0.4, w + 0.3, 0.5, 0.3, 'iron', { tier: 0 });
    for (const s of [-1, 1])
      g.trim(u + s * (w / 2 - 0.2), 0, 0.36, h, 0.26, 'steel', { tier: 0 });
    g.window(u, 6.6, w - 1.6, 2, i % 3 === 1 ? 'gridBroken' : 'ribbon');
    if (h > 20) {
      g.window(u, 14.4, w - 1.6, 3, i % 2 ? 'grid' : 'louvre');
      g.trim(u, 14.1, w - 1.2, 0.24, 0.24, 'iron');
    }
    if (h > 26) g.window(u, h - 5.4, w * 0.5, 2.6, 'louvre');
    g.decal(u + (i % 2 ? 1.8 : -1.6), 2, 3.6, 4.4, 'rustStreak');
  }
  // Upper wall between the tall panels: painted name, vents, a repair.
  f.text(167, 22, 11, 1.7, 'PLATE SHOP');
  for (const u of [186.6, 189.6, 192.4]) f.window(u, 19.6, 1.6, 2.8, 'louvre');
  f.trim(145, 20.6, 7, 3.2, 0.2, 'corrugatedDark', { tier: 0 });
  wallPipe(a, 193, 132.6, 9.9, 2.4, 0.7, 0.8, 'rust', 7.5);
  wallPipe(a, 193, 132.6, 11.6, 2.2, 0.7, 0.45, 'steelPale', 10);
  a.stain(170, 0, 3.4, 14, 5, 'damp');
  a.stain(146, 0, 3, 9, 5, 'oilB');
}
/** Concrete buttresses and two ventilation shafts taller than the wall. */
function ventShafts(a: Arch) {
  const f = a.face('front', 0);
  for (const [u, w, h, finish] of [
    [125.4, 3.6, 33, 'concrete'],
    [101.6, 3, 29.4, 'concreteDark'],
  ] as const) {
    a.box('shaft', u, 0, 1.6, w, h, 3.2, finish);
    a.trim('box', u, h, 1.6, w + 0.7, 0.5, 3.9, 'trim', { tier: 0 });
    const g = a.face('front', 3.2);
    for (const y of [h - 4.6, h - 11, 6.4])
      g.window(u, y, w - 1, 3.2, y === 6.4 ? 'void' : 'louvre');
    for (const y of [5.2, 10.4, 15.6, 20.8])
      g.trim(u, y, w + 0.12, 0.2, 0.1, 'concreteDark');
    g.window(u, 0, 1.3, 2.3, 'steelDoor');
    g.decal(u, h - 17, w - 0.4, 6, 'rustStreak');
    g.decal(u + 0.3, 2.6, w - 1, 3, 'spall');
  }
  for (const u of [119.4, 113.6, 107.4]) {
    a.mass('raker', 'shedN', u, 0, 1.3, 1.1, 15.5, 2.6, 'concrete');
    f.trim(u, 15.4, 1.1, 9.2, 0.5, 'concrete', { tier: 0 });
  }
  for (const [u, tile] of [
    [116.5, 'sashBoarded'],
    [110.5, 'gridBroken'],
  ] as const) {
    f.trim(u, 4.4, 4.2, 9.4, 0.1, 'concreteDark', { tier: 0 });
    f.window(u, 5.2, 3.2, 4, tile, { out: 0.12 });
    f.window(u, 10.4, 3.2, 2.6, 'louvre', { out: 0.12 });
  }
  f.trim(113.5, 14.6, 20, 0.5, 0.36, 'trim');
  f.trim(113.5, 24.2, 21, 0.8, 0.5, 'trim', { tier: 0 });
  parapet(a, 113.5, 8.6, 27.6, 'concrete');
  f.decal(113.5, 16, 6, 5, 'streakA');
  a.model('valves', 'valve-station', 116.5, 0, 1);
}
/** Three concrete ore bunkers of different heights, fed by a belt on top. */
function oreBunkers(a: Arch) {
  const d = 5,
    f = a.face('front', d);
  for (const [i, [x, h]] of (
    [
      [101.2, 21.4],
      [108.8, 28.4],
      [116.4, 25.4],
    ] as const
  ).entries()) {
    a.box(
      'bunker',
      x,
      0,
      d / 2,
      7.4,
      h,
      d,
      i === 1 ? 'concrete' : 'concreteDark',
    );
    a.trim('box', x, h, d / 2, 7.9, 0.5, d + 0.6, 'trim', { tier: 0 });
    for (const s of [-1, 1])
      f.trim(x + s * 3.3, 0, 0.8, h, 0.32, 'concrete', { tier: 0 });
    // Draw-off mouth under a steel hopper lip.
    f.window(x, 0, 4.6, 3.8, 'void');
    f.trim(x, 3.8, 5.4, 0.7, 0.34, 'rust', { tier: 0 });
    a.trim('pyramid', x, 4.5, d, 4.6, 2.6, 2.2, 'iron', {
      rx: Math.PI,
      tier: 0,
    });
    a.trim('cylinderX', x + 2.6, 4.2, d + 0.7, 0.3, 1.3, 1.3, 'rust');
    for (let y = 9; y < h - 2; y += 4.2) f.trim(x, y, 5.8, 0.14, 0.06, 'trim');
    f.decal(x, h - 9, 5, 8, i % 2 ? 'rustStreak' : 'streakA');
    f.decal(x - 1.4, 8.6, 2.6, 3, i === 2 ? 'spall' : 'crack');
    a.stain(x, 0, d + 2, 6, 5, i === 1 ? 'soot' : 'oilA');
  }
  f.text(108.8, 14, 5.2, 1.5, 'ORE 1-3');
  // Belt gallery climbs from the low bunker over the tall one.
  a.box('belt-house', 108.8, 28.9, 2.5, 7.6, 3.6, 3.8, 'corrugatedDark');
  a.mass('belt-roof', 'prismX', 108.8, 32.5, 2.5, 8.4, 1.3, 4.6, 'slate');
  a.face('front', 4.4).window(108.8, 30, 5, 1.5, 'gridBroken');
  a.box('head-house', 117.4, 25.9, 2.5, 4.2, 3.4, 3.4, 'rust');
  a.bar([113, 30.4, 2.5], [115.6, 28, 2.5], 1.5, 'corrugated', { tier: 0 });
  a.bar([98.6, 21.9, 2.5], [105, 30, 2.5], 1.5, 'corrugated', { tier: 0 });
}
/** Brick arcade with a raised centre, seen through the legs of the bridge. */
function northArcade(a: Arch) {
  const f = a.face('front', 0);
  a.box('centre', 137.4, 0, 0.5, 13.4, 27, 1, 'brick');
  a.mass('pediment', 'prismZ', 137.4, 27, 0.5, 13.4, 3.8, 1, 'brick');
  const g = a.face('front', 1);
  for (const x of [134, 140.8]) {
    blindArch(g, x, 1, 4.4, 11, 'iron', 'brickPale', 0.26);
    g.window(x, 5, 3.2, 5.6, x < 137 ? 'gridBroken' : 'bricked', { out: 0.08 });
  }
  g.trim(137.4, 17.4, 13.5, 0.4, 0.24, 'trim', { tier: 0 });
  g.opening(137.4, 19.4, 3.2, 3.6, 'louvre', { arched: true, frame: 'trim' });
  g.trim(137.4, 26.6, 13.9, 0.5, 0.36, 'trim', { tier: 0 });
  g.decal(134, 12, 4, 5, 'soot');
  for (const x of [125.6, 149.2]) {
    blindArch(f, x, 1, 5, 9.4, 'concreteDark', 'brickPale', 0.3);
    // Set in the face of the arch filling, not in the wall behind it.
    a.face('front', 0.05).opening(
      x,
      4.6,
      1.8,
      3.4,
      x > 140 ? 'sashBoarded' : 'sash',
      { frame: 'trim' },
    );
    f.trim(x, 15.8, 7, 0.4, 0.3, 'trim');
    for (const s of [-1.7, 1.7])
      f.opening(x + s, 18, 1.8, 3, s > 0 ? 'bricked' : 'pair', {
        frame: 'brickPale',
      });
    for (const s of [-1, 1]) pilaster(f, x + s * 3.9, 24.6);
  }
  f.trim(125.6, 24.4, 9, 0.8, 0.5, 'trim', { tier: 0 });
  f.trim(149.2, 24.4, 9, 0.8, 0.5, 'trim', { tier: 0 });
}
/** Retaining wall behind the ore pens: piers line up with the pen walls. */
function penWall(a: Arch) {
  const f = a.face('front', 0),
    piers = [156.4, 160.4, 168.2, 175.4, 182.6, 190.2];
  piers.forEach((x, i) =>
    a.box('pier', x, 0, 0.45, 1.3, i % 2 ? 27.4 : 24, 0.9, 'concrete'),
  );
  parapet(a, 171.8, 7.6, 30.4, 'corrugatedDark', 0.7);
  f.trim(172.4, 12.2, 36, 0.6, 0.5, 'concrete', { tier: 0 });
  f.trim(172.4, 18.4, 36, 0.5, 0.4, 'concrete');
  const bay: [number, WindowTile, WindowTile][] = [
    [164.3, 'louvre', 'gridBroken'],
    [171.8, 'gridBroken', 'louvre'],
    [179, 'bricked', 'louvre'],
    [186.4, 'sashBoarded', 'bricked'],
  ];
  for (const [x, low, high] of bay) {
    f.window(x, 7.4, 4.4, 3.2, low);
    f.window(x, 14, 4.4, 3, high);
    f.trim(x, 7.1, 5, 0.3, 0.3, 'trim');
    f.trim(x, 10.6, 5, 0.3, 0.3, 'trim');
    f.decal(x, 13, 4.6, 5, 'streakA');
  }
  wallPipe(a, 157, 190, 20.4, 1.2, 0, 0.9, 'rust', 7);
  f.decal(171.8, 23, 6, 7, 'rustStreak', { out: 0.74 });
}
/** Enclosing wall of the erecting hall, one 8 m bay per frame. */
function hallSide(a: Arch) {
  const f = a.face('front', 0),
    bays = 'GGLBTGOOPGRGBL';
  [...bays].forEach((kind, i) => {
    const u = -211 + i * 7.9;
    f.trim(u - 3.95, 0, 0.5, 25.4, 0.32, 'steel', { tier: 0 });
    if (kind !== 'O' && kind !== 'T')
      f.trim(u, 0, 7.4, 3.2, 0.2, 'brickSoot', { tier: 0 });
    if (kind === 'G') {
      const old = i % 2 === 0;
      f.window(u, 4.4, 6.4, 6, old ? 'grid' : 'gridBroken');
      f.window(u, 11.2, 6.4, 4.6, i % 3 ? 'gridBroken' : 'grid');
      f.window(u, 17.6, 6.4, 2, 'ribbon');
      for (const y of [4.1, 10.6, 16.2]) f.trim(u, y, 7.2, 0.4, 0.26, 'steel');
      for (const s of [-1.1, 1.1]) f.trim(u + s, 4.4, 0.2, 11.4, 0.2, 'steel');
      f.decal(u, 0.1, 5, 3, 'streakA', { out: 0.22 });
    } else if (kind === 'L') {
      f.window(u, 4.6, 5.4, 9, 'louvre');
      f.trim(u, 13.6, 6.2, 0.4, 0.5, 'iron');
      f.trim(u, 16.4, 6.6, 5.4, 0.16, 'corrugatedDark', { tier: 0 });
      f.decal(u, 13.8, 5.6, 7, 'soot', { out: 0.18 });
    } else if (kind === 'B') {
      blindArch(f, u, 3.2, 5, 9, 'brick', 'brickPale', 0.28);
      f.window(u, 5, 2.6, 4, 'bricked', { out: 0.08 });
      f.window(u, 17.8, 3, 2.6, 'sashBroken');
      f.trim(u, 17.5, 3.8, 0.3, 0.24, 'trim');
    } else if (kind === 'P') {
      f.trim(u, 3.2, 7.2, 12.4, 0.16, 'rust', { tier: 0 });
      f.trim(u + 0.6, 16.2, 5.2, 5, 0.22, 'corrugated', { tier: 0 });
      f.window(u - 1.4, 6, 2.2, 3, 'void', { out: 0.18 });
      f.decal(u, 8, 6, 7, 'rustStreak', { out: 0.19 });
    } else if (kind === 'R') {
      a.box('riser', u + 1.6, 0, 0.8, 1.9, 30.6, 1.6, 'corrugatedDark');
      a.trim('box', u + 1.6, 30.6, 0.8, 2.5, 0.4, 2.2, 'iron', { tier: 0 });
      for (const y of [5, 11, 17, 23])
        a.trim('box', u + 1.6, y, 0.8, 2.1, 0.3, 1.8, 'iron');
      f.window(u - 1.6, 5, 2.6, 7, 'sash');
      f.trim(u - 1.6, 4.7, 3.2, 0.3, 0.24, 'trim');
    }
  });
  stairTurret(a, -211 + 4 * 7.9);
  offices(a, -211 + 6.5 * 7.9);
  parapet(a, -203.2, 14.6, 29, 'brickSoot');
  parapet(a, -140, 14.4, 28.2, 'corrugatedDark');
  parapet(a, -116, 9, 30.6, 'brick');
  f.trim(-159.6, 24.9, 111, 0.5, 0.42, 'trim', { tier: 0 });
  wallPipe(a, -214, -183.5, 22.4, 0.8, 0, 0.6, 'rust', 8);
  wallPipe(a, -174, -107, 22.4, 0.8, 0, 0.6, 'rust', 8);
}
function stairTurret(a: Arch, u: number) {
  const d = 3,
    f = a.face('front', d);
  a.box('turret', u, 0, d / 2, 6, 28.4, d, 'brick');
  a.mass('turret-cap', 'pyramid', u, 28.4, d / 2, 6.8, 4, d + 0.8, 'slate');
  f.trim(u, 0, 6.1, 1, 0.14, 'concrete');
  f.trim(u, 27.6, 6.3, 0.5, 0.24, 'trim', { tier: 0 });
  // Lights step up with the flight behind them.
  for (let i = 0; i < 6; i++)
    f.window(
      u + (i % 2 ? 1.3 : -1.3),
      4 + i * 3.6,
      1.1,
      2.1,
      i === 3 ? 'sashBoarded' : 'sash',
    );
  doorway(f, u + 1.2, 1.4, 2.6, 'steelDoor', 0.14);
  f.trim(u + 1.2, 2.6, 2.2, 0.3, 0.28, 'trim');
  f.decal(u - 1, 12, 3, 7, 'crack');
  f.decal(u, 1, 5, 6, 'streakA');
}
/** Foremen's offices raised over a tool store, watching the hall floor. */
function offices(a: Arch, u: number) {
  const w = 14.8,
    d = 3.2,
    f = a.face('front', d);
  a.box('tool-store', u, 0, d / 2, w, 3.6, d, 'brickSoot');
  a.box('office', u, 3.6, d / 2, w, 3.4, d, 'timber', { tone: 0.85 });
  a.mass(
    'office-roof',
    'shedN',
    u,
    7,
    d / 2 + 0.2,
    w + 0.6,
    1.8,
    d + 0.7,
    'corrugatedDark',
  );
  f.trim(u, 3.5, w + 0.2, 0.3, 0.26, 'iron', { tier: 0 });
  for (const [i, s] of [-5.6, -2.2, 1.6, 5.4].entries())
    f.opening(u + s, 4.7, 2.6, 1.5, i === 1 ? 'pairBoarded' : 'ribbon', {
      frame: 'timber',
    });
  for (const [s, tile] of [
    [-4.4, 'plankDoor'],
    [0.6, 'shutter'],
    [5, 'steelDoor'],
  ] as const) {
    f.window(u + s, 0.1, s === 0.6 ? 3 : 1.5, 2.5, tile);
    f.trim(u + s, 2.6, s === 0.6 ? 3.6 : 2, 0.24, 0.2, 'trim');
  }
  const g = a.face('front', 0);
  for (const s of [-3.9, 3.9]) {
    g.window(u + s, 10.6, 6.2, 5, s < 0 ? 'gridBroken' : 'grid');
    g.trim(u + s, 10.3, 6.8, 0.3, 0.26, 'steel');
    g.trim(u + s, 15.6, 6.8, 0.3, 0.26, 'steel');
    g.window(u + s, 18, 6.2, 2, 'ribbon');
  }
  a.stain(u, 0, d + 1.4, 12, 3, 'oilB');
}
/** LAMP ROOM: a low pitched block with a cross gable beside the last gate. */
function lampRoom(a: Arch) {
  const u = -88,
    w = 21,
    d = 6,
    h = 7.6,
    f = a.face('front', d),
    wall = a.face('front', 0);
  a.box('lamp-room', u, 0, d / 2, w, h, d, 'brickPale');
  a.mass('lamp-roof', 'prismX', u, h, d / 2, w + 1, 3.2, d + 1, 'slate');
  a.box('porch', u - 4, 0, d + 0.4, 6, 9, 0.9, 'brick');
  a.mass('porch-gable', 'prismZ', u - 4, 9, d - 0.4, 6.8, 3, 2.8, 'slate');
  a.box('lamp-flue', u + 7, 0, 1.4, 1.5, 15, 1.5, 'brickSoot');
  a.trim('box', u + 7, 15, 1.4, 2, 0.5, 2, 'trim', { tier: 0 });
  f.trim(u, 0, w + 0.1, 0.9, 0.14, 'concrete');
  f.trim(u, h - 0.45, w + 0.2, 0.45, 0.26, 'trim', { tier: 0 });
  const p = a.face('front', d + 0.85);
  p.window(u - 4, 0, 2.6, 3, 'plankDoor');
  p.trim(u - 4, 3, 3.6, 0.36, 0.26, 'trim');
  p.shape('cylinderZ', u - 4, 6.2, 1.9, 1.9, 0.2, 'trim');
  p.text(u - 4, 4.4, 5, 0.9, 'LAMP ROOM');
  for (const [s, tile] of [
    [-8.6, 'sashBoarded'],
    [1.4, 'sash'],
    [4, 'sash'],
    [8.6, 'bricked'],
  ] as const)
    f.opening(u + s, 1.9, 1.7, 3, tile, { arched: true, frame: 'brick' });
  f.decal(u + 6.4, 0.3, 2.2, 2.4, 'bills', { tier: 2 });
  a.stain(u - 4, 0, d + 2.6, 5, 4, 'damp');
  // The wall behind carries on as a tall arcade.
  for (const s of [-12.6, -4.2, 4.2, 12.6]) pilaster(wall, u + s, 24.6, 1.2);
  for (const s of [-8.4, 0, 8.4]) {
    blindArch(wall, u + s, 10, 5, 7.6, 'iron', 'brickPale', 0.26);
    wall.window(u + s, 11.6, 3.4, 5, s ? 'gridBroken' : 'bricked', {
      out: 0.08,
    });
  }
  wall.trim(u, 24.4, 27, 0.8, 0.5, 'trim', { tier: 0 });
  parapet(a, u, 9, 29.2, 'brickSoot', 0.8, 21.2);
}
/** TIME OFFICE: two storeys against the wall just inside the slag gate. */
function timeOffice(a: Arch) {
  const u = -80,
    w = 27,
    d = 4,
    h = 8,
    f = a.face('front', d),
    wall = a.face('front', 0);
  a.box('time-office', u, 0, d / 2, w, h, d, 'brick');
  a.mass(
    'time-roof',
    'shedN',
    u,
    h,
    d / 2 + 0.2,
    w + 0.8,
    2.6,
    d + 0.9,
    'slate',
  );
  a.box('time-bay', u + 3, 0, d + 0.4, 6.6, 10.4, 0.9, 'brickPale');
  a.trim('box', u + 3, 10.4, d + 0.3, 7.2, 0.4, 1.4, 'trim', { tier: 0 });
  f.trim(u, 0, w + 0.1, 1, 0.14, 'concrete');
  f.trim(u, 4, w + 0.1, 0.3, 0.16, 'trim');
  f.trim(u, h - 0.4, w + 0.2, 0.4, 0.26, 'trim', { tier: 0 });
  const g = a.face('front', d + 0.85);
  g.window(u + 3, 0, 2.4, 2.8, 'steelDoor');
  g.trim(u + 3, 2.9, 3.6, 0.3, 1.1, 'trim');
  g.shape('cylinderZ', u + 3, 6.6, 2.6, 2.6, 0.2, 'trim');
  g.decal(u + 3, 6.9, 2, 2, 'ring', { out: 0.24 });
  g.text(u + 3, 4.6, 5.4, 1, 'TIME OFFICE', { plate: true });
  for (const [s, y, tile] of [
    [-11.4, 1.5, 'sash'],
    [-9, 1.5, 'sash'],
    [-4.4, 1.5, 'bricked'],
    [8.6, 1.5, 'sashBoarded'],
    [11.4, 1.5, 'sash'],
    [-11.4, 5, 'pair'],
    [-6.8, 5, 'pairBoarded'],
    [-4.4, 5, 'pair'],
    [9.8, 5, 'pair'],
  ] as const)
    f.opening(u + s, y, 1.4, 2, tile, { frame: 'brickPale' });
  f.decal(u - 6.8, 0.2, 2.4, 3, 'bills', { tier: 2 });
  for (const s of [-14.4, -5, 11, 16.4]) pilaster(wall, u + s, 24.4, 1.1);
  wall.text(u + 3, 15.4, 15, 2.6, 'NARROW IRON');
  wall.trim(u + 1, 24.2, 33, 0.8, 0.5, 'trim', { tier: 0 });
  wall.trim(u + 3, 12.8, 15.6, 0.4, 0.3, 'trim');
  for (const y of [13.4, 18.4])
    wall.window(u - 9.7, y, 3.4, 3, y > 15 ? 'louvre' : 'gridBroken');
  parapet(a, u + 3, 11, 28, 'brick');
  a.stain(u + 3, 0, d + 2, 7, 4, 'damp');
}
/** What still shows above the producers and beside the Vesper gate. */
function southRemainder(a: Arch) {
  const f = a.face('front', 0);
  for (const x of [144.4, 153, 161.6, 170.2])
    pilaster(f, -x, 24.4, 1.2, 'concrete');
  for (const [x, tile] of [
    [148.7, 'gridBroken'],
    [157.3, 'louvre'],
    [165.9, 'grid'],
  ] as const) {
    f.window(-x, 15.4, 5, 4, tile);
    f.trim(-x, 15.1, 5.8, 0.3, 0.3, 'trim');
    f.trim(-x, 19.4, 5.8, 0.3, 0.3, 'trim');
    f.decal(-x, 8, 5, 7, 'streakA');
  }
  f.trim(-157.3, 24.2, 27.4, 0.8, 0.5, 'trim', { tier: 0 });
  parapet(a, -157.3, 9.4, 29.6, 'concrete');
  a.box('corner-pier', -199.4, 0, 0.8, 10, 28, 1.6, 'brickSoot');
  a.trim('box', -199.4, 28, 0.8, 10.6, 0.5, 2.2, 'trim', { tier: 0 });
  const g = a.face('front', 1.6);
  blindArch(g, -199.4, 1, 5.4, 9, 'iron', 'brickPale', 0.28);
  g.window(-199.4, 4, 3.4, 5.4, 'sashBroken', { out: 0.08 });
  g.window(-199.4, 17.6, 5, 3.4, 'louvre');
  g.trim(-199.4, 15.6, 10.1, 0.4, 0.24, 'trim');
}
