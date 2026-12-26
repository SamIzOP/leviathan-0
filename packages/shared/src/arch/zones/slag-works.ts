import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import type { WindowTile } from '../finishes';
import {
  age,
  block,
  clad,
  cowl,
  doorset,
  hopper,
  ladder,
  legIron,
  pilasters,
  plinth,
  site,
  strip,
} from './slag-kit';
/** FAN HOUSE: squat brick hall with a wall of louvres, two volute fans on the
 * roof and the great flue that runs behind the stacks and feeds all three. */
export function fanHouse(k: LevelKit): void {
  const a = site(k, {
    id: 'slag-fan-house',
    name: 'FAN HOUSE / ROUND FLUES',
    x: 45,
    z: -12.5,
    w: 24,
    d: 14,
    h: 15,
    roof: 'flat',
    damage: 0.3,
  });
  const b = block(a, 'hall', [33.4, 56.6], [0, 8.6], [-19.4, -5.8], 'brick', 1),
    raised = block(
      a,
      'motor-room',
      [33, 41],
      [8.6, 11.6],
      [-17.8, -7.4],
      'brickSoot',
      1.35,
    );
  a.mass('motor-roof', 'prismZ', 37, 11.6, -12.6, 9, 2, 11.4, 'slate');
  a.box('parapet', 49, 8.6, -19, 15.4, 1.1, 0.7, 'brick', { tone: 0.94 });
  a.box('parapet-gable', 49, 9.7, -19, 5.4, 1.5, 0.7, 'brick', { tone: 1 });
  a.trim('box', 49, 11.2, -19, 6, 0.3, 1.1, 'trim', { tier: 0 });
  // North front, u runs west from x = 45.
  const n = b.back;
  pilasters(
    n,
    [-11, -7.4, -0.6, 3.2, 11],
    [0, 8.6],
    0.9,
    0.32,
    'brickSoot',
    'concreteDark',
  );
  plinth(n, 23.4, 1, 0.14, [[1.3, 2.4]]);
  n.trim(0, 7.9, 23.6, 0.7, 0.42, 'trim', { tier: 0, tone: 1.01 });
  // Louvre bank in one iron frame: five tall blades panels.
  for (const [i, u] of [-6.2, -4.9, -3.6, -2.3].entries()) {
    n.window(u, 1.5, 1.1, 2.7, 'louvre');
    n.window(u, 4.4, 1.1, 2.7, i === 2 ? 'void' : 'louvre');
  }
  n.trim(-4.25, 1.2, 6, 0.3, 0.3, 'iron');
  n.trim(-4.25, 4.2, 6, 0.2, 0.2, 'iron');
  n.trim(-4.25, 7.1, 6, 0.3, 0.3, 'iron');
  for (const u of [-7, -5.55, -4.25, -2.95, -1.5])
    n.trim(u, 1.2, 0.18, 6, 0.24, 'iron');
  n.window(1.3, 0, 2.4, 3, 'steelDoor');
  doorset(n, 1.3, 2.4, 3);
  n.trim(1.3, 3, 3.1, 0.4, 0.3, 'trim');
  n.trim(1.3, 3.9, 3.6, 0.14, 1.5, 'corrugatedDark', { tier: 0 });
  n.opening(1.3, 5, 1.6, 2, 'sashBroken', { frame: 'concrete' });
  // West end bay: arched machine window; east end bay: bricked.
  n.opening(7, 2.2, 3.4, 2.8, 'gridBroken', {
    arched: true,
    frame: 'concrete',
    proud: 0.2,
  });
  n.opening(-9.2, 2.4, 2, 3.6, 'bricked', { frame: 'concrete' });
  n.text(-4.2, 8.9, 7.4, 1, 'FAN HOUSE', { tone: 1.35 });
  age(n, [
    ['soot', -4.25, 5, 5.4, 2.1],
    ['streakA', 7, 1, 4.4, 1],
    ['streakB', 10.2, 1, 2, 6.6],
    ['damp', 1.3, 0, 2.4, 1.2],
  ]);
  n.decal(-4.2, 0.05, 5.4, 0.95, 'rustStreak', { out: 0.16 });
  strip(raised.back, 0, 9.2, ['sash', 'sashBroken', 'sash'], 1.2, 1.7);
  strip(raised.left, 0, 9.2, ['sash', 'bricked', 'sash'], 1.2, 1.7);
  // Volute fans: drum, scroll box and upcast duct.
  for (const [x, dia] of [
    [45.2, 4.6],
    [52, 3.8],
  ] as const) {
    a.box('fan-bed', x, 8.6, -12.2, dia, 0.7, 4.4, 'concreteDark');
    a.trim('cylinderZ', x, 9.1, -12.2, dia, dia, 2.4, 'plate', {
      tier: 0,
      tone: 0.94,
    });
    a.trim(
      'cylinderZ',
      x,
      9.1 + dia * 0.28,
      -12.2,
      dia * 0.44,
      dia * 0.44,
      3.4,
      'iron',
      { tier: 0 },
    );
    a.box('fan-core', x, 9.3, -12.2, dia * 0.66, dia * 0.8, 2, 'plate', {
      tone: 0.88,
    });
    a.box('fan-throat', x - dia / 2 + 0.75, 11, -12.2, 1.5, 4.2, 2.2, 'plate', {
      tone: 0.94,
    });
    a.trim('box', x - dia / 2 + 0.75, 15.1, -12.2, 1.9, 0.3, 2.6, 'iron', {
      tier: 0,
    });
  }
  cowl(a, 55, 8.6, -8.4, 1.7);
  // West end feeds the flue.
  const w = b.left;
  w.opening(-3.6, 2, 2.4, 3, 'sashBoarded', { frame: 'concrete' });
  w.window(0.4, 0, 1.6, 2.5, 'steelDoor');
  doorset(w, 0.4, 1.6, 2.5);
  w.trim(0.4, 2.5, 2.2, 0.3, 0.26, 'trim');
  age(w, [
    ['soot', 4.7, 6.4, 4, 2.2],
    ['streakA', -3.6, 0, 3, 2],
  ]);
  const e = b.right;
  e.opening(3, 2, 2, 3.4, 'sash', { frame: 'concrete' });
  greatFlue(a);
}
/** Riveted flue on saddles behind the stacks (z = -4.7), with a brick breeching
 * into the back of each base and a smaller by-pass above it. */
