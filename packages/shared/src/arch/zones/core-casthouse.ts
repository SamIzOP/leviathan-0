import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import type { WindowTile } from '../finishes';
import { building } from '../registry';
import {
  blindArch,
  buttress,
  course,
  gableRoof,
  handrail,
  ladder,
  main,
  lancet,
} from './core-kit';
import { castHouseRuin } from './core-casthouse-ruin';
/** The hall swallows the 22 m divider (x 134..146): nave walls stand against
 * both its faces and the roof spans over it. Local x is world x - 140, local z
 * is world z - 12, so the east front is the `right` face. */
const N = -26,
  S = 26,
  BAY = 52 / 6,
  EAVES = 22;
const bayZ = (i: number) => N + BAY * (i + 0.5);
export function buildCastHouse(k: LevelKit) {
  const b = building(k, 'core', {
    id: 'vesper-cast-house',
    name: 'VESPER CAST HOUSE / MONITOR HALL',
    x: 140,
    z: 12,
    w: 37,
    d: 64,
    h: 33,
    roof: 'collapsed',
    hero: true,
    damage: 0.7,
  });
  nave(b);
  eastAisle(b);
  westAisle(b);
  southGable(b);
  castHouseRuin(b);
}
/** High hall: brick nave, clerestory, slate roof and a louvred monitor. */
function nave(b: Arch) {
  for (const s of [-1, 1]) {
    b.box('nave', s * 8.5, 0, 0, 5, EAVES, S - N, 'brickSoot', { tone: 1 });
    b.trim(
      'box',
      s * 11.05,
      EAVES - 0.9,
      0,
      0.5,
      0.9,
      S - N + 0.4,
      'concrete',
      {
        tier: 0,
        tone: 0.75,
      },
    );
  }
  gableRoof(b, 0, EAVES, 0, 22, 6.2, S - N, 'brickSoot', 'corrugatedDark', {
    over: 1.1,
    tone: 0.95,
  });
  // Rafters show through the sheeting as standing ribs; patches where it blew off.
  const slope = Math.atan2(6.2, 11);
  for (let i = 0; i <= 6; i++)
    for (const s of [-1, 1])
      b.bar(
        [s * 12, EAVES - 0.1, N + BAY * i],
        [s * 3.6, 26.6, N + BAY * i],
        0.3,
        'iron',
        { tier: 0 },
      );
  for (const [x, z, w, d, rust] of [
    [8.6, -17, 4.2, 5.5, true],
    [6.6, 3, 5, 3.2, false],
    [9.4, 15, 3, 6.4, true],
    [-8, 8, 4.6, 5, true],
    [-7, -14, 5, 4, false],
  ] as const)
    b.trim(
      'box',
      x,
      EAVES + 6.2 - Math.abs(x) * (6.2 / 11) + 0.32,
      z,
      w,
      0.14,
      d,
      rust ? 'rust' : 'corrugated',
      { tier: 0, rz: -Math.sign(x) * slope },
    );
  // Monitor: sides alternate louvres, torn openings and blanking plates.
  b.box('monitor', 0, 26, 1.5, 7.4, 4.3, 45, 'corrugatedDark');
  gableRoof(b, 0, 30.3, 1.5, 7.4, 1.9, 45, 'corrugatedDark', 'slate', {
    over: 0.9,
    thick: 0.24,
  });
  const tiles: WindowTile[][] = [
    ['louvre', 'louvre', 'void', 'louvre', 'shutter', 'louvre', 'gridBroken'],
    ['louvre', 'void', 'louvre', 'louvre', 'gridBroken', 'louvre', 'shutter'],
  ];
  for (const [n, side] of (['right', 'left'] as const).entries()) {
    const f = b.face(side, 3.7);
    tiles[n]!.forEach((tile, i) => {
      const u = (i - 3) * 6.1 - (n ? -1.5 : 1.5);
      f.window(u, 27.5, 5, 2.3, tile);
      f.trim(u + 3.05, 27, 0.4, 3.2, 0.2, 'iron');
    });
    f.trim(n ? 1.5 : -1.5, 27.1, 45, 0.25, 0.4, 'iron', { tier: 0 });
    f.trim(n ? 1.5 : -1.5, 29.9, 45, 0.3, 0.5, 'iron', { tier: 0 });
  }
  // Roof cowls, one of them snapped off.
  for (const [z, h] of [
    [-14, 1.9],
    [-3, 1.9],
    [8, 0.7],
    [17, 1.9],
  ] as const) {
    b.trim('cylinder', 0, 31.6, z, 1.7, h, 1.7, 'rust', { tier: 0 });
    if (h > 1)
      b.trim('cone', 0, 31.6 + h, z, 2.7, 0.8, 2.7, 'iron', { tier: 0 });
  }
  clerestory(b);
}
function clerestory(b: Arch) {
  const east: (WindowTile | 'pair' | undefined)[] = [
      'gridBroken',
      undefined, // the frontispiece stands here
      undefined,
      'pair',
      'gridBroken',
      'grid',
    ],
    west: (WindowTile | 'pair')[] = [
      'pair',
      'grid',
      'gridBroken',
      'pair',
      'louvre',
      'grid',
    ];
  for (const [side, list, y] of [
    ['right', east, 14.9],
    ['left', west, 15.6],
  ] as const) {
    const f = b.face(side, 11),
      h = 20.6 - y,
      // The aisle roof meets the east wall just under the sills.
      streak = side === 'right' ? 0.9 : 1.7;
    list.forEach((tile, i) => {
      if (!tile) return;
      const u = side === 'right' ? -bayZ(i) : bayZ(i);
      if (tile === 'pair')
        for (const s of [-1, 1])
          f.opening(u + s * 1.7, y, 2.3, h, s > 0 ? 'sashBroken' : 'sash', {
            frame: 'concreteDark',
          });
      else f.opening(u, y, 5.6, h, tile, { frame: 'concreteDark' });
      f.decal(
        u + (i % 2 ? 1 : -1),
        y + 0.1 - streak,
        4,
        streak,
        i % 2 ? 'rustStreak' : 'streakA',
      );
    });
    for (let i = 0; i <= 6; i++) {
      const u = N + BAY * i;
      f.trim(u * 0.985, 11, 1.3, 10.2, 0.45, 'brickSoot', { tier: 0 });
    }
  }
}
/** East front: a row of tapping arches between battered buttresses. Bays 1 and
 * 2 rise through the eaves as a crow-stepped frontispiece. */
