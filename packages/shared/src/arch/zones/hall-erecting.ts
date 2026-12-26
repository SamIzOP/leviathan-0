import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { building } from '../registry';
import type { FinishName, WindowTile } from '../finishes';
import {
  doorway,
  dressStanchion,
  glassX,
  lattice,
  pane,
  sheetX,
  stanchion,
  type P3,
} from './hall-kit';
import { FRAMES, galleries, MAIN } from './hall-galleries';
import { floor } from './hall-floor';
const WEST = 166.8,
  EAST = 200,
  SPRING = 26.2,
  CROWN = 33.4,
  /** One row per bay from the north, just under ten degrees of arch per character:
   * # corrugated, r rusted, o glass, b broken glass, . stripped. */
  COVER = [
    '#.......##',
    '........##',
    '#........#',
    '..........',
    '.......b##',
    'r.......##',
    '........o#',
    '#......bo#',
    '##....boo#',
    '##b...boo#',
    '#rob.bboo#',
    '##oobboor#',
    '##ooboooo#',
    '##oobooo##',
  ];
const x0 = WEST + 0.6,
  x1 = EAST - 0.8,
  mid = (x0 + x1) / 2,
  half = (x1 - x0) / 2,
  radius = (half ** 2 + (CROWN - SPRING) ** 2) / (2 * (CROWN - SPRING)),
  centre = CROWN - radius,
  sweep = Math.asin(half / radius);
