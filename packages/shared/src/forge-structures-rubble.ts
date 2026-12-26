import type { Primitive, Recipe } from './forge-data';
import { above, type Build, type P3 } from './forge-structures-kit';
import { rebar, plate, skirt, chunk } from './forge-structures-breakage';
const rebarRubble: Build = (m, v, roll) => {
  // Flat slabs under the edges fix the footprint; the pile climbs between them.
  m.mound([0, 0, 0], 2.7, 0.5, 2.1, 'concrete', roll, false);
  const flat: [P3, P3, number][] = [
    [[-1.2, 0.14, 0.3], [0.78, 0.24, 0.62], 0.42],
    [[1.22, 0.12, -0.4], [0.8, 0.2, 0.56], 0.35],
    [[0.36, 0.13, 1.04], [0.78, 0.22, 0.48], 0.3],
    [[-0.42, 0.14, -1.03], [0.74, 0.26, 0.5], -0.34],
  ];
  flat.forEach(([p, s, y], i) =>
    chunk(
      m,
      p,
      ...s,
      [0.05, y * (v ? -1 : 1), i % 2 ? 0.1 : -0.08],
      roll,
      i % 2,
    ),
  );
  // Three big pieces at quite different attitudes, one a snapped beam.
  const big: [P3, P3, P3, number][] = (
    [
      [
        [[-0.35, 0.72, -0.2], [1.25, 0.26, 1.0], [0.35, 0.5, 0.42], 5],
        [[0.62, 0.52, 0.32], [0.72, 0.56, 0.6], [-0.3, 1.1, 0.25], 3],
        [[0.42, 0.82, -0.55], [0.3, 0.34, 1.35], [0.5, 0.35, 0.1], 0],
      ],
      [
        [[0.2, 0.66, 0.05], [0.42, 0.44, 1.9], [-0.32, 0.75, 0.1], 4],
        [[-0.72, 0.55, 0.3], [0.9, 0.24, 0.8], [0.2, 0.3, 0.72], 4],
        [[0.75, 0.42, -0.4], [0.6, 0.5, 0.66], [0.3, 0.2, -0.35], 2],
      ],
      [
        [[0.1, 0.5, -0.1], [1.05, 0.62, 0.9], [0.15, 0.4, -0.2], 5],
        [[-0.7, 0.58, 0.18], [0.8, 0.22, 1.1], [-0.25, 1.2, 0.55], 4],
        [[0.72, 0.6, 0.45], [0.95, 0.2, 0.7], [0.3, -0.3, -0.62], 4],
      ],
    ] as [P3, P3, P3, number][][]
  )[v]!;
  for (const [p, s, r, bars] of big) chunk(m, p, ...s, r, roll, bars);
  // Datum block on top, then graded material down the slopes.
  m.tilt(
    'box',
    [
      [-0.32, 1.0, -0.22],
      [0.35, 0.96, -0.3],
      [0.1, 0.94, 0],
    ][v] as P3,
    [0.5, 0.3, 0.38],
    [0.5, 0.6 + v, 0.35],
    'concrete',
  );
  m.heap(
    [0, 0.08, 0],
    1.2,
    0.96,
    0.56,
    20,
    0.4,
    ['concrete', 'concrete', 'brick'],
    roll,
  );
  m.heap(
    [0, -0.02, 0],
    1.4,
    1.12,
    0.46,
    44,
    0.22,
    ['concrete', 'rust', 'concrete', 'brick'],
    roll,
    true,
  );
  skirt(m, 1.55, 1.28, 26, 0.13, ['concrete', 'concrete', 'rust'], roll);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + v;
    rebar(
      m,
      [Math.cos(a) * 0.42, 0.45 + (i % 3) * 0.1, Math.sin(a) * 0.3],
      [Math.cos(a), 0.55, Math.sin(a)],
      roll(0.7, 1.05),
      roll,
    );
  }
};
const brokenSlab: Build = (m, v, roll) => {
  if (v === 0) {
    // One corner propped high on a chunk, cracked across.
    m.group([-0.36, 0.52, 0], [0.04, 0, -0.3], (g) =>
      plate(g, 1.9, 0.2, 2.2, ['e', 'n'], roll),
    );
    m.group([1.02, 0.14, 0.06], [0.03, 0.12, 0.05], (g) =>
      plate(g, 0.72, 0.19, 2.02, ['w', 's'], roll),
    );
    chunk(m, [-0.92, 0.29, 0.34], 0.6, 0.58, 0.64, [0, 0.3, 0.04], roll, 2);
    chunk(m, [-1.16, 0.12, -0.6], 0.5, 0.24, 0.48, [0.05, 0.5, 0], roll);
    m.tilt(
      'box',
      [-0.8, 0.84, 0.32],
      [0.32, 0.22, 0.36],
      [0, 0.4, -0.3],
      'brick',
    );
  } else if (v === 1) {
    // Broken-backed: two halves leaning into each other over a gap.
    m.group([-0.72, 0.5, -0.04], [0.05, 0.03, 0.46], (g) =>
      plate(g, 1.62, 0.2, 2.1, ['e', 's'], roll),
    );
    m.group([0.74, 0.46, 0.06], [-0.04, -0.05, -0.42], (g) =>
      plate(g, 1.6, 0.2, 2.16, ['w', 'n'], roll),
    );
    m.box(0, 0.3, 0.5, 0.52, 0.6, 0.6, 'concrete');
    chunk(m, [-0.2, 0.86, -0.4], 0.4, 0.22, 0.44, [0.1, 0.5, 0.05], roll, 2);
  } else {
    // Pancaked: two floors on top of each other, turned.
    m.group([0.02, 0.13, 0], [0, 0.03, 0], (g) =>
      plate(g, 2.6, 0.2, 2.1, ['w', 's'], roll),
    );
    m.group([0.18, 0.5, -0.04], [0.07, -0.16, 0.12], (g) =>
      plate(g, 2.1, 0.19, 1.6, ['e', 'w', 'n'], roll),
    );
    m.group([-0.3, 0.79, 0.08], [-0.05, 0.3, -0.06], (g) =>
      plate(g, 1.3, 0.18, 1.1, ['e', 's'], roll),
    );
    chunk(m, [-0.95, 0.38, 0.5], 0.42, 0.3, 0.4, [0.2, 0.5, 0.1], roll);
    chunk(m, [1.15, 0.36, 0.62], 0.36, 0.26, 0.44, [-0.1, 0.2, 0.1], roll, 1);
  }
  // Knocked-off pieces lying at the limits of the fall.
  for (const [x, z, y] of [
    [1.3, 0.72, 0.5],
    [-1.32, 0.5, 1],
    [0.35, 1.06, 0.3],
    [-0.3, -1.06, 0.7],
  ] as const)
    chunk(m, [x * 1.0, 0.085, z], 0.36, 0.17, 0.2, [0.05, y, 0.06], roll, 1);
  m.mound([0, 0, 0], 2.5, 0.24, 1.9, 'concrete', roll);
  m.heap(
    [0, 0.02, 0],
    1.3,
    1,
    0.1,
    30,
    0.2,
    ['concrete', 'concrete', 'brick'],
    roll,
    true,
  );
  skirt(m, 1.42, 1.12, 20, 0.12, ['concrete'], roll);
};
const rubble: Build = (m, v, roll) => {
  m.mound(
    [0, 0, 0],
    1.8,
    0.4,
    1.45,
    v === 1 ? 'brick' : 'concrete',
    roll,
    false,
  );
  // Edge pieces lie flat and fix the footprint.
  chunk(
    m,
    [-0.9, 0.13, 0.2],
    0.48,
    0.2,
    0.38,
    [0.08, 0.5 + v * 0.3, 0.1],
    roll,
  );
  chunk(
    m,
    [0.92, 0.12, -0.26],
    0.46,
    0.18,
    0.36,
    [0.05, -0.4 - v * 0.4, -0.1],
    roll,
    1,
  );
  m.tilt(
    'box',
    [0.2, 0.12, 0.78],
    [0.44, 0.17, 0.26],
    [0.1, 0.35, 0.05],
    v === 1 ? 'brick' : 'concrete',
  );
  m.tilt(
    'box',
    [-0.3, 0.14, -0.78],
    [0.4, 0.2, 0.26],
    [0.1, -0.4, 0.1],
    'concrete',
  );
  const big: [P3, P3, P3][] = (
    [
      [
        [
          [-0.15, 0.48, -0.1],
          [0.86, 0.3, 0.74],
          [0.3, 0.5, 0.4],
        ],
        [
          [0.48, 0.34, 0.3],
          [0.52, 0.42, 0.44],
          [-0.2, 1, 0.3],
        ],
        [
          [-0.5, 0.3, 0.42],
          [0.4, 0.28, 0.5],
          [0.4, 0.2, -0.5],
        ],
      ],
      [
        [
          [0.2, 0.42, 0.05],
          [0.7, 0.44, 0.36],
          [0.4, 0.7, 0.2],
        ],
        [
          [-0.44, 0.36, -0.16],
          [0.6, 0.36, 0.34],
          [-0.3, 0.2, 0.6],
        ],
        [
          [0.55, 0.28, -0.4],
          [0.42, 0.34, 0.32],
          [0.3, 1.2, 0.2],
        ],
      ],
      [
        [
          [0.05, 0.42, 0],
          [1.3, 0.2, 0.62],
          [0.1, 0.4, 0.42],
        ],
        [
          [-0.42, 0.32, 0.36],
          [0.44, 0.5, 0.4],
          [0.5, 0.3, 0.1],
        ],
        [
          [0.4, 0.3, -0.42],
          [0.5, 0.3, 0.46],
          [-0.4, 0.6, -0.3],
        ],
      ],
    ] as [P3, P3, P3][][]
  )[v]!;
  big.forEach(([p, s, r], i) =>
    chunk(
      m,
      p,
      ...s,
      r,
      roll,
      i ? 1 : 3,
      v === 1 && i !== 2 ? 'brick' : 'concrete',
    ),
  );
  m.tilt(
    'box',
    [
      [-0.12, 0.69, -0.12],
      [0.18, 0.69, 0.02],
      [0.3, 0.68, -0.02],
    ][v] as P3,
    [0.36, 0.22, 0.28],
    [0.45, 0.7, 0.4],
    v === 1 ? 'brick' : 'concrete',
  );
  m.heap(
    [0, 0.1, 0],
    0.88,
    0.7,
    0.44,
    16,
    0.32,
    ['concrete', v === 1 ? 'brick' : 'concrete', 'brick'],
    roll,
  );
  m.heap(
    [0, 0.02, 0],
    1.02,
    0.84,
    0.36,
    34,
    0.17,
    ['concrete', 'brick', 'concrete', 'rust'],
    roll,
    true,
  );
  skirt(
    m,
    1.12,
    0.94,
    24,
    0.11,
    ['concrete', v === 1 ? 'brick' : 'concrete'],
    roll,
  );
  if (v === 1)
    for (let i = 0; i < 12; i++)
      m.tilt(
        'box',
        [roll(-1, 1), 0.05 + (i % 3) * 0.1 * (i % 2), roll(-0.8, 0.8)],
        [0.215, 0.07, 0.1],
        [roll(-0.4, 0.4), roll(0, 3), roll(-0.4, 0.4)],
        'brick',
        true,
      );
  if (v === 2) {
    m.beam([-0.8, 0.12, -0.5], [0.55, 0.62, 0.35], 0.11, 'wood');
    m.tilt('box', [0.3, 0.3, 0.62], [0.9, 0.04, 0.4], [0.5, 0.3, 0.1], 'rust');
  }
};
/** Kerbside scrap. Hundreds are scattered, so it stays near 200 triangles. */
const debris: Build = (m, v, roll) => {
  const stuff: Recipe[] = [
    ['concrete', 'brick', 'concrete'],
    ['wood', 'wood', 'concrete'],
    ['rust', 'iron', 'concrete'],
  ][v] as Recipe[];
  const bit = (p: P3, s: P3, r: P3, recipe: Recipe) =>
    m.tilt('box', [p[0], above(p[1], s, r), p[2]], s, r, recipe);
  // Boxes reach the edges and the height; wedges and chips fill in between.
  if (v === 0) {
    bit([-0.52, 0.08, 0.1], [0.3, 0.13, 0.22], [0.1, 0.5, 0.1], 'concrete');
    bit([0.56, 0.05, -0.12], [0.22, 0.08, 0.11], [0.05, 0.6, 0.05], 'brick');
    bit([0.12, 0.07, 0.36], [0.24, 0.1, 0.17], [0.15, -0.5, 0.05], 'concrete');
    bit([-0.16, 0.05, -0.41], [0.22, 0.08, 0.11], [0, 0.35, 0.1], 'brick');
    bit(
      [-0.06, 0.165, 0.02],
      [0.38, 0.19, 0.28],
      [0.14, 0.6, 0.26],
      'concrete',
    );
    m.tilt(
      'prismX',
      [0.27, 0.13, 0.08],
      [0.28, 0.19, 0.24],
      [0.2, 0.9, 0],
      'concrete',
    );
  } else if (v === 1) {
    // Smashed pallet boards crossing at odd angles over a broken block.
    bit([-0.04, 0.21, 0.02], [1.32, 0.052, 0.12], [0.05, 0.22, 0.14], 'wood');
    bit([-0.1, 0.13, -0.06], [0.98, 0.052, 0.1], [0, -0.62, -0.1], 'wood');
    bit([0.14, 0.2, 0.0], [0.1, 0.09, 0.98], [0.14, 0.18, 0], 'wood');
    bit([0.52, 0.04, -0.2], [0.34, 0.055, 0.1], [0, 1, 0.03], 'wood');
    bit([-0.36, 0.09, 0.2], [0.26, 0.16, 0.2], [0.1, 0.4, 0.1], 'concrete');
  } else {
    m.tilt(
      'cylinder',
      [0, 0.13, 0.08],
      [0.13, 0.9, 0.13],
      [0, 0.3, 1.42],
      'rust',
    );
    bit([0.14, 0.15, -0.12], [0.5, 0.05, 0.34], [0.34, 0.5, 0.26], 'iron');
    m.beam([-0.6, 0.05, -0.36], [0.3, 0.26, 0.12], 0.052, 'rust');
    m.beam([0.3, 0.26, 0.12], [0.66, 0.05, 0.3], 0.052, 'rust');
    bit([-0.52, 0.06, 0.26], [0.28, 0.1, 0.2], [0.05, 0.5, 0.05], 'concrete');
    bit([0.3, 0.06, 0.38], [0.2, 0.1, 0.16], [0.1, 0.3, 0], 'concrete');
    bit([0.42, 0.06, -0.38], [0.26, 0.055, 0.16], [0.12, 0.2, 0.1], 'rust');
  }
  for (let i = 0; i < 12; i++) {
    const s = roll(0.05, 0.17);
    m.tilt(
      (['box', 'shedE', 'prismX'] as Primitive[])[i % 3]!,
      [roll(-0.58, 0.58), s * 0.25, roll(-0.4, 0.4)],
      [s, s * 0.6, s * roll(0.5, 1)],
      [roll(-0.3, 0.3), roll(0, 6), roll(-0.3, 0.3)],
      stuff[i % 3]!,
      true,
    );
  }
};
export const RUBBLE: Record<string, Build> = {
  'rebar-rubble': rebarRubble,
  'broken-slab': brokenSlab,
  rubble,
  debris,
};