function greatFlue(a: Arch) {
  const z = -4.7,
    dia = 2.4,
    y = 7.1;
  for (const [x0, x1, finish, tone] of [
    [33.6, 14, 'plate', 0.89],
    [14, -6, 'rust', 1.08],
    [-6, -24.6, 'plate', 0.81],
  ] as const)
    a.mass(
      'flue',
      'cylinderX',
      (x0 + x1) / 2,
      y,
      z,
      x0 - x1,
      dia,
      dia,
      finish,
      { tone },
    );
  for (let x = 32; x > -24; x -= 5.6)
    a.trim('cylinderX', x, y - 0.17, z, 0.3, dia + 0.34, dia + 0.34, 'iron', {
      tier: 0,
      tone: 1.08,
    });
  a.trim('cylinderX', -24.7, y - 0.1, z, 0.4, dia + 0.2, dia + 0.2, 'iron', {
    tier: 0,
  });
  // Blank end: a manhole cover on a bolted ring.
  a.trim('cylinderX', -24.95, y + 0.4, z, 0.16, dia - 0.8, dia - 0.8, 'rust');
  a.trim('cylinderX', -25.05, y + 0.8, z, 0.12, dia - 1.6, dia - 1.6, 'iron');
  for (const x of [29.4, 14.6, 7.4, -7.4, -14.6]) {
    a.box('pier', x, 0, z, 1.2, 7.6, 2, 'brickSoot');
    a.trim('box', x, 6.7, z, 0.9, 1, 2.7, 'concreteDark', { tier: 0 });
  }
  for (const x of [22, 0, -22]) {
    a.box('breeching', x, 0, -6.7, 3.4, 9.5, 3, 'brickSoot');
    a.trim('box', x, 9.5, -6.7, 3.9, 0.3, 3.4, 'concreteDark', { tier: 0 });
  }
  // By-pass duct rising into the steel stack's skirt.
  a.pipe(
    [
      [33.2, 9.8, -12.2],
      [28.6, 9.8, -12.2],
      [24.8, 12.6, -12.2],
    ],
    1.5,
    'plate',
    { tier: 0, tone: 0.94, joint: 2.4 },
  );
}
/** BURNT SHELL: a brick store gutted by fire. Real openings in ragged walls,
 * charred tie beams, a scorched party wall and the fallen gable inside. */