/** Point of the arch at node 0..10, `drop` metres inside the outer chord. */
const node = (i: number, drop = 0): [number, number] => {
  const t = -sweep + (2 * sweep * i) / 10,
    r = radius - drop;
  return [mid + Math.sin(t) * r, centre + Math.cos(t) * r];
};
export function erectingHall(k: LevelKit): void {
  const x = 172,
    z = -159.7,
    b = building(k, 'hall', {
      id: 'erecting-hall',
      name: 'NARROW IRON ERECTING HALL',
      x,
      z,
      w: 62,
      d: 112,
      h: 34,
      roof: 'collapsed',
      hero: true,
      damage: 0.7,
    }),
    // Everything below is written in world coordinates.
    a = b.at(-x, 0, -z);
  galleries(a);
  frames(a);
  covering(a);
  craneway(a);
  crane(a, -163, true);
  crane(a, -200.5, false);
  southScreen(a);
  northPortal(a);
  aisleRoof(a);
  floor(a);
}
/** Stanchions, arched lattice ribs and purlins. */
function frames(a: Arch) {
  for (const z of MAIN) {
    stanchion(a, 'stanchion', WEST, z, 28, 1.3, 1);
    a.trim('frustum:0.5', WEST, 28, z, 1.5, 0.9, 1.2, 'iron', { tier: 0 });
    if (z === -104.6) {
      stanchion(a, 'stanchion', EAST, z, 28, 1.3, 1);
      continue;
    }
    dressStanchion(a, EAST, z === -214.9 ? -215 : z, 30, 1.6, 1.6);
  }
  for (const z of FRAMES) {
    const main = MAIN.includes(z),
      depth = main ? 1.25 : 0.8,
      thick = main ? 0.32 : 0.22,
      web = main ? 1 : 2;
    for (let i = 0; i < 10; i++) {
      const p = node(i),
        q = node(i + 1),
        r = node(i, depth),
        s = node(i + 1, depth);
      a.bar([...p, z], [...q, z], thick, 'steel', { tier: 0 });
      a.bar([...r, z], [...s, z], thick * 0.85, 'steel', {
        tier: main ? 0 : 1,
      });
      a.bar([...p, z], [...r, z], thick * 0.55, 'steel', { tier: web });
      a.bar(
        [...(i < 5 ? r : p), z],
        [...(i < 5 ? q : s), z],
        thick * 0.5,
        'steel',
        { tier: web },
      );
    }
    // Curved knees carry the thrust down into the stanchion shafts.
    a.bar([...node(1, depth), z], [x0, SPRING - 3.4, z], 0.24, 'steel', {
      tier: 0,
    });
    a.bar([...node(9, depth), z], [x1, SPRING - 3.4, z], 0.24, 'steel', {
      tier: 0,
    });
  }
  // Purlins; the crown carries a doubled ridge for the lantern.
  for (let i = 0; i <= 10; i++)
    for (let m = 1; m < MAIN.length; m++) {
      if ((i * 3 + m) % 11 === 4) continue;
      const [x, y] = node(i, 0.12);
      a.bar([x, y, MAIN[m - 1]!], [x, y, MAIN[m]!], 0.16, 'iron', { tier: 0 });
    }
  // Lattice eaves girders bridge the 24 m between the great columns.
  for (let m = 1; m < MAIN.length; m++)
    for (const x of [x0 - 0.1, x1 + 0.1])
      lattice(
        a,
        [x, SPRING - 1.9, MAIN[m - 1]!],
        [x, SPRING - 1.9, MAIN[m]!],
        [0, 1.9, 0],
        m === MAIN.length - 1 ? 5 : 8,
        0.24,
        'steel',
      );
}
/** Sheeting and glass, sparse to the north so the sky and bridge stay open. */
function covering(a: Arch) {
  const skins: Record<string, FinishName> = {
    '#': 'corrugatedDark',
    r: 'rust',
  };
  COVER.forEach((row, bay) => {
    const za = FRAMES[bay]!,
      zb = FRAMES[bay + 1]!,
      z = (za + zb) / 2,
      len = zb - za;
    for (let i = 0; i < 10; i++) {
      const c = row[i]!;
      if (c === '.') continue;
      const p = node(i, -0.16),
        q = node(i + 1, -0.16);
      if (skins[c]) {
        sheetX(a, p, q, z, len + 0.1, 0.1, skins[c], {
          tone: 0.92 + ((bay * 7 + i * 3) % 5) * 0.05,
        });
        continue;
      }
      // Patent glazing leaves half of a broken panel open to the rain.
      const broken = c === 'b',
        part = broken ? 0.55 : 1;
      glassX(
        a,
        p,
        q,
        z - ((1 - part) * len) / 2,
        len * part - 0.2,
        broken ? 'gridBroken' : 'skylight',
      );
      for (let n = 0; n <= 4; n++) {
        const at = za + (len * n) / 4;
        a.bar([...p, at], [...q, at], 0.09, 'iron', { tier: n % 4 ? 2 : 1 });
      }
    }
  });
  // Torn sheets still hanging from one fixing.
  for (const [i, z, lean] of [
    [3, -139, 0.5],
    [6, -171, -0.4],
    [2, -147.5, 0.35],
    [8, -183.2, -0.6],
    [4, -128.6, 0.25],
  ] as const) {
    const [x, y] = node(i, 0.2);
    a.trim('box', x, y - 3.1, z, 1.1, 3.2, 0.06, 'rust', { ry: 0.4, rz: lean });
  }
}
/** Crane girders at 22 m: on the gallery posts westwards, bracketed eastwards. */
function craneway(a: Arch) {
  for (let m = 1; m < MAIN.length; m++) {
    const za = MAIN[m - 1]!,
      zb = MAIN[m]!,
      z = (za + zb) / 2,
      len = zb - za;
    a.box('crane-girder', 167.1, 21.9, z, 0.5, 1.4, len, 'steel');
    a.box('crane-girder', 198.5, 21.5, z, 0.5, 1.8, len, 'steel');
    for (const [x, y] of [
      [167.1, 21.9],
      [198.5, 21.5],
    ] as const) {
      a.trim('box', x, y - 0.04, z, 0.9, 0.14, len, 'iron', { tier: 0 });
      a.trim('box', x, 23.26, z, 0.9, 0.12, len, 'iron', { tier: 0 });
      a.trim('box', x, 23.38, z, 0.14, 0.16, len, 'rust', { tier: 1 });
      for (let i = 1; i < len / 2; i++)
        a.trim('box', x, y + 0.1, za + i * 2, 0.74, 1.2, 0.1, 'iron', {
          tier: 2,
        });
    }
  }
  for (const z of MAIN) {
    const at = z === -214.9 ? -215 : z;
    a.box('crane-bracket', 198.75, 20.2, at, 1, 1.3, 0.9, 'steel');
    a.bar([198.4, 20.3, at], [199.3, 17.6, at], 0.3, 'steel', { tier: 0 });
  }
  // Wall-running service pipes under the girder make the perspective read.
  a.pipe(
    [
      [166.95, 20.6, -213],
      [166.95, 20.6, -106],
    ],
    0.36,
    'rust',
    { joint: 8 },
  );
}
/** Twin-girder overhead crane. The working one still holds a flywheel. */
function crane(a: Arch, z: number, loaded: boolean) {
  const wx = 182.8,
    span = 31.6;
  for (const s of [-1, 1]) {
    a.box('crane-bridge', wx, 23.9, z + s * 1.7, span, 1.7, 0.6, 'steel');
    a.trim('box', wx, 25.55, z + s * 1.7, span, 0.12, 0.95, 'iron', {
      tier: 0,
    });
    a.trim('box', wx, 23.84, z + s * 1.7, span, 0.12, 0.95, 'iron', {
      tier: 0,
    });
    // Fish-bellied plate webs, stiffened.
    for (let i = -7; i <= 7; i++)
      a.trim('box', wx + i * 2.1, 23.95, z + s * 1.7, 0.1, 1.6, 0.82, 'iron', {
        tier: 2,
      });
    a.box('end-carriage', wx + s * 15.8, 23.5, z, 0.9, 0.9, 5.6, 'iron');
    for (const w of [-2, 2])
      a.trim('cylinderX', wx + s * 15.8, 23.4, z + w, 0.5, 0.8, 0.8, 'rust');
  }
  // Walkway and hand rail along the outer girder.
  a.trim('box', wx, 25.6, z - 2.5, span - 2, 0.08, 0.9, 'iron');
  lattice(
    a,
    [wx - 14.6, 25.7, z - 2.9],
    [wx + 14.6, 25.7, z - 2.9],
    [0, 1, 0],
    10,
    0.08,
    'iron',
    { tier: 1, web: 2 },
  );
  const crab = loaded ? 175.4 : 193;
  a.box('crab', crab, 25.7, z, 3.4, 0.6, 4.2, 'plate');
  a.box('crab-house', crab + 0.5, 26.3, z, 1.9, 1.5, 2.4, 'corrugatedDark');
  a.trim('cylinderZ', crab - 1, 26.2, z, 0.9, 0.9, 3, 'rust');
  if (!loaded) {
    // The dead crane trails its slack falls.
    a.bar([crab, 25.7, z], [crab - 0.5, 14.2, z + 0.4], 0.07, 'iron');
    a.bar([crab + 0.3, 25.7, z], [crab + 0.3, 16.8, z], 0.07, 'iron');
    a.trim('box', crab - 0.5, 13.4, z + 0.4, 0.5, 0.9, 0.36, 'rust');
    return;
  }
  const cab = 170.6;
  a.box('crane-cab', cab, 21.4, z + 1.2, 2.4, 2.4, 2.2, 'plate');
  a.trim('box', cab, 23.8, z + 1.2, 2.9, 0.12, 2.7, 'iron');
  for (const side of ['front', 'back', 'left', 'right'] as const) {
    const f = a
      .at(cab, 0, z + 1.2)
      .face(side, side === 'left' || side === 'right' ? 1.2 : 1.1);
    f.window(0, 22.2, 1.7, 1.1, 'gridBroken', { tier: 1 });
  }
  // Hook block, sling and a five metre flywheel that never reached its engine.
  const wheel = 12.4;
  for (const s of [-0.35, 0.35])
    a.bar([crab + s, 25.8, z + s], [crab + s * 0.7, 17.4, z], 0.08, 'iron', {
      tier: 0,
    });
  a.trim('box', crab, 16.3, z, 0.9, 1.2, 0.6, 'rust', { tier: 0 });
  for (const s of [-1, 1])
    a.bar([crab, 16.4, z], [crab + s * 1.3, wheel + 2.1, z], 0.09, 'iron');
  a.trim('ring', crab, wheel - 0.35, z, 5.2, 0.7, 5.2, 'iron', {
    tier: 0,
    rx: Math.PI / 2,
  });
  a.trim('cylinderZ', crab, wheel - 0.5, z, 1, 1, 1, 'rust', { tier: 0 });
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2 + 0.2;
    a.bar(
      [crab, wheel, z],
      [crab + Math.cos(t) * 2.35, wheel + Math.sin(t) * 2.35, z],
      0.26,
      'iron',
      { tier: 0 },
    );
  }
}
/** Glazed end screen towards Vesper: brick dado, steel mullions, a fan of
 * panes under the last rib, and a 12 m portal for the lane. */
