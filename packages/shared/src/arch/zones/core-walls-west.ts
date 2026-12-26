import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { building, wallFrame } from '../registry';
import {
  band,
  blindArch,
  brokenCrest,
  buttress,
  door,
  gableRoof,
  handrail,
  ladder,
  range,
  rebar,
  ringPlatform,
  trestle,
  wallMain,
  main,
  lancet,
} from './core-kit';
/** Partition frontages on the west and north, and both divider faces. */
export function buildWestWalls(k: LevelKit) {
  const w = wallFrame(k, 'core-west-wall', 'core', 61.5, 0, 1);
  foundryStores(w);
  blindArcade(w);
  ladleShop(w);
  gasSide(w);
  gasWashers(k);
  northWall(wallFrame(k, 'core-north-wall', 'core', 0, -68.5, 0));
  dividerWest(wallFrame(k, 'core-divider-west', 'core', 134, 0, 3));
  dividerEast(wallFrame(k, 'core-divider-east', 'core', 146, 0, 1));
}
// West wall frame: local x is minus world z, local z is metres east of it.
/** z -68..-38: tall gabled brick store with a hoist, and its lower wing. */
function foundryStores(w: Arch) {
  const a = w.at(59.4, 0, 0),
    f = range(a, 0, 15, 5.4, 17.6, 'brickSoot', {
      bays: 3,
      pier: 1,
      rows: [
        {
          y: 5.6,
          h: 3,
          w: 2.2,
          tiles: ['sashBoarded', undefined, 'sash'],
          arched: true,
        },
        {
          y: 11.6,
          h: 2.6,
          w: 2.2,
          tiles: ['sashBroken', undefined, 'bricked'],
          arched: true,
        },
      ],
    });
  gableRoof(a, 0, 17.6, 2.7, 15, 9.4, 5.4, 'brickSoot', 'slate', { over: 0.6 });
  // Loading doors stacked under the hoist beam.
  door(f, 0, 3, 3.6, 'plankDoor', {
    frame: 'render',
    width: 4,
    head: 0.45,
    tier: 0,
  });
  for (const y of [6, 11.6]) {
    f.window(0, y, 2.4, 2.9, y > 8 ? 'void' : 'plankDoor');
    f.trim(0, y - 0.3, 3.2, 0.3, 0.9, 'timber');
    f.trim(0, y + 2.9, 3.2, 0.35, 0.3, 'render');
  }
  lancet(f, 0, 18.4, 1.8, 2.4, 'louvre');
  a.trim('box', 0, 17, 6.2, 0.5, 0.6, 2.4, 'iron', { tier: 0 });
  a.bar([0, 17, 7], [0, 9.6, 7], 0.08, 'iron');
  a.trim('box', 0, 9, 7, 0.6, 0.6, 0.5, 'rust');
  f.decal(5, 9.4, 2.8, 2.6, 'streakA');
  const low = range(a, -13.6, 11.6, 3.6, 10.4, 'concreteDark', {
    bays: 3,
    trim: 'render',
    rows: [{ y: 4.6, h: 3, w: 2.6, tiles: ['gridBroken', 'shutter', 'grid'] }],
  });
  low.decal(-4, 1, 3, 3, 'rustStreak');
  a.mass(
    'wing-roof',
    'shedN',
    -13.6,
    10.4,
    2,
    12.2,
    2.2,
    4.6,
    'corrugatedDark',
  );
  a.stain(0, 0, 8, 6, 5, 'oilB');
  a.model('stack', 'girder-stack', -13.4, 0, 6, { quarter: 1 });
}
/** z -36..-4: giant blind arcade with a stepped brick crest and a header tank. */
function blindArcade(w: Arch) {
  const a = w.at(19.6, 0, 0),
    f = a.face('front', 0),
    d = 1.5;
  for (const [i, x] of [-15.2, -7.4, 0.4, 8.2, 15.4].entries()) {
    f.mass('arcade-pier', 'box', x, 0, 2, 21.4, d, 'brickSoot', { tone: 0.8 });
    f.trim(x, 0, 2.4, 1.4, d + 0.25, 'concreteDark', { tier: 0 });
    f.decal(x, 1.6, 1.8, 5, i % 2 ? 'streakA' : 'spall', { out: d + 0.03 });
  }
  a.box('arcade-crest', 0.1, 19.2, d / 2, 32.6, 5.9, d, 'brickSoot', {
    tone: 0.8,
  });
  const g = a.face('front', d);
  g.trim(0.1, 21.2, 33, 0.5, 0.35, 'render', { tier: 0, tone: 0.8 });
  g.trim(0.1, 24.5, 33, 0.7, 0.5, 'render', { tier: 0, tone: 0.8 });
  for (const [x, fill, h] of [
    [-11.3, 'bricked', 16.6],
    [-3.5, 'gridBroken', 16.6],
    [4.3, 'void', 16.6],
    [11.8, 'bricked', 12.6],
  ] as const) {
    blindArch(f, x, 0, 5, h, { fill, frame: 'brickSoot', proud: 0.34 });
    f.decal(x, h - 1, 5.6, 4, 'soot', { out: 0.36 });
  }
  f.trim(4.3, 5.4, 5, 0.6, 0.5, 'concreteDark', { tier: 0 });
  a.box('crest-step', -9, 25.1, 0.7, 7, 2.8, 1.4, 'brickSoot', { tone: 0.8 });
  a.box('crest-step', -9, 27.9, 0.7, 3.4, 1.6, 1.4, 'brickSoot', { tone: 0.8 });
  a.trim('box', -9, 29.5, 0.7, 4, 0.4, 1.9, 'render', { tier: 0 });
  // Header tank on the wall top.
  trestle(a, 9, -1.5, 4.4, 2.4, 25, 28, 0.4, 'iron', { panel: 3, from: 25.1 });
  a.mass('header-tank', 'cylinderX', 9, 28, -1.5, 8.4, 3.4, 3.4, 'rust');
  for (const x of [6, 9, 12])
    a.trim('cylinderX', x, 27.9, -1.5, 0.3, 3.6, 3.6, 'iron', { tier: 0 });
  a.model('drums', 'pressure-vessel', -3.4, 0, 3.6, { quarter: 1 });
}
/** z 3..31: ladle repair shop, a deep low shed with north-light teeth, three
 * different wagon bays, vent stacks climbing the wall behind. */
