import type { Arch, Facade } from '../builder';
import { debris, downpipe, row, stack, wall } from './tenements-kit';
/** Gallery floors above the arcade, and the eaves, metres above the court. */
export const FLOORS = [4.8, 8.25, 11.7, 15.15, 18.6],
  EAVES = 22,
  /** The firebreak wall is 7 m thick; both facades start at its faces. */
  FACE = 3.5;
/** The bombed-out east corner: floors, joists and hearths open to the rain. */
export function ruin(b: Arch, south: Facade, north: Facade) {
  const x0 = 15.2,
    out = 8.4;
  // Brick skins cover the bare firebreak wherever plaster has come away.
  south.trim(26.1, 4.8, 21.8, 17.2, 0.05, 'brick', { tier: 0 });
  north.trim(-26.1, 1, 21.8, 21, 0.05, 'brickSoot', { tier: 0 });
  // Floors, each a little shorter than the one below, with bared joists.
  const ends = [34.6, 30.4, 27.2, 22.6, 19.2];
  FLOORS.forEach((y, n) => {
    const x1 = ends[n]!;
    b.box(
      'floor',
      (x0 + x1) / 2,
      y - 0.28,
      (FACE + out) / 2,
      x1 - x0,
      0.28,
      out - FACE,
      'concreteDark',
    );
    b.box(
      'floor-tongue',
      x1 + 0.7,
      y - 0.28,
      FACE + 1.1 + (n % 2) * 1.6,
      1.5,
      0.28,
      2,
      'concreteDark',
    );
    for (let j = 0; j < 7; j++) {
      const reach = 0.7 + ((j * 5 + n * 3) % 7) * 0.32;
      b.bar(
        [x1 - 0.6, y - 0.42, FACE + 0.35 + j * 0.72],
        [
          x1 + reach,
          y - 0.42 - (j % 3 === 1 ? 0.55 : 0.04),
          FACE + 0.35 + j * 0.72,
        ],
        0.17,
        'timber',
        { tier: 1 },
      );
    }
    b.trim(
      'box',
      (x0 + x1) / 2,
      y - 0.5,
      FACE + 2.4,
      x1 - x0,
      0.24,
      0.2,
      'iron',
      { tier: 0 },
    );
  });
  // Outer wall steps down in torn bays; openings are plain holes with light.
  const bays: [number, number, number][] = [
    [15.2, 19, 21.6],
    [19, 22.8, 17.4],
    [22.8, 26.8, 13.4],
    [26.8, 30.4, 9.2],
    [30.4, 34, 6.3],
  ];
  for (const [i, [a, c, top]] of bays.entries()) {
    const w = c - a,
      cx = (a + c) / 2;
    b.box('torn-foot', cx, 0, out, w + 0.02, 1.1, 0.7, 'concreteDark');
    b.box('torn-pier', a + 0.55, 1.1, out, 1.1, top - 1.1, 0.5, 'brick');
    // Each bay keeps a pair of narrow openings about a brick mullion.
    let y = 1.1;
    for (let n = 0; y < top - 0.6; n++) {
      const next = FLOORS[n] ?? EAVES,
        last = next > top - 0.5,
        sill = last ? top - y : n ? 0.85 : 0.9,
        u = cx + 0.55,
        span = w - 1.1;
      b.box('torn-sill', u, y, out, span, sill, 0.5, 'brick');
      if (last) break;
      const h = next - 0.7 - y - sill;
      b.box('torn-head', u, next - 0.7, out, span, 0.7, 0.5, 'brick');
      b.box('torn-mullion', u, y + sill, out, 0.75, h, 0.48, 'brick');
      b.trim('box', u, y + sill - 0.04, out + 0.1, span, 0.16, 0.56, 'trim');
      b.trim('box', u, next - 0.72, out + 0.08, span, 0.24, 0.5, 'trim');
      if (n && (i + n) % 3 === 1)
        b.face('front', out).window(
          u + (n % 2 ? 1 : -1) * (span / 4 + 0.19),
          y + sill,
          span / 2 - 0.38,
          h,
          n % 2 ? 'pairBoarded' : 'sashBoarded',
          { out: 0 },
        );
      y = next;
    }
    // Loose teeth of brick keep the break from reading as neat steps.
    b.trim('box', a + 0.45, top - 0.05, out, 0.8, 0.75, 0.46, 'brick', {
      tier: 0,
      rz: 0.12,
    });
    b.trim('box', a + 1.5, top - 0.35, out, 1.4, 0.6, 0.44, 'brick', {
      tier: 0,
      rz: -0.35,
    });
  }
  b.box('torn-end', 34.4, 0, out - 0.35, 0.8, 5.2, 1.1, 'brick');
  b.box('torn-stub', 36.8, 0, out - 0.1, 3.4, 1.15, 0.6, 'brick');
  // Ground floor party walls divide the open rooms.
  for (const x of [20.4, 27])
    b.box('party', x, 0, FACE + 1.5, 0.35, FLOORS[0]! - 0.28, 3, 'brickPale');
  hearths(wall(b, 1, 37));
  endRooms(b);
  // South rooms: paper, plaster and fireplaces still hang on the wall.
  for (const [x, n] of [
    [29.4, 1],
    [33.6, 0],
    [25.4, 2],
    [32, 2],
    [21.6, 4],
  ] as const) {
    const y = FLOORS[n]!;
    south.trim(x, y + 0.05, 3.4, 2.9, 0.07, n % 2 ? 'render' : 'brickPale', {
      tier: 0,
      tone: 0.8,
    });
    south.window(x + 0.4, y + 0.05, 1, 1, 'void', { out: 0.1 });
    south.trim(x + 0.4, y + 1.05, 1.6, 0.16, 0.3, 'trim');
    south.decal(x + 0.4, y + 1, 1.8, 2, 'soot', { out: 0.1 });
  }
  for (const n of [1, 2, 3, 4])
    south.trim(
      (ends[n]! + 37) / 2,
      FLOORS[n]! - 0.25,
      37 - ends[n]!,
      0.22,
      0.3,
      'concrete',
      { tier: 0 },
    );
  // North flank: a shorter torn return.
  const nz = -6.4;
  b.box('torn-foot', 27, 0, nz, 16, 1.1, 0.7, 'concreteDark');
  for (const [x, w, h] of [
    [20, 2.2, 15.4],
    [23.8, 1.4, 11.8],
    [27.2, 1.4, 10],
    [30.6, 1.4, 6.8],
    [34, 1.8, 5.4],
  ] as const) {
    b.box('torn-pier', x, 1.1, nz, w, h - 1.1, 0.5, 'brickSoot');
    b.trim('box', x + 0.2, h - 0.2, nz, w * 0.7, 0.8, 0.46, 'brickSoot', {
      tier: 0,
      rz: 0.3,
    });
  }
  b.box('torn-head', 25.4, 3.7, nz, 10.6, 1, 0.5, 'brickSoot');
  b.box('torn-head', 23.4, 7.1, nz, 7.2, 1.1, 0.5, 'brickSoot');
  b.box(
    'floor',
    25.3,
    FLOORS[0]! - 0.28,
    -4.8,
    12.2,
    0.28,
    2.7,
    'concreteDark',
  );
  b.box('floor', 22.4, FLOORS[1]! - 0.28, -4.8, 6.4, 0.28, 2.7, 'concreteDark');
  b.box('floor', 20.6, FLOORS[2]! - 0.28, -4.8, 3, 0.28, 2.7, 'concreteDark');
  for (const [x, n, z] of [
    [30.6, 0, -4.2],
    [31, 0, -5.4],
    [25.2, 1, -4.4],
    [25, 1, -5.6],
    [21.6, 2, -5],
  ] as const)
    b.bar(
      [x - 0.6, FLOORS[n]! - 0.4, z],
      [x + 1.9, FLOORS[n]! - 0.75, z],
      0.18,
      'timber',
    );
  // The party wall behind it: bricked lights, floor lines, a breast that held.
  // Openings sit on the brick skin and its plaster patches.
  const skin = wall(b, 2, FACE + 0.07);
  for (const [i, pattern] of [
    'x.v.x',
    'vP.xp',
    'p.x.v',
    'xv.p.',
    '.p.xv',
    'x..p.',
  ].entries()) {
    const y = 1.3 + i * 3.45 + (i ? 0.35 : 0);
    row(skin, -26.2, 20, y, pattern, {
      w: 1.1,
      h: 1.6,
      sill: false,
      foot: y - 1.6,
      frame: i % 2 ? 'brickPale' : 'trim',
    });
  }
  for (const [n, y] of FLOORS.entries())
    north.trim(
      -26 + (n % 2) * 1.6,
      y - 0.3,
      20.5 - n * 1.3,
      0.24,
      0.24 + (n % 2) * 0.1,
      n % 2 ? 'timber' : 'concreteDark',
      { tier: 0 },
    );
  north.mass('breast', 'box', -28.6, 0, 2.4, 22, 0.8, 'brick');
  stack(b, 28.6, EAVES, -3.7, 2.2, 3.4, 0.9, 2, 'brickSoot', 0);
  downpipe(skin, -35.6, 6, 21);
  for (const [u, y] of [
    [-25, 11.8],
    [-33.6, 8.4],
    [-32.4, 15.3],
    [-20.6, 18.8],
  ] as const) {
    north.trim(u, y, 3.2, 2.8, 0.07, 'render', { tier: 0, tone: 0.75 });
    north.decal(u, y - 1, 3, 3.4, 'streakA', { out: 0.1 });
  }
  // The wall head: ragged masonry and bare rafters where the mansard stopped.
  for (const [x, w, h, z, d] of [
    [17.2, 4, 4.4, 1.6, 0.6],
    [16.6, 2.8, 3, -2.6, 0.6],
    [21, 3.2, 2.4, 1.4, 0.7],
    [25.6, 3.4, 1.5, -1.8, 1.2],
    [31, 4, 1.1, 1.8, 1.4],
    [35.6, 2.6, 2, 0, 3.2],
  ] as const) {
    b.box('ragged', x, EAVES, z, w, h, d, 'brick');
    b.trim(
      'box',
      x - w * 0.2,
      EAVES + h - 0.25,
      z,
      w * 0.45,
      0.8,
      d * 0.96,
      'brick',
      { tier: 0, rz: 0.22 },
    );
  }
  stack(b, 24, EAVES, 1.6, 2.4, 6.6, 1.1, 2, 'brickSoot', 0);
  for (let i = 0; i < 5; i++) {
    const x = 15.7 + i * 1.5,
      s = 1 - i * 0.12;
    b.bar(
      [x, EAVES + 0.1, 5.4 - i * 0.1],
      [x + 0.1, EAVES + 4.6 * s, 3.2 - i * 0.2],
      0.2,
      'timber',
      { tier: 0 },
    );
    b.bar([x, EAVES + 0.1, -3.35], [x, EAVES + 4.4 * s, -1.6], 0.2, 'timber', {
      tier: 0,
    });
    if (i < 3)
      b.bar(
        [x, EAVES + 4.4 * s, -1.7],
        [x, EAVES + 4.5 * s, 3.4],
        0.18,
        'timber',
        { tier: 0 },
      );
  }
  b.box('wall-plate', 18.6, EAVES, 5.2, 7, 0.3, 0.4, 'timber');
  b.box(
    'plate-post',
    21.9,
    FLOORS[4]!,
    5.2,
    0.3,
    EAVES - FLOORS[4]!,
    0.3,
    'timber',
  );
  rubble(b);
}
/** East end of the party wall: five hearths one above the other, and a stair. */
export function hearths(f: Facade) {
  f.trim(0, 0, 7, 0.9, 0.16, 'concreteDark', { tier: 0 });
  for (const [n, floor] of [0, ...FLOORS].entries()) {
    const y = floor + 0.05;
    if (n)
      f.mass(
        'floor-scar',
        'box',
        n % 2 ? 0.6 : -0.7,
        floor - 0.32,
        5.2 - (n % 3) * 0.7,
        0.3,
        0.5 + ((n * 3) % 4) * 0.4,
        'concreteDark',
      );
    if (n === 5) break;
    const paper = n % 2 ? 'render' : 'brickPale';
    f.trim(-1.7, y, 3.3, 3.05, 0.06, paper, { tier: 0, tone: 0.86 });
    f.trim(
      1.9,
      y + 0.2,
      2.9,
      2.7 - (n % 3) * 0.5,
      0.05,
      n % 2 ? 'brickPale' : 'render',
      { tier: 0, tone: 0.7 },
    );
    // Chimney breast, hearth, mantel and the soot it left.
    f.trim(-1.5, y, 1.9, 3.3, 0.3, 'brick', { tier: 0 });
    f.window(-1.5, y, 0.95, 1, 'void', { out: 0.32 });
    f.trim(-1.5, y + 1.05, 1.7, 0.16, n ? 0.45 : 0.34, 'trim');
    f.decal(-1.5, y + 1.1, 1.8, 2, 'soot', { out: 0.34 });
    f.decal(1.9, y, 2.6, 2.6, n % 2 ? 'streakA' : 'crack', { out: 0.09 });
    for (let j = 0; j < 4; j++)
      f.trim(
        0.3 + j * 0.85,
        floor - 0.55,
        0.16,
        0.2,
        0.4 + ((j + n) % 3) * 0.35,
        'timber',
        { tier: 2 },
      );
  }
  // Ghost of the stair string rising through two storeys.
  f.arch.bar(
    [0.4, 5, f.plane + 0.12],
    [3.1, 8, f.plane + 0.12],
    0.22,
    'timber',
  );
  f.arch.bar(
    [3.1, 8.5, f.plane + 0.12],
    [0.4, 11.4, f.plane + 0.12],
    0.22,
    'timber',
  );
}
function rubble(b: Arch) {
  b.model('rubble', 'rebar-rubble', 38.8, 0, 6.6);
  b.model('rubble', 'rebar-rubble', 36.6, 0, 11.4, { quarter: 1 });
  b.model('rubble', 'broken-slab', 32.4, 0, 11.2);
  b.model('rubble', 'rubble', 28.2, 0, 10.6);
  b.model('rubble', 'broken-slab', 40.9, 0, 1.8, { quarter: 1 });
  b.model('rubble', 'rebar-rubble', 40, 0, -3.4, { quarter: 1 });
  b.model('rubble', 'collapsed-wall', 44.4, 0, 5.4, { quarter: 1 });
  b.model('rubble', 'broken-column', 42.2, 0, 10.8);
  b.model('rubble', 'rubble', 36.4, 0, -8.8);
  b.model('rubble', 'girder-stack', 31, 0, -9.4, { quarter: 1 });
  // Loose bricks and laths bind the separate heaps into one fall of masonry.
  for (const [x, z, r, n] of [
    [39.4, 3, 5, 42],
    [34.6, 10.6, 4.4, 34],
    [40, -4, 3.6, 22],
    [27, 10.2, 3, 16],
    [43.4, 8, 3.4, 16],
  ] as const) {
    debris(b, x, z, r, n);
    b.stain(x + r * 0.3, 0, z + r * 0.4, r * 2.6, r * 2.4, 'damp');
  }
}
/** Cross walls still standing past the end of the firebreak: four storeys of
 * open rooms, cut through like a doll's house and stepping down to the yard. */
