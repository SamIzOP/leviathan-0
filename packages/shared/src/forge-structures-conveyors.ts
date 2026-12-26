import type { Recipe } from './forge-data';
import type { Build, P3, Rig } from './forge-structures-kit';
/** Carrying idler: a flat roller with two raised wings on a cross bracket that
 * spans the stringers. */
function idler(m: Rig, z: number, half: number, y: number) {
  m.box(0, y - 0.13, z, 1.14, 0.06, 0.08, 'iron', true);
  m.tilt(
    'box',
    [0, y - 0.04, z],
    [half * 0.66, 0.1, 0.1],
    [0.6, 0, 0],
    'steel',
    true,
  );
  for (const s of [-1, 1])
    m.tilt(
      'box',
      [s * half * 0.66, y + 0.04, z],
      [half * 0.66, 0.1, 0.1],
      [0.6, 0, s * 0.42],
      'steel',
      true,
    );
}
/** Troughed belt between two stations. */
function belt(
  m: Rig,
  z0: number,
  z1: number,
  half: number,
  y: number,
  detailWings = false,
) {
  const z = (z0 + z1) / 2,
    l = z1 - z0;
  m.box(0, y + 0.025, z, half * 0.72, 0.03, l, 'rubber');
  for (const s of [-1, 1])
    m.tilt(
      'box',
      [s * half * 0.67, y + 0.1, z],
      [half * 0.68, 0.03, l],
      [0, 0, s * 0.42],
      'rubber',
      detailWings,
    );
}
const inclinedConveyor: Build = (m, v, roll) => {
  const steel: Recipe = v === 1 ? 'rust' : 'steel',
    low: P3 = [0, 1.12, -5.55],
    rise = 0.336,
    length = 11.9,
    at = (t: number, y = 0): P3 => [
      0,
      low[1] + Math.sin(rise) * t + Math.cos(rise) * y,
      low[2] + Math.cos(rise) * t - Math.sin(rise) * y,
    ],
    half = 0.5,
    torn = 5.6;
  m.group(low, [-rise, 0, 0], (g) => {
    for (const s of [-1, 1]) {
      const x = s * 0.6;
      // Trussed stringers.
      g.box(x, -0.12, length / 2, 0.08, 0.13, length, steel);
      g.box(x, -0.72, length / 2, 0.07, 0.09, length - 0.8, steel);
      for (let i = 0; i < 11; i++) {
        const z = 0.45 + i,
          f = i % 2;
        g.beam(
          [x, f ? -0.7 : -0.16, z],
          [x, f ? -0.16 : -0.7, z + 1],
          0.06,
          steel,
          i % 2 === 0,
        );
        g.box(x, -0.42, z, 0.05, 0.56, 0.05, steel, true);
      }
      // Skirt boards at the loading end.
      g.tilt(
        'box',
        [s * 0.52, 0.24, 1.15],
        [0.04, 0.4, 2.1],
        [0, 0, -s * 0.25],
        'rust',
      );
    }
    for (let i = 0; i < 6; i++)
      g.box(0, -0.72, 0.9 + i * 2, 1.2, 0.06, 0.06, steel, true);
    for (let i = 0; i < 13; i++)
      if (!(v === 1 && (i === 8 || i === 10)))
        idler(g, 0.6 + i * 0.88, half, 0.02);
    for (let i = 0; i < 5; i++)
      g.rod('x', 0, -0.6, 1.4 + i * 2.2, 0.1, 1.1, 'galvanized', true);
    // End drums.
    for (const z of [0.05, length - 0.05]) {
      g.rod('x', 0, -0.18, z, 0.44, 1.05, 'rust');
      g.rod('x', 0, -0.18, z, 0.09, 1.5, 'galvanized', true);
    }
    belt(g, 0.1, v === 1 ? torn : length - 0.1, half, 0.02);
    g.box(
      0,
      -0.47,
      v === 1 ? torn / 2 : length / 2,
      0.9,
      0.03,
      v === 1 ? torn : length - 0.4,
      'rubber',
    );
    if (v === 0) {
      g.heap(
        [0, 0.12, 5],
        0.3,
        4.3,
        0.1,
        30,
        0.24,
        ['iron', 'rust'],
        roll,
        true,
      );
      g.box(0, 0.1, 5.2, 0.62, 0.12, 9, 'iron');
    } else if (v === 2)
      // Weather hoods, two of them gone.
      for (let i = 0; i < 7; i++) {
        if (i === 2 || i === 5) continue;
        const z = 2.95 + i * 1.3;
        g.add(
          'vaultZ',
          0,
          0.32,
          z,
          1.36,
          0.62,
          1.26,
          i % 3 ? 'galvanized' : 'rust',
        );
        g.box(0, 0.61, z + 0.63, 0.5, 0.06, 0.05, 'iron', true);
      }
    // Head-end drive on an outrigger.
    g.box(0.98, -0.14, length - 0.75, 0.7, 0.08, 1, 'iron');
    g.box(0.92, 0.08, length - 0.45, 0.34, 0.36, 0.4, steel);
    g.rod('z', 0.98, 0.06, length - 0.98, 0.32, 0.5, 'rust');
    // Walkway and rail up the west side.
    g.box(-0.88, -0.2, 5.8, 0.48, 0.05, 9.6, 'galvanized');
    for (let i = 0; i < 9; i++) {
      const z = 1.1 + i * 1.18;
      g.box(-0.86, -0.27, z, 0.54, 0.07, 0.06, steel, true);
      g.box(-1.1, 0.28, z, 0.045, 0.95, 0.045, 'galvanized', i < 7);
      if (i === 8 || (v === 1 && i === 4)) continue;
      for (const y of [0.3, 0.75])
        g.box(
          -1.1,
          y,
          z + 0.59,
          0.052,
          0.052,
          1.18,
          'galvanized',
          !(i === 7 && y > 0.5),
        );
    }
  });
  if (v === 1) {
    // Parted belt: one end hangs through the frame to a crumpled fold below.
    const c = at(torn, 0.05);
    m.beam([0, c[1], c[2]], [0, c[1] - 0.8, c[2] + 0.22], 0.05, 'rubber');
    for (const x of [-0.24, 0, 0.24])
      m.beam(
        [x, c[1] - 0.45, c[2] + 0.1],
        [x * 0.9, 0.22, c[2] + 0.35],
        0.23,
        'rubber',
        x !== 0,
      );
    m.tilt(
      'box',
      [0.05, 0.13, c[2] + 0.75],
      [0.86, 0.04, 1.1],
      [0.12, 0.2, 0.05],
      'rubber',
    );
    m.tilt(
      'box',
      [0.1, 0.24, c[2] + 1],
      [0.86, 0.04, 0.8],
      [-0.3, 0.4, 0.1],
      'rubber',
      true,
    );
  }
  // Trestles, taller towards the head; one has kicked out of line.
  for (const [i, t] of [2.2, 6.4, 10.6].entries()) {
    const top = at(t, -0.72),
      slip = v === 1 && i === 1 ? 0.35 : 0;
    for (const s of [-1, 1]) {
      const foot: P3 = [s * 1.02, 0.08, top[2] + (s > 0 ? slip : 0)];
      m.beam([s * 0.62, top[1], top[2]], foot, 0.15, steel);
      m.box(foot[0], 0.05, foot[2], 0.36, 0.1, 0.4, 'concrete');
      m.beam(
        [s * 0.62, top[1] - 0.05, top[2] + 0.05],
        [s * 0.6, at(t + 1.1, -0.72)[1], at(t + 1.1, -0.72)[2]],
        0.06,
        steel,
        true,
      );
    }
    if (i) {
      const levels = i + 1;
      for (let l = 0; l < levels; l++) {
        const y0 = 0.25 + (l * (top[1] - 0.4)) / levels,
          y1 = 0.25 + ((l + 1) * (top[1] - 0.4)) / levels,
          w = (y: number) => 1.02 - (0.4 * y) / top[1];
        m.beam(
          [-w(y0), y0, top[2]],
          [w(y1), y1, top[2] + 0.02],
          0.07,
          steel,
          l > 0,
        );
        m.beam(
          [w(y0), y0, top[2]],
          [-w(y1), y1, top[2] - 0.05],
          0.07,
          steel,
          true,
        );
        m.box(0, y1, top[2], w(y1) * 2, 0.08, 0.08, steel, true);
      }
    }
  }
  // Loading boot around the tail drum.
  for (const s of [-1, 1])
    for (const z of [-6.42, -4.88])
      m.box(s * 0.78, 1.05, z, 0.1, 2.05, 0.1, 'iron');
  m.box(0, 0.05, -5.65, 1.9, 0.1, 1.85, 'concrete');
  m.tilt(
    'taper',
    [0, 1.62, -5.65],
    [1.56, 0.86, 1.6],
    [Math.PI, 0, 0],
    v === 2 ? 'steel' : 'rust',
  );
  m.box(0, 2.08, -5.65, 1.66, 0.07, 1.7, 'iron');
  // Discharge chute under the head drum.
  const head = at(length);
  m.box(0, head[1] - 0.52, head[2] + 0.28, 1.14, 0.95, 0.62, 'rust');
  m.tilt(
    'box',
    [0, head[1] - 1.25, head[2] + 0.36],
    [0.86, 0.7, 0.5],
    [0.22, 0, 0],
    v === 1 ? 'rust' : 'steel',
  );
  m.box(0, head[1] + 0.02, head[2] + 0.33, 1.22, 0.08, 0.72, 'iron');
  // Spillage follows the belt; the heap under the chute is the biggest.
  m.mound([0, 0, head[2] - 0.35], 2, 0.5, 1.4, 'iron', roll);
  m.heap(
    [0, 0.1, head[2] - 0.35],
    0.95,
    0.65,
    0.38,
    20,
    0.3,
    ['iron', 'rust', 'iron'],
    roll,
    true,
  );
  m.heap(
    [0.2, 0.02, -3.4],
    0.75,
    1.3,
    0.03,
    16,
    0.24,
    ['rust', 'iron'],
    roll,
    true,
  );
  m.heap(
    [-0.1, 0.02, 1.6],
    0.8,
    1.6,
    0.02,
    12,
    0.2,
    ['iron', 'rust'],
    roll,
    true,
  );
};
/** Shop-floor conveyor, five metres along x. */
const conveyor: Build = (m, v, roll) => {
  const steel: Recipe = v === 1 ? 'rust' : 'steel',
    y = 0.84,
    top = y + 0.1;
  for (const s of [-1, 1]) {
    m.box(0, y, s * 0.5, 4.96, 0.16, 0.06, steel);
    for (const h of [-0.08, 0.08])
      m.box(0, y + h, s * 0.53, 4.96, 0.02, 0.08, 'iron', true);
    for (const [i, x] of [-2.05, -0.7, 0.7, 2.05].entries()) {
      const bent = v === 2 && i === 2 && s > 0;
      m.beam(
        [x, y - 0.06, s * 0.5],
        [x + (bent ? 0.3 : 0), 0.05, s * 0.5 + (bent ? -0.12 : 0)],
        0.08,
        steel,
      );
      m.box(
        x + (bent ? 0.3 : 0),
        0.025,
        s * 0.5 + (bent ? -0.12 : 0),
        0.2,
        0.05,
        0.2,
        'iron',
      );
      if (i < 3 && i !== 1)
        m.beam(
          [x, 0.2, s * 0.5],
          [x + 1.35, y - 0.12, s * 0.5],
          0.04,
          'iron',
          true,
        );
    }
  }
  for (const x of [-2.05, 0.7]) m.box(x, 0.32, 0, 0.06, 0.06, 1, 'iron', true);
  // Rollers; the gravity bed has lost some and dropped one on the floor.
  const count = 15;
  for (let i = 0; i < count; i++) {
    if (v === 1 && [4, 5, 11].includes(i)) continue;
    const x = -2.3 + (i * 4.6) / (count - 1);
    m.rod(
      'z',
      x,
      y + 0.02,
      0,
      0.13,
      0.95,
      i % 4 === 3 ? 'rust' : i % 3 ? 'iron' : 'galvanized',
      // These two carry the load left on the gravity bed.
      i !== 1 && i !== 12,
    );
  }
  for (const s of [-1, 1]) m.rod('z', s * 2.38, y, 0, 0.2, 0.96, 'iron');
  if (v === 1) {
    m.tilt(
      'cylinder',
      [-0.7, 0.09, 0.12],
      [0.13, 0.95, 0.13],
      [1.57, 0, 0.5],
      'galvanized',
      true,
    );
    m.box(0, y - 0.1, 0, 4.9, 0.03, 0.94, 'iron');
    m.box(1.5, 1, 0.05, 0.62, 0.2, 0.6, 'wood');
    m.box(1.5, 1.015, 0.05, 0.66, 0.04, 0.64, 'wood', true);
    m.tilt('box', [-1.9, 0.99, -0.1], [0.5, 0.14, 0.4], [0, 0.4, 0], 'rust');
  } else {
    const end = v === 2 ? 1 : 2.4;
    m.box((end - 2.4) / 2, top + 0.005, 0, end + 2.4, 0.025, 0.8, 'rubber');
    m.box(
      v === 2 ? -0.9 : 0,
      y - 0.11,
      0,
      v === 2 ? 3 : 4.7,
      0.025,
      0.8,
      'rubber',
    );
    if (v === 2) {
      m.tilt(
        'box',
        [1.2, 0.66, 0.02],
        [0.03, 0.62, 0.78],
        [0, 0, 0.5],
        'rubber',
      );
      m.tilt(
        'box',
        [1.62, 0.2, 0.05],
        [0.03, 0.55, 0.76],
        [0, 0.1, 0.95],
        'rubber',
      );
      m.tilt(
        'box',
        [1.85, 0.06, 0.05],
        [0.5, 0.03, 0.76],
        [0, 0.1, 0.02],
        'rubber',
        true,
      );
    }
    m.heap(
      [v === 2 ? -1.2 : -0.3, top + 0.03, 0],
      v === 2 ? 1 : 1.9,
      0.3,
      0.05,
      20,
      0.17,
      ['iron', 'rust'],
      roll,
      true,
    );
    for (const s of [-1, 1])
      m.box(-1.25, 1.03, s * 0.45, 2.3, 0.16, 0.03, 'rust');
  }
  // Drive slung under the frame, starter box on a post.
  m.box(-1.4, 0.5, 0, 0.5, 0.05, 0.8, 'iron');
  m.rod('z', -1.4, 0.66, 0.08, 0.28, 0.46, 'steel');
  m.box(-1.4, 0.64, -0.3, 0.26, 0.26, 0.24, 'rust', true);
  m.box(-2.25, 0.94, 0.56, 0.05, 0.3, 0.06, 'iron');
  m.box(-2.25, 1.0, 0.56, 0.2, 0.2, 0.08, 'steel');
  m.box(2.25, 1, -0.56, 0.05, 0.2, 0.08, 'iron');
  m.rivets([-2.2, y, 0.55], [2.3, y, 0.55], 8, 0.035);
  m.heap(
    [0.3, 0.01, 0.1],
    1.6,
    0.35,
    0.01,
    10,
    0.13,
    ['iron', 'rust'],
    roll,
    true,
  );
};
export const CONVEYORS: Record<string, Build> = {
  'inclined-conveyor': inclinedConveyor,
  conveyor,
};
