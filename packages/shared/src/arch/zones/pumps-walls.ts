import type { LevelKit } from '../../level-kit';
import type { Arch, Turn } from '../builder';
import { building, wallFrame } from '../registry';
import {
  TAU,
  archBand,
  archGlass,
  boss,
  domeCap,
  drum,
  facet,
  hoop,
  oculus,
  pier,
  plinthDoor,
  roundArch,
  run,
} from './pumps-kit';
import { pipeRun, main, wallMain } from './pumps-pipes';
import { pressureTower } from './pumps-pressure';
import {
  arcade,
  coolerBlock,
  hoistTower,
  pipeWall,
  silos,
  weir,
} from './pumps-frontage';
/** Faces of the walls that bound the district. */
const WEST = -58.5,
  EAST = 58.5,
  NORTH = -246,
  SOUTH = -111.5,
  DIVIDE = 3.5;
export function buildWalls(k: LevelKit): void {
  const at = (name: string, x: number, z: number, turn: Turn) =>
    wallFrame(k, `pumps/${name}`, 'pumps', x, z, turn);
  westWall((n, z) => at(n, WEST, z, 1));
  eastWall((n, z) => at(n, EAST, z, 3));
  northWall((n, x) => at(n, x, NORTH, 0));
  southWall((n, x) => at(n, x, SOUTH, 2));
  boosterHouse(k);
  dividerWest((n, z) => at(n, -DIVIDE, z, 3));
  dividerEast((n, z) => at(n, DIVIDE, z, 1));
  pressureTower(at('pressure-tower', 0, -144.4, 0));
}
type Place = (name: string, along: number) => Arch;
/** Local +x runs north on this side. */
function westWall(on: Place) {
  pipeWall(on('west-wash', -237), 17, {
    strips: 3,
    panels: [[0, 5, 2.6, 3, 'louvre']],
    risers: [-6.6],
  });
  arcade(on('west-arcade', -198), {
    w: 27,
    bays: ['glass', 'patch', 'eye', 'glass', 'blind'],
    spring: 14.2,
    h: 21,
    depth: 1.2,
    finish: 'brickPale',
    crest: [2],
  });
  wallMain(on('west-arcade-main', -198), -13, 13, 4.5, 0.7, 1.75, 'steelPale');
  silos(
    on('west-silos', -168),
    [
      [-8.4, 3.2, 20.5],
      [-1.2, 3.4, 27.4],
      [6.2, 3, 23.4],
    ],
    'render',
  );
  hoistTower(on('west-hoist', -148.4), 6, 4.2, 31, true);
  pipeWall(on('west-digester-wall', -128), 32, {
    strips: 5,
    mains: [[17.4, 0.8]],
    panels: [
      [-12.4, 13, 3, 3.4, 'gridBroken'],
      [-6.2, 13, 3, 3.4, 'bricked'],
      [6.2, 13, 3, 3.4, 'grid'],
    ],
    risers: [0.6, 13.4],
  });
}
/** Local +x runs south on this side. */
function eastWall(on: Place) {
  silos(
    on('east-silos', -237),
    [
      [-5.2, 3.4, 25.8],
      [2.2, 3.2, 21.6],
    ],
    'concrete',
  );
  arcade(on('east-arcade', -217.6), {
    w: 21,
    bays: ['louvre', 'glass', 'glass', 'outfall'],
    spring: 16,
    h: 24,
    depth: 1.1,
    finish: 'render',
    crest: [1, 2],
  });
  const back = on('east-condenser-wall', -186.6);
  pipeWall(back, 38, {
    strips: 6,
    mains: [
      [15.4, 1],
      [20.6, 0.6],
    ],
    panels: [
      [-15.4, 6, 3.4, 4, 'louvre'],
      [-9.25, 6, 3.4, 4, 'bricked'],
      [3.1, 6, 3.4, 4, 'louvre'],
      [9.25, 6, 3.4, 4, 'louvre'],
    ],
    risers: [-3.4, 3.2, 15.4],
  });
  // Relief stacks with cowls lift the skyline behind the frame.
  for (const [u, h] of [
    [-11.5, 4.6],
    [-8.4, 3],
    [9.6, 5.4],
  ] as const) {
    back.box('stack-seat', u, 25, -0.75, 2.6, 0.9, 1.5, 'concrete');
    back.trim('cylinder', u, 25.9, -0.75, 1.3, h - 1, 1.3, 'rust', { tier: 0 });
    back.trim('cone', u, 24.9 + h, -0.75, 2.1, 0.8, 2.1, 'iron', { tier: 1 });
  }
  coolerBlock(on('east-cooler', -156.4), 3, 13.4);
  pipeWall(on('east-cooler-wall', -156.4), 18, {
    strips: 2,
    panels: [],
    mains: [[19, 0.8]],
    top: 24.8,
  });
  hoistTower(on('east-hoist', -142), 5.4, 3.8, 29.4, false);
  weir(
    on('east-weir', -124.4),
    23,
    [
      [-7.2, 5.4, 2.6],
      [7.2, 7, 3],
    ],
    17,
  );
  const crown = on('east-weir-crown', -124.4);
  for (const u of [-9.4, -3.1, 3.1, 9.4])
    crown.face('front', 0).trim(u, 17.2, 1.2, 7, 0.4, 'render', { tier: 0 });
  for (const u of [-6.25, 0, 6.25])
    oculus(crown.face('front', 0), u, 20.8, 2.6, u ? 'grid' : 'bricked');
  crown.face('front', 0).trim(0, 24.2, 22, 0.8, 0.55, 'trim', { tier: 0 });
}
/** Local +x runs east on this side. */
function northWall(on: Place) {
  culvert(on('north-culvert', -10.6));
  arcade(on('north-arcade-west', 13.2), {
    w: 17,
    bays: ['glass', 'eye', 'patch'],
    spring: 14.6,
    h: 21.6,
    depth: 0.9,
    finish: 'brickPale',
  });
  const p = on('north-pediment', 29);
  pipeWall(p, 13, {
    strips: 2,
    panels: [
      [-3, 13.4, 2.8, 4.4, 'sash'],
      [3, 13.4, 2.8, 4.4, 'sashBroken'],
    ],
  });
  const f = p.face('front', 0);
  f.trim(0, 24.4, 13.4, 1.8, 1.1, 'brickPale', { tier: 0 });
  f.shape('archFill', 0, 26.2, 13, 5.4, 0.9, 'brickPale', { tier: 0 });
  archBand(f, 0, 26.1, 13.8, 5.9, 1.3, 'trim', { tier: 0, thick: 0.8 });
  oculus(p.face('front', 0.92), 0, 28.6, 2.6, 'void', { proud: 0.4 });
  f.text(0, 24.6, 10, 1.3, 'VALE WATER & GAS', { out: 1.13 });
  arcade(on('north-arcade-east', 46.6), {
    w: 21,
    bays: ['blind', 'louvre', 'eye', 'glass'],
    spring: 13.4,
    h: 22.6,
    depth: 1.1,
    finish: 'render',
    crest: [0],
  });
}
/** Great barred culvert that closes the north-west yard. */
function culvert(a: Arch) {
  const f = a.face('front', 0),
    d = 1.6,
    out = a.face('front', d);
  for (const s of [-1, 1]) {
    f.mass('pylon', 'box', s * 5.1, 0, 2, 11.2, d, 'concrete');
    pier(f, s * 5.1, 1.3, 9.6, d + 0.3, 'render');
    a.trim('ball', s * 5.1, 11.5, d / 2, 1.5, 1.5, 1.5, 'trim', { tier: 1 });
    a.trim('cylinder', s * 5.1, 11.2, d / 2, 1.1, 0.5, 1.1, 'trim');
  }
  roundArch(f, 0, 0, 3.6, 9.4, 8.2, d, 'render', { proud: 0.2 });
  f.window(0, 0, 6.8, 7.6, 'void');
  for (let i = -5; i <= 5; i++) {
    const u = i * 0.62,
      h = 3.6 + Math.sqrt(Math.max(0, 3.4 ** 2 - u * u));
    a.box('bar', u, 0.4, 0.8, 0.14, i === 2 ? 2.9 : h - 0.4, 0.14, 'rust');
  }
  a.box('sill', 0, 0, 0.8, 8, 0.34, 1.6, 'concreteDark');
  f.trim(0, 3.4, 7, 0.18, 0.95, 'rust', { tier: 1 });
  f.trim(0, 9.4, 12.6, 1.8, d, 'render', { tier: 0 });
  f.trim(0, 11.2, 13, 0.45, d + 0.4, 'trim', { tier: 0 });
  out.text(0, 9.6, 8.4, 1.2, 'GREAT CULVERT 1864');
  run(out, 0, 9.4, 5, 2, 'streakA');
  pipeWall(a.at(0, 11.6, 0), 13, {
    strips: 2,
    panels: [
      [-3, 3, 2.6, 4.4, 'sashBoarded'],
      [3, 3, 2.6, 4.4, 'bricked'],
    ],
    top: 13.4,
  });
  a.stain(0, 0, 4, 9, 6, 'damp');
}
/** Local +x runs west on this side. */
function southWall(on: Place) {
  pipeWall(on('south-digester-wall', -51.4), 14, {
    strips: 2,
    panels: [[-3.25, 15, 3, 4, 'grid']],
    risers: [5.4],
  });
  weir(
    on('south-weir', -35.6),
    16.6,
    [
      [-4.2, 5.4, 2.4],
      [3.6, 6.6, 3],
    ],
    19.4,
  );
  const crest = on('south-weir-crest', -35.6);
  crest.box('sluice-house', 0, 19.6, 0.9, 7, 7, 3, 'brickPale');
  crest.mass('sluice-roof', 'vaultX', 0, 26.9, 0.9, 7.6, 1.7, 3.8, 'slate');
  crest.box('sluice-eaves', 0, 26.6, 0.9, 7.8, 0.32, 3.8, 'trim');
  const c = crest.face('front', 2.4);
  for (const u of [-2.2, 0, 2.2]) oculus(c, u, 23.4, 1.6, u ? 'grid' : 'void');
  for (const u of [-2.6, 2.6]) {
    crest.box('sluice-corbel', u, 18, 1.2, 0.7, 1.6, 2.2, 'trim');
    crest.bar([u, 19.6, 2.5], [u, 7, 2.5], 0.14, 'rust', { round: true });
  }
  // Behind the shells the wall carries only louvres, one main and a riser.
  const towers = on('south-tower-wall', -9);
  pipeWall(towers, 36, {
    strips: 7,
    mains: [[9, 0.7]],
    panels: [
      [-5, 14, 3, 4, 'louvre'],
      [5, 14, 3, 4, 'louvre'],
    ],
    risers: [-12.9],
  });
  arcade(on('south-corner', 53.2), {
    w: 9.4,
    bays: ['eye', 'patch'],
    spring: 13,
    h: 19.6,
    depth: 0.9,
    finish: 'brickPale',
  });
}
/** BOOSTER HOUSE: barrel roof along the wall, round stair turret at its east
 * end, four unequal bays. */