function ladleShop(w: Arch) {
  const a = w.at(-17, 0, 0),
    W = 27,
    D = 6,
    H = 9.6,
    f = a.face('front', D);
  a.box('shop-back', 0, 0, 1.7, W, H, 3.4, 'concreteDark');
  a.box('shop-lintel', 0, 5, 4.7, W, H - 5, 2.6, 'brickSoot', { tone: 0.85 });
  for (const x of [-12.7, -4.6, 4, 12.7])
    a.box(
      'shop-pier',
      x,
      0,
      4.7,
      x % 1 && Math.abs(x) > 5 ? 1.6 : 2,
      5,
      2.6,
      'brickSoot',
      {
        tone: 0.85,
      },
    );
  const inner = a.face('front', 3.4);
  for (const [x, tile, ww] of [
    [-8.7, 'void', 6.4],
    [-0.3, 'shutter', 6.6],
    [8.3, 'void', 7],
  ] as const)
    inner.window(x, 0, ww, 5, tile, { tier: 0 });
  f.trim(0, 4.8, W, 0.55, 0.35, 'iron', { tier: 0 });
  f.trim(0, H - 0.5, W + 0.5, 0.5, 0.4, 'render', { tier: 0, tone: 0.85 });
  f.text(-0.3, 6.4, 13, 1.6, 'LADLE REPAIR', { tone: 1.1 });
  f.decal(-9.6, 5.4, 5, 3.6, 'rustStreak');
  f.decal(9.8, 5.4, 5, 3.6, 'soot');
  for (let i = 0; i < 4; i++) {
    const x = -W / 2 + (i + 0.5) * (W / 4);
    a.mass(
      'tooth',
      'shedE',
      x,
      H,
      D / 2,
      W / 4,
      2.9,
      D + 0.4,
      'corrugatedDark',
    );
    a.face('right', x + W / 8 + 0.02).window(
      -D / 2,
      H + 0.5,
      D - 1,
      1.9,
      'skylight',
    );
  }
  a.model('ladle', 'vat', -8.8, 0, 4.4, { tint: 0.3 });
  a.model('hammer', 'power-hammer', 9.6, 0, 4.4);
  a.stain(-8.6, 0, 8, 6, 5, 'scorch');
  a.stain(8, 0, 7.8, 6, 4, 'oilA');
  // Vent stacks and buttressed wall above the shed.
  const wall = a.face('front', 0);
  for (const [x, h] of [
    [-10, 31],
    [-6.6, 28.4],
    [7.4, 30],
  ] as const) {
    a.trim('box', x, H, 1, 1.5, 1.4, 1.5, 'iron', { tier: 0 });
    a.bar([x, H + 1, 1], [x, h, 1], 1.1, 'rust', { tier: 0, round: true });
    a.trim('cone', x, h + 0.3, 1, 2, 0.8, 2, 'iron', { tier: 0 });
    a.trim('cylinder', x, h - 0.1, 1, 0.5, 0.5, 0.5, 'iron');
    for (const y of [14, 18.5, 23])
      a.trim('box', x, y, 0.6, 1.7, 0.3, 1.3, 'iron');
  }
  for (const x of [-13.4, -2, 3, 13.4]) {
    wall.mass('strap', 'box', x, H, 1.4, 13.6, 0.8, 'render', { tone: 0.8 });
    wall.shape('shedN', x, 23.2, 1.4, 1.2, 0.8, 'concreteDark', { tier: 0 });
  }
  wall.trim(0, 21.6, 27, 0.6, 0.45, 'concreteDark', { tier: 0 });
  wall.opening(0.5, 14, 3, 4.4, 'bricked', { frame: 'concreteDark' });
  wall.decal(10.4, 13, 4, 8, 'streakA');
}
/** z 33..86: buttressed gas side behind the dust catcher and washers. */
function gasSide(w: Arch) {
  const f = w.face('front', 0);
  for (const [x, h] of [
    [-33, 21],
    [-40.4, 23.4],
    [-54, 23.4],
    [-61, 19],
    [-68.4, 23.4],
    [-76, 21],
  ] as const) {
    buttress(f, x, 2, h, 2, 'render', { tone: 0.8 });
  }
  blindArch(f, -36.7, 0, 4.2, 11, {
    fill: 'bricked',
    frame: 'brickSoot',
    proud: 0.34,
  });
  blindArch(f, -57.5, 0, 4, 9, {
    fill: 'void',
    frame: 'brickSoot',
    proud: 0.34,
  });
  f.opening(-47, 13.4, 6, 4, 'gridBroken', { frame: 'concreteDark' });
  f.opening(-47, 4, 3, 3, 'louvre', { frame: 'concreteDark' });
  f.opening(-64.7, 12, 3, 5, 'sashBoarded', { frame: 'concreteDark' });
  for (const [x, t] of [
    [-44, 'streakA'],
    [-50.4, 'rustStreak'],
    [-64.7, 'streakA'],
    [-72, 'rustStreak'],
  ] as const)
    f.decal(x, 5, 4.4, 8, t);
  // Sheeted lift shaft oversailing the wall, tied to the vessel's crown.
  w.box('lift', -47, 18, 1.8, 7, 14, 3.6, 'corrugated', { tone: 0.85 });
  w.mass('lift-roof', 'shedW', -47, 32, 1.8, 7.6, 1.8, 4.4, 'slate');
  w.trim('box', -47, 17.6, 1.9, 7.4, 0.5, 4, 'iron', { tier: 0 });
  for (const x of [-49.8, -44.2])
    w.bar([x, 17.7, 3.6], [x, 13, 0], 0.4, 'iron', { tier: 0 });
  const g = w.face('front', 3.6);
  g.opening(-48.6, 25.6, 2.2, 3.4, 'gridBroken', { frame: 'iron' });
  g.opening(-45.4, 21, 2.2, 3.4, 'louvre', { frame: 'iron' });
  g.decal(-47, 18.4, 5, 5, 'rustStreak');
  brokenCrest(w, -44, -34, 24.8, -0.6, 1.8, [1.8, 3, 2.2, 0.8], 'render', 0.78);
  brokenCrest(
    w,
    -76,
    -56,
    24.8,
    -0.6,
    1.8,
    [2.4, 2.4, 1.2, 0, 1.6, 2.8, 2.8],
    'render',
    0.78,
  );
  rebar(w, -65, 24.9, -0.6, [2, 0.6], 5, 4);
  // Gas main from the dust catcher's outlet, turning east into the washers.
  wallMain(w, -59, -77.4, 15, 2.9, 1.8, 'rust', 8, 0);
  w.bar([-77.4, 15, 2.9], [-77.4, 15, 7.4], 1.8, 'rust', {
    tier: 0,
    round: true,
  });
  w.trim('ball', -77.4, 14, 2.9, 2, 2, 2, 'rust');
}
/** Two spray towers in the south-west corner washing the furnace gas. */
function gasWashers(k: LevelKit) {
  const b = building(k, 'core', {
    id: 'vesper-gas-washers',
    name: 'GAS WASHERS / TWIN SPRAY TOWERS',
    x: 76,
    z: 77.4,
    turn: 2,
    w: 17,
    d: 9,
    h: 24,
    roof: 'stepped',
  });
  for (const [i, [x, h, d]] of (
    [
      [-4.4, 20, 5.6],
      [4.2, 23.4, 6.2],
    ] as const
  ).entries()) {
    b.box('washer-base', x, 0, 0, d + 0.8, 5.4, d + 0.8, 'concreteDark');
    b.mass('washer', 'cylinder', x, 5.4, 0, d, h - 7.2, d, 'plate', {
      tone: i ? 0.9 : 1.1,
    });
    b.trim(
      'frustum:0.35',
      x,
      h - 1.8,
      0,
      d + 0.1,
      2.4,
      d + 0.1,
      i ? 'plate' : 'rust',
      {
        tier: 0,
      },
    );
    for (let y = 5.6; y < h - 2; y += 2.9)
      band(b, x, y, 0, d + 0.3, 0.28, 'iron', 1);
    ringPlatform(b, x, h - 5, 0, d, 1, { n: 10 });
    const f = b.face('front', d / 2 + 0.4);
    f.window(x + 0.8, 0, 1.8, 2.5, i ? 'steelDoor' : 'bricked');
    f.trim(x + 0.8, 2.5, 2.4, 0.3, 0.3, 'render');
    f.decal(x - 1.4, 0.8, 2, 4, 'streakA');
    f.trim(x, 4.9, d + 1.2, 0.5, 0.3, 'render', { tier: 0, tone: 0.8 });
    ladder(b, x - 1.6, 5.6, h - 4.8, d / 2 + 0.05, [0, 1]);
  }
  // Swan neck from tower to tower and the outlet down to the stoves.
  main(
    b,
    [
      [-4.4, 20, 0],
      [-4.4, 23, 0],
      [-0.4, 23, 0],
      [-0.4, 8, 0],
      [1.6, 8, 0],
    ],
    1.5,
    'rust',
    5,
  );
  main(
    b,
    [
      [-7, 16, -1],
      [-9.6, 16, -1],
      [-9.6, 10.4, -1],
      [-19.8, 10.4, -1],
    ],
    1.4,
    'rust',
    5,
  );
  b.box('washer-saddle', -13.6, 0, -1, 1, 9.7, 1.4, 'render', { tone: 0.8 });
  b.model('pumps', 'pump-set', -0.2, 0, 3.4);
  b.model('valves', 'valve-station', 6.4, 0, 5);
  b.face('front', 3.55).text(4.2, 3.4, 4.6, 1, 'GAS WASH 2', { tone: 1.1 });
  b.stain(0, 0, 5, 12, 7, 'damp');
}
// North wall frame: local x is world x, local z is metres south of the wall.
function northWall(n: Arch) {
  // x 80..133 behind the control room: old flue wall and settling house.
  const f = n.face('front', 0);
  for (const x of [77.6, 84.6, 91.6])
    buttress(f, x, 1.8, 19.6, 2.4, 'render', {
      foot: 7.4,
      core: false,
      tone: 0.8,
    });
  for (const [i, x] of [80, 82.2, 87, 89.2].entries()) {
    const top = [29.6, 28, 31, 27][i]!;
    n.box('flue-foot', x, 0, 1, 1.7, 7.4, 1.7, 'brickSoot');
    n.bar([x, 7.2, 1], [x, top, 1], 1.35, i % 2 ? 'rust' : 'steel', {
      tier: 0,
      round: true,
    });
    n.trim('cylinder', x, top - 0.1, 1, 1.9, 0.5, 1.9, 'iron', { tier: 0 });
    for (const y of [11, 17, 22.6])
      n.trim('box', x, y, 0.8, 1.8, 0.35, 1.6, 'iron');
  }
  f.trim(84.6, 20.2, 16.4, 0.6, 0.6, 'concreteDark', { tier: 0 });
  const r = range(n, 111.6, 32, 3.6, 13.8, 'render', {
    bays: 8,
    pier: 1.1,
    tone: 0.8,
    trim: 'concreteDark',
    rows: [
      {
        y: 8.6,
        h: 2.8,
        w: 3,
        tiles: [
          'grid',
          'gridBroken',
          undefined,
          'louvre',
          'grid',
          undefined,
          'gridBroken',
          'shutter',
        ],
      },
      {
        y: 2,
        h: 3,
        w: 2.2,
        tiles: [
          'bricked',
          undefined,
          'louvre',
          undefined,
          undefined,
          'sashBoarded',
          'bricked',
          undefined, // the condenser stands here
        ],
      },
    ],
  });
  door(r, -10, 2.6, 3, 'shutter', { width: 2.9 });
  n.mass(
    'settling-roof',
    'shedN',
    111.6,
    13.8,
    2,
    32.6,
    2.4,
    4.6,
    'corrugatedDark',
  );
  f.window(130.9, 0, 2.6, 4.4, 'void');
  f.trim(130.9, 4.4, 3.6, 0.5, 0.34, 'concreteDark', { tier: 0 });
  f.decal(130.9, 5.4, 4, 7, 'soot');
  // Water tower core rising out of the middle, higher than the wall.
  n.box('riser', 104, 13.8, 1.6, 6.4, 15.2, 3.2, 'render', { tone: 0.75 });
  n.trim('box', 104, 29, 1.6, 7.4, 0.8, 4.2, 'concreteDark', { tier: 0 });
  const up = n.face('front', 3.2);
  for (const u of [102, 106])
    up.trim(u, 16, 0.7, 13, 0.5, 'concreteDark', { tier: 0 });
  up.window(104, 21.4, 2.2, 5.4, 'louvre');
  for (const x of [116, 122, 128]) {
    n.box('settling-strap', x, 16, 0.5, 1.3, 8, 1, 'render', { tone: 0.8 });
    n.trim('box', x, 24, 0.4, 1.9, 3 + (x % 4), 1.6, 'render', {
      tier: 0,
      tone: 0.78,
    });
  }
  wallMain(n, 94, 133, 18.8, 2, 1.3, 'steel', 7);
  n.model('cooling', 'condenser', 126, 0, 6);
  n.stain(126, 0, 6, 8, 6, 'damp');
  // Corner by the brick stores: bricked furnace mouth under a blast vent.
  for (const [x, w] of [
    [67.5, 3.4],
    [76.5, 1.8],
  ] as const)
    f.trim(x, 0, w, 1.1, 0.3, 'concreteDark', { tier: 0 });
  f.trim(71.6, 17.4, 11.6, 0.6, 0.6, 'concreteDark', { tier: 0 });
  blindArch(f, 72.4, 0, 5.2, 9.4, {
    fill: 'bricked',
    frame: 'brickSoot',
    proud: 0.34,
  });
  f.opening(72.4, 13.6, 4.4, 2.6, 'louvre', { frame: 'concreteDark' });
  f.decal(72.4, 10.6, 6, 6, 'soot');
  f.decal(75.6, 2, 2, 9, 'rustStreak');
  brokenCrest(n, 66, 77, 24.8, -0.4, 1.8, [0.8, 2.2, 1.4, 2.6], 'brickSoot');
  // x 166..177 between the blowing house and the gate.
  buttress(f, 167.6, 2.2, 21, 2.6, 'render', { tone: 0.8 });
  blindArch(f, 172, 0, 4.6, 11.6, {
    fill: 'bricked',
    frame: 'brickSoot',
    proud: 0.34,
  });
  f.opening(172, 14.6, 3, 4, 'louvre', { frame: 'concreteDark' });
  f.trim(172, 21.4, 11, 0.6, 0.5, 'concreteDark', { tier: 0 });
  brokenCrest(n, 165, 175.6, 24.8, -0.4, 1.8, [1.2, 2.6, 2, 0.7], 'brickSoot');
  for (const x of [150, 157, 164])
    f.mass('strap', 'box', x, 0, 1.6, 21, 0.9, 'render', { tone: 0.8 });
  f.trim(156, 21, 19, 0.6, 0.5, 'concreteDark', { tier: 0 });
}
// Divider west frame: local x is world z, local z is metres west of the face.
/** z -68..-27: twin dust mains cradled between battered ribs, cyclones below,
 * and the precipitator house astride the wall top. */
