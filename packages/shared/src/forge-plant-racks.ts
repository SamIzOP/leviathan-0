import type { Recipe } from './forge-data';
import type { Plant } from './forge-plant-fittings';
/** Free-standing instrument panel, piped from behind. */
export function gaugeBoard(m: Plant) {
  const v = m.variant,
    face = 0.075;
  m.box(0, 1.35, 0.02, 1.7, 1.06, 0.07, v === 2 ? 'rust' : 'steel');
  for (const s of [-1, 1]) {
    m.box(s * 0.84, 0.97, 0, 0.09, 1.9, 0.09, 'iron');
    m.box(s * 0.84, 0.04, 0, 0.12, 0.08, 0.5, 'iron');
    m.beam([s * 0.84, 0.1, -0.2], [s * 0.84, 1, -0.03], 0.05, 'iron');
  }
  m.box(0, 1.91, 0.05, 1.74, 0.06, 0.12, 'iron', true);
  m.box(0, 0.79, 0.05, 1.7, 0.06, 0.1, 'iron', true);
  // Hood shading the dials.
  m.add('box', 0, 1.965, 0.1, 1.78, 0.04, 0.3, 'galvanized', v === 2, {
    x: 0.12,
    y: 0,
    z: 0,
  });
  m.box(0, 1.955, 0, 1.6, 0.08, 0.08, 'iron');
  const dials: [number, number, number][] =
    v === 0
      ? [
          [-0.55, 1.58, 0.36],
          [0, 1.58, 0.36],
          [0.55, 1.58, 0.36],
          [-0.62, 1.17, 0.2],
          [-0.3, 1.17, 0.2],
          [0.02, 1.17, 0.2],
        ]
      : v === 1
        ? [
            [-0.42, 1.45, 0.56],
            [0.2, 1.62, 0.28],
            [0.58, 1.62, 0.28],
            [0.2, 1.26, 0.28],
            [0.58, 1.26, 0.28],
          ]
        : [
            [-0.55, 1.58, 0.36],
            [0.55, 1.58, 0.36],
            [-0.3, 1.17, 0.2],
            [0.02, 1.17, 0.2],
          ];
  for (const [x, y, d] of dials) {
    m.gauge(x, y, face - 0.025, d);
    m.box(
      x,
      y - d / 2 - 0.045,
      face - 0.015,
      d * 0.6,
      0.035,
      0.02,
      'pale',
      true,
    );
  }
  if (v === 2) {
    // Dials robbed for scrap leave holes and hanging capillaries.
    for (const [x, y, d] of [
      [0, 1.58, 0.33],
      [-0.62, 1.17, 0.18],
    ] as const) {
      m.rod('z', x, y, face - 0.02, d, 0.015, 'rubber', true);
      m.tube('z', x, y, face - 0.008, d * 1.14, 0.025, 'iron', true, 'ring');
    }
    m.beam([0, 1.52, 0.06], [0.08, 1.1, 0.16], 0.02, 'galvanized', true);
    m.beam([0.08, 1.1, 0.16], [0.03, 0.9, 0.12], 0.02, 'galvanized', true);
  }
  // Right-hand corner: switchgear, or a chart drum.
  if (v === 1) {
    m.box(-0.42, 1, face + 0.02, 0.5, 0.18, 0.08, 'iron', true);
    for (let i = 0; i < 4; i++)
      m.box(-0.58 + i * 0.11, 1, face + 0.07, 0.03, 0.09, 0.05, 'pale', true);
  } else {
    m.box(0.52, 1.12, face + 0.02, 0.42, 0.3, 0.09, 'iron', true);
    m.box(0.52, 1.13, face + 0.06, 0.32, 0.2, 0.03, 'glass', true);
    m.box(0.76, 1.12, face + 0.02, 0.03, 0.12, 0.08, 'rust', true);
  }
  // Isolating cocks under the panel, impulse lines dropping behind.
  const lines = [-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66];
  lines.forEach((x, i) => {
    if (v === 2 && i === 4) return;
    m.rod(
      'y',
      x,
      0.9 - (i % 2) * 0.1,
      -0.07 - (i % 3) * 0.045,
      0.035,
      1.76 - (i % 2) * 0.2,
      'galvanized',
      true,
    );
    if (i % 2 === 0) {
      m.box(x, 0.66, -0.03, 0.07, 0.07, 0.24, 'iron', true);
      m.handwheel('z', x, 0.66, 0.09, 0.13, 'rust');
    }
  });
  m.box(0, 0.5, -0.1, 1.68, 0.05, 0.05, 'iron');
  m.box(0, 0.05, -0.11, 1.6, 0.1, 0.18, 'concrete', true);
}
/** Two-tier rack bay carrying process lines through on shoes. */
export function pipeRack(m: Plant) {
  const v = m.variant,
    bents = [-2.45, 2.45],
    low = 2.7,
    high = 3.85;
  for (const z of bents) {
    for (const x of [-1.24, 1.24]) {
      m.box(x, 0.12, z, 0.52, 0.24, 0.52, 'concrete');
      m.box(x, 0.27, z, 0.38, 0.06, 0.38, 'iron', true);
      m.joist([x, 0.24, z], [x, 4.3, z], 0.22);
    }
    m.joist([-1.24, low - 0.12, z], [1.24, low - 0.12, z], 0.24);
    m.joist([-1.24, high - 0.12, z], [1.24, high - 0.12, z], 0.24);
    for (const s of [-1, 1])
      m.beam(
        [s * 1.18, low - 0.85, z],
        [s * 0.6, low - 0.22, z],
        0.09,
        'steel',
        true,
      );
  }
  for (const s of [-1, 1]) {
    m.joist([s * 1.24, 3.32, -2.4], [s * 1.24, 3.32, 2.4], 0.18);
    m.beam(
      [s * 1.24, 0.5, -2.35],
      [s * 1.24, 3.2, 2.35],
      0.07,
      'rust',
      s > 0 && v === 2,
    );
    if (!(v === 2 && s > 0))
      m.beam([s * 1.2, 3.2, -2.35], [s * 1.2, 0.5, 2.35], 0.07, 'rust', true);
  }
  const line = (
    x: number,
    deck: number,
    d: number,
    recipe: Recipe,
    joints: number[],
    from = -3,
    to = 3,
  ) => {
    const y = deck + 0.06 + d / 2;
    if (d > 0.24)
      for (const [z, s] of [
        [from, -1],
        [to, 1],
      ] as const)
        m.rod('z', x, y, z + s * 0.006, d * 0.8, 0.012, 'rubber', true);
    if (d > 0.35) m.shell('z', x, y, (from + to) / 2, d, to - from, recipe);
    else m.rod('z', x, y, (from + to) / 2, d, to - from, recipe);
    for (const z of joints)
      m.flange(
        'z',
        x,
        y,
        z,
        d * 1.55,
        8,
        'iron',
        Math.max(0.07, d * 0.24),
        true,
      );
    for (const z of bents)
      if (z > from && z < to)
        m.box(x, deck + 0.05, z, d * 0.5, 0.14, 0.3, 'iron');
    return y;
  };
  // Lower tier.
  line(-0.82, low, 0.42, 'steel', [-0.6, 1.4]);
  line(-0.3, low, 0.2, 'galvanized', [0.4]);
  if (v !== 1) line(0.02, low, 0.14, 'rust', [-1.2]);
  line(
    0.84,
    low,
    0.3,
    v ? 'rust' : 'galvanized',
    [-1.1],
    -3,
    v === 2 ? 0.2 : 3,
  );
  // Upper tier: lagged main, small bore, cable tray.
  const main = line(-0.62, high, 0.54, 'galvanized', []);
  for (const z of [-2, -1, 0, 1, 2])
    if (!(v === 2 && z === 1))
      m.shell('z', -0.62, main, z, 0.57, 0.05, 'iron', true);
  if (v === 2) {
    // Lagging stripped off a bay, sheet snagged on the steel below.
    m.shell('z', -0.62, main, 0.75, 0.555, 0.9, 'rust', true);
    m.add('box', -0.55, 3.35, 0.75, 0.75, 0.03, 0.9, 'galvanized', true, {
      x: 0.2,
      y: 0.2,
      z: 0.35,
    });
  }
  line(0.1, high, 0.26, 'steel', [0.8, -1.6]);
  m.box(0.8, high + 0.02, 0, 0.6, 0.05, 6, 'galvanized');
  for (const s of [-1, 1])
    m.box(0.8 + s * 0.3, high + 0.08, 0, 0.03, 0.14, 6, 'galvanized', true);
  for (const [x, d] of [
    [0.64, 0.08],
    [0.76, 0.06],
    [0.9, 0.1],
  ] as const)
    m.rod('z', x, high + 0.045 + d / 2, 0, d, 5.96, 'rubber', true);
  m.box(0, 4.37, -2.45, 2.72, 0.16, 0.16, 'iron');
  m.box(0, 4.37, 2.45, 2.72, 0.16, 0.16, 'iron');
  m.rod('y', 1.24, 4.5, -2.45, 0.1, 0.2, 'iron');
  if (v === 0) {
    // Drop leg with its isolating valve at working height.
    const y = low + 0.16;
    m.run(
      [
        [-0.3, y, 0],
        [0.3, y, 0],
        [0.3, y - 0.01, 0],
        [0.3, 0.1, 0],
      ],
      0.18,
      'galvanized',
    );
    m.valve([0.3, 1.15, 0], 'y', 0.17, { up: '+x' });
    m.box(0.3, 0.06, 0, 0.5, 0.12, 0.5, 'concrete');
    m.gauge(0.3, 1.75, 0.08, 0.2);
  } else if (v === 1) {
    // Expansion loop kicked out between the tiers.
    m.run(
      [
        [0.02, low + 0.13, -3],
        [0.02, low + 0.13, -0.9],
        [0.02, 1.75, -0.9],
        [0.02, 1.75, 0.9],
        [0.02, low + 0.13, 0.9],
        [0.02, low + 0.13, 3],
      ],
      0.16,
      'rust',
    );
    for (const z of bents) m.box(0.02, low + 0.05, z, 0.08, 0.14, 0.3, 'iron');
    m.valve([0.02, 1.75, 0], 'z', 0.15, { up: '+x', bolts: false });
  } else {
    // The end length has dropped: one end on the steel, one on the ground.
    m.beam(
      [0.84, low + 0.2, 0.25],
      [0.55, 0.16, 2.75],
      0.3,
      'rust',
      false,
      true,
    );
    m.flange('z', 0.84, low + 0.21, 0.19, 0.46, 5, 'iron', 0.08, true);
  }
}
