import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import type { WindowTile } from '../finishes';
import { building } from '../registry';
import {
  buttress,
  course,
  door,
  handrail,
  ladder,
  rebar,
  trestle,
  main,
  lancet,
} from './core-kit';
/** Masonry and concrete buildings of the plant. */
export function buildHouses(k: LevelKit) {
  blowingHouse(k);
  controlBunker(k);
  stockhouse(k);
}
/** Engine house against the divider: barrel roof across the yard, giant arched
 * end window towards the road, buttressed flanks. */
function blowingHouse(k: LevelKit) {
  const w = 19,
    d = 19,
    eaves = 14.6,
    rise = 8,
    b = building(k, 'core', {
      id: 'vesper-blowing-house',
      name: 'BLOWING HOUSE / GREAT LUNETTE',
      x: 155.5,
      z: -52.5,
      turn: 1,
      w: w + 3,
      d,
      h: 23.4,
      roof: 'pitched',
      damage: 0.45,
    });
  // Local z runs from the divider (-9.5) to the road front (9.5).
  b.box('plinth', 0, 0, 0, w + 0.5, 0.3, d + 0.4, 'concreteDark');
  b.box('body', 0, 0.3, 0, w, eaves - 0.3, d, 'brickSoot', { tone: 0.8 });
  b.mass('barrel', 'vaultZ', 0, eaves, -0.4, w + 0.8, rise, d - 0.6, 'slate');
  for (const z of [-7.5, -2.8, 1.9, 6.6])
    b.trim('archRing', 0, eaves, z, w + 2.4, rise + 0.75, 0.4, 'iron');
  // Lantern along the crown, half its louvres gone.
  b.box('lantern', 0, eaves + rise - 0.7, -1.4, 3, 1.5, 11, 'corrugatedDark');
  b.mass(
    'lantern-cap',
    'prismZ',
    0,
    eaves + rise + 0.8,
    -1.4,
    3.8,
    1,
    11.8,
    'iron',
  );
  const front = b.face('front', d / 2);
  // Gable wall: a masonry half-round standing above the roof behind it.
  b.trim(
    'archFill',
    0,
    eaves,
    d / 2 - 0.42,
    w + 1,
    rise + 0.7,
    0.8,
    'brickSoot',
    {
      tier: 0,
      tone: 0.8,
    },
  );
  b.trim('archRing', 0, eaves, d / 2 - 0.2, w + 2, rise + 1.2, 1.3, 'render', {
    tier: 0,
    tone: 0.85,
  });
  greatWindow(b, d / 2);
  for (const s of [-1, 1]) {
    buttress(front, s * 8.4, 2.4, 15.4, 2.3, 'render', { tone: 0.85 });
    front.trim(s * 8.4, 15.2, 2.9, 0.6, 1, 'render', { tier: 0, tone: 0.8 });
    front.trim(s * 8.4, 15.8, 2, 1.3, 0.7, 'render', { tier: 0, tone: 0.85 });
  }
  // Ground floor below the window: engine door off-centre, oil store, notices.
  front.window(-3.4, 0.3, 3.4, 2.9, 'plankDoor');
  front.trim(-3.4, 3.2, 4.4, 0.4, 0.3, 'render');
  front.window(3.6, 1, 1.4, 1.5, 'louvre');
  front.trim(3.6, 2.5, 1.9, 0.25, 0.24, 'render');
  front.decal(5.4, 0.6, 1.6, 1.8, 'bills');
  front.trim(0, 3.9, 14, 0.4, 0.4, 'render', { tier: 0, tone: 0.85 });
  // The board brings the name level with the window ring: from the road the
  // ring would hide paint on the wall above it.
  front.trim(0, 20.05, 7.6, 1.3, 0.5, 'iron', { tier: 0 });
  front.text(0, 20.12, 7.4, 1.15, 'BLOWING HOUSE', { tone: 1.2, out: 0.52 });
  front.decal(-6.2, 0.5, 2.6, 6, 'streakA');
  front.decal(6, 5, 2, 8, 'rustStreak');
  for (const side of ['left', 'right'] as const)
    flank(b, side, w / 2, d, eaves);
  // Cold blast main leaves the south flank and dies, torn, in the ruin.
  main(
    b,
    [
      [-w / 2, 9.4, -4],
      [-15, 9.4, -4],
      [-15, 6.7, -4],
      [-19, 6.7, -4],
    ],
    1.7,
    'rust',
    3,
  );
  b.box('main-saddle', -15, 0, -4, 1.4, 5.8, 1.6, 'render', { tone: 0.85 });
  b.trim('ring', -19.1, 5.7, -4, 2, 2, 2, 'iron', { tier: 0, rz: Math.PI / 2 });
  b.stain(2, 0, d / 2 + 3, 8, 6, 'oilA');
  b.stain(-6, 0, d / 2 + 2.4, 5, 5, 'damp');
  b.model('compressor', 'compressor', 5.6, 0, d / 2 + 2.4);
}
/** 11 m wide arched window: three storeys of glazing and a fanlight. */
function greatWindow(b: Arch, plane: number) {
  const f = b.face('front', plane),
    w = 11,
    sill = 4.6,
    spring = 13.6;
  f.shape('archFill', 0, spring, w, w / 2, 0.06, 'iron', {
    tier: 0,
    tone: 0.35,
  });
  const rows: WindowTile[][] = [
    ['grid', 'gridBroken', 'grid'],
    ['gridBroken', 'grid', 'gridLit'],
    ['grid', 'grid', 'gridBroken'],
  ];
  rows.forEach((row, j) =>
    row.forEach((tile, i) =>
      f.window((i - 1) * 3.66, sill + j * 3, 3.5, 2.85, tile),
    ),
  );
  // Fanlight: panes stepped inside the half-round.
  for (const [u, y, pw, ph, tile] of [
    [-1.85, 13.7, 3.5, 2.6, 'gridBroken'],
    [1.85, 13.7, 3.5, 2.6, 'grid'],
    [-4.3, 13.7, 1.2, 2.2, 'sash'],
    [4.3, 13.7, 1.2, 2.2, 'sashBroken'],
    [0, 16.4, 4.6, 1.7, 'gridBroken'],
  ] as const)
    f.window(u, y, pw, ph, tile, { out: 0.08 });
  for (const u of [-1.83, 1.83])
    f.trim(u, sill, 0.28, 13.6, 0.3, 'iron', { tier: 0 });
  for (const y of [7.5, 10.5, 13.45])
    f.trim(0, y, w, 0.24, 0.26, 'iron', { tier: 0 });
  for (const s of [-1, 1]) {
    f.trim(s * (w / 2 + 0.4), sill, 0.8, spring - sill, 0.45, 'render', {
      tier: 0,
      tone: 0.85,
    });
    f.trim(s * (w / 2 + 0.45), spring - 0.4, 1.3, 0.5, 0.6, 'render', {
      tier: 0,
    });
  }
  f.shape('archRing', 0, spring, w + 1.8, w / 2 + 0.9, 0.5, 'render', {
    tier: 0,
    tone: 0.85,
  });
  f.trim(0, spring + w / 2 - 0.7, 1.1, 1.1, 0.5, 'render', { tier: 0 });
  f.trim(0, sill - 0.35, w + 2, 0.35, 0.7, 'render', { tier: 0 });
  f.decal(-3, 9, 4, 5, 'soot', { out: 0.32 });
}
function flank(
  b: Arch,
  side: 'left' | 'right',
  plane: number,
  d: number,
  eaves: number,
) {
  const f = b.face(side, plane);
  for (const u of [-7.6, -1.6, 4.4])
    buttress(f, u, 1.5, 12.4, 1.8, 'render', { tone: 0.85 });
  for (const [i, u] of [-4.6, 1.4, 7.2].entries()) {
    if (i === 1) {
      f.window(u, 5.4, 2.6, 6.6, 'bricked');
      f.trim(u, 12, 3.4, 0.4, 0.3, 'render');
      continue;
    }
    lancet(f, u, 5.4, 2.4, 5.4, i ? 'sashBroken' : 'sash', 'render');
  }
  f.trim(0, eaves - 0.6, d, 0.6, 0.45, 'render', { tier: 0, tone: 0.85 });
  f.decal(-4.6, 2.6, 3, 2.8, 'streakA');
  f.decal(7.2, 2.6, 3, 2.8, 'rustStreak');
}
/** Low blast-proof control bunker in the middle of the west yard. */
function controlBunker(k: LevelKit) {
  const b = building(k, 'core', {
    id: 'vesper-control-bunker',
    name: 'CONTROL BUNKER / BATTERED BLOCKHOUSE',
    x: 101,
    z: 5,
    turn: 3,
    w: 15,
    d: 13,
    h: 11,
    roof: 'flat',
    damage: 0.3,
  });
  // Faces step in by less than a foothold: battered without being a ramp.
  for (const [y, h, i] of [
    [0, 1.9, 0],
    [1.9, 1.9, 1],
    [3.8, 2, 2],
  ] as const)
    b.box('wall', 0, y, 0, 14.6 - i * 0.52, h, 12.6 - i * 0.52, 'render', {
      tone: 0.8 - i * 0.05,
    });
  b.box('slab', 0, 5.8, 0, 16.2, 1.3, 14, 'concreteDark', { tone: 1.05 });
  b.trim('box', 0, 5.55, 0, 14.6, 0.3, 12.6, 'iron', { tier: 0 });
  // Upper casemate, off-centre, with a wrap of observation slits.
  b.box('casemate', -2.4, 7.1, -0.8, 7.4, 2.6, 7, 'render', { tone: 0.7 });
  b.box('casemate-slab', -2.4, 9.7, -0.8, 8.6, 0.7, 8.2, 'concreteDark');
  for (const side of ['front', 'back', 'left', 'right'] as const) {
    const c = b.face(
        side,
        side === 'left'
          ? 6.1
          : side === 'right'
            ? 1.3
            : side === 'back'
              ? 4.3
              : 2.7,
      ),
      off =
        side === 'front'
          ? -2.4
          : side === 'back'
            ? 2.4
            : side === 'left'
              ? -0.8
              : 0.8;
    c.window(off, 8.3, 5.6, 0.7, 'ribbon');
    c.trim(off, 9, 6.2, 0.2, 0.5, 'concreteDark');
    c.trim(off, 8, 6.2, 0.3, 0.3, 'concreteDark');
  }
  // Slits differ on every side; the long walls carry vertical shuttering ribs.
  for (const [side, plane, slits] of [
    [
      'front',
      5.78,
      [
        [-4.6, 3],
        [4.4, 3.4],
      ],
    ],
    [
      'back',
      5.78,
      [
        [-3.2, 4.2],
        [2.6, 1.6],
        [5, 1.6],
      ],
    ],
    ['left', 6.78, [[2.6, 3.6]]],
    [
      'right',
      6.78,
      [
        [-2.4, 2.6],
        [2.6, 2.6],
      ],
    ],
  ] as const) {
    const f = b.face(side, plane);
    for (const [u, sw] of slits) {
      f.window(u, 4.3, sw, 0.55, 'void', { tier: 0 });
      f.trim(u, 4.85, sw + 0.8, 0.35, 0.7, 'concreteDark', { tier: 0 });
      f.trim(u, 4.05, sw + 0.5, 0.25, 0.34, 'concreteDark');
      f.decal(u, 1.95, sw, 1.85, 'streakA', { out: 0.3 });
    }
  }
  const f = b.face('front', 6.3);
  // Entrance: deep hood, steel door, blast wall standing in front.
  f.mass('door-cheek', 'box', -1.7, 0, 0.7, 5.8, 1.3, 'concreteDark');
  f.mass('door-cheek', 'box', 1.7, 0, 0.7, 5.8, 1.3, 'concreteDark');
  f.window(0, 0, 2.6, 2.6, 'steelDoor', { tier: 0 });
  f.trim(0, 2.7, 2.8, 0.7, 1.2, 'concreteDark', { tier: 0 });
  f.decal(-1.7, 0.6, 0.6, 2, 'hazard', { out: 1.32 });
  f.decal(1.7, 0.6, 0.6, 2, 'hazard', { out: 1.32 });
  b.face('front', 5.78).text(0, 3.9, 2.6, 0.9, 'C-07', { tone: 1.2 });
  b.box('blast-wall', 0.6, 0, 10.2, 6.4, 3.2, 0.8, 'render', { tone: 0.85 });
  b.trim('box', 0.6, 0, 10.2, 6.7, 0.6, 1.1, 'concreteDark', { tier: 1 });
  b.trim('box', 0.6, 3.15, 10.2, 6.7, 0.25, 1.1, 'concreteDark', { tier: 1 });
  const wall = b.face('front', 10.6);
  wall.decal(-1, 0.7, 2.4, 2, 'cross');
  wall.decal(2.2, 0.9, 1.8, 1.8, 'spall');
  rebar(b, 3.4, 3.3, 10.2, [0.9, 0.3], 4, 5);
  // Side blast wall on the north, one end shot away.
  b.box('blast-wall', -9.6, 0, -1.6, 0.8, 3.2, 6.2, 'render', { tone: 0.85 });
  b.box('blast-wall', -9.6, 0, 2.2, 0.8, 1.6, 1.4, 'render', { tone: 0.85 });
  b.face('left', 10).decal(-1.6, 0.6, 3, 2.2, 'spall');
  // Roof gear: vents, cable mast, periscope head, spalled slab corner.
  b.box('vent', 4.6, 7.1, 3.4, 2, 1.1, 2, 'iron');
  b.trim('cylinder', 4.6, 8.2, 3.4, 1.1, 0.8, 1.1, 'rust');
  b.box('vent', 4.4, 7.1, -3.6, 1.4, 1.7, 2.6, 'corrugatedDark');
  b.bar([-4.6, 10.4, -2.6], [-4.6, 17.2, -2.6], 0.22, 'iron', {
    tier: 0,
    round: true,
  });
  for (const [y, l] of [
    [13.4, 1.6],
    [15, 1.2],
    [16.4, 0.8],
  ] as const)
    b.bar([-4.6 - l, y, -2.6], [-4.6 + l, y, -2.6], 0.09, 'iron', { tier: 0 });
  for (const [x, z] of [
    [-6.4, 1.8],
    [-0.4, 1.8],
    [-4.6, -4.6],
  ] as const)
    b.bar([-4.6, 16.4, -2.6], [x, 10.4, z], 0.05, 'iron', { tier: 1 });
  b.trim('cylinder', -0.4, 10.4, 0.8, 0.7, 1.2, 0.7, 'iron', { tier: 0 });
  b.trim('box', -0.4, 11.3, 1.2, 0.8, 0.6, 1.2, 'iron', { tier: 0 });
  const edge = b.face('front', 7);
  edge.decal(-6.6, 5.85, 1.6, 1.2, 'spall');
  edge.decal(3, 5.8, 5, 1.3, 'streakA');
  edge.trim(7, 5.95, 1.8, 0.9, 0.06, 'rust');
  b.model('power', 'electrical-cabinet', 5.2, 0, -7);
  b.stain(1, 0, 8.4, 5, 4, 'damp');
  b.stain(-6, 0, 8, 4, 4, 'crack');
}
/** Raised ore bunkers closing the south end of the main road. */
function stockhouse(k: LevelKit) {
  const b = building(k, 'core', {
      id: 'vesper-stockhouse',
      name: 'STOCKHOUSE / RAISED ORE BUNKERS',
      x: 184,
      z: 77,
      turn: 2,
      w: 39,
      d: 17,
      h: 23,
      roof: 'pitched',
      damage: 0.5,
    }),
    f = b.face('front', 8.3),
    bunker = b.face('front', 8.2),
    bays = 5,
    span = 7,
    left = -19 + 1.2;
  // Local x runs west: bunkers x -17.8..17.2, transfer tower at the far end.
  b.box('back', 0.6, 0, -4, 37, 9.4, 9, 'concreteDark', { tone: 0.85 });
  b.box('bunker', -0.3, 9.4, 0, 35, 5.4, 16.4, 'render', { tone: 0.85 });
  b.trim('box', -0.3, 14.5, 0, 35.8, 0.6, 17.2, 'concreteDark', { tier: 0 });
  b.trim('box', -0.3, 9.2, 0, 35.5, 0.6, 16.9, 'concreteDark', { tier: 0 });
  for (let i = 0; i <= bays; i++) {
    const x = left + i * span;
    b.box('pier', x, 0, 4.4, 1.7, 9.4, 7.8, 'render', { tone: 0.85 });
    f.trim(x, 0, 2.1, 1, 0.2, 'concreteDark', { tier: 0 });
    bunker.shape('shedN', x, 9.4, 1.5, 5.2, 0.9, 'render', {
      tier: 0,
      tone: 0.78,
    });
    f.decal(x, 2, 1.5, 5, i % 2 ? 'streakA' : 'rustStreak', { out: 0.02 });
  }
  for (let i = 0; i < bays; i++) {
    const x = left + (i + 0.5) * span;
    // Sloping hopper front hanging between the piers, gate and chute below.
    b.trim('box', x, 6.6, 6.4, span - 1.8, 0.4, 5.4, 'rust', {
      tier: 0,
      rx: -0.95,
      tone: i % 2 ? 0.8 : 1,
    });
    b.trim('box', x, 4.5, 4.4, 2.4, 1.1, 1.6, 'iron', { tier: 0 });
    b.face('front', 0.5).window(
      x,
      0,
      span - 1.9,
      5.4,
      i === 3 ? 'shutter' : 'void',
      {
        tier: 0,
      },
    );
    // Bay 2 streaks only below the name board.
    if (i !== 1)
      bunker.decal(x, 9.6, 4.6, i === 2 ? 1.4 : 4.2, 'streakA', { tone: 0.9 });
    if (i !== 2)
      b.stain(x, 0, 6.6, 5, 5, i % 2 ? 'oilB' : 'scorch', { spin: i });
  }
  b.model('car', 'flat-wagon', left + 0.5 * span, 0, 3.8, {
    quarter: 0,
    scale: 0.55,
  });
  b.model('spill', 'rubble', left + 3.5 * span, 0, 4, { scale: 1.3 });
  // Conveyor gallery over the bunkers: sheeted, half its east end stripped.
  b.box('gallery', 3.4, 15.1, -1.5, 27.4, 3.6, 7.4, 'corrugated', {
    tone: 0.8,
  });
  b.mass(
    'gallery-roof',
    'prismX',
    3.4,
    18.7,
    -1.5,
    28.2,
    2,
    8.4,
    'corrugatedDark',
  );
  const g = b.face('front', 2.2);
  for (const [x, tile] of [
    [-7.6, 'ribbon'],
    [-2.4, 'ribbon'],
    [2.8, 'void'],
    [8, 'ribbon'],
    [13.4, 'gridBroken'],
  ] as const)
    g.opening(x, 16.4, 4.2, 1.4, tile, { frame: 'iron', sill: false });
  g.decal(0, 15.2, 9, 1.6, 'rustStreak');
  bunker.trim(-3.5, 11, 17.4, 2.4, 0.7, 'iron', { tier: 0 });
  bunker.text(-3.5, 11.1, 17, 2.2, 'ORE STOCKHOUSE', { tone: 1.1, out: 0.72 });
  // Stripped bays: bare frames marching to the edge.
  for (const x of [-11.6, -14.4, -17.2]) {
    for (const z of [-5, 2]) b.box('frame', x, 15.1, z, 0.4, 3.6, 0.4, 'iron');
    b.bar([x, 18.7, -5], [x, 20.6, -1.5], 0.32, 'iron', { tier: 0 });
    b.bar([x, 20.6, -1.5], [x, 18.7, 2], 0.32, 'iron', { tier: 0 });
    b.bar([x, 18.6, -5], [x, 18.6, 2], 0.28, 'iron', { tier: 0 });
  }
  for (const [z, y] of [
    [-5, 18.7],
    [2, 18.7],
    [-1.5, 20.6],
  ] as const)
    b.bar([-10.4, y, z], [-17.8, y - (z === 2 ? 0.9 : 0), z], 0.26, 'rust', {
      tier: 0,
    });
  handrail(
    b,
    [
      [-17.6, 7.9],
      [16.8, 7.9],
    ],
    15.1,
  );
  transferTower(b);
}
/** Tall sheeted tower at the west end with a headframe above the wall line. */
function transferTower(b: Arch) {
  const x = 20.6,
    w = 7,
    z = -0.6,
    d = 12;
  b.box('tower-base', x, 0, z, w, 6, d, 'render', { tone: 0.85 });
  b.box('tower', x, 6, z, w - 0.4, 14.6, d - 0.4, 'corrugatedDark');
  b.mass('tower-roof', 'shedS', x, 20.6, z, w + 0.6, 2.4, d + 0.8, 'slate');
  const f = b.face('front', z + d / 2 - 0.2),
    side = b.face('right', x + w / 2 - 0.2);
  f.window(x, 0, 3.4, 3.6, 'shutter', { out: 0.23 });
  f.trim(x, 3.6, 4.4, 0.4, 0.5, 'concreteDark');
  course(b, x, 5.7, z, w, 0.5, d, 0.25, 'concreteDark');
  const base = b.face('right', x + w / 2);
  base.trim(-z, 0, d + 0.2, 0.9, 0.3, 'concreteDark', { tier: 0 });
  for (const u of [-5.4, -1.8, 1.8, 5.4])
    base.trim(-z + u, 0.9, 1.1, 4.8, 0.34, 'render', { tier: 0, tone: 0.72 });
  base.window(-z - 3.6, 1.6, 2, 2.6, 'bricked');
  door(base, -z, 2, 2.6, 'steelDoor', { width: 2.5, head: 0.3 });
  base.window(-z + 3.6, 1.6, 2, 2.6, 'louvre');
  for (const [y, tile] of [
    [7.4, 'gridBroken'],
    [11.6, 'louvre'],
    [15.8, 'grid'],
  ] as const) {
    f.opening(x + 0.6, y, 3.2, 2.4, tile, { frame: 'iron', proud: 0.1 });
    side.opening(-z, y + 1, 4.4, 2, tile, { frame: 'iron', proud: 0.1 });
  }
  ladder(b, x - 2.4, 3, 20.6, z + d / 2 + 0.1, [0, 1]);
  trestle(b, x, z - 2, 3.4, 3.4, 20.6, 29.6, 0.4, 'iron', {
    panel: 3,
    from: 23,
  });
  b.trim('box', x, 29.4, z - 2, 4.6, 0.5, 4.6, 'iron', { tier: 0 });
  b.trim('cylinderX', x, 29.7, z - 2, 0.5, 2.6, 2.6, 'rust', { tier: 0 });
}