function eastAisle(b: Arch) {
  const front = 18,
    head = 11.6,
    f = b.face('right', front),
    inner = b.face('right', 15.2);
  b.box('aisle', 13.1, 0, 0, 4.2, head, S - N, 'concreteDark');
  for (const [z0, z1] of [
    [N, N + BAY],
    [0, S],
  ] as const) {
    const mid = (z0 + z1) / 2,
      len = z1 - z0;
    b.box('spandrel', 16.6, 6.2, mid, 2.8, head - 6.2, len, 'brickSoot');
    b.mass(
      'aisle-roof',
      'shedW',
      14.6,
      head,
      mid,
      7.6,
      2.5,
      len,
      'corrugatedDark',
    );
    b.trim('box', 17.75, head - 0.45, mid, 1.3, 0.6, len, 'render', {
      tier: 0,
    });
    f.trim(-mid, 5.9, len, 0.3, 0.16, 'render', { tone: 0.8 });
  }
  for (const [z, w] of [
    [N + 0.67, 1.34],
    [N + BAY - 0.67, 1.34],
    [0.67, 1.34],
    [BAY, 2.66],
    [BAY * 2, 2.66],
    [S - 0.67, 1.34],
  ] as const) {
    b.box('pier', 16.6, 0, z, 2.8, 6.2, w, 'brickSoot');
    buttress(f, -z, w > 2 ? 2 : 1.4, 11, 2.2, 'render', { tone: 0.85 });
  }
  // Every arch has its own history.
  for (const [i, fill] of [
    [0, 'void'],
    [3, 'void'],
    [4, 'shutter'],
  ] as const) {
    const u = -bayZ(i);
    blindArch(f, u, 0, 6, 9.4, {
      headOnly: true,
      frame: 'render',
      proud: 0.34,
    });
    inner.window(u, 0, 6, 6.2, fill, { tier: 0 });
    f.decal(u, 8.4, 7.4, 3.2, 'soot', { out: 0.42 });
    f.decal(u + (i % 2 ? 2.4 : -2.4), 4, 2.4, 4, 'scorch', { out: 0.4 });
  }
  // Sliding fire door hung half across arch 3 on its rail.
  f.trim(-bayZ(3), 9.7, 9, 0.3, 0.3, 'iron');
  b.box('fire-door', 15.5, 0, bayZ(3) - 2, 0.5, 5.6, 2.1, 'rust');
  b.model('spilled', 'rebar-rubble', 16.9, 0, bayZ(0), { quarter: 1 });
  b.model('winch', 'winch', 16.6, 0, bayZ(4) + 1.6, { quarter: 1 });
  // South bay is the keeper's stair: door, slit windows, no arch.
  b.box('stair-bay', 16.6, 0, bayZ(5), 2.6, 6.2, 6.1, 'brickSoot');
  const u5 = -bayZ(5),
    stair = b.face('right', 17.9);
  stair.window(u5 + 1.2, 0, 1.9, 2.6, 'steelDoor');
  stair.trim(u5 + 1.2, 2.6, 2.7, 0.35, 0.3, 'render');
  stair.trim(u5 + 1.2, 3.5, 3.2, 0.14, 1.3, 'corrugatedDark', { tier: 0 });
  stair.decal(u5 - 1.7, 0.4, 1.8, 1.8, 'bills');
  for (const [du, y] of [
    [-1.9, 2.9],
    [-0.6, 4.2],
  ] as const)
    stair.opening(u5 + du, y, 0.8, 1.5, 'sashBroken', { frame: 'render' });
  f.opening(u5, 7.4, 3.8, 2.4, 'gridBroken', { frame: 'render' });
  frontispiece(b);
  // Gas main along the aisle roof, dropping into the south bay.
  main(
    b,
    [
      [13, 14.8, -0.2],
      [13, 14.8, 22],
      [13, 11.4, 24.4],
    ],
    1,
    'rust',
    5,
  );
  for (const z of [3, 11, 19])
    b.trim('box', 12.6, 12.4, z, 2.4, 2.1, 0.5, 'iron', { tier: 1 });
  for (const [z, w, d] of [
    [21, 6, 7],
    [6, 7, 5],
  ] as const)
    b.stain(21.5, 0, z, w, d, 'oilA');
}
/** Two giant arches, painted name, lancets and a stepped gable. */
function frontispiece(b: Arch) {
  const z0 = N + BAY,
    mid = z0 / 2,
    w = -z0,
    wall = 21,
    f = b.face('right', 19),
    inner = b.face('right', 15.6),
    arches = [z0 + 4.9, -4.9];
  b.box('front-back', 13.3, head0, mid, 4.6, wall - head0, w, 'brickSoot');
  b.box('front-back', 14.4, 0, mid, 2.4, head0, w - 0.1, 'concreteDark');
  b.box('front', 17.3, 8, mid, 3.4, wall - 8, w, 'brickSoot', { tone: 1.12 });
  for (const [z, d] of [
    [z0 + 1.1, 2.2],
    [mid, 2.13],
    [-1.1, 2.2],
  ] as const)
    b.box('front-pier', 17.3, 0, z, 3.4, 8, d, 'brickSoot', { tone: 1.12 });
  for (const [i, z] of arches.entries()) {
    blindArch(f, -z, 0, 5.4, 10.7, {
      headOnly: true,
      frame: 'render',
      proud: 0.34,
    });
    inner.window(-z, 0, 5.4, 8, i ? 'bricked' : 'void', { tier: 0 });
    f.decal(-z, 9.4, 7.5, 4.4, 'soot', { out: 0.42 });
    f.decal(-z + (i ? 2 : -2), 5.4, 2.6, 5, 'scorch', { out: 0.4 });
    // Iron and slag runners come out between kerbs.
    if (i) continue;
    for (const s of [-1, 1])
      b.trim('box', 18.7, 0, z + s * 0.9, 6.2, 0.32, 0.4, 'rust');
    b.stain(22, 0, z, 8, 5, 'scorch', { spin: 1 });
  }
  buttress(f, -(z0 + 1), 1.9, 19, 2.5, 'render', { tone: 0.85 });
  buttress(f, 1, 1.9, 19, 2.5, 'render', { tone: 0.85 });
  buttress(f, -mid, 1.9, 10.4, 2.2, 'render', { tone: 0.85 });
  f.trim(-mid, 11.2, w - 3.6, 0.35, 0.3, 'render', { tier: 0 });
  f.text(-mid, 13.6, 12, 3, 'VESPER', { tone: 1.2 });
  f.text(-mid, 11.7, 12, 1.8, 'CAST HOUSE', { tone: 1.1 });
  f.trim(-mid, 16.9, w - 3.6, 0.35, 0.3, 'render', { tier: 0 });
  for (const [du, h, tile] of [
    [-4.2, 3.6, 'sash'],
    [0, 6, 'sashBroken'],
    [4.2, 3.6, 'sashBoarded'],
  ] as const)
    lancet(f, -mid + du, 17.6, 2.2, h - 1.1, tile, 'render');
  // Cross roof running back into the nave, stepped coping on the gable.
  gableRoof(b, 10.9, wall, mid, w, 6, 16.2, 'brickSoot', 'corrugatedDark', {
    axis: 'x',
    over: 0.3,
  });
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1])
      b.trim(
        'box',
        18.6,
        wall - 0.4 + i * 1.32,
        mid + s * (w / 2 - 0.75 - i * 1.78),
        1.5,
        2.2,
        1.9,
        'render',
        { tier: 0, tone: 0.8 },
      );
  b.trim('box', 18.6, wall + 5.6, mid, 1.7, 2, 1.9, 'render', { tier: 0 });
}
const head0 = 11.6;
/** West side: slag-pot bays under a raised runner gallery, facing the last
 * stretch of road to the furnace. Shorter than the nave. */
