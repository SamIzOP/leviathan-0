import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { building } from '../registry';
import type { WindowTile } from '../finishes';
import { blindArch, doorway } from './hall-kit';
/** PATTERN STORE closes the vista of the west lane: five timber storeys on a
 * brick undercroft, jettied, braced from outside and hung with hoists. */
export function patternStore(k: LevelKit): void {
  const w = 20,
    d = 16.4,
    front = d / 2,
    b = building(k, 'hall', {
      id: 'pattern-store',
      name: 'PATTERN STORE / TIMBER WAREHOUSE',
      x: 79,
      z: -236.6,
      w: 34,
      d,
      h: 24,
      roof: 'pitched',
    }).at(6, 0, 0);
  b.box('plinth', 0, 0, 0, w + 0.4, 0.8, d + 0.4, 'concrete');
  b.box('undercroft', 0, 0.8, 0, w, 3.8, d, 'brickSoot');
  b.box('store', 0, 4.6, 0, w + 0.5, 7.2, d + 0.5, 'timber', { tone: 0.8 });
  b.box('jetty', 0, 11.8, 0, w + 1.3, 5.7, d + 1.3, 'timber', { tone: 0.95 });
  b.mass('roof', 'prismZ', 0, 17.5, 0, w + 2.8, 5, d + 2.6, 'slate');
  b.trim('box', 0, 22.3, 0, 0.5, 0.25, d + 2.8, 'iron', { tier: 0 });
  // Barge boards and purlin ends make the gable read as carpentry.
  for (const s of [-1, 1]) {
    b.bar([s * 11.4, 17.4, 9.55], [0, 22.4, 9.55], 0.42, 'timber', {
      tier: 0,
      tone: 0.6,
    });
    for (const t of [0.25, 0.5, 0.75])
      b.trim(
        'box',
        s * 11.2 * t,
        21.9 - 4.8 * t,
        9.4,
        0.3,
        0.36,
        0.9,
        'timber',
        { tone: 0.55 },
      );
  }
  const f = b.face('front', front + 0.25),
    j = b.face('front', front + 0.65),
    g = b.face('front', front),
    posts = [-9.9, -6.1, -2.3, 2.3, 6.1, 9.9];
  // Frame: posts, floor beams on joist ends, and long external braces.
  for (const u of posts) {
    f.trim(u, 4.6, 0.42, 7.2, 0.24, 'timber', { tier: 0, tone: 0.5 });
    j.trim(u * 1.03, 11.8, 0.42, 5.7, 0.24, 'timber', { tier: 0, tone: 0.5 });
  }
  for (const y of [4.6, 8.2])
    f.trim(0, y, w + 0.9, 0.4, 0.34, 'timber', { tier: 0, tone: 0.55 });
  for (const y of [11.8, 14.9, 17.1])
    j.trim(0, y, w + 1.7, 0.42, 0.34, 'timber', { tier: 0, tone: 0.55 });
  for (let i = 0; i < 14; i++)
    f.trim(-9.75 + i * 1.5, 11.4, 0.24, 0.36, 0.75, 'timber', { tone: 0.5 });
  const brace = (x0: number, y0: number, x1: number, y1: number, z: number) =>
    b.bar([x0, y0, z], [x1, y1, z], 0.3, 'timber', { tier: 0, tone: 0.45 });
  const zf = front + 0.55,
    zj = front + 0.98;
  brace(-9.9, 4.8, -6.1, 11.6, zf);
  brace(9.9, 4.8, 6.1, 11.6, zf);
  brace(-6.1, 4.9, -2.3, 8.2, zf);
  brace(6.1, 8.5, 2.3, 11.6, zf);
  brace(-10.2, 17.2, -6.3, 12, zj);
  brace(10.2, 17.2, 6.3, 12, zj);
  brace(-6.3, 15, -2.4, 12.1, zj);
  brace(2.4, 15.2, 6.3, 17.2, zj);
  // Undercroft: cart arch, shutter, bricked bay and a person door.
  blindArch(g, -7.2, 0.4, 3.6, 2, 'iron', 'brickPale', 0.2);
  doorway(g, -7.2, 3.4, 2.8, 'plankDoor', 0.2);
  doorway(g, -2.6, 3.2, 3.7, 'shutter', 0.2);
  g.trim(-2.6, 3.7, 3.9, 0.4, 0.3, 'timber', { tone: 0.5 });
  doorway(g, 2.4, 1.5, 2.7, 'steelDoor', 0.2);
  g.trim(2.4, 2.7, 2.1, 0.28, 0.32, 'trim');
  g.opening(7, 1.3, 3.4, 2, 'bricked', { frame: 'brickPale' });
  for (const u of [-9.5, -4.8, 0.2, 4.6, 9.5])
    g.mass('pier', 'box', u, 0, 0.8, 4.4, 0.42, 'brickSoot');
  g.decal(7, 0, 4, 1.6, 'streakA');
  g.decal(-2.6, 0.1, 3.2, 1.8, 'rustStreak', { out: 0.275 });
  // Windows: every storey was altered at a different time.
  const lights: [Facade, number, number, number, WindowTile][] = [
    [f, -4.2, 5.7, 1.9, 'sash'],
    [f, 4.2, 5.7, 1.9, 'sashBoarded'],
    [f, 8, 9.2, 1.6, 'sashBroken'],
    [f, -4.2, 9.2, 1.9, 'sash'],
    [j, -8.3, 13, 1.7, 'sashBroken'],
    [j, 4.3, 12.8, 1.9, 'sash'],
    [j, -4.3, 15.4, 1.7, 'pairBoarded'],
    [j, 8.3, 15.4, 1.7, 'pair'],
  ];
  for (const [face, u, y, width, tile] of lights) {
    const h = y > 15 ? 1.5 : 1.8;
    face.window(u, y, width, h, tile);
    face.trim(u, y - 0.18, width + 0.5, 0.18, 0.26, 'timber', { tone: 0.5 });
    face.trim(u, y + h, width + 0.5, 0.2, 0.3, 'timber', { tone: 0.5 });
  }
  // Loading doors one above another, with landing boards on brackets.
  for (const [face, y] of [
    [f, 5],
    [f, 8.7],
    [j, 12.2],
  ] as const) {
    face.window(
      0,
      y,
      2.8,
      y === 5 ? 2.2 : 2.7,
      y === 8.7 ? 'void' : 'plankDoor',
    );
    face.trim(0, y - 0.14, 3.6, 0.16, 1.1, 'timber', { tone: 0.6 });
    for (const s of [-1, 1])
      face.trim(s * 1.5, y - 0.6, 0.2, 0.46, 0.7, 'timber', { tone: 0.45 });
  }
  hoist(b.at(0, 0, front + 0.65), 15, 4.2, 3, 11.4);
  // Fixed over the external braces, not behind them.
  f.trim(0, 7.3, 11, 1.1, 0.5, 'timber', { tier: 0, tone: 0.42 });
  f.text(0, 7.38, 10, 0.94, 'PATTERN STORE', { out: 0.52 });
  flank(b, d);
  wing(b);
  b.stain(-3, 0, front + 3, 8, 5, 'oilA');
  b.stain(5, 0, front + 2, 6, 4, 'damp');
  b.stain(0, 0, front + 1.2, 1.2, 1.2, 'grille');
  b.model('pallets', 'crate', 8.4, 0, front + 1.6);
  b.model('pallets', 'crate', 7.1, 0, front + 1.5, { tint: 0.8 });
}
/** Projecting hoist house on struts, with its beam, falls and a hanging load. */
function hoist(a: Arch, y: number, w: number, out: number, drop: number) {
  a.box('lucam', 0, y, out / 2, w, 3.4, out, 'corrugatedDark');
  a.mass(
    'lucam-roof',
    'prismZ',
    0,
    y + 3.4,
    out / 2 + 0.2,
    w + 1,
    1.7,
    out + 1,
    'slate',
  );
  const f = a.face('front', out);
  f.window(0, y + 0.3, 2, 2.3, 'void');
  f.trim(0, y - 0.05, w + 0.3, 0.3, 0.15, 'timber', { tier: 0, tone: 0.5 });
  for (const s of [-1, 1]) {
    a.bar(
      [s * (w / 2 - 0.2), y - 3, 0.1],
      [s * (w / 2 - 0.2), y + 0.1, out - 0.3],
      0.3,
      'timber',
      { tier: 0, tone: 0.5 },
    );
    f.trim(s * (w / 2 - 0.1), y, 0.24, 3.4, 0.12, 'timber', { tone: 0.5 });
  }
  a.trim('box', 0, y + 2.7, out + 0.7, 0.3, 0.42, 1.9, 'iron', { tier: 0 });
  a.trim('cylinderX', 0, y + 2.25, out + 1.3, 0.24, 0.6, 0.6, 'rust');
  a.bar([0, y + 2.4, out + 1.3], [0, drop, out + 1.3], 0.07, 'iron', {
    tier: 0,
  });
  a.trim('box', 0, drop - 1.1, out + 1.3, 1.5, 1.1, 1.2, 'timber');
}
/** East flank: raking shores, rails and windows. */
function flank(b: Arch, d: number) {
  const f = b.face('right', 10),
    up = b.face('right', 10.25),
    top = b.face('right', 10.65);
  for (const z of [-5.4, -0.6, 4.4]) {
    b.mass('shore', 'shedW', 11.2, 0, z, 2.4, 10, 0.46, 'timber', {
      tone: 0.55,
    });
    b.box('shore-foot', 12.3, 0, z, 0.9, 0.5, 0.9, 'concrete');
  }
  for (const y of [4.6, 8.2])
    up.trim(0, y, d + 0.9, 0.4, 0.3, 'timber', { tier: 0, tone: 0.55 });
  for (const y of [11.8, 14.9, 17.1])
    top.trim(0, y, d + 1.7, 0.42, 0.3, 'timber', { tier: 0, tone: 0.55 });
  for (const u of [-6, -2, 2, 6]) {
    up.trim(u, 4.6, 0.36, 7.2, 0.2, 'timber', { tone: 0.5 });
    top.trim(u, 11.8, 0.36, 5.7, 0.2, 'timber', { tone: 0.5 });
  }
  for (const [u, y, tile] of [
    [-4, 9.1, 'sash'],
    [4, 9.1, 'sashBoarded'],
    [0, 12.8, 'pair'],
    [-4, 15.2, 'sashBroken'],
  ] as const)
    (y > 11 ? top : up).window(u, y, 2, 1.9, tile);
  f.window(2, 1.4, 1.6, 2, 'bricked');
}
/** Lower, older store under a monopitch, leaning on the main block. */
function wing(b: Arch) {
  const x = -16.45,
    w = 12.9,
    d = 10,
    z = -3,
    front = z + d / 2,
    f = b.at(x, 0, 0).face('front', front);
  b.box('wing', x, 0, z, w, 9, d, 'brick');
  b.mass(
    'wing-roof',
    'shedE',
    x - 0.2,
    9,
    z,
    w + 0.8,
    3.4,
    d + 1,
    'corrugated',
  );
  b.box('wing-flue', x - 4.6, 0, front - 0.6, 1.5, 15, 1.5, 'brickSoot');
  b.box('wing-flue-cap', x - 4.6, 15, front - 0.6, 1.9, 0.5, 1.9, 'trim');
  doorway(f, 1.6, 4, 4, 'shutter', 0.14);
  f.trim(1.6, 4, 5, 0.45, 0.25, 'trim');
  f.trim(1.6, 4.45, 5.4, 0.16, 1.5, 'corrugatedDark', { tier: 0 });
  for (const s of [-1, 1])
    b.bar(
      [x + 1.6 + s * 2.4, 4.6, front + 1.4],
      [x + 1.6 + s * 2.4, 6, front],
      0.08,
      'iron',
    );
  f.opening(-2.4, 5.4, 1.8, 2.4, 'sashBroken', { frame: 'brickPale' });
  f.opening(0.8, 5.8, 1.8, 2, 'sash', { frame: 'brickPale' });
  f.opening(4, 5.8, 1.8, 2, 'bricked', { frame: 'brickPale' });
  f.trim(0, 8.5, w + 0.2, 0.5, 0.3, 'trim', { tier: 0 });
  f.trim(0, 0, w, 0.9, 0.14, 'concrete');
  f.decal(-2.4, 2.6, 3, 2.8, 'streakA');
  f.decal(4.6, 1, 2.4, 2.4, 'bills', { tier: 2 });
}
/** MACHINE SHOP: four unequal north-light teeth in profile across the gate
 * vista. Local x runs north to south, the front faces the west lane. */