function dividerWest(d: Arch) {
  const f = d.face('front', 0);
  for (const [i, x] of [-66.4, -57.6, -48.6, -39.4, -30.4].entries()) {
    buttress(f, x, 2.2, i % 2 ? 19 : 17, 3.4, 'render', {
      foot: 7.4,
      core: false,
      tone: 0.8,
    });
    d.trim('box', x, 6.6, 2.2, 1.2, 1, 4, 'iron', { tier: 0 });
  }
  main(
    d,
    [
      [-67.6, 8.4, 2.9],
      [-28.6, 8.4, 2.9],
      [-28.6, 4, 2.9],
      [-28.6, 0.2, 2.9],
    ],
    2,
    'rust',
    4.5,
  );
  d.box('main-foot', -28.6, 0, 2.9, 2.2, 7, 2.2, 'concreteDark');
  main(
    d,
    [
      [-67.6, 12.2, 1.7],
      [-46, 12.2, 1.7],
      [-46, 24, 1.7],
      [-46, 24, -2],
    ],
    1.5,
    'steel',
    5,
  );
  for (const x of [-64, -55, -42.6])
    d.trim('box', x, 11, 1.2, 0.5, 0.5, 2.6, 'iron');
  blindArch(f, -62, 0, 4.4, 6.4, {
    fill: 'void',
    frame: 'brickSoot',
    proud: 0.34,
  });
  f.opening(-53, 1.4, 3.4, 3.4, 'louvre', { frame: 'concreteDark' });
  f.opening(-35, 11.6, 4, 5, 'gridBroken', { frame: 'concreteDark' });
  blindArch(f, -35, 0, 4.4, 6.4, {
    fill: 'bricked',
    frame: 'brickSoot',
    proud: 0.34,
  });
  for (const [x, t] of [
    [-61, 'streakA'],
    [-52.6, 'rustStreak'],
    [-43.6, 'streakA'],
  ] as const)
    f.decal(x, 13.6, 5, 7, t);
  // Low plant only: anything taller here starts a climb off the control room.
  d.model('fan', 'pressure-vessel', -44, 0, 1.6, { quarter: 1 });
  d.stain(-43.4, 0, 3.4, 8, 5, 'scorch');
  // Precipitator house on the divider, seen from both yards (divider x 134..146).
  const p = d.at(-54, 22, -6);
  p.box('precipitator', 0, 0, 0, 25, 4.6, 8.6, 'corrugated', { tone: 0.85 });
  gableRoof(p, 0, 4.6, 0, 8.6, 2.2, 25, 'corrugated', 'slate', {
    axis: 'x',
    over: 0.6,
    tone: 0.85,
  });
  for (const side of ['front', 'back'] as const) {
    const g = p.face(side, 4.3);
    for (const [i, u] of [-9.6, -3.4, 2.8, 9].entries())
      g.opening(
        u,
        1.2,
        4,
        2.2,
        (['louvre', 'void', 'louvre', 'gridBroken'] as const)[i]!,
        {
          frame: 'iron',
          proud: 0.1,
        },
      );
    g.trim(0, 0, 25.4, 0.6, 0.3, 'concreteDark', { tier: 0 });
  }
  for (const x of [-7, 0, 7]) {
    p.trim('cylinder', x, 6.4, 0, 1.4, 1.8, 1.4, 'rust', { tier: 0 });
    p.trim('cone', x, 8.2, 0, 2.2, 0.7, 2.2, 'iron', { tier: 0 });
  }
  handrail(
    d,
    [
      [-40.6, -0.3],
      [-27, -0.3],
    ],
    22,
  );
}
// Divider east frame: local x is minus world z, local z is metres east of it.
/** z -42..-27: what the collapse left of the bay next to the blowing house. */
function dividerEast(d: Arch) {
  const f = d.face('front', 0);
  buttress(f, 40.6, 2, 18, 2.4, 'render', { tone: 0.8 });
  buttress(f, 33, 2.2, 14.6, 2.6, 'render', { tone: 0.8 });
  buttress(f, 27.4, 2, 19.4, 2.2, 'render', { tone: 0.8 });
  blindArch(f, 36.8, 0, 4.4, 10.4, {
    fill: 'bricked',
    frame: 'brickSoot',
    proud: 0.34,
  });
  f.opening(36.8, 13.4, 3.4, 4, 'void', { frame: 'concreteDark' });
  f.decal(30.2, 9, 4, 6, 'spall');
  f.decal(36.8, 17.4, 5, 4, 'soot');
  f.trim(35, 19.8, 16, 0.6, 0.5, 'concreteDark', { tier: 0 });
  brokenCrest(
    d,
    27,
    41,
    21.9,
    -0.8,
    1.6,
    [2.6, 1.2, 2, 0.6, 1.5, 0.8],
    'brickSoot',
  );
  rebar(d, 31, 22.2, -0.6, [5, 0.6], 6, 3);
}
