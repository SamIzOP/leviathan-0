import type { Arch } from '../builder';
/** Main frames stand on the 24 m grid of the existing east columns; two
 * lighter ribs share each bay between them. */
export const MAIN = [-214.9, -191, -167, -143, -119, -104.6],
  FRAMES = [
    -214.9, -207, -199, -191, -183, -175, -167, -159, -151, -143, -135, -127,
    -119, -111, -104.6,
  ];
const DECKS = [6, 12, 18];
/** Columns, cross beams and knee brackets under the three existing decks. */
export function galleries(a: Arch) {
  const beams = (x: number, z: number, w: number, d: number) => {
    for (const y of DECKS)
      a.trim('box', x, y - 0.7, z, w, 0.34, d, 'iron', { tier: 0 });
  };
  // East gallery: the outer posts run up to carry the crane girder.
  for (const z of FRAMES) {
    const main = MAIN.includes(z);
    if (!main) a.box('crane-post', 166.36, 0, z, 0.62, 21.9, 0.5, 'steel');
    if (z === -207 || z === -104.6) continue;
    a.box('gallery-post', 159.68, 0, z, 0.46, 17.64, 0.46, 'steel');
    a.box('post-foot', 159.68, 0, z, 0.9, 0.24, 0.9, 'concrete');
    beams(163, z, 6.4, 0.3);
    for (const y of DECKS)
      for (const [from, to] of [
        [159.9, 161.7],
        [166.05, 164.3],
      ] as const)
        a.bar([from, y - 2.3, z], [to, y - 0.55, z], 0.16, 'iron', {
          tier: 2,
        });
  }
  // Cross bracing in the plane of the posts, high enough to walk under.
  for (const [i, z] of FRAMES.slice(3, -2).entries()) {
    const next = FRAMES[i + 4]!;
    if (i % 3 === 1) continue;
    for (const [y0, y1] of [
      [6.2, 11.4],
      [12.2, 17.4],
    ] as const) {
      if (i % 2 === 0 || y0 > 10)
        a.bar([159.45, y0, z], [159.45, y1, next], 0.11, 'iron');
      if (i % 2 === 1 || y0 < 10)
        a.bar([159.45, y1, z], [159.45, y0, next], 0.11, 'iron');
    }
  }
  // West gallery: free-standing at both ends of the warehouse.
  for (const z of [-210.75, -202, -127.6, -120, -112, -105.4]) {
    // The two frames facing the warehouse doors straddle the way in.
    const east = z === -127.6 || z === -202 ? 111 : 108.28;
    for (const x of [101.72, east]) {
      a.box('gallery-post', x, 0, z, 0.46, 17.64, 0.46, 'steel');
      a.box('post-foot', x, 0, z, 0.9, 0.24, 0.9, 'concrete');
    }
    beams((101.5 + east + 0.22) / 2, z, east - 101.28, 0.3);
    for (const y of DECKS)
      for (const [post, s] of [
        [101.72, 1],
        [east, -1],
      ] as const)
        a.bar(
          [post + s * 0.18, y - 2.2, z],
          [post + s * 1.88, y - 0.55, z],
          0.15,
          'iron',
          { tier: 2 },
        );
  }
  // Inside the warehouse the decks ride on brackets from its west wall.
  for (const z of [-187, -178, -169, -159, -150, -141]) {
    beams(105, z, 6, 0.3);
    for (const y of DECKS) {
      a.box('wall-bracket', 99.75, y - 1.6, z, 4.9, 1.24, 0.3, 'iron');
      a.bar([97.5, y - 3.2, z], [101.6, y - 1.5, z], 0.2, 'iron');
    }
  }
  for (const x of [101.72, 108.28])
    for (const [z0, z1] of [
      [-120, -112],
      [-127.6, -120],
      [-210.75, -202],
    ] as const) {
      if (x > 105 && z0 !== -120) continue;
      for (const [y0, y1, flip] of [
        [6.2, 11.4, 0],
        [12.2, 17.4, 1],
        [2.8, 5.3, 1],
      ] as const)
        a.bar([x, flip ? y1 : y0, z0], [x, flip ? y0 : y1, z1], 0.1, 'iron', {
          tier: 2,
        });
    }
  // Link gallery: one row of posts clear of the lane, long cantilever arms.
  for (const x of [114.5, 122.5, 146.6, 154.4]) {
    a.box('link-post', x, 0, -210.7, 0.5, 17.64, 0.5, 'steel');
    a.box('post-foot', x, 0, -210.7, 0.95, 0.24, 0.95, 'concrete');
    beams(x, -213.8, 0.32, 6.4);
    for (const y of DECKS)
      a.bar([x, y - 2.4, -210.9], [x, y - 0.55, -215.2], 0.17, 'iron', {
        tier: 2,
      });
  }
  // Edge channels and toe boards give the thin decks a real thickness.
  for (const y of DECKS) {
    for (const [x, za, zb] of [
      [160.04, -215, -105],
      [165.96, -211, -105],
      [102.04, -211, -194.3],
      [107.96, -211, -194.3],
      [102.04, -133.7, -105],
      [107.96, -133.7, -105],
    ] as const)
      a.trim('box', x, y - 0.42, (za + zb) / 2, 0.14, 0.5, zb - za, 'iron', {
        tier: 0,
      });
    for (const [z, xa, xb] of [
      [-216.98, 102, 166],
      [-211.02, 108.2, 128],
      [-211.02, 142, 159.8],
    ] as const)
      a.trim('box', (xa + xb) / 2, y - 0.42, z, xb - xa, 0.5, 0.14, 'iron', {
        tier: 0,
      });
  }
  undersides(a);
  guardRails(a);
}
/** Steelwork and services seen from below, one bay between cross beams at a
 * time. In each deck's frame z runs along the deck and x = 0 is its middle. */
