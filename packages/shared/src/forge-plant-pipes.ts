import type { Recipe } from './forge-data';
import type { Plant } from './forge-plant-fittings';
/** Lengths of flanged pipe on chocks; shared by both loose pipe families. */
function spool(
  m: Plant,
  bore: number,
  rim: number,
  length: number,
  big: boolean,
) {
  const v = m.variant,
    y = rim / 2,
    half = length / 2,
    t = rim * 0.12,
    end = half - t / 2,
    body: Recipe = (['steel', 'galvanized', 'rust'] as const)[v]!;
  const joint = (z: number, bolts = 12, turned = false) =>
    m.flange('z', 0, y, z, rim, bolts, turned ? 'rust' : 'iron', t);
  if (v === 1) {
    // One length, blanked at the far end, with branch and hatch.
    m.shell('z', 0, y, 0, bore, length - t, body);
    joint(-end, 16);
    joint(end, 16);
    m.dish('+z', 0, y, half - 0.012, bore * 0.7, 0.02, 'iron', true);
    joint(-end + t * 1.15, 0, true);
    for (const z of big ? [-1.2, 0.35, 1.7] : [-0.7, 0.8])
      m.shell('z', 0, y, z, bore + 0.03, 0.08, body, true);
    m.nozzle(
      [-bore * 0.42, y, half * 0.36],
      '-x',
      rim / 2 - bore * 0.42,
      bore * 0.3,
      'steel',
      true,
      6,
      true,
    );
    m.cleat(
      'z',
      0,
      y,
      -half * 0.3,
      bore,
      45,
      bore * 0.6,
      bore * 0.75,
      0.03,
      'rust',
    );
    for (const dx of [-0.2, 0.2])
      for (const dz of [-0.28, 0.28])
        m.cleat(
          'z',
          0,
          y,
          -half * 0.3 + dz * bore,
          bore,
          45 + dx * 90,
          0.04,
          0.04,
          0.06,
          'galvanized',
        );
  } else {
    // Two lengths; the wreck's joint has sprung and its near end is torn.
    const mid = v === 0 ? 0.3 : -0.25,
      drop = v === 2 ? 0.05 : 0;
    m.shell('z', 0, y, (-half + mid) / 2, bore, half + mid - t, body);
    joint(-end, 12);
    joint(mid - t * 0.62, 12);
    if (v === 0) {
      joint(mid + t * 0.62, 0, true);
      joint(end, 12);
      m.shell('z', 0, y, (mid + half) / 2, bore, half - mid - t, body);
      m.rod('z', 0, y, half - 0.004, bore * 0.84, 0.02, 'rubber', true);
      m.rod('z', 0, y, -half + 0.004, bore * 0.84, 0.02, 'rubber', true);
    } else {
      joint(mid + t * 0.95, 0, true);
      m.shell(
        'z',
        drop,
        y - drop * 0.4,
        (mid + half - 0.7) / 2 + t * 0.6,
        bore,
        half - 0.7 - mid - t * 1.2,
        body,
      );
      m.tube(
        'z',
        drop,
        y - drop * 0.4,
        half - 0.36,
        bore,
        0.72,
        body,
        m.lod > 0,
      );
      if (m.lod) m.shell('z', drop, y, half - 0.4, bore, 0.8, body);
      m.rod(
        'z',
        drop,
        y - drop * 0.4,
        half - 0.6,
        bore * 0.84,
        0.04,
        'rubber',
        true,
      );
      m.cleat(
        'z',
        drop,
        y,
        half * 0.42,
        bore,
        45,
        bore * 0.5,
        bore * 0.8,
        0.006,
        'rubber',
      );
      m.cleat(
        'z',
        0,
        y,
        -half * 0.55,
        bore,
        -15,
        bore * 0.5,
        bore * 0.9,
        0.03,
        'steel',
      );
      m.add(
        'box',
        drop + bore * 0.47,
        y + bore * 0.38,
        half - 0.2,
        bore * 0.5,
        0.02,
        0.36,
        'rust',
        true,
        { x: 0.2, y: 0, z: 0.9 },
      );
      const lift = (rim - bore) / 2 - drop * 0.4 + 0.02;
      m.box(0, lift / 2, half - 0.3, rim * 0.9, lift, 0.2, 'wood');
    }
    m.seam(
      'z',
      0,
      y,
      -half * 0.45,
      bore,
      75,
      half * 0.8,
      big ? 9 : 0,
      body,
      0.09,
    );
  }
  for (const z of v === 2 ? [-half * 0.62] : [-half * 0.55, half * 0.62]) {
    m.box(
      0,
      (rim - bore) / 4 + 0.015,
      z,
      rim * 0.95,
      (rim - bore) / 2 + 0.03,
      0.2,
      'wood',
    );
    for (const s of [-1, 1])
      m.add(
        'box',
        s * bore * 0.42,
        (rim - bore) / 2 + bore * 0.08,
        z,
        bore * 0.24,
        bore * 0.16,
        0.16,
        'wood',
        true,
        { x: 0, y: 0, z: s * 0.5 },
      );
  }
  if (big)
    for (const z of [-half * 0.8, half * 0.09])
      if (!(v === 2 && z > 0))
        m.cleat('z', 0, y, z, bore, 0, 0.05, 0.18, 0.1, 'iron');
}
export const flangedPipe = (m: Plant) => spool(m, 0.68, 0.9, 5, true);
export const pipe = (m: Plant) => spool(m, 0.44, 0.6, 4, false);
/** Large-bore bend, arch and offset, each on its own steadies. */
export function curvedPipe(m: Plant) {
  const v = m.variant,
    d = 0.42,
    rim = 0.6,
    foot = (x: number) => {
      m.flange('y', x, 0.07, 0, rim, 10, 'iron', 0.08);
      m.box(x, 0.025, 0, 0.56, 0.05, 0.56, 'iron');
    };
  if (v === 0) {
    foot(-0.9);
    m.run(
      [
        [-0.9, 0.05, 0],
        [-0.9, 2.1, 0],
        [1.17, 2.1, 0],
      ],
      d,
      'steel',
    );
    m.flange('x', 1.15, 2.1, 0, rim, 10, 'iron', 0.08);
    m.rod('x', 1.19, 2.1, 0, d * 0.82, 0.02, 'rubber', true);
    m.flange('x', 0.06, 2.1, 0, rim, 10, 'iron', 0.09);
    m.flange('y', -0.9, 1.14, 0, rim, 10, 'iron', 0.09);
    // Stanchion with a saddle under the free end.
    m.box(0.72, 0.955, 0, 0.12, 1.91, 0.12, 'iron');
    m.box(0.72, 0.04, 0, 0.42, 0.07, 0.42, 'iron', true);
    m.box(0.72, 1.88, 0, 0.16, 0.1, 0.4, 'iron', true);
    m.beam([0.72, 1.2, 0], [0.32, 1.88, 0], 0.07, 'rust', true);
    m.gauge(-0.35, 2.28, 0.1, 0.16);
    m.rod('y', -0.35, 2.25, 0.06, 0.05, 0.12, 'iron', true);
  } else if (v === 1) {
    foot(-0.9);
    foot(0.9);
    m.run(
      [
        [-0.9, 0.05, 0],
        [-0.9, 2.17, 0],
        [0.9, 2.17, 0],
        [0.9, 0.05, 0],
      ],
      d,
      'galvanized',
    );
    m.shell('x', 0, 2.17, 0, d * 1.06, 0.14, 'iron');
    for (const x of [-0.9, 0.9])
      m.flange('y', x, 1.24, 0, rim, 10, 'iron', 0.1);
    m.shell('y', 0.9, 0.62, 0, d + 0.06, 0.34, 'rust');
    m.rod('y', 0.3, 2.38, 0, 0.09, 0.1, 'iron', true);
    m.beam([-0.72, 0.55, 0], [0.72, 0.55, 0], 0.08, 'iron', true);
    m.cleat('y', -0.9, 0.75, 0, d, 15, 0.24, 0.3, 0.02, 'rust');
  } else {
    // Offset sprung from its line, top joint open to the rain.
    m.flange('x', -1.15, 0.3, 0, rim, 10, 'iron', 0.08);
    m.run(
      [
        [-1.17, 0.3, 0],
        [0.9, 0.3, 0],
        [0.9, 2.1, 0],
      ],
      d,
      'rust',
    );
    m.rod('x', -1.195, 0.3, 0, d * 0.82, 0.02, 'rubber', true);
    m.flange('x', -0.1, 0.3, 0, rim, 6, 'iron', 0.09);
    m.flange('y', 0.9, 1.22, 0, rim, 10, 'iron', 0.09);
    m.tube('y', 0.9, 2.2, 0, d, 0.3, 'rust', m.lod > 0);
    if (m.lod) m.rod('y', 0.9, 2.2, 0, d, 0.3, 'rust');
    m.rod('y', 0.9, 2.3, 0, d * 0.84, 0.06, 'rubber', true);
    m.rod('y', 0.9, 2.28, 0, rim, 0.09, 'iron', true);
    m.studs(
      'y',
      0.9,
      2.34,
      0,
      rim * 0.86,
      5,
      0.035,
      'rust',
      0.1,
      false,
      40,
      260,
    );
    m.beam([-0.55, 0.05, 0.12], [0.6, 1.5, 0], 0.09, 'wood', true);
    m.box(0.62, 0.05, 0, 0.16, 0.1, 0.56, 'wood', true);
    m.cleat('x', -0.6, 0.3, 0, d, 45, 0.18, 0.5, 0.008, 'rubber');
  }
}
/** Loose valves on chocks: gate, globe and diaphragm-operated. */
export function valve(m: Plant) {
  const v = m.variant,
    y = 0.27;
  for (const x of [-0.2, 0.2]) m.box(x, 0.035, 0, 0.12, 0.07, 0.58, 'wood');
  for (const s of [-1, 1]) {
    m.flange('x', s * 0.265, y, 0, 0.42, 8, v === 2 ? 'rust' : 'iron', 0.05);
    m.rod('x', s * 0.292, y, 0, 0.2, 0.012, 'rubber', true);
  }
  m.rod('x', 0, y, 0, 0.26, 0.5, 'steel');
  if (v === 1) m.add('ball', 0, y, 0, 0.36, 0.36, 0.36, 'steel');
  else m.box(0, y + 0.02, 0, 0.2, 0.36, 0.3, 'steel');
  m.rod('y', 0, y + 0.21, 0, 0.26, 0.06, 'iron', true);
  m.studs('y', 0, y + 0.22, 0, 0.21, 6, 0.026, 'galvanized', 0.09);
  if (v === 2) {
    m.rod('y', 0, y + 0.32, 0, 0.12, 0.2, 'iron');
    m.rod('y', 0, 0.73, 0, 0.44, 0.05, 'iron');
    m.dish('+y', 0, 0.75, 0, 0.4, 0.12, 'steel');
    m.dish('-y', 0, 0.71, 0, 0.4, 0.09, 'steel', true);
    m.studs('y', 0, 0.73, 0, 0.42, 10, 0.024, 'galvanized', 0.08);
    m.rod('y', 0, 0.88, 0, 0.06, 0.05, 'iron');
    m.gauge(0, y + 0.3, 0.05, 0.1);
    return;
  }
  for (const s of [-1, 1])
    m.box(s * 0.075, y + 0.36, 0, 0.03, 0.24, 0.05, 'iron', true);
  m.rod('y', 0, y + 0.375, 0, 0.09, 0.41, 'iron');
  m.rod('y', 0, 0.8, 0, 0.045, 0.2, 'galvanized');
  m.handwheel('y', 0, v ? 0.76 : 0.8, 0, v ? 0.38 : 0.5, 'rust');
}
/** Distribution header with a row of outlet valves. */
export function manifold(m: Plant) {
  const v = m.variant,
    y = 0.5,
    d = 0.28,
    ways = [-0.6, -0.2, 0.2, 0.6];
  m.shell('x', 0, y, 0, d, 1.66, v === 2 ? 'rust' : 'steel');
  for (const s of [-1, 1]) {
    m.flange('x', s * 0.845, y, 0, 0.44, 6, 'iron', 0.06);
    if (s > 0 || v !== 0) m.rod('x', s * 0.88, y, 0, 0.44, 0.025, 'rust', true);
  }
  for (const x of [-0.42, 0.42]) {
    m.box(x, 0.2, 0, 0.1, 0.4, 0.24, 'iron');
    m.box(x, 0.03, 0, 0.24, 0.06, 0.78, 'iron');
    m.box(x, y, 0, 0.05, d + 0.05, d + 0.05, 'iron', true);
  }
  ways.forEach((x, i) => {
    const dead = v === 2 && i === 1,
      top = dead ? 0.98 : 1.37;
    m.rod(
      'y',
      x,
      (y + top) / 2,
      0,
      0.12,
      top - y,
      dead ? 'rust' : 'galvanized',
    );
    m.flange('y', x, top, 0, 0.23, i % 3 ? 0 : 4, 'iron', 0.05);
    if (dead) return;

    m.valve([x, 0.92, 0], 'y', 0.11, {
      up: '+z',
      bolts: false,
      wheel: (v === 0 && i === 2) || (v === 2 && i === 3) ? 0 : 0.27,
    });
  });
  m.gauge(-0.4, y + 0.02, d / 2 - 0.02, 0.17);

  // Back loop and drain.
  m.run(
    [
      [-0.74, y, 0],
      [-0.74, y, -0.33],
      [0.3, y, -0.33],
      [0.3, 0.02, -0.33],
    ],
    0.07,
    'galvanized',
    true,
  );
  m.box(0.72, 0.3, 0, 0.05, 0.24, 0.05, 'iron', true);
  m.box(0.72, 0.19, 0.02, 0.09, 0.09, 0.12, 'galvanized', true);
  if (v === 1)
    m.beam([-0.62, 1.16, -0.02], [0.62, 1.16, -0.02], 0.05, 'iron', true);
}
/** Expansion loops on sleepers. */
export function pipeLoop(m: Plant) {
  const v = m.variant;
  for (const x of [-0.95, 0.95]) {
    m.box(x, 0.12, 0, 0.36, 0.24, 1.2, 'concrete');
    m.box(x, 0.33, 0, 0.14, 0.2, 1, 'iron');
  }
  const loop = (
    z: number,
    d: number,
    high: number,
    w: number,
    recipe: Recipe,
    valve = false,
  ) => {
    const y = 0.43 + d / 2,
      cut = v === 2 && z < 0;
    m.run(
      cut
        ? [
            [-1.465, y, z],
            [-w, y, z],
            [-w, high, z],
            [-w + 0.75, high, z],
          ]
        : [
            [-1.465, y, z],
            [-w, y, z],
            [-w, high, z],
            [w, high, z],
            [w, y, z],
            [1.465, y, z],
          ],
      d,
      recipe,
    );
    if (cut) {
      m.run(
        [
          [1.465, y, z],
          [0.35, y, z],
        ],
        d,
        recipe,
      );
      m.flange('x', 0.34, y, z, d * 1.7, 6, 'iron');
      m.flange('x', -w + 0.76, high, z, d * 1.7, 5, 'iron');
      m.rod('x', -w + 0.8, high, z, d * 0.8, 0.02, 'rubber', true);
    } else
      for (const s of [-1, 1])
        m.flange(
          'y',
          s * w,
          (y + high) / 2,
          z,
          d * 1.65,
          d > 0.15 ? 6 : 0,
          'iron',
        );
    for (const s of [-1, 1]) {
      m.flange(
        'x',
        s * 1.46,
        y,
        z,
        d * 1.65,
        d > 0.18 ? 6 : 0,
        'iron',
        d * 0.24,
      );
      m.box(s * 0.95, y - d * 0.4, z, 0.2, d * 0.5, d * 1.15, 'rust', true);
      m.beam(
        [s * 0.95 - 0.07, y + d * 0.52, z - d * 0.55],
        [s * 0.95 - 0.07, y + d * 0.52, z + d * 0.55],
        0.04,
        'iron',
        true,
      );
    }
    if (valve)
      m.valve([0, high, z], 'x', d * 0.95, {
        up: '+y',
        wheel: d * 2,
        bolts: false,
      });
  };
  if (v === 1) {
    // Three small lines nested, one of them lagged.
    loop(-0.36, 0.2, 2.48, 0.72, 'galvanized');
    loop(0.02, 0.14, 2.2, 0.62, 'steel');
    loop(0.36, 0.17, 1.75, 0.5, 'rust', true);
    m.beam([0.2, 2.48, -0.36], [0.2, 2.2, 0.02], 0.06, 'iron', true);
  } else {
    loop(-0.26, 0.28, 2.44, 0.76, v ? 'rust' : 'steel');
    loop(0.3, 0.2, v ? 2.42 : 1.82, 0.62, 'galvanized', v === 0);
  }
  m.beam([-0.95, 0.24, -0.5], [-0.95, 1.55, -0.5], 0.09, 'iron', true);
  m.box(-0.86, 1.5, -0.39, 0.2, 0.09, 0.3, 'iron', true);
}
/** Control valve set: isolators either side, bypass over, drip tray below. */
export function valveStation(m: Plant) {
  const v = m.variant,
    y = 0.72,
    d = 0.17;
  m.box(0, 0.05, 0, 2.4, 0.1, 1.1, 'concrete');
  // Drip tray with a lip.
  m.box(0, 0.12, 0.1, 1.5, 0.05, 0.62, 'galvanized', true);
  for (const s of [-1, 1]) {
    m.box(0, 0.165, 0.1 + s * 0.31, 1.52, 0.13, 0.025, 'galvanized', true);
    m.box(s * 0.74, 0.165, 0.1, 0.025, 0.13, 0.6, 'galvanized', true);
  }
  m.box(0, 0.155, 0.1, 1.44, 0.03, 0.56, 'rubber', true);
  for (const x of [-0.72, 0.72]) {
    m.box(x, 0.36, 0, 0.08, 0.54, 0.08, 'iron');
    m.box(x, 0.63, 0, 0.2, 0.05, 0.2, 'iron', true);
  }
  m.run(
    [
      [-1.06, 0.1, 0],
      [-1.06, y, 0],
      [1.06, y, 0],
      [1.06, 0.1, 0],
    ],
    d,
    v === 2 ? 'rust' : 'steel',
  );
  for (const s of [-1, 1]) {
    m.flange('y', s * 1.06, 0.14, 0, d * 1.75, 6, 'iron');
    m.valve([s * 0.52, y, 0], 'x', d * 0.95, {
      wheel: v === 2 && s > 0 ? 0 : 0.38,
    });
  }
  // Control valve: diaphragm head, or a hand globe on the older sets.
  m.box(0, y + 0.02, 0, 0.26, 0.32, 0.26, 'iron');
  for (const s of [-1, 1]) m.flange('x', s * 0.17, y, 0, d * 1.9, 6, 'iron');
  if (v === 1) {
    m.rod('y', 0, y + 0.4, 0, 0.09, 0.5, 'iron');
    m.handwheel('y', 0, y + 0.62, 0, 0.46, 'iron');
  } else {
    m.rod('y', 0, y + 0.36, 0, 0.09, 0.4, 'iron');
    for (const s of [-1, 1])
      m.box(s * 0.08, y + 0.36, 0, 0.025, 0.36, 0.05, 'iron', true);
    m.rod('y', 0, y + 0.58, 0, 0.46, 0.045, 'iron');
    m.dish('+y', 0, y + 0.6, 0, 0.42, 0.11, v ? 'rust' : 'steel', m.lod > 0);
    m.dish('-y', 0, y + 0.56, 0, 0.42, 0.08, 'steel', true);
    m.studs('y', 0, y + 0.58, 0, 0.43, 8, 0.028, 'galvanized', 0.08);
  }
  // Bypass behind and above the main.
  const back = -0.36,
    high = v === 1 ? 1.2 : 1.6;
  if (v === 2) {
    // Bypass robbed: one riser still up, the other stub blanked off.
    m.run(
      [
        [-0.86, y, 0],
        [-0.86, y, back],
        [-0.86, 1.62, back],
      ],
      0.11,
      'rust',
    );
    m.flange('y', -0.86, 1.64, back, 0.21, 5, 'iron', 0.05);
    m.rod('y', -0.86, 1.668, back, 0.09, 0.012, 'rubber', true);
    m.rod('z', 0.86, y, -0.17, 0.1, 0.3, 'rust', true);
    m.flange('z', 0.86, y, -0.32, 0.2, 5, 'iron', 0.05, true);
    m.beam(
      [-0.95, 0.155, back],
      [0.6, 0.2, back - 0.08],
      0.11,
      'rust',
      true,
      true,
    );
  } else {
    m.run(
      [
        [-0.86, y, 0],
        [-0.86, y, back],
        [-0.86, high, back],
        [0.86, high, back],
        [0.86, y, back],
        [0.86, y, 0],
      ],
      0.11,
      'galvanized',
    );
    m.valve([0, high, back], 'x', 0.11, {
      up: '+z',
      bolts: false,
      wheel: 0.2,
    });
    m.box(0.45, (high + 0.1) / 2, back, 0.06, high - 0.1, 0.06, 'iron', true);
    if (v === 1) {
      // Vent off the bypass, capped.
      m.rod('y', -0.5, 1.42, back, 0.07, 0.46, 'iron');
      m.rod('y', -0.5, 1.63, back, 0.13, 0.05, 'rust', true);
      m.rod('y', -0.5, 1.29, back, 0.13, 0.05, 'rust', true);
    }
  }
  // Gauges on siphons, drain cock.
  for (const x of v === 1 ? [-0.27, 0.27] : [0.27]) {
    m.rod('y', x, y + 0.2, 0.05, 0.035, 0.26, 'galvanized', true);
    m.gauge(x, y + 0.38, 0.03, 0.17);
  }
  m.rod('y', -0.27, y - 0.17, 0, 0.05, 0.22, 'galvanized', true);
  m.box(-0.27, y - 0.24, 0.03, 0.07, 0.06, 0.12, 'rust', true);
  m.plate(0, 0.19, 0.42, 0.24, 0.12);
}