export function machineShop(k: LevelKit): void {
  const w = 29.4,
    d = 30,
    eaves = 8.6,
    b = building(k, 'hall', {
      id: 'machine-shop',
      name: 'MACHINE SHOP / UNEQUAL NORTH LIGHTS',
      x: 113,
      z: -86.3,
      turn: 3,
      w,
      d,
      h: 14,
      roof: 'sawtooth',
    }),
    f = b.face('front', d / 2);
  b.box('plinth', 0, 0, 0, w, 1, d + 0.3, 'concrete');
  b.box('body', 0, 1, 0, w, eaves - 1, d, 'brick');
  let x = -w / 2;
  for (const [i, [width, h]] of (
    [
      [6.6, 3.6],
      [9.4, 5.3],
      [5, 2.6],
      [8.4, 4.4],
    ] as const
  ).entries()) {
    const x0 = x,
      x1 = x + width;
    x = x1;
    tooth(b, i, x0, x1, eaves, h, d);
    // Piers mark the valley gutters down the front.
    if (i) {
      f.mass('pier', 'box', x0, 0, 1, eaves + 0.5, 0.5, 'brickSoot');
      f.trim(x0, eaves + 0.5, 1.3, 0.3, 0.6, 'trim', { tier: 0 });
      b.pipe(
        [
          [x0 + 0.75, eaves, d / 2 + 0.2],
          [x0 + 0.75, 0.2, d / 2 + 0.2],
        ],
        0.2,
        'rust',
        { joint: 4 },
      );
      f.decal(x0 + 0.8, 0.8, 1.8, 4, 'rustStreak');
    }
  }
  f.trim(0, eaves - 0.5, w, 0.5, 0.24, 'trim', { tier: 0 });
  f.trim(0, eaves - 0.75, w, 0.25, 0.12, 'brickPale');
  // Tooth 1: round-headed pair. 2: wagon door. 3: bricked. 4: tall grids.
  for (const u of [-13.1, -9.9])
    f.opening(u, 2.4, 1.9, 3.4, u < -11 ? 'sash' : 'sashBroken', {
      arched: true,
      frame: 'brickPale',
    });
  doorway(f, -3.6, 5, 5.4, 'shutter', 0.15);
  f.trim(-3.6, 5.4, 6.4, 0.6, 0.3, 'steel', { tier: 0 });
  for (const s of [-1, 1]) {
    f.trim(-3.6 + s * 2.8, 0, 0.6, 5.4, 0.28, 'steel', { tier: 0 });
    f.trim(-3.6 + s * 2.8, 0, 0.7, 1, 0.34, 'iron');
  }
  f.text(-3.6, 6.4, 8, 1.2, 'MACHINE SHOP');
  doorway(f, 0.18, 1.1, 2.5, 'steelDoor', 0.15);
  f.opening(3.6, 2.4, 2.8, 3.8, 'bricked', { frame: 'brickPale' });
  f.trim(3.6, 6.9, 3.2, 0.2, 0.2, 'brickPale');
  f.opening(8.4, 1.9, 2.8, 5, 'grid', { frame: 'trim' });
  f.opening(12.2, 1.9, 2.8, 5, 'gridBroken', { frame: 'trim' });
  f.decal(12.2, 1, 3.4, 0.7, 'streakA');
  f.decal(-3.6, 5.6, 5, 1.1, 'soot');
  b.stain(-3.6, 0, d / 2 + 2, 6, 5, 'oilA');
  northSide(b, w, d, eaves);
  for (const s of [-0.72, 0.72])
    b.trim('box', -3.6 + s, 0, d / 2 + 2.6, 0.12, 0.08, 5.2, 'rust');
}
/** One north light: glazed upright, sloped sheet, raking coping, vents. */
function tooth(
  b: Arch,
  i: number,
  x0: number,
  x1: number,
  y: number,
  h: number,
  d: number,
) {
  const w = x1 - x0,
    mid = (x0 + x1) / 2,
    bare = i === 2;
  for (const s of [-1, 1]) {
    b.bar([x0, y + h, (s * d) / 2], [x1, y, (s * d) / 2], 0.4, 'trim', {
      tier: 0,
    });
    b.bar([x0, y, (s * d) / 2], [x0, y + h + 0.2, (s * d) / 2], 0.4, 'trim', {
      tier: 0,
    });
  }
  if (bare) {
    // Burnt-out tooth: rafters and a few battens against the sky.
    for (let n = 0; n <= 6; n++) {
      const z = -d / 2 + (d * n) / 6;
      b.bar([x0, y, z], [x0, y + h, z], 0.2, 'iron', { tier: 0 });
      b.bar([x0, y + h, z], [x1, y, z], 0.2, 'iron', { tier: 0 });
    }
    b.bar([x0, y + h, -d / 2], [x0, y + h, d / 2], 0.22, 'iron', { tier: 0 });
    b.bar([mid, y + h / 2, -d / 2], [mid, y + h / 2, d / 4], 0.14, 'iron');
    b.stain(mid, y, 0, w - 1, 16, 'scorch');
    return;
  }
  b.mass(
    'tooth',
    'shedW',
    mid,
    y,
    0,
    w,
    h,
    d - 0.4,
    i === 1 ? 'corrugated' : 'slate',
  );
  const glass = b.face('left', -x0),
    n = 6;
  for (let p = 0; p < n; p++) {
    const u = -d / 2 + ((p + 0.5) * d) / n;
    glass.window(
      u,
      y + 0.5,
      d / n - 0.4,
      h - 0.9,
      (p + i) % 3 ? 'skylight' : 'gridBroken',
    );
    glass.trim(u + d / n / 2, y, 0.22, h, 0.2, 'iron');
  }
  glass.trim(0, y + h - 0.35, d, 0.35, 0.3, 'iron', { tier: 0 });
  // Raking gable: a louvre or a void where the lathes breathed out.
  const f = b.face('front', d / 2 - 0.2);
  f.window(x0 + w * 0.24, y + 0.5, w * 0.24, h * 0.42, i ? 'louvre' : 'void');
  for (const z of [-d / 3, 2, d / 3.4]) {
    b.trim('cylinder', mid, y + h * 0.4, z, 0.8, 1.5, 0.8, 'rust', { tier: 0 });
    b.trim('cone', mid, y + h * 0.4 + 1.5, z, 1.3, 0.5, 1.3, 'iron');
  }
}
/** Yard side: paired sashes, buttresses, a compressor lean-to and a cyclone. */
function northSide(b: Arch, w: number, d: number, eaves: number) {
  const f = b.face('left', w / 2);
  f.trim(0, eaves - 0.5, d, 0.5, 0.24, 'trim', { tier: 0 });
  for (const u of [-14.4, -9.6, -4.4, 4.2, 9.2, 14.4])
    f.mass('buttress', 'box', u, 0, 0.8, 7.2, 0.6, 'brickSoot');
  for (const [u, tile] of [
    [-13, 'sash'],
    [-11, 'sashBroken'],
    [-7, 'bricked'],
    [5.7, 'sash'],
    [7.7, 'sash'],
    [11.9, 'sashBoarded'],
  ] as const)
    f.opening(u, 2.4, 1.6, 3.6, tile, { arched: true, frame: 'brickPale' });
  // Lean-to straddles the wall between the third and fourth buttress.
  const y = 4.7;
  f.mass('lean-to', 'box', 0, 0, 7.6, y, 3.4, 'corrugated');
  b.mass(
    'lean-to-roof',
    'shedE',
    -w / 2 - 1.7,
    y,
    0,
    4,
    1.5,
    8.4,
    'corrugatedDark',
  );
  const l = b.face('left', w / 2 + 3.4);
  doorway(l, -1.7, 2.2, 2.6, 'steelDoor', 0.08);
  l.window(1.8, 1.8, 2.8, 1.6, 'louvre');
  l.trim(0, 0, 7.6, 0.5, 0.08, 'concrete');
  l.decal(1.8, 0.2, 3, 1.6, 'rustStreak');
  b.trim('cylinder', -w / 2 - 2.4, y + 0.6, 2.6, 0.5, 6.4, 0.5, 'rust', {
    tier: 0,
  });
  b.trim('cone', -w / 2 - 2.4, y + 7, 2.6, 0.9, 0.4, 0.9, 'iron');
  b.model('cyclone', 'dust-cyclone', -w / 2 - 2, 0, -7.2);
  b.pipe(
    [
      [-w / 2 - 2, 5.7, -7.2],
      [-w / 2 - 2, 7.4, -7.2],
      [-w / 2 + 0.2, 7.4, -7.2],
    ],
    0.7,
    'rust',
    { joint: 0 },
  );
  b.model('compressor', 'compressor', -w / 2 - 1.6, 0, 11.8, { quarter: 1 });
  b.stain(-w / 2 - 3, 0, -7, 6, 6, 'soot');
  b.stain(-w / 2 - 5, 0, 0, 5, 8, 'oilB');
}