export function burntShell(k: LevelKit): void {
  const a = site(k, {
    id: 'slag-burnt-shell',
    name: 'BURNT SHELL / ROOFLESS STORE',
    x: -17,
    z: -102,
    w: 25,
    d: 12,
    h: 14,
    roof: 'collapsed',
    damage: 1,
  });
  // Front wall in bays: [x of pier centre, broken top].
  const zf = -96.4,
    t = 0.8,
    tops = [13.4, 11.2, 8.2, 6.1, 9.4, 12.2],
    xs = [-29, -24.2, -19.4, -14.6, -9.8, -5];
  xs.forEach((x, i) => {
    a.box('pier', x, 0, zf, 1.5, tops[i]!, t, 'brickSoot', { tone: 1.08 });
    a.face('front', zf + t / 2).trim(
      x,
      0,
      1.1,
      Math.min(tops[i]! - 0.6, 9.6),
      0.3,
      'brick',
      { tier: 0, tone: 0.81 },
    );
    a.trim('box', x, 0, zf, 1.9, 0.9, t + 0.66, 'concreteDark', { tier: 0 });
  });
  // Bay infill: sill wall, spandrel, lintel, ragged head. Bay 2 is the breach.
  const bay = (i: number, parts: [number, number][]) => {
    const x = (xs[i]! + xs[i + 1]!) / 2;
    for (const [y0, y1] of parts)
      a.box('panel', x, y0, zf, 3.4, y1 - y0, t - 0.16, 'brickSoot', {
        tone: 1.24,
      });
    return x;
  };
  const lintel = (x: number, y: number) =>
    a.trim('box', x, y, zf, 3.6, 0.34, t + 0.16, 'concreteDark', {
      tier: 0,
      tone: 0.94,
    });
  let x = bay(0, [
    [0, 1.5],
    [4.9, 6.6],
    [10, 11.9],
  ]);
  lintel(x, 4.6);
  lintel(x, 9.7);
  x = bay(1, [
    [0, 1.5],
    [4.9, 6.6],
    [6.6, 7.4],
  ]);
  lintel(x, 4.6);
  x = bay(3, [
    [0, 1.5],
    [4.9, 6.4],
  ]);
  lintel(x, 4.6);
  x = bay(4, [
    [0, 1.5],
    [4.9, 6.6],
    [9.9, 11],
  ]);
  lintel(x, 4.6);
  lintel(x, 9.6);
  // Rags of brickwork on the broken heads, each on the pier below it.
  for (const [rx, y, w, h] of [
    [-24.6, 11.2, 0.7, 0.9],
    [-19, 8.2, 0.6, 0.7],
    [-23, 7.4, 1.3, 0.8],
    [-9.4, 9.4, 0.6, 1.1],
    [-27.8, 11.9, 1.6, 0.7],
    [-6.6, 11, 1.1, 0.8],
  ] as const)
    a.trim('box', rx, y - 0.02, zf, w, h, t - 0.2, 'brickSoot', { tier: 0 });
  // End walls: a surviving gable to the west, a stepped ruin to the east.
  const west = [-101.8, -29.1] as const; // [z, x]
  a.box('west-wall', west[1], 0, west[0], t, 9.4, 10, 'brickSoot', {
    tone: 1.15,
  });
  a.mass(
    'west-gable',
    'prismX',
    west[1],
    9.4,
    west[0],
    t,
    5.2,
    10,
    'brickSoot',
    { tone: 1.15 },
  );
  const wf = a.at(west[1], 0, west[0]).face('left', t / 2);
  wf.opening(-2.4, 2.2, 1.8, 3, 'void', { arched: true, frame: 'concrete' });
  wf.opening(2.4, 2.2, 1.8, 3, 'void', { arched: true, frame: 'concrete' });
  wf.opening(-0.5, 9.2, 1.5, 2, 'void', { arched: true, frame: 'concrete' });
  age(wf, [
    ['soot', -2.4, 5, 3, 4.4],
    ['soot', 2.4, 5, 3, 4],
    ['soot', -0.5, 11.4, 2, 1.6],
  ]);
  for (const [z, d, h] of [
    [-105.6, 4.4, 11.6],
    [-101.6, 3.6, 8.4],
    [-98.4, 2.8, 5.6],
  ] as const)
    a.box('east-wall', -4.9, 0, z, t, h, d, 'brickSoot', { tone: 1.15 });
  a.at(-4.9, 0, -101.6)
    .face('right', t / 2)
    .opening(0, 2.4, 1.8, 3, 'void', { arched: true, frame: 'concrete' });
  a.at(-4.9, 0, -105.6)
    .face('right', t / 2)
    .decal(0, 4, 3.6, 7, 'soot');
  // Soot plumes above every void of the front.
  const f = a.face('front', zf + t / 2 - 0.08);
  for (const [u, y, w, h] of [
    [-26.6, 5, 3.4, 1.6],
    [-21.8, 5, 3.4, 2.4],
    [-12.2, 5, 3.4, 1.4],
    [-7.4, 5, 3.4, 1.6],
  ] as const)
    f.decal(u, y, w, h, 'soot');
  a.face('front', zf + t / 2 + 0.3).text(-24.2, 7.2, 1, 2.4, 'B');
  // Party wall behind: raggle of the lost roof, joist sockets, burnt panels.
  const p = a.face('front', -108.1);
  a.box('party', -17, 0, -108.3, 24.6, 9.2, 0.6, 'brickSoot', { tone: 0.81 });
  p.decal(-22, 2, 8, 12, 'soot', { out: 0.12 });
  p.decal(-11, 1, 9, 13, 'soot', { out: 0.12 });
  for (let i = 0; i < 8; i++)
    p.trim(-27.4 + i * 3, 6.2, 0.4, 0.5, 0.28, 'iron', { tone: 0.3 });
  // Charred tie beams, one down.
  for (const [bx, y] of [
    [-24.2, 7.2],
    [-9.8, 7],
  ] as const)
    a.bar([bx, y, zf], [bx, y + 0.2, -108.1], 0.42, 'timber', {
      tier: 0,
      tone: 0.28,
    });
  a.bar([-19.4, 7.4, zf], [-18.2, 2.9, -108.1], 0.4, 'timber', {
    tier: 0,
    tone: 0.25,
  });
  a.bar([-29, 6.4, -99.2], [-20.6, 6.9, -99.2], 0.3, 'timber', {
    tier: 0,
    tone: 0.3,
  });
  a.bar([-29, 6.6, -104.6], [-16.8, 6.4, -108.1], 0.34, 'timber', {
    tier: 0,
    tone: 0.3,
  });
  a.model('fallen-gable', 'collapsed-wall', -18.6, 0, -104.6, { tint: 0.2 });
  a.model('rubble', 'rebar-rubble', -26, 0, -105.4, { tint: 0.2 });
  a.model('rubble', 'broken-slab', -8.6, 0, -100.8, { quarter: 1, tint: 0.2 });
  a.model('wreck', 'burnt-truck', -12.6, 0, -104, { quarter: 1, tint: 0.15 });
  a.stain(-22, 0, -101.6, 10, 9, 'oilB');
  a.stain(-11.5, 0, -101.2, 9, 8, 'oilB', { spin: 1.2 });
  a.stain(-17, 0, -95.6, 7, 3.4, 'oilB', { spin: 0.4 });
}
/** JUNCTION HOUSE: tall sheeted tower on braced legs against the west wall,
 * where the ash gallery sets out for the breaker. */