function endRooms(b: Arch) {
  const cuts: [number, number, number][] = [
    [37, 38.7, 18.4],
    [38.7, 40, 13.2],
    [40, 41.4, 8.9],
    [41.4, 42.8, 5.3],
  ];
  for (const s of [-1, 1])
    for (const [i, [a, c, h]] of cuts.entries()) {
      const top = s > 0 ? h : h - 1.9 + (i % 2) * 1.2,
        w = c - a;
      b.box(
        'cross-wall',
        (a + c) / 2,
        0,
        s * 3.15,
        w,
        top,
        0.6,
        s > 0 ? 'brick' : 'brickSoot',
      );
      b.trim(
        'box',
        a + w * 0.4,
        top - 0.2,
        s * 3.15,
        w * 0.6,
        0.7,
        0.56,
        'brick',
        { tier: 0, rz: -0.25 },
      );
      // Inner faces keep their wallpaper and plaster.
      b.trim(
        'box',
        (a + c) / 2,
        0.2,
        s * 2.82,
        w - 0.1,
        top - 0.8,
        0.08,
        i % 2 ? 'render' : 'brickPale',
        { tier: 0, tone: 0.72 },
      );
    }
  for (const [n, x1] of [41.2, 40.3, 39.2, 38.4].entries()) {
    const y = FLOORS[n]!;
    b.box(
      'room-floor',
      (37 + x1) / 2,
      y - 0.26,
      0,
      x1 - 37,
      0.26,
      5.7,
      'concreteDark',
    );
    b.trim('box', x1 - 0.05, y - 0.48, 0, 0.18, 0.24, 5.7, 'timber', {
      tier: 0,
    });
    for (let j = 0; j < 6; j++) {
      const z = -2.4 + j * 0.95;
      b.bar(
        [x1 - 0.5, y - 0.36, z],
        [
          x1 + 0.4 + ((j * 5 + n * 3) % 5) * 0.32,
          y - 0.38 - (j === 3 ? 0.5 : 0),
          z,
        ],
        0.16,
        'timber',
      );
    }
  }
  // An iron bedstead and a sink nobody came back for.
  b.trim('box', 38.4, FLOORS[1]! + 0.35, -1.6, 1.9, 0.14, 0.9, 'timber');
  for (const x of [37.5, 39.3])
    b.trim('box', x, FLOORS[1]!, -1.6, 0.06, 0.95, 0.9, 'iron');
  b.trim('box', 37.35, FLOORS[0]! + 0.7, 1.4, 0.6, 0.35, 0.8, 'trim');
  b.bar([37.2, 0.3, 2.4], [37.2, 17.6, 2.4], 0.14, 'iron');
}
