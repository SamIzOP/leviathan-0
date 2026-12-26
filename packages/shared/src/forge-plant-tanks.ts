import type { Recipe } from './forge-data';
import { circle, polar, skin, type P3 } from './forge-plant-kit';
import type { Plant } from './forge-plant-fittings';
const RAD = Math.PI / 180;
/** Treads, stringer and handrail winding round a shell. */
function spiralStair(
  m: Plant,
  r: number,
  y0: number,
  y1: number,
  from: number,
  sweep: number,
) {
  const n = Math.round((y1 - y0) / 0.25),
    outer = (t: number, up: number, reach = r + 0.27): P3 => {
      const [x, z] = polar(reach, from + sweep * t);
      return [x, y0 + (y1 - y0) * t + up, z];
    };
  for (let i = 0; i < 7; i++)
    m.beam(outer(i / 7, -0.06), outer((i + 1) / 7, -0.06), 0.07, 'steel');
  if (m.lod) return;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      a = from + sweep * t,
      [x, z] = polar(r, a);
    m.add(
      'box',
      x,
      y0 + (y1 - y0) * t,
      z,
      0.27,
      0.035,
      0.52,
      'galvanized',
      true,
      { x: 0, y: a * RAD, z: 0 },
    );
    if (i % 4 === 1)
      m.beam(outer(t, -0.05), outer(t, -0.5, r - 0.3), 0.05, 'iron', true);
    if (i % 3 === 0)
      m.beam(outer(t, -0.05), outer(t, 0.95), 0.04, 'iron', true);
  }
  for (let i = 0; i < 8; i++)
    m.beam(
      outer(i / 8, 0.95),
      outer((i + 1) / 8, 0.95),
      0.045,
      'galvanized',
      true,
    );
}
export function storageTank(m: Plant) {
  const v = m.variant,
    d = [5, 5.1, 4.9][v]!,
    top = [6, 5.85, 6][v]!,
    plate: Recipe = (['steel', 'steel', 'rust'] as const)[v]!,
    lap = [0.3, 1.72, 3.15, 4.58, top];
  m.shellPlate('y', [0, 1.5, 0], d, -15);
  m.shell('y', 0, 0.15, 0, 6, 0.3, 'concrete');
  m.shell('y', 0, 0.35, 0, d + 0.2, 0.1, 'iron');
  if (m.lod) {
    m.shell('y', 0, top / 2, 0, d - 0.02, top, plate);
    // The odd rusted course is what the eye picks out from afar.
    if (v < 2) {
      const [from, to] = [lap[2 - v]!, lap[3 - v]!];
      m.shell('y', 0, (from + to) / 2, 0, d, to - from, 'rust');
    }
  } else
    for (let i = 0; i < 4; i++) {
      const y = (lap[i]! + lap[i + 1]!) / 2,
        inner = i % 2 ? 0.07 : 0,
        h = lap[i + 1]! - lap[i]!;
      m.shell('y', 0, y, 0, d - inner, h + inner, i === 2 - v ? 'rust' : plate);
      for (let k = 0; k < 3; k++)
        m.seam(
          'y',
          0,
          y,
          0,
          d - inner,
          45 + (i % 2) * 60 + k * 120,
          h - 0.02,
          i < 2 ? 6 : 0,
          plate,
        );
      if (i)
        m.studs(
          'y',
          0,
          lap[i]! + (i % 2 ? -0.07 : 0.07),
          0,
          d,
          i === 1 ? 36 : 24,
          0.05,
          'iron',
          0.05,
          true,
        );
    }
  m.shell('y', 0, top - 0.03, 0, d + 0.14, 0.1, 'iron');
  if (v === 2) m.dish('+y', 0, top, 0, d - 0.1, 0.62, plate);
  else m.dish('+y', 0, top, 0, d + 0.02, 0.6, plate, false, 'cone');
  // Mushroom vent makes the full height.
  m.rod('y', 0, 6.65, 0, 0.3, 0.6, 'iron');
  m.rod('y', 0, 6.94, 0, 0.62, 0.12, plate);
  // Bay 11 opens at the stair landing, bay 1 at the ladder.
  m.railing(
    circle(d / 2 - 0.12, top, 12, v ? 0 : 15),
    0.95,
    true,
    v === 0 ? [11] : v === 1 ? [1] : [1, 2, 3, 7],
  );
  // Top rail of a lost bay, still hanging from its post.
  if (v === 2)
    m.beam([2.02, 6.9, -1.17], [2.55, 5.8, -0.93], 0.045, 'galvanized', true);
  m.manhole([0, 1.05, d / 2 - 0.08], '+z', 0.66, v === 2, 'steel', 0.24);
  m.nozzle([d / 2 - 0.06, 0.8, 0], '+x', 0.48, 0.3, 'steel', v === 1);
  m.nozzle([-d / 2 + 0.06, 1.15, 0], '-x', 0.44, 0.22, 'steel', v === 2);
  if (v === 0) {
    spiralStair(m, 2.7, 0.3, 5.98, 195, 150);
    const [x, z] = polar(2.68, 351);
    m.add('box', x, 5.97, z, 0.9, 0.05, 0.56, 'galvanized', true, {
      x: 0,
      y: -9 * RAD,
      z: 0,
    });
  } else {
    const [x, z] = polar(skin(d / 2, 45) + 0.16, 45);
    m.climb(x, z, 0.3, v === 1 ? 6.9 : 6.5, 45, v === 1);
  }
  if (v === 1) {
    // Fill riser over the kerb, with its isolating valve in reach.
    const [x, z] = polar(2.76, -45);
    m.run(
      [
        [x, 0.3, z],
        [x, 6.3, z],
        [x * 0.6, 6.3, z * 0.6],
        [x * 0.6, 5.95, z * 0.6],
      ],
      0.2,
      'galvanized',
    );
    m.valve([x, 1.25, z], 'y', 0.2, { up: '+z', bolts: false });
    for (const y of [2.6, 4.4])
      m.cleat('y', 0, y, 0, d, -45, 0.34, 0.07, 0.3, 'iron');
    // Float gauge: board, ticks and pulley.
    m.cleat('y', 0, 3.4, 0, d, 15, 0.2, 4.4, 0.06, 'galvanized');
    for (let i = 0; i < 9; i++)
      m.cleat('y', 0, 1.5 + i * 0.48, 0, d, 15, 0.2, 0.04, 0.075, 'iron');
    m.cleat('y', 0, 2.7, 0, d, 15, 0.2, 0.16, 0.1, 'rust');
  }
  if (v === 2) {
    // Rusted-through course with its plate peeled back, and older patches.
    m.cleat('y', 0, 2.5, 0, d - 0.07, -45, 0.95, 0.8, 0.02, 'rubber');
    const [x, z] = polar(2.6, -50);
    m.add('box', x, 2.28, z, 1, 0.86, 0.03, 'steel', true, {
      x: 0.35,
      y: -0.62,
      z: 0.12,
    });
    m.cleat('y', 0, 1.35, 0, d, -45, 0.5, 1.5, 0.014, 'rubber');
    m.cleat('y', 0, 3.9, 0, d, 15, 0.8, 0.9, 0.03, 'steel');
    m.cleat('y', 0, 5.2, 0, d - 0.07, -15, 1, 0.7, 0.03, 'galvanized');
  }
}
export function pressureVessel(m: Plant) {
  const v = m.variant,
    y = 1.42,
    d = 1.86,
    body: Recipe = (['steel', 'galvanized', 'rust'] as const)[v]!;
  for (const z of [-1.65, 1.65]) {
    m.box(0, 0.2, z, 2.55, 0.4, 0.62, 'concrete');
    m.box(0, 0.76, z, 1.66, 0.76, 0.26, 'iron');
    m.box(0, 0.42, z, 1.9, 0.05, 0.42, 'iron', true);
    if (!m.lod) m.shell('z', 0, y, z, d + 0.05, 0.42, 'iron', true);
    for (const x of [-0.8, 0.8])
      m.rod('y', x, 0.47, z + 0.16, 0.06, 0.1, 'galvanized', true);
  }
  m.shell('z', 0, y, 0, d, 4.8, body);
  for (const s of [-1, 1]) {
    m.dish(s < 0 ? '-z' : '+z', 0, y, s * 2.38, d - 0.02, 0.48, body);
    m.shell('z', 0, y, s * 2.32, d + (v === 0 ? 0.2 : 0.05), 0.12, 'iron');
    if (v === 0)
      m.studs(
        'z',
        0,
        y,
        s * 2.32,
        d + 0.1,
        16,
        0.055,
        'galvanized',
        0.24,
        true,
      );
    else m.studs('z', 0, y, s * 2.2, d, 16, 0.045, 'iron', 0.045, true);
  }
  m.manhole([0, y, 2.74], '+z', 0.56, v === 2, 'steel', 0.17);
  m.nozzle([0, y - 0.35, -2.7], '-z', 0.3, 0.2, 'steel', v === 1);
  // Top line: relief valves, feed nozzle, lifting lugs.
  const line = y + d / 2 - 0.05;
  m.nozzle([0, line, -0.75], '+y', 0.32, 0.3, 'steel', v !== 1);
  if (v === 2) m.nozzle([0, line, 0.55], '+y', 0.2, 0.18, 'steel', true, 6);
  else m.relief(0, line, 0.55, 0.52, '+x');
  m.relief(0, line, 1.15, 0.5, v === 1 ? '-x' : '+x');
  for (const z of [-1.95, 1.95])
    for (const a of [-38, 38])
      m.cleat('z', 0, y, z, d, a, 0.05, 0.24, 0.16, 'iron');
  m.run(
    [
      [0, 0.5, 0],
      [0, 0.24, 0],
      [0.95, 0.24, 0],
    ],
    0.1,
    'rust',
  );
  m.valve([0.62, 0.24, 0], 'x', 0.1, { bolts: false });
  m.beam([0.95, 0.24, 0], [0.95, 0, 0], 0.1, 'rust', false, true);
  m.gauge(0.42, y + 0.62, 2.7, 0.24);
  m.beam([0.42, y + 0.62, 2.7], [0.36, y + 0.45, 2.45], 0.04, 'iron', true);
  // Maker's plate, tipped back to lie on the dished end.
  m.add('box', -0.34, y + 0.5, 2.75, 0.3, 0.16, 0.05, 'galvanized', true, {
    x: -0.36,
    y: -0.235,
    z: 0,
  });
  if (v === 1) {
    // Lagged in sheet; one bay stripped to the plate behind it.
    for (const z of [-1.2, -0.4, 0.4, 1.2])
      m.shell('z', 0, y, z, d + 0.03, 0.05, 'iron', true);
    for (const [a, w] of [
      [45, 0.42],
      [75, 0.42],
      [105, 0.38],
    ] as const)
      m.cleat('z', 0, y, 0.8, d, a, w, 0.72, 0.012, 'rust');
    m.add('box', 0.7, 0.37, 1.22, 0.8, 0.74, 0.03, 'galvanized', true, {
      x: 0.22,
      y: 0,
      z: 0,
    });
  } else {
    for (const z of [-0.8, 0.8]) m.shell('z', 0, y, z, d + 0.03, 0.14, body);
    for (const z of [-0.8, 0.8])
      m.studs('z', 0, y, z, d + 0.03, 20, 0.05, 'iron', 0.05, true, -100, 100);
    m.seam('z', 0, y, 0, d, 75, 1.4, 5, body);
    m.seam('z', 0, y, 0, d, -75, 1.4, 5, body);
  }
  if (v !== 2) m.climb(-1.08, -0.5, 0, 2.3, -90, false, 0.2);
  if (v === 2) {
    m.cleat('z', 0, y, 0.1, d, 105, 0.42, 0.7, 0.03, 'steel');
    m.cleat('z', 0, y, -1.3, d, 45, 0.4, 0.6, 0.03, 'steel');
  }
}
/** Three small service tanks: hopper-bottomed, day tank, sectional cistern. */
export function smallTank(m: Plant) {
  const v = m.variant;
  if (v === 2) {
    for (const x of [-0.72, 0.72]) m.box(x, 0.24, 0, 0.36, 0.48, 2.16, 'brick');
    for (const z of [-0.8, 0, 0.8])
      m.joist([-1.08, 0.57, z], [1.08, 0.57, z], 0.18);
    m.box(0, 1.52, 0, 1.96, 1.66, 1.96, 'rust');
    // Pressed plates bolted through outstanding flanges.
    for (const s of [-1, 1])
      for (const t of [-0.98, 0, 0.98]) {
        m.box(t, 1.52, s * 1.01, 0.06, 1.72, 0.1, 'iron', true);
        m.box(s * 1.01, 1.52, t * 0.96, 0.1, 1.72, 0.06, 'iron', true);
      }
    for (const y of [0.7, 1.52, 2.34]) {
      const edge = y !== 1.52;
      m.add('box', 0, y, 0, 2.16, 0.07, 2.16, 'iron', !edge);
      if (y > 1 && y < 2)
        for (const s of [-1, 1])
          for (let i = 0; i < 8; i++)
            m.box(
              -0.86 + i * 0.245,
              y,
              s * 1.08,
              0.035,
              0.11,
              0.035,
              'galvanized',
              true,
            );
    }
    for (const x of [-0.5, 0.5])
      for (const y of [1.11, 1.93])
        m.add('pyramid', x, y, 0.985, 0.62, 0.08, 0.56, 'rust', true, {
          x: Math.PI / 2,
          y: 0,
          z: 0,
        });
    m.box(-0.35, 2.395, 0, 1.3, 0.05, 2, 'steel', true);
    m.box(0.62, 2.385, 0, 0.7, 0.03, 1.9, 'rubber', true);
    m.rod('y', -0.6, 2.48, -0.5, 0.14, 0.24, 'iron');
    m.nozzle([0.4, 0.95, 0.95], '+z', 0.14, 0.14, 'steel', false, 6);
    m.run(
      [
        [-0.6, 0, 1.03],
        [-0.6, 0.86, 1.03],
        [-0.6, 0.86, 0.9],
      ],
      0.09,
      'galvanized',
      true,
    );
    m.climb(1.06, -0.4, 0, 2.4, 90, false, 0.1);
    return;
  }
  const d = v ? 1.96 : 1.84,
    low = v ? 0.3 : 0.95,
    high = 2.12,
    body: Recipe = v ? 'steel' : 'galvanized';
  if (v) {
    m.box(0, 0.12, 0, 2.18, 0.24, 2.18, 'concrete');
    m.shell('y', 0, 0.28, 0, d + 0.12, 0.08, 'iron');
  } else {
    // Hopper bottom on four braced legs.
    m.dish('-y', 0, low + 0.02, 0, d - 0.04, 0.62, body, false, 'cone');
    m.rod('y', 0, 0.42, 0, 0.22, 0.3, 'iron');
    m.valve([0, 0.3, 0], 'y', 0.13, { up: '+z', bolts: false });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        m.beam(
          [x * 1.0, 0.03, z * 1.0],
          [x * 0.62, 1.3, z * 0.62],
          0.13,
          'iron',
        );
        m.box(x * 0.98, 0.03, z * 0.98, 0.24, 0.06, 0.24, 'iron');
      }
    for (const s of [-1, 1]) {
      m.beam(
        [-0.93, 0.25, s * 0.93],
        [0.77, 0.8, s * 0.77],
        0.05,
        'rust',
        true,
      );
      m.beam(
        [s * 0.77, 0.8, -0.77],
        [s * 0.93, 0.25, 0.93],
        0.05,
        'rust',
        true,
      );
    }
  }
  m.shell('y', 0, (low + high) / 2, 0, d, high - low, body);
  m.dish('+y', 0, high - 0.01, 0, d - 0.03, 0.28, body);
  for (const y of v ? [0.95, 1.55, 2.05] : [1.02, 2.05])
    m.shell('y', 0, y, 0, d + 0.05, 0.08, 'iron', y < 2);
  m.studs('y', 0, high - 0.13, 0, d, 24, 0.035, 'iron', 0.035, true);
  m.seam('y', 0, 1.55, 0, d, 45, 0.9, 7, body, 0.12);
  m.manhole([0, high + 0.12, -0.3], '+y', 0.44, false, 'steel', 0.14);
  m.rod('y', 0.35, 2.45, 0.25, 0.12, 0.3, 'iron');
  m.rod('y', 0.35, 2.56, 0.25, 0.24, 0.05, 'iron', true);
  m.nozzle([-d / 2 + 0.05, 1.45, 0], '-x', 0.2, 0.14, 'steel', v === 0, 6);
  // Sight glass between two cocks.
  const [gx, gz] = polar(skin(d / 2, 15) + 0.07, 15);
  m.rod('y', gx, 1.6, gz, 0.045, 0.8, 'glass', true);
  for (const y of [1.2, 2])
    m.cleat('y', 0, y, 0, d, 15, 0.07, 0.07, 0.12, 'iron');
  if (v) {
    m.climb(
      ...polar(skin(d / 2, -45) + 0.14, -45),
      0.24,
      2.5,
      -45,
      false,
      0.14,
    );
    m.nozzle([0.4, 0.55, 0.86], '+z', 0.17, 0.13, 'steel', false, 6);
    m.cleat('y', 0, 1.1, 0, d, 75, 0.36, 0.5, 0.025, 'rust');
  }
  m.shellPlate('y', [0, 1.75, 0], d, -15, 0.26, 0.14);
}
/** Open process vats: agitated steel, timber stave, brick-lined pickling. */
export function vat(m: Plant) {
  const v = m.variant,
    rim = [1.95, 2.1, 2.05][v]!,
    fill = [1.45, 1.62, 1.2][v]!,
    d = [2.76, 2.7, 2.72][v]!,
    body: Recipe = (['steel', 'wood', 'concrete'] as const)[v]!;
  m.shell('y', 0, 0.09, 0, 3, 0.18, v === 2 ? 'brick' : 'concrete');
  if (m.lod) m.shell('y', 0, rim / 2 + 0.05, 0, d, rim - 0.1, body);
  else {
    m.shell('y', 0, (fill + 0.16) / 2, 0, d, fill - 0.16, body);
    m.tube('y', 0, (fill + rim) / 2, 0, d, rim - fill, body, false, 'ring');
    // Scummed liquor, darker than the shell.
    m.shell(
      'y',
      0,
      fill + 0.01,
      0,
      d * 0.9,
      0.05,
      v === 2 ? 'rust' : 'rubber',
      true,
    );
  }
  if (v === 1) {
    if (!m.lod)
      for (let a = 15; a < 360; a += 30)
        for (const s of [-0.24, 0.24])
          m.cleat(
            'y',
            s * Math.cos(a * RAD),
            1.13,
            -s * Math.sin(a * RAD),
            d,
            a,
            0.03,
            1.92,
            0.006,
            'iron',
          );
    for (const y of [0.4, 0.85, 1.35, 1.88])
      m.shell('y', 0, y, 0, d + 0.06, 0.07, 'rust', y !== 0.4);
    for (const y of [0.4, 0.85, 1.35, 1.88])
      m.cleat('y', 0, y, 0, d, y * 160, 0.24, 0.13, 0.08, 'iron');
    for (let i = 0; i < 4; i++)
      m.add(
        'box',
        -0.9 + i * 0.31,
        rim + 0.02,
        0,
        0.28,
        0.05,
        i === 2 ? 2.2 : 2.5,
        'wood',
        true,
        {
          x: 0,
          y: i === 3 ? 0.09 : 0,
          z: 0,
        },
      );
  } else {
    m.tube('y', 0, rim - 0.03, 0, d + 0.12, 0.1, 'iron', true, 'ring');
    if (v === 0) m.shell('y', 0, rim / 2, 0, d + 0.05, 0.1, 'iron');
    if (v === 2)
      for (let i = 0; i < 9; i++)
        m.cleat(
          'y',
          0,
          0.36 + (i % 3) * 0.2,
          0,
          d,
          15 + i * 40,
          0.55,
          0.16,
          0.05,
          'brick',
        );
    for (let a = 15; a < 360; a += 60)
      m.cleat('y', 0, rim / 2, 0, d, a, 0.09, rim - 0.2, 0.07, 'iron');
  }
  // Bridge with agitator drive, a rake arm in the wreck.
  if (v !== 1) {
    for (const z of [-0.2, 0.2])
      m.box(0, rim + 0.08, z, d + 0.1, 0.16, 0.08, 'steel');
    m.box(
      v ? -0.7 : 0,
      rim + 0.18,
      0,
      v ? 1.1 : 2.2,
      0.04,
      0.5,
      'galvanized',
      true,
    );
    if (v === 0) {
      m.box(0, rim + 0.29, 0, 0.34, 0.26, 0.34, 'iron');
      m.shell('x', 0.32, rim + 0.32, 0, 0.26, 0.42, 'steel');
      m.rod('y', 0, 1.6, 0, 0.09, 1, 'galvanized', true);
      m.beam(
        [-0.8, fill + 0.07, 0.4],
        [0.8, fill + 0.07, -0.4],
        0.09,
        'iron',
        true,
      );
    } else {
      m.box(-0.75, rim + 0.255, 0, 0.3, 0.19, 0.34, 'iron');
      m.beam([-0.9, rim + 0.3, 0.3], [0.75, fill, 0.75], 0.07, 'rust', true);
    }
  } else {
    m.box(0.65, rim + 0.13, 0, 0.14, 0.26, 2.7, 'wood');
  }
  m.nozzle([0, 0.42, d / 2 - 0.06], '+z', 0.17, 0.2, 'steel', v === 2);
  m.run(
    [
      [-1.4, 0.18, 0.3],
      [-1.4, rim + 0.25, 0.3],
      [-0.95, rim + 0.25, 0.3],
      [-0.95, rim - 0.1, 0.3],
    ],
    0.11,
    'galvanized',
    true,
  );
  m.climb(...polar(d / 2 + 0.1, 45), 0.18, rim + 0.1, 45, false, 0.14);
}
