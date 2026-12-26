import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import {
  age,
  block,
  catwalk,
  clad,
  cowl,
  doorset,
  gallery,
  hopper,
  ladder,
  legIron,
  pilasters,
  rivets,
  site,
  skeleton,
  slab,
  strip,
  trestle,
} from './slag-kit';
/** ASH BREAKER. Black sheeted volumes climb north along the west screen like a
 * flight of stairs: load-out bins, screens, washery, sizing house, head tower.
 * Ash arrives at the top by gallery from the junction house, falls through the
 * steps and leaves by the south gallery between the stacks. */
export function ashBreaker(k: LevelKit): void {
  const a = site(k, {
    id: 'slag-ash-breaker',
    name: 'ASH BREAKER / STEPPED TOWER',
    x: -18,
    z: -60.5,
    w: 23,
    d: 49,
    h: 34,
    roof: 'stepped',
    hero: true,
    damage: 0.7,
  });
  headTower(a);
  sizingHouse(a);
  washery(a);
  loadOut(a);
  southHead(a);
  canyonFace(a);
  undercroft(a);
  galleries(a);
}
function headTower(a: Arch) {
  const base = block(
      a,
      'head-base',
      [-26, -7.5],
      [0, 9],
      [-84.6, -75.2],
      'brickSoot',
    ),
    mid = block(
      a,
      'head-mid',
      [-27, -6.8],
      [9, 21],
      [-85.2, -74.6],
      'corrugatedDark',
      1.28,
    ),
    top = block(
      a,
      'head-top',
      [-25, -10],
      [21, 28.5],
      [-84.4, -75.4],
      'corrugated',
      0.97,
    ),
    crown = block(
      a,
      'head-crown',
      [-24.2, -17],
      [28.5, 32],
      [-83.4, -76.4],
      'corrugatedDark',
      1.08,
    );
  a.mass('crown-roof', 'shedE', -20.4, 32, -79.9, 8.4, 2, 7.8, 'iron');
  a.mass('top-roof', 'shedW', -13.3, 28.5, -79.9, 7.4, 2.4, 9.6, 'iron');
  a.mass('mid-roof', 'shedW', -8.2, 21, -79.9, 3.8, 2.8, 11, 'iron');
  a.mass('mid-roof', 'shedE', -26.2, 21, -79.9, 2.6, 1.6, 11, 'iron');
  clad(mid, ['back', 'left', 'right', 'front'], 3, 'iron');
  clad(top, ['back', 'left', 'right', 'front'], 2.5, 'iron');
  clad(crown, ['back', 'left', 'front'], 1.75, 'iron');
  // Scorched brick base: one wagon mouth, a bricked twin, a stair door.
  const n = base.back;
  pilasters(
    n,
    [-8.7, -2.9, 2.9, 8.7],
    [0, 9],
    1.1,
    0.3,
    'brick',
    'concreteDark',
  );
  n.opening(0, 0, 4, 3.8, 'void', {
    arched: true,
    frame: 'brick',
    proud: 0.2,
    sill: false,
  });
  n.opening(-5.8, 1.5, 3, 3, 'bricked', { arched: true, frame: 'brick' });
  n.window(5.8, 0, 2, 2.6, 'steelDoor');
  doorset(n, 5.8, 2, 2.6);
  n.trim(5.8, 2.6, 2.6, 0.3, 0.3, 'trim');
  n.trim(5.8, 3, 3.4, 0.14, 1.2, 'corrugatedDark', { tier: 0 });
  strip(n, 5.8, 5.4, ['sash', 'sashBroken'], 1.2, 1.9);
  n.trim(0, 8.3, 18.6, 0.7, 0.35, 'concreteDark', { tier: 0 });
  age(n, [
    ['soot', 0, 5.6, 5, 3.2],
    ['soot', -5.8, 4.8, 3.6, 3.6],
    ['streakB', -7.5, 0, 3.4, 6],
    ['damp', 3, 0, 4, 2],
  ]);
  const w = base.left;
  pilasters(w, [-4.2, 0, 4.2], [0, 9], 1, 0.3, 'brick', 'concreteDark');
  w.opening(-2.1, 2.4, 2, 3.4, 'sashBoarded', { arched: true, frame: 'brick' });
  w.opening(2.1, 2.4, 2, 3.4, 'louvre', { arched: true, frame: 'brick' });
  age(w, [
    ['rustStreak', 2.1, 0.2, 2.6, 2.2],
    ['soot', -2.1, 5.8, 3, 3],
  ]);
  // Sheeted middle: windows step down across the face like the chutes inside.
  const m = mid.back;
  strip(m, -6.6, 16.2, ['sash', 'sashBroken', 'sash']);
  strip(m, -1.6, 13.4, ['sashBroken', 'sash', 'sashBoarded']);
  strip(m, 4.6, 10.4, ['sash', 'sash', 'sashBroken', 'sash']);
  m.text(3.6, 18.2, 9.2, 1.9, 'ASH BREAKER', { tone: 1.35 });
  m.window(-7.6, 10.2, 2.6, 3, 'louvre');
  // Two missing sheets with the rails showing through.
  m.window(-3.2, 17.7, 2.6, 2.9, 'void');
  for (const y of [18.5, 19.6]) m.trim(-3.2, y, 2.6, 0.12, 0.05, 'rust');
  m.trim(-1.75, 17.4, 0.9, 2.6, 0.3, 'rust', { rz: 0.16 });
  age(m, [
    ['streakA', -6.6, 12.4, 5.4, 3.8],
    ['rustStreak', 4.6, 9.28, 6, 0.94],
    ['streakB', 8.4, 9.4, 3, 11],
    ['rustStreak', -3.2, 14.4, 2.8, 3.4],
  ]);
  strip(top.back, 2.4, 24.6, ['sash', 'sashBroken', 'sash', 'sash']);
  top.back.window(-4.6, 23.65, 3.4, 3, 'louvre');
  age(top.back, [
    ['streakA', 2.4, 21.4, 7, 3.2],
    ['soot', -4.6, 25.4, 4.6, 3],
  ]);
  crown.back.window(0, 29.6, 4.4, 1.5, 'gridLit');
  crown.back.trim(0, 29.4, 4.9, 0.2, 0.2, 'iron');
  crown.back.trim(0, 31.1, 4.9, 0.2, 0.26, 'iron');
  // Enclosed stair chute running down the face under the windows.
  slab(a, [-7.6, 15.5, -85.6], [-18.6, 9.4, -85.6], 0.8, 1, 'iron', {
    tier: 0,
    tone: 1.2,
  });
  // East side, seen across the mouth of the yard.
  strip(mid.right, 1.4, 15.6, ['sash', 'sashBroken', 'sash']);
  mid.right.window(-2.4, 10.4, 3, 3.2, 'louvre');
  age(mid.right, [
    ['rustStreak', 1.4, 11.4, 4.8, 4.2],
    ['streakB', -4, 14, 2.4, 6.6],
  ]);
  base.right.opening(0, 1.6, 2.4, 3.4, 'sashBroken', { frame: 'brick' });
  for (const u of [-4, 4])
    base.right.trim(u, 0, 1, 9, 0.3, 'brick', { tier: 0 });
  base.right.decal(0, 5, 3.6, 3.8, 'soot');
  // West side, seen from the turn of the main route.
  strip(mid.left, 1.6, 15.8, ['sash', 'sashBroken']);
  strip(mid.left, -2, 11.4, ['sashBoarded', 'sash']);
  age(mid.left, [
    ['streakB', 3.4, 9.2, 3, 8],
    ['rustStreak', -2, 9.2, 4, 2.2],
  ]);
  strip(crown.left, 0.6, 29.6, ['sash', 'sashBroken'], 1.2, 1.4);
  ladder(top.left, -3.6, 21.2, 28.6);
  ladder(crown.left, -2.4, 28.6, 32.4);
  // Hoisting beam and block over the wagon mouth.
  a.trim('box', -16.75, 28, -86, 0.4, 0.5, 5, 'iron', { tier: 0 });
  a.bar([-16.75, 28, -87.6], [-16.75, 23.4, -87.6], 0.08, 'iron', { tier: 0 });
  a.trim('box', -16.75, 22.7, -87.6, 0.5, 0.8, 0.4, 'rust');
  cowl(a, -13.6, 29.2, -80, 1.6);
  cowl(a, -13.6, 29.2, -77.4, 1.6);
}
function sizingHouse(a: Arch) {
  const b = block(
      a,
      'sizing',
      [-29, -15.5],
      [7, 24],
      [-74.6, -69],
      'corrugated',
      0.89,
    ),
    low = block(
      a,
      'sizing-low',
      [-29, -15.5],
      [7, 14.6],
      [-69, -65.5],
      'corrugated',
      0.84,
    );
  a.mass('sizing-roof', 'shedN', -22.2, 24, -71.8, 14.2, 2.6, 6, 'iron');
  clad(b, ['left', 'front', 'back'], 3.4, 'iron');
  clad(low, ['left'], 3.8, 'iron');
  // The south bay lost its upper sheeting: posts, floors and hanging panels.
  skeleton(a, [-28.7, -16], [14.6, 23.6], [-68.9, -65.7], 3, 2);
  a.trim('box', -22.3, 18.9, -67.3, 12.6, 0.16, 3, 'timber', {
    tier: 0,
    tone: 0.68,
  });
  for (const [z, y, h, r] of [
    [-68.1, 16.2, 6.8, 0],
    [-66.4, 18.8, 3.6, 0.07],
  ] as const)
    a.trim('box', -28.95, y, z, 0.08, h, 1.5, 'corrugatedDark', {
      rx: r,
      tier: 0,
    });
  a.trim('box', -23, 20.6, -65.55, 3.4, 2.8, 0.08, 'corrugatedDark', {
    rz: -0.09,
    tier: 0,
  });
  a.trim('box', -18, 15, -65.55, 4, 3.4, 0.08, 'corrugated', {
    tier: 0,
    tone: 0.68,
  });
  const w = b.left;
  strip(w, 0, 19.8, ['sash', 'sashBroken', 'sash']);
  strip(w, -0.9, 14.4, ['sash', 'sashBoarded']);
  w.window(1.5, 9, 2, 3.2, 'louvre');
  age(w, [
    ['rustStreak', 0, 16.4, 5, 3.4],
    ['streakB', -1.4, 7.4, 2.6, 7],
  ]);
  strip(low.left, 0, 10, ['sash', 'sashBroken'], 1.1, 1.8);
  // Penthouse saddled over the screen wall, bracketed out above the canyon.
  const p = block(
    a,
    'saddle',
    [-18, -6.6],
    [18.6, 25.4],
    [-73.4, -68.4],
    'corrugatedDark',
    1.15,
  );
  a.mass('saddle-roof', 'shedW', -12.2, 25.4, -70.9, 12, 2.2, 5.6, 'iron');
  clad(p, ['right', 'front', 'back'], 2.3, 'iron');
  strip(p.right, 0, 21.4, ['sash', 'sash', 'sashBroken'], 1.1, 1.7, 0.4);
  for (const z of [-73, -70.9, -68.8])
    a.bar([-6.8, 18.6, z], [-8.5, 15.8, z], 0.24, 'iron', { tier: 0 });
}
function washery(a: Arch) {
  const c = block(
      a,
      'washery',
      [-26.5, -15.5],
      [6.5, 17.5],
      [-65.5, -56],
      'corrugatedDark',
      1.15,
    ),
    d = block(
      a,
      'screens',
      [-29.6, -15.5],
      [5.6, 11.6],
      [-56, -46.4],
      'corrugated',
      0.94,
    );
  a.mass('washery-roof', 'shedN', -21.2, 17.5, -60.8, 11.6, 3, 10, 'iron');
  a.mass(
    'screens-roof',
    'shedN',
    -22.6,
    11.6,
    -51.2,
    14.8,
    2.8,
    10,
    'corrugatedDark',
  );
  clad(c, ['left', 'front'], 3.6, 'iron');
  clad(d, ['left', 'front'], 3, 'iron');
  const w = c.left;
  strip(w, 1.6, 13.4, ['sash', 'sash', 'sashBroken']);
  strip(w, -2.4, 9.2, ['sashBroken', 'sash']);
  w.window(2.7, 8.4, 2.4, 2.8, 'shutter');
  w.trim(2.7, 8.1, 3.4, 0.16, 1.1, 'iron', { tier: 0 });
  w.trim(2.7, 11.3, 3, 0.14, 0.9, 'corrugatedDark', { tier: 0 });
  age(w, [
    ['streakA', 1.6, 11.4, 5.4, 2],
    ['rustStreak', -2.4, 6.7, 3.6, 2.6],
  ]);
  strip(
    d.left,
    -1.2,
    8,
    ['sash', 'sashBoarded', 'sash', 'sashBroken'],
    1.3,
    1.9,
  );
  age(d.left, [
    ['rustStreak', -1.2, 5.8, 6.6, 2.2],
    ['soot', 3.6, 6, 2.4, 5],
  ]);
  // South gable of the lowest step faces the load-out.
  strip(d.front, 1.6, 8, ['sash', 'sashBroken', 'sash'], 1.3, 1.9);
  // Slender bucket-elevator leg: the one vertical that breaks the stair line.
  const leg = block(
    a,
    'elevator-leg',
    [-30.2, -27.8],
    [0, 25],
    [-58.6, -56],
    'plate',
    0.84,
  );
  a.box('elevator-head', -29, 25, -57.3, 3.2, 2.6, 3.4, 'corrugatedDark');
  a.mass('elevator-cap', 'prismZ', -29, 27.6, -57.3, 3.6, 1.2, 3.8, 'iron');
  for (let y = 3; y < 25; y += 3.1)
    for (const side of ['left', 'front', 'back'] as const)
      leg[side].trim(0, y, side === 'left' ? 2.8 : 2.6, 0.22, 0.12, 'iron');
  for (let y = 0.4; y < 12; y += 0.5)
    for (const side of ['left', 'front', 'back'] as const)
      for (const u of [-1.05, 1.05]) rivets(leg[side], [u, u], y, 1);
  ladder(leg.back, 0, 5.2, 25);
  leg.left.decal(0, 9, 1.8, 13, 'rustStreak');
  // Spout from the elevator head back into the washery roof.
  a.bar([-28.4, 25.4, -58.6], [-24, 19.4, -61], 0.9, 'iron', { tier: 0 });
  // Legs, tie beams and hopper mouths of the open undercroft.
  // Each braces only towards the sides where its floor goes on.
  for (const [x, z, top, sides] of [
    [-28.4, -74, 7, 'es'],
    [-28.4, -66, 7, 'en'],
    [-21.4, -74, 7, 'ewns'],
    [-21.4, -66, 7, 'ewns'],
    [-25.9, -61, 6.5, 'ens'],
    [-21.4, -58, 6.5, 'ewns'],
    [-28.9, -47, 5.6, 'en'],
    [-21.4, -47, 5.6, 'ewns'],
    [-28.9, -52.2, 5.6, 'ens'],
  ] as const) {
    a.box('leg-foot', x, 0, z, 1.3, 0.9, 1.3, 'concreteDark');
    a.box('leg', x, 0.9, z, 0.7, top - 0.9, 0.7, 'iron', { tone: 1.2 });
    legIron(a, x, z, 0.9, 0.7);
    for (const side of sides) {
      const u = side === 'e' ? 1.5 : side === 'w' ? -1.5 : 0,
        v = side === 's' ? 1.5 : side === 'n' ? -1.5 : 0;
      a.bar([x, top - 1.6, z], [x + u, top, z + v], 0.2, 'iron');
    }
  }
  hopper(a, -25, 3.9, -70, 5, 3.1, 4.6, 'plate', 0.81);
  hopper(a, -23.8, 3.6, -64, 3.4, 2.9, 3, 'plate', 0.68);
  hopper(a, -25, 3.3, -50, 4.4, 2.3, 4, 'plate', 0.74);
  // Foot of the screen wall behind the undercroft: ribs, a rail, two mains and
  // ash doors, so the gap between the legs has a back to it.
  const back = a.at(-12, 0, -62).face('left', 3.5);
  for (let u = -12; u <= 18; u += 3)
    back.trim(u, 0, 0.36, 7, 0.26, 'iron', { tone: 1.2 });
  back.trim(3, 3.2, 32, 0.3, 0.2, 'iron', { tone: 1.2 });
  for (const [u, tile] of [
    [-10.5, 'steelDoor'],
    [1.5, 'louvre'],
    [7.5, 'steelDoor'],
    [13.5, 'louvre'],
  ] as const) {
    back.window(u, 0.5, 1.7, 2.4, tile);
    back.decal(u, 2.4, 2.4, 3, 'soot');
  }
  a.pipe(
    [
      [-15.75, 4.4, -76],
      [-15.75, 4.4, -46],
    ],
    0.4,
    'rust',
    { joint: 5 },
  );
  a.pipe(
    [
      [-15.72, 5.1, -76],
      [-15.72, 5.1, -46],
    ],
    0.28,
    'iron',
    { joint: 6 },
  );
  a.model('feeder', 'conveyor', -25, 0, -50, { quarter: 1, tint: 0.2 });
  a.model('pot', 'slag-pot', -25, 0, -70, { tint: 0.15 });
  // Ash spilt under the mouths.
  for (const [x, z, s] of [
    [-23.8, -64, 3.4],
    [-22.4, -51, 2.8],
  ] as const) {
    a.trim('cone', x, 0, z, s, 0.34, s, 'concreteDark', { tone: 0.68 });
    a.stain(x, 0, z, s * 2, s * 2.2, 'oilB');
  }
}
/** Concrete load-out: three bays between fin walls with bins hanging over. */
function loadOut(a: Arch) {
  for (const z of [-44.9, -40.7, -36.5])
    a.box('fin', -21.9, 0, z, 11.4, 9.6, 0.88, 'concreteDark');
  const b = block(
    a,
    'bins',
    [-28, -16],
    [5, 9.8],
    [-45.4, -36],
    'concrete',
    1.01,
  );
  a.box('bins-kerb', -22, 9.8, -40.7, 12.5, 0.6, 9.9, 'concreteDark');
  for (const z of [-42.8, -38.6]) {
    hopper(a, -25.4, 3, z, 3.6, 2, 3.2, 'plate', 0.74);
    hopper(a, -19.6, 3, z, 3.6, 2, 3.2, 'plate', 0.68);
  }
  for (const u of [-3, 0, 3])
    b.left.trim(u, 5, 0.5, 4.8, 0.25, 'concreteDark', { tier: 0 });
  for (const u of [-4.4, 0, 4.4])
    b.front.trim(u, 5, 0.5, 4.8, 0.25, 'concreteDark', { tier: 0 });
  b.front.text(-2.2, 7.1, 3.8, 0.9, 'CLINKER ONLY');
  age(b.left, [
    ['spall', -1.6, 6.2, 2, 2.4],
    ['streakA', 1.5, 5, 2.8, 4.4],
  ]);
  age(b.front, [
    ['streakB', 3, 5, 3, 4.4],
    ['spall', 5.2, 5.2, 1.4, 1.8],
  ]);
  // Slide chute from the screens house down on to the bins.
  slab(a, [-24, 12.6, -46.6], [-24, 10.8, -40], 2, 0.9, 'iron', { tier: 0 });
  a.box('chute-shoe', -24, 9.8, -39.4, 2.6, 1.4, 2, 'plate', { tone: 0.81 });
  a.model('spill', 'rebar-rubble', -29, 0, -40.7, { quarter: 1, tint: 0.2 });
}
/** Brick-footed transfer head closing the south end of the screen wall. */
function southHead(a: Arch) {
  const base = block(
      a,
      'south-base',
      [-15.6, -8.4],
      [0, 12],
      [-42, -36.8],
      'brickSoot',
    ),
    top = block(
      a,
      'south-head',
      [-16.4, -7.6],
      [12, 27],
      [-42.4, -36.2],
      'corrugatedDark',
      1.22,
    );
  a.mass('south-roof', 'prismZ', -12, 27, -39.3, 9.6, 2.6, 7, 'iron');
  clad(top, ['front', 'left', 'right', 'back'], 3, 'iron');
  const s = base.front;
  pilasters(s, [-3.1, 3.1], [0, 12], 1, 0.3, 'brick', 'concreteDark');
  s.opening(0, 0, 2.6, 3, 'plankDoor', {
    arched: true,
    frame: 'brick',
    sill: false,
  });
  s.opening(0, 6.4, 2, 3, 'sashBroken', { frame: 'brick' });
  doorset(s, 0, 2.6, 2.5);
  s.trim(0, 11.3, 7.5, 0.7, 0.34, 'concreteDark', { tier: 0 });
  age(s, [
    ['soot', 0, 9.7, 3, 1.6],
    ['damp', -2, 0, 3, 2.2],
    ['bills', 2.1, 1.2, 0.9, 1.3],
  ]);
  strip(top.front, 0, 14.4, ['sash', 'sashBroken', 'sash']);
  top.front.text(0, 24.3, 6.4, 1.6, 'No.5');
  age(top.front, [
    ['rustStreak', 3, 12.4, 2.4, 8],
    ['streakA', -2.6, 17, 2.6, 8],
  ]);
  for (const f of [base.right, base.left])
    f.opening(0, 2.6, 2, 3, 'bricked', { frame: 'brick' });
  base.right.opening(0, 7.4, 1.6, 2.4, 'sash', { frame: 'brick' });
  strip(top.right, 0, 19, ['sash', 'sashBroken'], 1.2, 1.8);
  strip(top.left, 0, 16, ['sash', 'sashBoarded'], 1.2, 1.8);
  top.right.decal(0, 12.4, 3, 6.4, 'rustStreak');
}
/** East face of the west screen, above the sunken yard. */
function canyonFace(a: Arch) {
  const f = a.at(-12, 0, -58).face('right', 3.5);
  // u runs north from z = -58.
  for (const u of [-15.2, -10, -4.8, 0.4, 5.6, 10.2, 23.4])
    f.trim(u, 0, 0.5, 22, 0.32, 'iron', { tier: 0 });
  for (const y of [5, 11, 17])
    f.trim(3.8, y, 40, 0.34, 0.24, 'iron', { tier: 0 });
  // Patched sheets of three ages between the ribs.
  for (const [u, y, w, h, finish, tone] of [
    [-12.6, 5.4, 4.6, 5.5, 'corrugated', 0.81],
    [-7.4, 11.4, 4.6, 5.5, 'corrugatedDark', 1.35],
    [-2.2, 0.2, 4.6, 4.7, 'plate', 0.68],
    [3, 11.4, 4.6, 5.5, 'rust', 1.08],
    [8, 5.4, 4, 5.5, 'corrugated', 0.94],
  ] as const)
    f.trim(u, y, w, h, 0.08, finish, { tone, tier: 0 });
  strip(f, -7.4, 6.6, ['sash', 'sashBroken', 'sash'], 1.1, 2.2, 0.4);
  strip(f, 3, 7, ['sashBoarded', 'sash', 'sashBroken'], 1.1, 2.2, 0.4);
  f.window(-2.2, 12, 3.4, 3.8, 'louvre');
  f.window(-12.6, 12.2, 3.6, 3.6, 'void');
  catwalk(f, [-14.8, 5], 5.6);
  // Hopper head hung over the yard, with its discharge pipe on brackets.
  f.mass('yard-hopper', 'box', 8, 11.4, 3.6, 4.6, 2.4, 'plate', { tone: 0.81 });
  hopper(a, -7.3, 8.8, -66, 2.4, 2.6, 3.6, 'plate', 0.81);
  a.pipe(
    [
      [-7.3, 8.6, -66],
      [-7.3, 5.2, -66],
      [-8.1, 3.6, -66],
    ],
    0.6,
    'rust',
    { joint: 0 },
  );
  a.pipe(
    [
      [-8.05, 0.2, -50.6],
      [-8.05, 21.6, -50.6],
    ],
    0.4,
    'rust',
  );
  f.decal(8, 5.6, 3.6, 5.3, 'rustStreak', { out: 0.1 });
  age(f, [
    ['streakB', -7.4, 0.2, 4, 5.6],
    ['soot', -2.2, 15.4, 4.4, 5],
    ['streakA', 3, 0.4, 4, 5],
    ['damp', -12.6, 0, 4, 2.4],
  ]);
}
/** Piers that carry the screen across the sunken yard, and the landing that
 * joins its stair to the yard edge. */
