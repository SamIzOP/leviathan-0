import type { Recipe } from './forge-data';
import { polar, skin, type P3 } from './forge-plant-kit';
import type { Plant } from './forge-plant-fittings';
/** Cast fire door on a mouthpiece facing +z; ajar shows the dead grate. */
function fireDoor(
  m: Plant,
  x: number,
  y: number,
  z: number,
  size: number,
  open = false,
  studs = 6,
) {
  m.rod('z', x, y, z + 0.04, size * 1.5, 0.1, 'iron');
  m.studs('z', x, y, z + 0.09, size * 1.34, studs, 0.04, 'rust');
  m.box(
    x,
    y,
    z + 0.1,
    size * 0.96,
    size * 0.82,
    0.05,
    open ? 'rubber' : 'rust',
    true,
  );
  m.box(
    x,
    y - size * 0.55,
    z + 0.1,
    size * 0.8,
    size * 0.16,
    0.04,
    'rubber',
    true,
  );
  if (m.lod) return;
  if (open)
    m.add(
      'box',
      x - size * 0.68,
      y,
      z + 0.19,
      size * 0.9,
      size * 0.78,
      0.05,
      'iron',
      true,
      { x: 0, y: 0.35, z: 0 },
    );
  else {
    m.box(x, y, z + 0.14, size * 0.86, size * 0.7, 0.05, 'iron', true);
    m.rod('z', x, y, z + 0.17, size * 0.3, 0.03, 'rust', true);
    m.box(
      x + size * 0.38,
      y,
      z + 0.175,
      size * 0.3,
      0.04,
      0.04,
      'galvanized',
      true,
    );
  }
  for (const s of [-0.26, 0.26])
    m.box(
      x - size * 0.42,
      y + s * size,
      z + 0.12,
      size * 0.34,
      size * 0.1,
      0.07,
      'iron',
      true,
    );
}
/** Water gauge glass between two cocks on a flat front. */
function gaugeGlass(m: Plant, x: number, y: number, z: number, h: number) {
  if (m.lod) return;
  m.rod('y', x, y, z + 0.09, 0.04, h, 'glass', true);
  for (const s of [-1, 1]) {
    m.box(x, y + (s * h) / 2, z + 0.06, 0.07, 0.07, 0.14, 'galvanized', true);
    m.box(x + 0.07, y + (s * h) / 2, z + 0.1, 0.1, 0.025, 0.025, 'rust', true);
  }
}
/** Loose bricks below a fallen wall, lying on a floor at `y`. */
function spill(
  m: Plant,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  count: number,
) {
  for (let i = 0; i < count; i++)
    m.add(
      'box',
      x + (m.random() - 0.5) * w,
      y + 0.04 + (i % 3) * 0.02,
      z + (m.random() - 0.5) * d,
      0.24,
      0.09,
      0.12,
      'brick',
      true,
      { x: m.random() * 0.4, y: m.random() * 3, z: m.random() * 0.4 },
    );
}
export function lancashireBoiler(m: Plant) {
  const v = m.variant,
    y = 1.52,
    d = 2.3,
    front = 3.32,
    body: Recipe = (['steel', 'iron', 'rust'] as const)[v]!;
  m.plate(0, 0.49, front + 0.04, 0.4, 0.2);
  m.box(0, 0.06, 0, 3.2, 0.12, 7.5, 'concrete');
  // Seating walls with buckstays, stepping in to the shell.
  for (const s of [-1, 1]) {
    const broken = v === 2 && s > 0,
      bays: [number, number, number][] = broken
        ? [
            [-1.4, 2.8, 1.66],
            [0.75, 1.5, 0.62],
            [2.2, 1.4, 1.66],
          ]
        : [[0.1, 5.8, 1.66]];
    for (const [z, len, h] of bays) {
      m.box(s * 1.21, 0.1 + h / 2, z, 0.6, h, len, 'brick');
      if (h > 1)
        m.box(s * 1.13, 1.86, z, 0.34, 0.24, len - 0.04, 'brick', len < 2);
    }
    for (const z of broken ? [-2.4, -1, 2.55] : [-2.4, -1, 0.4, 1.7, 2.75])
      m.box(s * 1.53, 1, z, 0.1, 1.86, 0.12, 'iron', true);
    for (const z of broken ? [-1.7] : [-1.7, 1.05]) {
      m.box(s * 1.52, 0.55, z, 0.06, 0.46, 0.56, 'iron', true);
      m.box(
        s * 1.55,
        0.55,
        z,
        0.06,
        0.34,
        0.44,
        v === 1 ? 'rubber' : 'rust',
        true,
      );
      m.box(s * 1.58, 0.55, z + 0.16, 0.05, 0.16, 0.05, 'galvanized', true);
    }
  }
  if (v === 2) spill(m, 1.25, 0.72, 0.75, 0.4, 1.4, 16);
  m.box(0, 1.32, -3.24, 3.12, 2.48, 1, 'brick');
  m.box(0, 2.6, -3.24, 3.2, 0.1, 1.02, 'concrete');
  m.box(0.4, 2.75, -3.24, 0.9, 0.22, 0.12, 'iron', true);
  m.shell('z', 0, y, 0.2, d, 6.1, body);
  m.shell('z', 0, y, front - 0.05, d + 0.16, 0.12, 'iron');
  m.studs(
    'z',
    0,
    y,
    front + 0.02,
    d + 0.02,
    28,
    0.045,
    'galvanized',
    0.05,
    true,
  );
  for (const z of [2.2, 0.75, -0.7, -2.1]) {
    m.shell('z', 0, y, z, d + 0.03, 0.18, body, true);
    m.studs('z', 0, y, z, d + 0.03, 10, 0.045, 'iron', 0.045, true, -78, 78);
  }
  // Twin furnace fronts, gauges and the mud hole between the flues.
  for (const s of [-1, 1])
    fireDoor(
      m,
      s * 0.54,
      1.24,
      front,
      0.56,
      v === 1 ? s > 0 : v === 2 && s < 0,
    );
  m.rod('z', 0, 0.78, front + 0.04, 0.34, 0.08, 'iron', true);
  m.box(0, 0.78, front + 0.09, 0.3, 0.05, 0.04, 'rust', true);
  gaugeGlass(m, -0.22, 2.12, front, 0.5);
  if (v !== 2) gaugeGlass(m, 0.22, 2.12, front, 0.5);
  m.gauge(0, 2.42, front, 0.28);
  m.gauge(v === 1 ? -0.5 : 0.5, 2.25, front, 0.18);
  m.run(
    [
      [0, 0.5, front - 0.1],
      [0, 0.3, front - 0.1],
      [0, 0.3, 3.68],
    ],
    0.11,
    'rust',
    true,
  );
  m.box(0, 0.2, 3.59, 0.18, 0.18, 0.14, 'iron', true);
  if (v !== 1)
    // Fire irons leaning by the front, ash on the plates.
    m.beam(
      [-1.15, 0.12, 3.62],
      [-1.1, 1.85, front + 0.02],
      0.035,
      'iron',
      true,
    );
  m.add(
    'pyramid',
    v ? 0.6 : -0.5,
    0.17,
    3.55,
    0.7,
    0.14,
    0.36,
    'concrete',
    true,
  );
  // Steam dome, safety valves, stop valve and main.
  const line = y + d / 2;
  m.shell('y', 0, line + 0.2, 0.75, 0.84, 0.56, body);
  m.dish('+y', 0, line + 0.46, 0.75, 0.82, 0.2, body);
  m.flange('y', 0, line + 0.06, 0.75, 1, 12, 'iron', 0.07);
  m.relief(0, line - 0.04, 1.95, 0.72, '+x');
  if (v !== 1) m.relief(0, line - 0.04, 2.5, 0.66, '-x');
  m.manhole([0, line - 0.05, -0.35], '+y', 0.42, false, 'steel', 0.16);
  m.nozzle([0, line - 0.05, -1.3], '+y', 0.34, 0.26, 'steel', v === 2);
  if (v !== 2) {
    m.run(
      [
        [0, line + 0.25, -1.3],
        [0, 3.12, -1.3],
        [0, 3.12, -3.4],
        [0, 2.6, -3.4],
      ],
      0.22,
      'galvanized',
    );
    m.valve([0, 3.12, -2.25], 'z', 0.2, { up: v ? '-x' : '+x' });
  } else {
    m.beam(
      [1.25, 0.14, 3.56],
      [0.92, 2.45, 3.41],
      0.2,
      'galvanized',
      true,
      true,
    );
  }
  m.rod('y', 0.5, 2.75, -3.45, 0.12, 0.24, 'iron', true);
}
export function verticalBoiler(m: Plant) {
  const v = m.variant,
    d = [1.62, 1.7, 1.6][v]!,
    r = d / 2,
    high = [3.05, 2.7, 2.95][v]!,
    body: Recipe = (['steel', 'rust', 'iron'] as const)[v]!;
  m.shellPlate('y', [0, high - 0.38, 0], d, 45, 0.28, 0.16);
  m.box(0, 0.1, 0, 2.2, 0.2, 2.2, 'concrete');
  m.shell('y', 0, 0.36, 0, d + 0.14, 0.34, 'iron');
  m.shell('y', 0, (high + 0.5) / 2, 0, d, high - 0.5, body);
  for (const [i, y] of [0.62, 1.4, 2.15, high - 0.08].entries()) {
    m.shell('y', 0, y, 0, d + 0.035, 0.16, body, i !== 3);
    m.studs(
      'y',
      0,
      y,
      0,
      d + 0.035,
      i % 2 ? 18 : 12,
      0.045,
      'iron',
      0.04,
      true,
    );
  }
  m.seam('y', 0, 1.78, 0, d, -75, 0.6, 5, body, 0.12);
  m.seam('y', 0, 1.02, 0, d, 75, 0.6, 5, body, 0.12);
  if (v === 1) {
    // Smoke hood with its soot door, drawn in to the uptake.
    m.dish('+y', 0, high - 0.01, 0, d + 0.06, 1.25, 'iron', false, 'cone');
    m.box(0, high + 0.22, 0.62, 0.42, 0.34, 0.2, 'iron', true);
    m.box(0, high + 0.22, 0.73, 0.34, 0.26, 0.03, 'rubber', true);
    m.add('box', 0.3, high + 0.2, 0.82, 0.32, 0.28, 0.03, 'rust', true, {
      x: 0,
      y: -1.1,
      z: 0,
    });
  } else m.dish('+y', 0, high - 0.01, 0, d - 0.03, 0.42, body);
  // Uptake with cowl; the wreck has lost its top length.
  const top = v === 2 ? 4.36 : 4.34;
  m.rod('y', 0, (top + 3.2) / 2, 0, 0.42, top - 3.2, 'iron');
  m.flange('y', 0, 3.62, 0, 0.6, 8, 'iron', 0.08);
  if (v === 2) {
    m.tube('y', 0, top, 0, 0.46, 0.12, 'rust', false);
    m.rod('y', 0, top + 0.005, 0, 0.36, 0.02, 'rubber', true);
    m.beam([0.68, 0.24, 0.82], [0.86, 1.42, 0.4], 0.28, 'iron', true, true);
  } else {
    for (const a of [30, 150, 270]) {
      const [x, z] = polar(0.18, a);
      m.box(x, top + 0.06, z, 0.03, 0.16, 0.03, 'iron', true);
    }
    m.dish('+y', 0, top + 0.1, 0, 0.72, 0.16, 'iron', false, 'cone');
    if (m.lod) m.rod('y', 0, top + 0.08, 0, 0.2, 0.16, 'iron');
  }
  // Mouthpiece ring closing the gap behind the flat door on the round shell.
  m.rod('z', 0, 1.02, r - 0.06, 0.7, 0.16, 'iron', true);
  fireDoor(m, 0, 1.02, r, 0.5, v === 2);
  m.box(0, 0.42, r + 0.05, 0.5, 0.22, 0.08, 'iron', true);
  m.box(0, 0.42, r + 0.09, 0.4, 0.13, 0.03, 'rubber', true);
  m.box(0, 0.23, 0.98, 0.62, 0.06, 0.24, 'rust', true);
  m.manhole([r - 0.05, 1.75, 0], '+x', 0.36, false, 'steel', 0.13);
  // Gauge glass, pressure gauge and test cocks on the front plates.
  const [gx, gz] = polar(skin(r, 15), 15);
  gaugeGlass(m, gx + 0.05, 2.1, gz - 0.02, 0.52);
  m.gauge(-0.28, 2.32, r - 0.1, 0.26);
  m.gauge(-0.28, 1.98, r - 0.1, 0.16);
  for (let i = 0; i < 3; i++)
    m.box(
      -0.2,
      1.45 + i * 0.13,
      r + 0.01,
      0.035,
      0.035,
      0.12,
      'galvanized',
      true,
    );
  if (v !== 1) {
    m.relief(0.44, high + 0.17, 0.2, 0.56, '+x');
    m.run(
      [
        [-0.46, high + 0.2, 0],
        [-0.46, high + 0.72, 0],
        [-0.98, high + 0.72, 0],
        [-0.98, 0.2, 0],
      ],
      0.13,
      'galvanized',
    );
  } else {
    m.relief(0.7, 2.5, 0.35, 0.5, '+z');
    m.run(
      [
        [-0.7, 2.25, 0],
        [-0.98, 2.25, 0],
        [-0.98, 0.2, 0],
      ],
      0.13,
      'galvanized',
    );
  }
  m.valve([-0.98, 1.3, 0], 'y', 0.13, {
    up: '+z',
    bolts: false,
    wheel: v === 2 ? 0 : 0.34,
  });
  m.cleat('y', 0, 1.85, 0, d, -90, 0.2, 0.06, 0.16, 'iron');
  const [lx, lz] = polar(skin(r, -45) + 0.14, -45);
  if (v !== 2) m.climb(lx, lz, 0.2, high + 0.3, -45, false, 0.14);
  else m.cleat('y', 0, 1.8, 0, d, -45, 0.4, 0.5, 0.03, 'galvanized');
}
/** Water-tube boiler: brick setting in buckstays, steam drum, stokers. */
export function largeBoiler(m: Plant) {
  const v = m.variant,
    wall: Recipe = v === 1 ? 'steel' : 'brick';
  m.plate(0, 3.05, 1.96, 0.6, 0.3);
  m.box(0, 0.15, 0, 5.6, 0.3, 5.2, 'concrete');
  m.box(0, 2.4, -0.2, 4.7, 4.3, 4.3, wall);
  m.box(0, 4.6, -0.35, 4.86, 0.16, 4.3, 'iron');
  // Upper casing sloping back behind the drum.
  m.box(0, 5.5, -1.1, 4.3, 1.8, 2.5, wall);
  m.add('taper', 0, 6.85, -1.35, 3, 1.1, 1.9, 'iron');
  const top = v === 2 ? 8.6 : 9;
  m.shell('y', 0, (top + 7.2) / 2, -1.35, 1.1, top - 7.2, 'steel');
  for (const y of [7.55, 8.5])
    m.shell('y', 0, y, -1.35, 1.24, 0.1, 'iron', true);
  if (v === 2) m.tube('y', 0.02, 8.5, -1.35, 1.16, 0.26, 'rust', true);
  m.rod('y', 0, top - 0.005, -1.35, 0.94, 0.03, 'rubber', true);
  // Buckstays, tie bands and their nuts.
  for (const x of [-2.4, -1.2, 0, 1.2, 2.4])
    for (const s of [-1, 1]) {
      if (s > 0 && x === 0) continue;
      m.box(x, 2.4, -0.2 + s * 2.2, 0.14, 4.2, 0.18, 'iron', Math.abs(x) < 2);
    }
  for (const s of [-1, 1])
    for (const z of [-1.4, 0.2, 1.4])
      m.box(s * 2.4, 2.4, z, 0.18, 4.2, 0.14, 'iron', true);
  for (const y of [0.75, 2.75, 4.2]) {
    m.box(0, y, 2, 4.75, 0.12, 0.1, 'iron', true);
    for (const s of [-1, 1])
      m.box(s * 2.4, y, -0.2, 0.1, 0.12, 4.35, 'iron', true);
  }
  // Steam drum with its headers and risers.
  const drum: P3 = [0, 5.65, 0.85];
  m.shell('x', ...drum, 1.3, 4.3, v === 2 ? 'rust' : 'steel');
  for (const s of [-1, 1]) {
    m.dish(
      s < 0 ? '-x' : '+x',
      s * 2.12,
      drum[1],
      drum[2],
      1.28,
      0.34,
      v === 2 ? 'rust' : 'steel',
    );
    m.rod('x', s * 2.45, drum[1], drum[2], 0.42, 0.1, 'iron', true);
    m.shell('x', s * 2.05, drum[1], drum[2], 1.36, 0.12, 'iron', true);
    m.studs(
      'x',
      s * 1.93,
      drum[1],
      drum[2],
      1.3,
      12,
      0.055,
      'iron',
      0.055,
      true,
    );
    m.box(s * 1.75, 4.86, 0.85, 0.24, 0.5, 0.9, 'iron');
  }
  m.shell(
    'x',
    0,
    drum[1],
    drum[2],
    1.33,
    0.2,
    v === 2 ? 'rust' : 'steel',
    true,
  );
  for (let i = 0; i < 7; i++) {
    const x = -1.32 + i * 0.44;
    if (v === 2 && (i === 2 || i === 5)) continue;
    m.beam([x, 5.35, 1.3], [x, 4.62, 1.74], 0.13, 'galvanized', true, true);
  }
  m.rod('x', 0, 4.72, 1.72, 0.3, 3.4, 'iron');
  m.relief(-0.9, 6.25, 0.85, 0.75, '-x');
  m.relief(-0.35, 6.25, 0.85, 0.75, '-x');
  m.nozzle([0.9, 6.22, 0.85], '+y', 0.35, 0.34, 'steel', v === 2);
  if (v !== 2) {
    m.run(
      [
        [0.9, 6.5, 0.85],
        [0.9, 7.25, 0.85],
        [2.55, 7.25, 0.85],
        [2.55, 0.3, 0.85],
      ],
      0.26,
      'galvanized',
    );
    m.valve([1.72, 7.25, 0.85], 'x', 0.24, { up: '+z' });
    for (const y of [2.1, 4.6])
      m.flange('y', 2.55, y, 0.85, 0.44, 6, 'iron', 0.1, true);
  } else m.box(2.43, 2.2, 0.85, 0.22, 0.3, 0.5, 'iron');
  // Firing front.
  const front = 1.95;
  for (const [i, x] of [-1.5, 0, 1.5].entries()) {
    if (v === 1) {
      // Chain-grate hoppers feeding coal.
      m.add('taper', x, 2.35, front + 0.3, 1.1, 0.9, 0.62, 'iron', false, {
        x: Math.PI,
        y: 0,
        z: 0,
      });
      m.box(x, 1.6, front + 0.22, 0.78, 0.62, 0.42, 'steel');
      m.box(x, 1, front + 0.18, 0.9, 0.5, 0.3, 'iron', true);
      m.shell('x', x, 1.02, front + 0.34, 0.34, 0.8, 'rust', true);
      m.box(x, 2.81, front + 0.3, 0.98, 0.04, 0.5, 'rubber', true);
    } else {
      m.box(x, 1.35, front + 0.06, 1.12, 1.4, 0.14, 'iron');
      fireDoor(m, x, 1.6, front + 0.13, 0.52, v === 2 && i === 0, 0);
      m.box(x, 0.92, front + 0.14, 0.7, 0.26, 0.05, 'rubber', true);
    }
  }
  for (const x of [-0.75, 0.75]) {
    m.gauge(x, 3.95, front, 0.34);
    m.beam(
      [x, 3.8, front + 0.09],
      [x, 2.75, front + 0.09],
      0.05,
      'galvanized',
      true,
      true,
    );
  }
  // Firing gallery under the drum, reached by the front ladder.
  const deck = 3.4,
    out = 2.55;
  m.box(0, deck, 2.245, 4.8, 0.08, 0.65, 'galvanized');
  for (const x of [-2.3, -0.75, 0.75, 2.3]) {
    m.beam(
      [x, deck - 0.05, out - 0.08],
      [x, deck - 0.75, 1.98],
      0.08,
      'iron',
      true,
    );
    m.box(x, deck - 0.09, 2.24, 0.1, 0.12, 0.6, 'iron', true);
  }
  const rail = [-2.36, -1.2, 0, 1.2, 1.75].map((x): P3 => [
    x,
    deck + 0.04,
    out - 0.02,
  ]);
  m.railing(
    [[-2.36, deck + 0.04, 2.02], ...rail],
    1.05,
    false,
    v === 2 ? [2, 3] : [],
  );
  if (v === 2)
    m.beam(
      [-0.05, deck + 0.9, out - 0.05],
      [1.05, deck - 0.45, out + 0.02],
      0.045,
      'galvanized',
      true,
    );
  m.climb(2.08, out - 0.05, 0.3, deck + 1.1, 0, false, 0.28);
  // Clean-out doors along the flank.
  for (const s of [-1, 1])
    for (const [y, z] of [
      [1.6, -0.6],
      [3.5, -0.6],
      [1.6, -1.95],
    ] as const) {
      m.box(s * 2.38, y, z, 0.12, 0.62, 0.62, 'iron', true);
      const gone = v === 2 && s > 0 && y > 3;
      m.box(s * 2.45, y, z, 0.06, 0.48, 0.48, gone ? 'rubber' : 'rust', true);
      if (!gone)
        m.box(s * 2.49, y, z + 0.17, 0.05, 0.06, 0.18, 'galvanized', true);
    }
  if (v === 2) {
    // Breached setting: dark tube bank behind the fallen brickwork.
    m.box(-1.55, 3.05, front + 0.01, 0.95, 0.5, 0.04, 'rubber', true);
    m.add('box', -1.7, 4.1, front + 0.02, 0.8, 0.5, 0.05, 'rubber', true, {
      x: 0,
      y: 0,
      z: 0.15,
    });
    spill(m, -1.7, 0.3, 2.35, 1.4, 0.4, 18);
  }
}
