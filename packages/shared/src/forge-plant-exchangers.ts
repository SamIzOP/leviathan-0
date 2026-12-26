import type { Recipe } from './forge-data';
import { polar } from './forge-plant-kit';
import type { Plant } from './forge-plant-fittings';
/** Tube ends showing on a tube plate. */
function tubeSheet(
  m: Plant,
  x: number,
  y: number,
  z: number,
  diameter: number,
  pitch: number,
) {
  m.shell('z', x, y, z, diameter, 0.05, 'rust');
  const n = Math.floor(diameter / 2 / pitch);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++)
      if (Math.hypot(i, j) * pitch < diameter / 2 - pitch * 0.7)
        m.box(
          x + i * pitch,
          y + j * pitch,
          z + 0.025,
          pitch * 0.55,
          pitch * 0.55,
          0.02,
          'rubber',
          true,
        );
}
/** Surface condenser: exhaust neck above, water boxes at both ends. */
export function condenser(m: Plant) {
  const v = m.variant,
    y = 1.12,
    d = 1.62,
    body: Recipe = (['steel', 'galvanized', 'rust'] as const)[v]!;
  m.shellPlate('z', [0, y, 0.5], d, 75, 0.3, 0.18);
  for (const z of [-1.05, 1.05]) {
    m.box(0, 0.11, z, 2.35, 0.22, 0.6, 'concrete');
    m.box(0, 0.52, z, 1.35, 0.62, 0.2, 'iron');
    for (const x of [-0.6, 0.6])
      m.box(x, 0.4, z, 0.06, 0.4, 0.42, 'iron', true);
  }
  m.shell('z', 0, y, 0, d, 3.4, body);
  for (const z of [-0.95, 0, 0.95])
    m.shell('z', 0, y, z, d + 0.1, 0.07, 'iron', z !== 0);
  for (const s of [-1, 1]) {
    const open = v === 1 && s > 0;
    m.flange('z', 0, y, s * 1.66, d + 0.24, 16, 'iron', 0.09);
    if (open) {
      tubeSheet(m, 0, y, 1.73, 1.5, 0.17);
      continue;
    }
    m.shell('z', 0, y, s * 1.98, d + 0.06, 0.6, 'steel');
    m.flange('z', 0, y, s * 2.28, d + 0.24, 16, 'iron', 0.08);
    m.dish(s < 0 ? '-z' : '+z', 0, y, s * 2.3, d + 0.02, 0.2, 'steel');
    // Cast stiffening webs over the cover.
    for (const a of [0, 1, 2])
      m.add('box', 0, y, s * 2.4, 0.06, d * 0.86, 0.12, 'iron', true, {
        x: 0,
        y: 0,
        z: (a * Math.PI) / 3,
      });
    // Circulating water in at the bottom, out at the shoulder.
    m.rod('y', 0, 0.2, s * 1.98, 0.42, 0.4, 'iron');
    m.flange('y', 0, 0.24, s * 1.98, 0.62, 6, 'iron', 0.08, true);
    m.nozzle(
      [s * 0.7, y + 0.35, s * 1.98],
      s < 0 ? '-x' : '+x',
      0.42,
      0.34,
      'steel',
      v === 2,
    );
  }
  if (v === 1) {
    // The cover stands against the shell on the far side of the extraction pipe.
    const lean = { x: 0, y: 0, z: 0.06 };
    m.add('cylinderX', -1.06, 0.94, -0.1, 0.1, 1.86, 1.86, 'iron', true, lean);
    for (const x of [-0.5, 0.5])
      m.add('box', -1.12, 0.94, -0.1 + x, 0.06, 1.5, 0.07, 'rust', true, lean);
    // Retubing left half done: tubes drawn on to a timber trestle.
    for (const [x, h, reach] of [
      [-0.34, 1.29, 0.72],
      [0, 1.46, 0.5],
      [0.17, 1.29, 0.8],
      [0.34, 1.12, 0.62],
      [-0.17, 1.12, 0.76],
    ] as const)
      m.rod('z', x, h, 1.72 + reach / 2, 0.09, reach, 'galvanized', true);
    for (const x of [-0.5, 0.5]) m.box(x, 0.5, 2.3, 0.1, 1, 0.34, 'wood');
    m.box(0, 1.03, 2.3, 1.3, 0.09, 0.3, 'wood');
  }
  if (v === 2) {
    // Neck gone: blanked opening, air pump piping robbed.
    m.box(0, y + 0.86, 0.1, 1.05, 0.2, 1.7, 'iron');
    m.box(0, y + 0.98, 0.1, 1.2, 0.06, 1.85, 'rust', true);
    m.nozzle([0, y + 0.72, -1.2], '+y', 0.5, 0.24, 'steel');
    m.relief(0, y + 0.96, 0.55, 0.32, '-x');
    m.box(0, 2.24, -0.1, 0.3, 0.3, 0.3, 'iron');
    m.cleat('z', 0, y, -0.5, d, 75, 0.5, 0.6, 0.03, 'galvanized');
    m.cleat('z', 0, y, 0.45, d, 45, 0.4, 0.5, 0.012, 'rubber');
  } else {
    // Exhaust neck flaring up to the turbine flange.
    m.add('taper', 0, 2.02, 0, 1.7, 0.62, 2.5, body, false, {
      x: Math.PI,
      y: 0,
      z: 0,
    });
    for (const x of [-0.5, 0, 0.5])
      for (const s of [-1, 1])
        m.beam(
          [x * 0.8, 1.8, s * 0.84],
          [x, 2.3, s * 1.24],
          0.06,
          'iron',
          true,
        );
    m.box(0, 2.34, 0, 1.9, 0.08, 2.7, 'iron');
    m.box(0, 2.385, 0, 1.5, 0.03, 2.3, 'rubber', true);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1])
        m.box(
          s * 0.86,
          2.35,
          -1.2 + i * 0.48,
          0.05,
          0.14,
          0.05,
          'galvanized',
          true,
        );
  }
  // Hot well and extraction line.
  m.shell('x', 0, 0.42, 0, 0.44, 0.9, 'steel');
  m.run(
    [
      [0.4, 0.42, 0],
      [0.98, 0.42, 0],
      [0.98, 0.42, 1.5],
      [0.98, 0, 1.5],
    ],
    0.15,
    'galvanized',
  );
  m.valve([0.98, 0.42, 0.72], 'z', 0.14, { bolts: false });
  m.gauge(0.755, y + 0.2, 1.3, 0.2, '+x');
}
/** Shell-and-tube: stacked pair, kettle, and a bundle left half drawn. */
export function heatExchanger(m: Plant) {
  const v = m.variant,
    body: Recipe = (['galvanized', 'steel', 'rust'] as const)[v]!;
  for (const z of [-1.15, 1.15])
    m.box(0, 0.12, z, 1.56, 0.24, 0.42, 'concrete');
  const unit = (
    y: number,
    d: number,
    from: number,
    to: number,
    skinned: Recipe,
  ) => {
    m.shell('z', 0, y, (from + to) / 2, d, to - from, skinned);
    for (const z of [from, to])
      m.flange('z', 0, y, z, d + 0.2, 8, 'iron', 0.12);
    for (const t of [0.3, 0.7])
      m.shell('z', 0, y, from + (to - from) * t, d + 0.03, 0.05, 'iron', true);
  };
  const head = (y: number, d: number, z: number, s: number, side: -1 | 1) => {
    m.shell('z', 0, y, z + s * 0.24, d, 0.4, 'steel');
    m.flange('z', 0, y, z + s * 0.44, d + 0.18, 6, 'iron', 0.08);
    m.dish(s < 0 ? '-z' : '+z', 0, y, z + s * 0.47, d * 0.96, 0.12, 'iron');
    m.nozzle(
      [side * d * 0.4, y, z + s * 0.24],
      side < 0 ? '-x' : '+x',
      d * 0.1 + 0.18,
      0.18,
      'steel',
      v === 2,
      0,
    );
  };
  const saddle = (y: number, d: number, low: number) => {
    for (const z of [-1.15, 1.15]) {
      m.box(
        0,
        (low + y - d * 0.3) / 2,
        z,
        d * 0.86,
        y - d * 0.3 - low,
        0.16,
        'iron',
      );
      m.box(0, low + 0.03, z, d + 0.1, 0.05, 0.3, 'iron', true);
    }
  };
  if (v === 1) {
    const y = 1.0,
      d = 1.3;
    unit(y, d, -1.85, 1.2, body);
    saddle(y, d, 0.24);
    m.dish('-z', 0, y, -1.88, d, 0.32, body);
    // Eccentric cone down to the smaller channel.
    m.shell('z', 0, y - 0.12, 1.4, 0.98, 0.5, body);
    m.flange('z', 0, y - 0.12, 1.68, 1.1, 10, 'iron', 0.1);
    head(y - 0.12, 0.84, 1.68, 1, 1);
    for (const z of [-1, 0.4])
      m.nozzle([0, y + d / 2 - 0.04, z], '+y', 0.3, 0.26, 'steel', z < 0);
    m.relief(0, y + d / 2 - 0.04, -0.3, 0.38, '-x');
    m.gauge(0.36, y + 0.4, 1.24, 0.2);
    m.seam('z', 0, y, -0.4, d, 45, 1.2, 6, body, 0.1);
    m.run(
      [
        [0, 0.4, -0.3],
        [0, 0.18, -0.3],
        [0.6, 0.18, -0.3],
        [0.6, 0, -0.3],
      ],
      0.09,
      'rust',
      true,
    );
    m.nozzle([-0.6, 1.1, -0.9], '-x', 0.2, 0.2, 'steel', false, 6);
    return;
  }
  const d = 0.66,
    low = 0.68,
    up = 1.46;
  unit(low, d, -1.68, 1.68, body);
  saddle(low, d, 0.24);
  for (const z of [-1.15, 1.15]) {
    // Stacking brackets carry the upper shell.
    m.box(0, (low + up) / 2, z, d * 0.8, up - low - 0.4, 0.16, 'iron');
    for (const x of [-0.28, 0.28])
      m.box(x, (low + up) / 2, z, 0.05, up - low - 0.36, 0.34, 'iron', true);
  }
  head(low, d, 1.68, 1, 1);
  head(low, d, -1.68, -1, -1);
  if (v === 0) {
    unit(up, d, -1.68, 1.68, 'galvanized');
    head(up, d, 1.68, 1, -1);
    head(up, d, -1.68, -1, 1);
    for (const z of [-0.6, 0.6])
      m.rod('y', 0, (low + up) / 2, z, 0.22, 0.2, 'iron', true);
  } else {
    // Bundle drawn half out on its skids, baffles still on the tubes.
    unit(up, d, -1.68, 0.5, 'rust');
    head(up, d, -1.68, -1, 1);
    m.shell('z', 0, up, 0.57, d * 0.86, 0.02, 'rubber', true);
    const at: [number, number][] = [
      [0, 0],
      ...[0, 60, 120, 180, 240, 300].map((a) => polar(0.18, a)),
    ];
    for (const [i, [x, y]] of at.entries())
      m.rod(
        'z',
        x,
        up + y,
        1.2,
        0.09,
        i === 3 ? 1.1 : 1.5,
        i % 3 ? 'galvanized' : 'rust',
        i > 1,
      );
    for (const z of [0.95, 1.4])
      m.shell('z', 0, up, z, 0.56, 0.03, 'rust', true);
    m.shell('z', 0, up, 1.92, 0.6, 0.07, 'iron');
    m.beam([0, up - 0.28, 1.9], [0, low + 0.3, 1.9], 0.1, 'wood', true);
  }
  const line = up + d / 2 - 0.03;
  for (const z of v ? [-1.2] : [-1.2, 1.2])
    m.nozzle([0, line, z], '+y', 0.24, 0.18, 'steel', false, 6);
  m.relief(0, line, -0.2, 0.26, '+x');
  m.gauge(0, up + 0.1, v ? -2.25 : 2.24, 0.16, v ? '-z' : '+z');
  // Side pipework ties the unit out to its nominal width.
  m.run(
    [
      [0.7, 0, 0.1],
      [0.7, 1.45, 0.1],
      [0.25, 1.45, 0.1],
    ],
    0.12,
    'galvanized',
    true,
  );
}