function undercroft(a: Arch) {
  for (const [z, x0] of [
    [-74.4, -15.3],
    [-68.6, -13.7],
    [-62.8, -13.7],
    [-57, -15.3],
    [-51.2, -15.3],
    [-45.6, -15.3],
  ] as const) {
    a.box('pier', (x0 - 8.7) / 2, -3, z, -8.7 - x0, 3, 1.2, 'concreteDark');
    a.face('right', -8.7).decal(-z, -3, 1.1, 2.6, 'streakA');
  }
  a.box('landing-pier', -19.4, -3, -62.6, 0.8, 2.7, 3, 'concrete');
  a.box('landing', -17, -0.3, -63.1, 6, 0.3, 3, 'concrete');
}
function galleries(a: Arch) {
  // Along the head of the screen up into the penthouse.
  gallery(a, [-12, 22.4, -42.2], [-12, 22.9, -68.6], {
    w: 2.6,
    h: 2.3,
    finish: 'corrugatedDark',
    open: [3],
  });
  for (const z of [-48, -54.5, -61])
    for (const x of [-13.4, -10.6])
      a.bar([x, 22, z], [x, 22.7, z], 0.24, 'iron');
  // West: from the junction house, over the flank and the main route.
  gallery(a, [-49.6, 16.4, -80], [-24.8, 23.2, -80], {
    w: 3.4,
    h: 3.1,
    finish: 'corrugated',
    open: [4],
  });
  for (const z of [-84.3, -76]) {
    a.box('footing', -41.5, 0, z, 1.3, 0.6, 1.3, 'concrete');
    a.box('leg', -41.5, 0.6, z, 0.6, 15.6, 0.6, 'iron');
  }
  a.bar([-41.5, 16, -84.3], [-41.5, 16, -76], 0.5, 'iron', { tier: 0 });
  for (const [y0, y1] of [
    [7, 11.5],
    [11.5, 16],
  ] as const) {
    a.bar([-41.5, y0, -84.3], [-41.5, y1, -76], 0.16, 'iron');
    a.bar([-41.5, y0, -76], [-41.5, y1, -84.3], 0.16, 'iron');
    a.bar([-41.5, y0, -84.3], [-41.5, y0, -76], 0.3, 'iron', { tier: 0 });
  }
  // South: over the south route, between the stacks, to the flue tower.
  gallery(a, [-12, 20.6, -36.4], [-12, 12.6, -7.4], {
    w: 3.4,
    h: 3,
    finish: 'corrugated',
    open: [5],
  });
  trestle(a, -12, -23.6, 15.9, 4.6, 'x');
  // Level bridge across the yard to the sinter shed.
  gallery(a, [-8.6, 13.4, -53], [8.6, 13.4, -53], {
    w: 3,
    h: 2.8,
    finish: 'corrugatedDark',
    open: [1],
  });
  a.pipe(
    [
      [-8.6, 8.2, -79.4],
      [8.6, 8.2, -79.4],
    ],
    0.8,
    'rust',
    { tier: 0 },
  );
  a.pipe(
    [
      [-8.6, 9.6, -78.4],
      [8.6, 9.6, -78.4],
    ],
    0.5,
    'iron',
    { tier: 0 },
  );
}