function undersides(a: Arch) {
  const east = a.at(163, 0, 0),
    west = a.at(105, 0, 0),
    link = a.at(0, 0, -214, 1);
  for (const [i, [deck, frames, edges, from]] of (
    [
      [east, [-214.8, ...FRAMES.slice(1, -1), -105.1], [-1, 1]],
      [west, [-210.9, -202, -194.3], [-1, 1]],
      // Inside the warehouse the decks have no edge channel.
      [west, [-193.7, -187, -178, -169, -159, -150, -141, -134.3], []],
      [west, [-133.7, -127.6, -120, -112, -105.1], [-1, 1]],
      [link, [102.2, 108.3], [1]],
      [link, [108.3, 114.5, 122.5, 128], [-1, 1]],
      // Half of the deck is let into the end wall of the furnace range.
      [link, [128, 135, 142], [1], 0.35],
      [link, [142, 146.6, 154.4, 159.8], [-1, 1]],
    ] as [Arch, number[], number[], number?][]
  ).entries())
    for (const level of DECKS.keys())
      for (let bay = 1; bay < frames.length; bay++)
        soffit(
          deck,
          level,
          frames[bay - 1]!,
          frames[bay]!,
          i * 4 + level * 5 + bay,
          edges,
          from,
        );
}
/** One bay from `z0` to `z1`; `n` picks what is rusted, bent or gone. */
function soffit(
  a: Arch,
  level: number,
  z0: number,
  z1: number,
  n: number,
  edges: number[],
  from = -2.9,
) {
  const y = DECKS[level]!,
    under = y - 0.35,
    length = z1 - z0,
    mid = (z0 + z1) / 2;
  joists(a, under, z0, z1, n, from);
  // Damp and rust come through one deck plate, framed by the joists.
  a.quad(
    n % 2 || from > 0 ? 0.95 : -0.95,
    under - 0.02,
    z0 + (length * ((n % 3) + 0.5)) / 3,
    1.7,
    length / 3 - 0.15,
    0,
    'decal',
    { tier: 2, tilt: Math.PI / 2 },
    { tile: (['rustStreak', 'damp', 'streakB', 'soot'] as const)[n % 4] },
  );
  for (const side of edges) {
    const z = z0 + length * (0.62 + ((n * 3 + level + side) % 5) * 0.04);
    a.face(side < 0 ? 'left' : 'right', 3.03).decal(
      -side * z,
      y - 0.4,
      1 + (n % 3) * 0.5,
      0.46,
      (n + side) % 4 ? 'rustStreak' : 'streakA',
      { tier: 2, out: 0.04, tone: 1.7 },
    );
  }
  if (level === 0) cableTray(a, y, z0, z1, n);
  if (level === 1)
    a.trim('box', 1.15, y - 0.78, mid, 0.26, 0.08, length, 'steelPale', {
      tier: 2,
      tone: 0.8,
    });
  if (level === 0 && n % 3 === 1) {
    const x = Math.max(0, from + 0.4);
    a.bar([x, under, mid], [x, y - 1.2, mid], 0.05, 'iron', { tier: 2 });
    a.trim('cone', x, y - 1.45, mid, 0.62, 0.28, 0.62, 'steelPale', {
      tier: 2,
    });
  }
}
/** Three joists along the bay and two across it, under a deck plate. */
function joists(
  a: Arch,
  under: number,
  z0: number,
  z1: number,
  n: number,
  from: number,
) {
  const length = z1 - z0,
    mid = (z0 + z1) / 2;
  for (const [j, x] of [-1.9, 0, 1.9].entries()) {
    const state = (n * 3 + j * 4) % 11,
      finish = (n + j) % 3 ? 'steel' : 'rust';
    if (x < from || state === 0) continue;
    if (state !== 5) {
      a.trim('box', x, under - 0.25, mid, 0.14, 0.26, length, finish, {
        tier: 2,
      });
      continue;
    }
    // Torn off the next beam and hanging from its other half.
    const knee: [number, number, number] = [x, under - 0.1, mid];
    a.bar([x, under - 0.1, z0], knee, 0.18, 'rust', { tier: 2 });
    a.bar(knee, [x + 0.25, under - 0.85, z1 - 0.5], 0.18, 'rust', { tier: 2 });
  }
  for (const j of [1, 2])
    if ((n * 2 + j) % 9)
      a.trim(
        'box',
        (from + 2.9) / 2,
        under - 0.13,
        z0 + (length * j) / 3,
        2.9 - from,
        0.14,
        0.1,
        'iron',
        { tier: 2 },
      );
}
/** Tray strapped to the cross beams, clear of their knee braces. */
function cableTray(a: Arch, y: number, z0: number, z1: number, n: number) {
  const x = 1.17,
    length = z1 - z0,
    mid = (z0 + z1) / 2;
  if (n % 7 !== 3) {
    a.trim('box', x, y - 0.82, mid, 0.4, 0.1, length, 'iron', { tier: 2 });
    a.bar([x, y - 0.35, mid], [x, y - 0.75, mid], 0.06, 'iron', { tier: 2 });
    return;
  }
  // One end dropped; the cables still bridge the gap to the next length.
  const reach = length - 0.6,
    drop = 0.7;
  a.trim(
    'box',
    x,
    y - 0.82 - drop / 2,
    z0 + reach / 2,
    0.4,
    0.1,
    reach,
    'rust',
    { tier: 2, rx: Math.asin(drop / reach) },
  );
  for (const s of [-0.1, 0.1])
    a.bar(
      [x + s, y - 0.76 - drop, z1 - 0.8],
      [x + s, y - 0.76, z1],
      0.05,
      'iron',
      {
        tier: 2,
      },
    );
}
/** Real, collidable lengths of tube rail; the gaps are where it was torn off. */
function guardRails(a: Arch) {
  const run = (x: number, y: number, za: number, zb: number) => {
    const n = Math.max(1, Math.round((zb - za) / 2.6));
    a.box('rail', x, y + 0.98, (za + zb) / 2, 0.07, 0.07, zb - za, 'iron');
    a.box('rail', x, y + 0.5, (za + zb) / 2, 0.06, 0.06, zb - za, 'iron');
    for (let i = 0; i <= n; i++)
      a.box(
        'rail-post',
        x,
        y,
        za + ((zb - za) * i) / n,
        0.07,
        0.98,
        0.07,
        'iron',
      );
  };
  for (const [x, y, za, zb] of [
    [160.05, 6, -199, -183],
    [160.05, 6, -167, -151],
    [160.05, 6, -127, -111],
    [165.95, 6, -191, -175],
    [165.95, 6, -151, -135],
    [160.05, 12, -191, -167],
    [160.05, 12, -143, -119],
    [165.95, 12, -207, -191],
    [165.95, 12, -159, -143],
    [160.05, 18, -183, -159],
    [165.95, 18, -175, -151],
    [165.95, 18, -127, -111],
    [102.05, 6, -127.6, -112],
    [107.95, 12, -127.6, -112],
    [102.05, 18, -120, -105.4],
    [102.05, 12, -210, -197],
  ] as const)
    run(x, y, za, zb);
}