function boosterHouse(k: LevelKit) {
  const w = 18.4,
    d = 5.4,
    wall = 9.6,
    b = building(k, 'pumps', {
      id: 'vale-booster-house',
      name: 'BOOSTER HOUSE / BARREL AND TURRET',
      x: 18.4,
      z: SOUTH - d / 2,
      turn: 2,
      w,
      d,
      h: 21,
      roof: 'pitched',
    }),
    f = b.face('front', d / 2);
  // Local +x runs west; the turret stands at the gate end.
  b.box('body', 0, 0, 0, w, wall, d, 'brickPale');
  b.box('base', 0, 0, 0.12, w + 0.3, 1.1, d + 0.24, 'concreteDark');
  b.box('eaves', 0, wall, 0.1, w + 0.6, 0.45, d + 0.8, 'trim');
  b.mass('roof', 'vaultX', 0, wall + 0.45, 0, w + 0.2, 3.6, d + 0.3, 'slate');
  for (const x of [-9.2, -3, 3.2, 9.2])
    b.mass('roof-rib', 'vaultX', x, wall + 0.45, 0, 0.35, 3.8, d + 0.6, 'trim');
  for (const [x, h] of [
    [-6, 1.7],
    [0.2, 1.7],
    [6.2, 2.5],
  ] as const) {
    b.trim('cylinder', x, wall + 3.6, 0, 1.5, h, 1.5, 'steelPale', { tier: 0 });
    b.trim('cone', x, wall + 3.6 + h, 0, 2.2, 0.8, 2.2, 'iron', { tier: 1 });
  }
  for (const u of [-9, -3, 3.2, 9]) pier(f, u, 0.9, wall, 0.4, 'brickPale');
  roundArch(f, -6, 0, 3.4, wall - 0.5, 4.4, 0.3, 'brickPale');
  plinthDoor(f, -6, 3.6, 3.3, 'shutter', 0.26);
  f.window(-6, 3.4, 3.6, 1.8, 'grid');
  f.trim(-6, 3.25, 4.2, 0.24, 0.4, 'iron', { tier: 1 });
  roundArch(f, 0.1, 1.1, 4.6, wall - 0.5, 4.6, 0.3, 'brickPale');
  archGlass(f, 0.1, 2.2, 4.6, 4.6, ['gridBroken', 'grid']);
  oculus(f, 6.2, 5.8, 2.4, 'gridBroken');
  plinthDoor(f, 6.2, 1.5, 2.6, 'steelDoor', 0.26);
  f.trim(6.2, 2.75, 2.4, 0.22, 0.9, 'concrete', { tier: 1 });
  f.text(0.1, 8.1, 4.6, 0.9, 'BOOSTER HOUSE', { out: 0.32, plate: true });
  for (const u of [-3, 3.2, 9]) run(f, u, 9, 0.9, 5, 'streakA', 0.42);
  const x = -11.1,
    z = 0.4;
  drum(b, 'turret', x, 0, z, 2.2, 15.6, 'render', { foot: 'concreteDark' });
  for (const y of [9.4, 14.9]) hoop(b, x, y, z, 2.36, 0.4, 'trim', 1);
  for (let i = 0; i < 4; i++) {
    // Winding away from the roof that the turret stands against.
    const g = facet(b, x, z, 2.12, TAU / 24 - i * 0.5236);
    g.window(0, 3.4 + i * 2.9, 0.75, 1.9, i === 2 ? 'sashBroken' : 'sash');
    g.trim('box', 0, 3.2 + i * 2.9, 1.05, 0.2, 0.22, 'trim', { tier: 2 });
  }
  domeCap(b, x, 15.6, z, 2.2, 2.4, 'steelPale');
  // Wall above the roof: blind roundels and the delivery main.
  const back = b.face('front', -d / 2);
  for (const u of [-6, 0.2, 6.4])
    oculus(back, u, 18.6, 3, u === 0.2 ? 'bricked' : 'grid');
  for (const u of [-9.2, -2.9, 3.3, 9.2])
    back.trim(u, 13.8, 0.9, 9.8, 0.34, 'render', { tier: 0 });
  back.trim(0, 23.6, w + 1, 0.8, 0.5, 'trim', { tier: 0 });
  b.model('pump', 'pump-set', 2.6, 0, 4.6);
  b.model('board', 'gauge-board', 8.6, 0, 3.8);
  b.stain(-6, 0, 5, 6, 4, 'oilA');
  b.stain(3, 0, 5.4, 6, 4, 'oilB');
}
/** Divider, west face. Local +x runs south. */
function dividerWest(on: Place) {
  retorts(on('divider-retorts', -236.6));
  arcade(on('divider-arcade', -219.6), {
    w: 17,
    bays: ['patch', 'glass', 'louvre'],
    spring: 13.6,
    h: 20.4,
    depth: 1.3,
    finish: 'render',
    crest: [1],
  });
  pipeWall(on('divider-gap', -205), 9.6, {
    strips: 1,
    panels: [[0, 6.4, 3.4, 5, 'gridBroken']],
    mains: [[15, 0.9]],
    top: 21.6,
  });
  gallery(on('divider-gallery', -158.6));
}
/** Three round-gabled retort vaults with their ascension pipes. */
function retorts(a: Arch) {
  const f = a.face('front', 4);
  a.box('retort-house', 0, 0, 2, 16, 6.4, 4, 'brickSoot');
  a.box('retort-base', 0, 0, 2.1, 16.4, 1, 4.2, 'concreteDark');
  for (const [i, u] of [-5.3, 0, 5.3].entries()) {
    a.mass('retort-vault', 'vaultZ', u, 6.4, 2, 5.2, 2.6, 4.2, 'slate');
    archBand(f, u, 6.35, 5.3, 2.75, 0.45, 'trim');
    // Three iron mouths each, one door gone.
    for (const [du, y] of [
      [-1.1, 2.6],
      [1.1, 2.6],
      [0, 4.9],
    ] as const) {
      const gone = i === 1 && y > 4;
      boss(f, 'cylinder', u + du, y, 1.7, -0.02, 0.16, 'iron', 2);
      boss(
        f,
        'cylinder',
        u + du,
        y,
        1.35,
        -0.02,
        gone ? 0.2 : 0.3,
        gone ? 'concreteDark' : 'rust',
        2,
      );
      f.trim(u + du, y - 0.07, 1.5, 0.14, 0.34, 'iron', { tier: 2 });
      f.decal(u + du, y + 0.4, 1.7, 2, 'soot');
    }
    for (const s of [-0.55, 0.55])
      pipeRun(
        a,
        [
          [u + s, 7.4, 3.4],
          [u + s, 12.4 + i, 3.4],
          [u + s, 12.4 + i, 0.2],
        ],
        0.42,
        'rust',
        { tier: 1, joint: 3 },
      );
    run(f, u + 2.6, 6, 1.2, 4, 'rustStreak');
  }
  wallMain(a, -8, 8, 15.6, 1.2, 1.2, 'plate', { every: 4 });
  pipeWall(a.at(0, 0, 0), 16, { strips: 3, panels: [], top: 21.6 });
  // Exhaust flues break the wall head.
  for (const [u, h] of [
    [-6, 6],
    [-3.6, 4],
    [5.4, 7.4],
  ] as const) {
    a.box('flue-seat', u, 22, -1.2, 1.7, 1, 2.2, 'brickSoot');
    a.trim('frustum:0.85', u, 23, -1.2, 1.2, h - 1, 1.2, 'brickSoot', {
      tier: 0,
    });
    a.trim('cylinder', u, 21.8 + h, -1.2, 1.3, 0.4, 1.3, 'iron', { tier: 1 });
  }
  a.stain(0, 0, 6, 14, 5, 'oilB');
  a.stain(-3, 0, 5.4, 6, 4, 'scorch');
}
/** Covered inspection gallery on raking brackets, with one bay torn out. */
function gallery(a: Arch) {
  const f = a.face('front', 0),
    y = 11,
    out = a.face('front', 3.4);
  pipeWall(a, 31, {
    strips: 5,
    panels: [
      [-4.9, 4.6, 2, 4.2, 'sash'],
      [6, 4.6, 3, 4.2, 'gridBroken'],
    ],
    top: 21.6,
  });
  for (const [u, w] of [
    [-6.6, 17],
    [11.8, 7],
  ] as const) {
    a.box('gallery', u, y, 1.7, w, 4, 3.4, 'steelPale');
    a.box('gallery-floor', u, y - 0.3, 1.75, w + 0.3, 0.3, 3.7, 'iron');
    a.mass(
      'gallery-roof',
      'vaultX',
      u,
      y + 4,
      1.7,
      w + 0.4,
      1.5,
      3.8,
      'corrugatedDark',
    );
    const n = Math.round(w / 3.4);
    for (let i = 0; i < n; i++) {
      const c = u + ((i + 0.5) / n - 0.5) * w;
      out.window(
        c,
        y + 1.3,
        2.7,
        1.6,
        (['ribbon', 'gridBroken', 'ribbon', 'louvre'] as const)[i % 4]!,
      );
      out.trim(c - w / n / 2, y, 0.16, 4, 0.12, 'iron', { tier: 1 });
    }
    out.trim(u, y + 1.05, w, 0.2, 0.18, 'iron', { tier: 1 });
    run(out, u + 1, y + 1.1, w * 0.4, 1.1, 'rustStreak');
  }
  // Torn bay: bent floor beams and dangling sheets.
  a.bar([1.8, y - 0.1, 2.8], [5, y - 0.9, 2.6], 0.24, 'rust', { tier: 0 });
  a.bar([8.4, y - 0.1, 0.8], [5.6, y - 0.5, 1], 0.24, 'rust', { tier: 0 });
  a.trim('box', 2.4, y - 1.6, 3.1, 1.6, 3, 0.08, 'corrugatedDark', {
    rz: 0.2,
    tier: 0,
  });
  a.bar([1.8, y + 4.2, 1.7], [4.4, y + 3.2, 1.8], 0.2, 'rust', { tier: 1 });
  for (const u of [-14.6, -10.6, -6.6, -2.6, 1.4, 8.8, 14.8]) {
    a.bar([u, y - 4.6, 0], [u, y - 0.2, 3.2], 0.34, 'iron', { tier: 0 });
    a.bar([u, y - 2.4, 0], [u, y - 0.2, 1.6], 0.2, 'iron', { tier: 2 });
    f.trim(u, y - 5.4, 0.7, 1.2, 0.36, 'trim', { tier: 1 });
  }
  // Two settling tanks on the wall head feed the gallery.
  for (const [u, r, h] of [
    [-9, 2.2, 4.4],
    [-3.4, 1.7, 3.4],
  ] as const) {
    a.box('tank-seat', u, 22, -1.9, r * 2.1, 0.5, 3.4, 'concrete');
    drum(a, 'head-tank', u, 22.5, -1.9, r, h, 'plate');
    a.trim('cone', u, 22.5 + h, -1.9, r * 2.15, 1, r * 2.15, 'slate', {
      tier: 0,
    });
    hoop(a, u, 23.4, -1.9, r + 0.06, 0.16, 'iron');
    pipeRun(
      a,
      [
        [u, 23, r - 1.9],
        [u, 23, 0.8],
        [u, 16.3, 0.8],
      ],
      0.4,
      'rust',
      { tier: 1, joint: 2.4 },
    );
  }
  main(
    a,
    [
      [-13, y, 1.4],
      [-13, 0.2, 1.4],
    ],
    0.9,
    'steelPale',
    { joint: 2.8 },
  );
  main(
    a,
    [
      [12.6, y, 1.4],
      [12.6, 0.2, 1.4],
    ],
    0.7,
    'rust',
    { joint: 2.8 },
  );
  f.window(0, 0, 2.2, 2.7, 'steelDoor');
  f.trim(0, 2.7, 3, 0.26, 1, 'concrete', { tier: 1 });
  f.trim(2.7, 17.6, 11.4, 2.1, 0.4, 'iron', { tier: 0 });
  f.text(2.7, 17.8, 11.2, 1.7, 'VALE CONDENSERS', { out: 0.42 });
  a.model('heads', 'valve-station', -8.4, 0, 1.6);
  a.stain(-10, 0, 3, 8, 4, 'damp');
  a.stain(8, 0, 3, 7, 4, 'oilB');
}
/** Divider, east face. Local +x runs north. */
function dividerEast(on: Place) {
  arcade(on('divider-east-arcade', -161), {
    w: 30,
    bays: ['outfall', 'glass', 'blind', 'patch'],
    spring: 11,
    h: 19,
    depth: 1.2,
    finish: 'brickPale',
    crest: [1],
  });
  const n = on('divider-east-north', -223.4);
  pipeWall(n, 45, {
    strips: 7,
    mains: [
      [8, 0.9],
      [9.4, 0.5],
    ],
    panels: [
      [-6.3, 13, 3.4, 4.6, 'bricked'],
      [6.3, 13, 3.4, 4.6, 'louvre'],
      [12.6, 13, 3.4, 4.6, 'grid'],
    ],
    risers: [-9.5, 9.7],
    top: 21.6,
  });
  silos(
    on('divider-east-silos', -207.4),
    [
      [-2.6, 2.2, 18],
      [2.6, 2.2, 25.4],
    ],
    'render',
  );
}