function westAisle(b: Arch) {
  const Z0 = N,
    Z1 = 18,
    len = Z1 - Z0,
    mid = (Z0 + Z1) / 2,
    front = 18.4,
    f = b.face('left', front),
    inner = b.face('left', 15.2),
    wall = b.face('left', 16.4);
  b.box('west-back', -13.1, 0, mid, 4.2, 10.6, len, 'concreteDark', {
    tone: 0.8,
  });
  b.box('runner-deck', -15.6, 5.2, mid, 7.2, 0.9, len + 0.6, 'render', {
    tone: 0.85,
  });
  b.box('gallery', -15.8, 6.1, mid, 1.2, 4.5, len, 'corrugatedDark');
  b.mass(
    'west-roof',
    'shedE',
    -15,
    10.6,
    mid,
    8.6,
    3.4,
    len + 1.2,
    'corrugatedDark',
  );
  const bays = 5,
    span = len / bays;
  for (let i = 0; i <= bays; i++) {
    const end = i === 0 ? 1 : i === bays ? -1 : 0,
      z = Z0 + span * i + end * 0.8;
    b.box('west-pier', -16.8, 0, z, 3.2, 5.2, end ? 1.6 : 2, 'render', {
      tone: 0.85,
    });
    f.trim(z, 0, end ? 1.9 : 2.3, 0.8, 0.2, 'concreteDark');
    f.decal(z, 1.4, end ? 1.5 : 1.9, 3, i % 3 === 1 ? 'spall' : 'streakA');
    // Stanchion and knee brace carrying the gallery roof.
    b.trim('box', -18.7, 6.1, z, 0.45, 4.7, 0.45, 'iron', { tier: 0 });
    b.bar([-18.7, 8.8, z], [-16.4, 10.6, z], 0.24, 'iron');
  }
  for (let i = 0; i < bays; i++) {
    const z = Z0 + span * (i + 0.5),
      w = span - 2;
    inner.window(z, 0, w, 5.2, i === 1 ? 'bricked' : 'void', { tier: 0 });
    // Pot rails run in, a scorched lip hangs over.
    if (i !== 1) {
      for (const s of [-0.8, 0.8])
        b.trim('box', -17.2, 0, z + s, 3.8, 0.14, 0.16, 'iron', { tier: 2 });
      b.stain(-18.6, 0, z, 4.4, 5.4, i % 2 ? 'scorch' : 'oilB', { spin: i });
    }
    f.decal(z, 5.1, w, 1, 'soot', { out: 1.07 });
    const tile = (['gridBroken', 'shutter', 'grid', 'void', 'louvre'] as const)[
      i
    ]!;
    wall.window(z, 7.2, w - 1, 2.6, tile);
    wall.trim(z, 9.8, w - 0.6, 0.25, 0.2, 'iron');
    wall.trim(z, 6.9, w - 0.6, 0.25, 0.25, 'iron');
  }
  b.trim('box', -19.3, 5.05, mid, 0.3, 1.1, len + 0.8, 'rust', { tier: 0 });
  handrail(
    b,
    [
      [-19.1, Z0],
      [-19.1, Z1],
    ],
    6.1,
  );
  b.face('left', 19.45).text(-4, 5.2, 13, 0.85, 'No.1 CAST FLOOR', {});
  // One bay keeps a slag pot; another is choked with rubble.
  b.model('pot', 'vat', -16.9, 0, Z0 + span * 2.5, { tint: 0.3 });
  b.model('fall', 'rebar-rubble', -16.8, 0, Z0 + span * 0.5, { quarter: 1 });
  // Covered runner bridging from the gallery to the furnace cast floor.
  b.box('runner-bridge', -17.2, 5, 21.2, 3.6, 0.9, 6.6, 'render', {
    tone: 0.85,
  });
  b.box('runner-hood', -17.2, 5.9, 21.2, 2.8, 2.1, 6.2, 'rust', { tone: 0.8 });
  b.mass('runner-hood', 'prismZ', -17.2, 8, 21.2, 3.4, 1, 6.6, 'iron');
  // Blank south end of the nave above the runner: soot, a pipe drop, a ladder.
  const nave = b.face('left', 11);
  nave.decal(22, 6, 7, 10, 'soot');
  blindArch(nave, 22.2, 0, 4.6, 9, { fill: 'bricked', frame: 'brickSoot' });
  ladder(b, -11.25, 3, 21, 19.2, [-1, 0]);
}
/** South gable and the divider's end block, turned into the crane abutment. */
function southGable(b: Arch) {
  const f = b.face('front', S);
  f.window(0, EAVES + 0.1, 8.4, 3, 'void', { tier: 0 });
  f.trim(0, EAVES + 3.1, 9.6, 0.5, 0.5, 'concrete', { tier: 0, tone: 0.7 });
  f.shape('archRing', 0, 25.7, 3.4, 1.7, 0.3, 'concrete', { tier: 1 });
  f.shape('archFill', 0, 25.7, 2.8, 1.4, 0.12, 'iron', { tone: 0.3, tier: 1 });
  f.decal(0, 24.6, 11, 4, 'soot', { out: 0.55 });
  for (const s of [-1, 1]) {
    // Nave returns either side of the abutment.
    lancet(
      f,
      s * 8.6,
      13.4,
      2,
      5.6,
      s > 0 ? 'sashBroken' : 'bricked',
      'concreteDark',
    );
    f.trim(s * 10.6, 0, 0.9, EAVES - 0.9, 0.34, 'brickSoot', { tier: 0 });
    f.trim(s * 8.5, EAVES - 0.9, 5.4, 0.9, 0.5, 'concrete', {
      tier: 0,
      tone: 0.75,
    });
  }
  // East aisle end: wagon door under a hood, lunette above.
  f.window(14.6, 0, 3.8, 4.2, 'shutter');
  for (const s of [-1, 1]) f.trim(14.6 + s * 2.2, 0, 0.6, 4.5, 0.3, 'concrete');
  f.trim(14.6, 4.5, 5.2, 0.5, 0.34, 'concrete', { tier: 0 });
  f.trim(14.6, 5.2, 5.4, 0.16, 1.7, 'corrugatedDark', { tier: 0 });
  for (const s of [-1, 1])
    b.bar(
      [14.6 + s * 2.4, 5.3, S + 1.6],
      [14.6 + s * 2.4, 7.2, S],
      0.08,
      'iron',
      {
        tier: 2,
      },
    );
  blindArch(f, 14.6, 7.6, 3.4, 3.6, { fill: 'gridBroken', frame: 'concrete' });
  f.decal(12.2, 0.4, 2.2, 4, 'damp');
  // Abutment: battered corners, bricked giant arch, courses.
  const block = b.face('front', 38),
    east = b.face('right', 6),
    west = b.face('left', 6);
  course(b, 0, 7.6, 32.02, 12, 0.6, 12, 0.3, 'concreteDark');
  course(b, 0, 15.4, 32.02, 12, 0.5, 12, 0.25, 'concreteDark');
  course(b, 0, 20.9, 32.02, 12, 1.1, 12, 0.55, 'concrete', { tone: 0.7 });
  for (const s of [-1, 1])
    buttress(block, s * 5, 2.4, 19.5, 2.4, 'render', { tone: 0.85 });
  blindArch(block, 0, 0, 5.4, 12.6, { fill: 'bricked', proud: 0.34 });
  block.decal(0, 12, 8, 3.4, 'soot', { out: 0.42 });
  block.decal(-1.6, 1, 2, 5, 'crack');
  buttress(east, -36.2, 2, 14, 2, 'render', { tone: 0.85 });
  buttress(east, -29, 2, 11.6, 1.7, 'render', { tone: 0.85 });
  buttress(west, 28.6, 2.2, 13, 1.8, 'render', { tone: 0.85 });
  east.text(-32.4, 16.6, 10.6, 2, '7 VESPER', { tone: 1.05 });
  east.opening(-32.6, 9.2, 3.2, 3, 'bricked', { frame: 'concreteDark' });
  east.decal(-32.6, 2, 5, 5, 'rustStreak');
  west.opening(33.5, 9, 3, 4.4, 'louvre', { frame: 'concreteDark' });
  west.decal(33.5, 3, 4, 6, 'streakA');
  craneRunway(b);
}
/** Runway beams project from the gable over the abutment and the road, with the
 * travelling crane stopped at the buffers and a ladle still on its hook. */