export function junctionHouse(k: LevelKit): void {
  const a = site(k, {
    id: 'slag-junction-house',
    name: 'JUNCTION HOUSE / TOWER ON LEGS',
    x: -53.4,
    z: -80,
    w: 9.4,
    d: 13,
    h: 31,
    roof: 'stepped',
    damage: 0.4,
  });
  for (const x of [-57.4, -49.6])
    for (const z of [-85.6, -80, -74.4]) {
      a.box('pad', x, 0, z, 1.5, 0.7, 1.5, 'concreteDark');
      a.box('leg', x, 0.7, z, 0.8, 7.3, 0.8, 'iron', { tone: 1.2 });
      legIron(a, x, z, 0.7, 0.8);
    }
  for (const x of [-57.4, -49.6])
    for (const [z0, z1] of [
      [-85.6, -80],
      [-80, -74.4],
    ] as const) {
      a.bar([x, 3.6, z0], [x, 8, z1], 0.18, 'iron');
      a.bar([x, 3.6, z1], [x, 8, z0], 0.18, 'iron');
      a.bar([x, 3.6, z0], [x, 3.6, z1], 0.26, 'iron', { tier: 0 });
    }
  const b = block(
      a,
      'body',
      [-58.3, -48.8],
      [8, 21],
      [-86.4, -73.6],
      'corrugated',
      0.84,
    ),
    top = block(
      a,
      'top',
      [-58.3, -51],
      [21, 28.4],
      [-84, -76],
      'corrugatedDark',
      1.28,
    );
  a.mass('top-roof', 'prismX', -54.6, 28.4, -80, 8, 2.6, 9, 'iron');
  a.mass('body-roof', 'shedW', -49.9, 21, -80, 2.6, 2, 13.2, 'iron');
  a.box('deck-kerb', -54.6, 21, -85.6, 7.2, 1, 0.3, 'iron');
  a.box('deck-kerb', -54.6, 21, -74.4, 7.2, 1, 0.3, 'iron');
  clad(b, ['right', 'front', 'back'], 3.25, 'iron');
  clad(top, ['right', 'front', 'back'], 2.5, 'iron');
  const e = b.right;
  strip(e, -4, 16.8, ['sash', 'sashBroken']);
  strip(e, 4, 12.6, ['sashBoarded', 'sash']);
  strip(e, -3.4, 9.6, ['sash', 'sash', 'sashBroken'], 1.2, 1.6);
  e.trim(0, 15.4, 4.6, 0.3, 0.5, 'iron', { tier: 0 });
  strip(top.right, 0, 24, ['sash', 'sash', 'sashBroken'], 1.2, 1.9);
  age(e, [
    ['rustStreak', 0, 9, 4.4, 6.2],
    ['streakB', 5, 8.4, 2.4, 4],
    ['streakA', -4, 13, 3.6, 3.6],
  ]);
  for (const f of [b.front, b.back]) {
    strip(f, 0, 16.4, ['sash', 'sashBroken', 'sash'], 1.2, 1.8);
    f.window(1.6, 10, 2.6, 3, 'louvre');
    f.decal(1.6, 8, 3, 2, 'rustStreak');
  }
  b.front.text(-0.4, 14.7, 7, 1.4, 'JUNCTION');
  hopper(a, -53.6, 3.8, -82.8, 4, 4.2, 4, 'plate', 0.74);
  hopper(a, -53.6, 3.8, -77.2, 4, 4.2, 4, 'plate', 0.68);
  ladder(b.front, 3.8, 8.2, 21);
  a.stain(-53.6, 0, -80, 7, 10, 'oilA');
}
/** FLUE TOWER on the south wall: takes the south gallery in over the great
 * flue. It is what the player sees framed between the first two stacks. */