function southScreen(a: Arch) {
  const z = -104.6,
    posts = [178.6, 191.4],
    top = (x: number) =>
      centre + Math.sqrt(Math.max(0, radius ** 2 - (x - mid) ** 2)) - 0.9;
  for (const x of posts) {
    stanchion(a, 'wind-post', x, z, 25.9, 0.9, 1);
    a.bar([x, 25.9, z], [x, top(x), z], 0.5, 'steel', { tier: 0 });
  }
  a.box('portal-girder', mid, 8.6, z, x1 - x0 + 0.6, 1.7, 0.7, 'steel');
  for (const y of [8.56, 10.24])
    a.trim('box', mid, y, z, x1 - x0 + 0.4, 0.14, 1.1, 'iron', { tier: 0 });
  const south = a.at(mid, 0, z).face('front', 0.35),
    north = a.at(mid, 0, z).face('back', 0.35);
  // Lettered over the lane, clear of the wind posts either side of it.
  const lane = (posts[0]! + posts[1]!) / 2 - mid;
  south.text(lane, 8.85, 11, 1.2, 'NARROW IRON');
  north.text(-lane, 8.9, 11, 1.1, 'VESPER CORE');
  const cols = 8,
    // Two mullion lines land on the wind posts, so no post cuts a pane.
    lines = Array.from({ length: cols + 1 }, (_, c) =>
      c === 3 ? posts[0]! : c === 6 ? posts[1]! : x0 + ((x1 - x0) * c) / cols,
    ),
    rows = [10.4, 14.3, 18.2, 22.1, 26],
    /** g glass, b broken, l louvre, x boarded, . open. One string per row. */
    grid = ['gxgbbg.b', 'ggbgg.gg', 'gbg.gggb', 'b.ggbggg'],
    tiles: Record<string, WindowTile> = {
      g: 'grid',
      b: 'gridBroken',
      x: 'sashBoarded',
      l: 'louvre',
    };
  for (let c = 0; c <= cols; c++) {
    const x = lines[c]!;
    if (c && c < cols && !posts.includes(x))
      a.bar([x, 10.3, z], [x, top(x), z], 0.22, 'steel', { tier: 0 });
    if (c === cols) break;
    const w = lines[c + 1]! - x;
    rows.slice(0, -1).forEach((y, r) => {
      const tile = tiles[grid[r]![c]!];
      if (tile) pane(a, x + w / 2, y, z, w - 0.2, 3.9, tile);
      a.bar([x + w / 2, y, z], [x + w / 2, y + 3.9, z], 0.09, 'iron');
    });
    const head = Math.min(top(x), top(x + w)) - 26.1;
    if (head > 1 && c !== 4)
      pane(
        a,
        x + w / 2,
        26.1,
        z,
        w - 0.2,
        head,
        c % 3 === 1 ? 'gridBroken' : 'grid',
      );
  }
  for (const y of rows.slice(1))
    a.trim('box', mid, y - 0.1, z, x1 - x0, 0.22, 0.34, 'steel', { tier: 0 });
  // West cell: brick infill with a store door; the east cell stays open.
  const cw = posts[0]! - 0.45 - (WEST + 0.65),
    cx = WEST + 0.65 + cw / 2;
  a.box('screen-dado', cx, 0, z, cw, 8.6, 0.5, 'brickSoot');
  for (const side of ['front', 'back'] as const) {
    const f = a.at(cx, 0, z).face(side, 0.25);
    doorway(f, -2.6, 3, 3.2, 'plankDoor', 0.12);
    f.trim(-2.6, 3.2, 3.8, 0.4, 0.2, 'trim');
    f.opening(2.4, 2.2, 3, 3.6, side === 'front' ? 'gridBroken' : 'bricked', {
      frame: 'brickPale',
    });
    f.opening(-2.6, 4.8, 2.4, 2.2, 'louvre', { frame: 'brickPale' });
    f.decal(2.4, 0.1, 3.4, 2, 'streakA');
    f.trim(0, 0, cw, 0.8, 0.12, 'concrete');
  }
}
/** Open north end: lattice portal and the hall's name facing the lane. */
function northPortal(a: Arch) {
  const z = -214.9;
  lattice(
    a,
    [x0, 19.4, z - 0.2],
    [x1, 19.4, z - 0.2],
    [0, 2.4, 0],
    14,
    0.3,
    'steel',
    { cross: true },
  );
  a.trim('box', mid, 23.7, z - 0.2, 21, 2.1, 0.16, 'corrugatedDark', {
    tier: 0,
  });
  for (const s of [-1, 1])
    a.bar([mid + s * 9.6, 21.8, z], [mid + s * 9.6, 26, z], 0.18, 'iron', {
      tier: 0,
    });
  a.at(mid, 0, z).face('back', 0.29).text(0, 24, 18, 1.5, 'ERECTING HALL');
  // Surviving mullions of the lost north gable.
  for (const [i, low] of [
    [2, 21.8],
    [3, 24.5],
    [7, 21.8],
    [8, 27.5],
  ] as const) {
    const [x, y] = node(i, 0.8);
    a.bar([x, low, z], [x, y, z], 0.16, 'steel', { tier: 0 });
  }
}
/** Half trusses from the stanchions down to the furnace range. */
function aisleRoof(a: Arch) {
  const hi: [number, number] = [166.2, 25.6],
    lo: [number, number] = [142, 22.4];
  for (const z of MAIN.slice(1)) {
    const top = (t: number): P3 => [
      hi[0] + (lo[0] - hi[0]) * t,
      hi[1] + (lo[1] - hi[1]) * t,
      z,
    ];
    a.bar(top(0), top(1), 0.26, 'steel', { tier: 0 });
    a.bar([hi[0], 22.2, z], top(1), 0.22, 'steel', { tier: 0 });
    for (let i = 1; i < 6; i++) {
      const p = top(i / 6),
        q: P3 = [p[0], 22.2 + (0.2 * i) / 6, z];
      a.bar(p, q, 0.14, 'steel');
      a.bar(q, top((i - 1) / 6), 0.12, 'steel');
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = hi[0] + ((lo[0] - hi[0]) * i) / 5,
      y = hi[1] + ((lo[1] - hi[1]) * i) / 5 + 0.16;
    for (let m = 2; m < MAIN.length; m++)
      if ((i + m) % 5 !== 1)
        a.bar([x, y, MAIN[m - 1]!], [x, y, MAIN[m]!], 0.14, 'iron', {
          tier: 0,
        });
  }
  // Sheets survive in ragged patches over the southern bays.
  for (const [t0, t1, za, zb, finish] of [
    [0, 0.4, -119, -104.6, 'corrugatedDark'],
    [0.6, 1, -119, -110, 'corrugatedDark'],
    [0, 0.2, -143, -119, 'corrugatedDark'],
    [0.2, 0.6, -135, -127, 'rust'],
    [0.8, 1, -143, -127, 'corrugatedDark'],
    [0, 0.2, -167, -151, 'corrugatedDark'],
    [0.6, 0.8, -165, -159, 'rust'],
  ] as const)
    sheetX(
      a,
      [hi[0] + (lo[0] - hi[0]) * t1, hi[1] + (lo[1] - hi[1]) * t1 + 0.3],
      [hi[0] + (lo[0] - hi[0]) * t0, hi[1] + (lo[1] - hi[1]) * t0 + 0.3],
      (za + zb) / 2,
      zb - za,
      0.09,
      finish,
    );
}