function craneRunway(b: Arch) {
  const end = 47;
  for (const s of [-1, 1]) {
    const x = s * 4.6;
    b.box('runway', x, EAVES, (S - 2 + end) / 2, 0.8, 1.5, end - S + 2, 'rust');
    b.trim('box', x, EAVES + 1.5, (S + end) / 2, 0.24, 0.24, end - S, 'iron', {
      tier: 0,
    });
    // Raking struts back to the abutment, plus buffers.
    b.bar([x, EAVES, 45], [x * 1.05, 14.6, 38.4], 0.6, 'iron', { tier: 0 });
    b.bar([x, EAVES, 41.6], [x * 1.05, 17.4, 38.4], 0.36, 'iron', { tier: 0 });
    b.trim('box', x, 14, 38.5, 1.3, 1.1, 0.9, 'iron', { tier: 0 });
    b.trim('box', x, EAVES + 1.5, end - 0.4, 0.9, 1.1, 0.7, 'iron', {
      tier: 0,
    });
    b.trim('box', x, EAVES + 1.7, 42.4, 0.9, 0.9, 4.6, 'iron', { tier: 0 });
  }
  b.bar(
    [-4.6, EAVES + 0.6, end - 0.3],
    [4.6, EAVES + 0.6, end - 0.3],
    0.5,
    'rust',
    {
      tier: 0,
    },
  );
  for (const z of [40.9, 43.9])
    b.trim('box', 0, EAVES + 2.5, z, 11.4, 1.5, 0.7, 'rust', { tier: 0 });
  b.trim('box', 0.4, EAVES + 4, 42.4, 3, 1.4, 3.6, 'iron', { tier: 0 });
  b.trim('box', 4, EAVES + 0.1, 42.4, 2.2, 2.4, 2, 'corrugatedDark', {
    tier: 0,
  });
  b.face('front', 43.4).window(4, EAVES + 1, 1.8, 1, 'ribbon');
  b.trim('box', 0, EAVES + 1.7, 42.4, 2, 1, 2.8, 'iron', { tier: 0 });
  // Ropes, block, bail and ladle.
  for (const s of [-1, 1])
    b.bar([s * 0.5, EAVES + 1.8, 42.4], [s * 0.35, 15.2, 42.4], 0.12, 'iron', {
      tier: 0,
    });
  b.trim('box', 0, 14.2, 42.4, 1.3, 1.1, 0.6, 'rust', { tier: 0 });
  b.trim('box', 0, 13.8, 42.4, 3.9, 0.45, 0.45, 'iron', { tier: 0 });
  for (const s of [-1, 1])
    b.bar([s * 1.8, 14, 42.4], [s * 1.75, 10.6, 42.4], 0.24, 'iron', {
      tier: 0,
    });
  b.trim('frustum:0.8', 0, 8.6, 42.4, 3.4, 3.2, 3.4, 'rust', {
    tier: 0,
    rx: Math.PI,
    tone: 0.7,
  });
  b.trim('cylinder', 0, 11.4, 42.4, 3.7, 0.4, 3.7, 'iron', { tier: 0 });
  b.stain(0, 0, 42.4, 7, 6, 'scorch');
}