export function flueTower(k: LevelKit): void {
  const a = site(k, {
    id: 'slag-flue-tower',
    name: 'FLUE TOWER / SPLIT HEAD',
    x: -12,
    z: -4.8,
    w: 9,
    d: 6,
    h: 32,
    roof: 'pitched',
    damage: 0.4,
  });
  for (const s of [-1, 1])
    for (const z of [-7.3, -2.1])
      a.box('leg', -12 + s * 3.8, 0, z, 1, 9.6, 1, 'concreteDark');
  const b = block(
      a,
      'body',
      [-16.6, -7.4],
      [9.6, 24],
      [-7.9, -1.6],
      'brickSoot',
      1.28,
    ),
    t1 = block(
      a,
      'head-tall',
      [-16.6, -11.6],
      [24, 30],
      [-7.4, -1.6],
      'corrugatedDark',
      1.22,
    ),
    t2 = block(
      a,
      'head-low',
      [-11.6, -7.4],
      [24, 27],
      [-7, -1.6],
      'corrugated',
      0.94,
    );
  a.mass('tall-roof', 'shedE', -14.1, 30, -4.5, 5.6, 2, 6.6, 'iron');
  a.mass('low-roof', 'shedW', -9.4, 27, -4.3, 4.6, 1.6, 6, 'iron');
  clad(t1, ['back', 'left', 'right'], 2, 'iron');
  clad(t2, ['back', 'right'], 1.5, 'iron');
  const n = b.back;
  pilasters(n, [-4, 4], [9.6, 24], 1, 0.3, 'brick', 'concreteDark');
  n.trim(0, 9.6, 9.4, 0.8, 0.34, 'concreteDark', { tier: 0 });
  n.trim(0, 23.3, 9.4, 0.7, 0.4, 'concreteDark', { tier: 0 });
  strip(n, 0, 18.6, ['sash', 'sashBroken', 'sash'] as WindowTile[], 1.2, 2.6);
  strip(t1.back, 0, 26, ['sash', 'sashBroken'], 1.1, 1.8);
  t2.back.window(0, 24.6, 2.4, 1.9, 'louvre');
  age(n, [
    ['soot', 0, 20.6, 6, 3],
    ['streakA', -2.6, 10.4, 2.6, 7],
  ]);
  for (const f of [b.left, b.right]) {
    f.opening(0, 13, 1.6, 2.8, 'sashBoarded', { frame: 'concrete' });
    f.decal(0, 9.8, 3, 4, 'streakB');
  }
}
