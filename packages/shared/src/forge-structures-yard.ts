import type { Recipe } from './forge-data';
import { QUARTER, type Build, type P3 } from './forge-structures-kit';
import { carWheel, steering } from './forge-structures-car-parts';
const forklift: Build = (m, v, roll) => {
  const paint: Recipe = v === 1 ? 'rust' : 'steel',
    w = 1.24;
  // Drive tyres at the mast (+z), steer tyres under the counterweight.
  for (const s of [-1, 1]) {
    carWheel(m, s * 0.535, 0.3, v === 2 && s > 0 ? 'block' : 'on', 0.6, 0.22);
    carWheel(m, s * 0.46, -0.78, v === 1 ? 'flat' : 'on', 0.46, 0.17);
    m.box(s * 0.42, 0.62, -0.18, 0.36, 0.12, 0.72, paint);
    m.box(s * 0.46, 0.34, -0.26, 0.28, 0.08, 0.42, 'iron', true);
  }
  m.box(0, 0.44, -0.2, 0.7, 0.42, 1.26, 'iron');
  // Counterweight in stepped castings, engine cover and louvres.
  m.box(0, 0.62, -0.95, w - 0.08, 0.6, 0.36, 'iron');
  m.add('vaultX', 0, 1.0, -0.9, w - 0.1, 0.18, 0.5, 'iron');
  m.box(0, 0.36, -1.02, 0.8, 0.14, 0.2, 'iron', true);
  m.box(0, 0.79, -0.42, w - 0.36, 0.4, 0.76, paint);
  m.tilt(
    'box',
    [0, 1.0, -0.42],
    [w - 0.34, 0.04, 0.78],
    [v === 2 ? 0.25 : 0.03, 0, 0],
    v === 2 ? 'rust' : paint,
  );
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      m.box(
        s * (w / 2 - 0.175),
        0.7 + i * 0.06,
        -0.46,
        0.02,
        0.025,
        0.4,
        'iron',
        true,
      );
  m.box(0, 1.1, -0.3, 0.46, 0.1, 0.44, 'rubber');
  if (v !== 2)
    m.tilt('box', [0, 1.32, -0.55], [0.44, 0.4, 0.08], [-0.12, 0, 0], 'rubber');
  // Scuttle, wheel and levers.
  m.box(0, 0.86, 0.28, w - 0.38, 0.56, 0.1, paint);
  m.beam([0, 1.0, 0.24], [0, 1.24, 0.1], 0.05, 'iron', true);
  steering(m, [0, 1.26, 0.09], 0.34, 0.5, 'rubber');
  for (let i = 0; i < 3; i++)
    m.box(0.26 + i * 0.07, 1.22, 0.24, 0.02, 0.2, 0.02, 'iron', true);
  // Overhead guard; bent on one machine, cut off on another.
  const roof = 1.98;
  for (const s of [-1, 1]) {
    if (v === 2) {
      m.beam(
        [s * 0.46, 1.1, 0.28],
        [s * 0.46, 1.5 + s * 0.12, 0.24],
        0.06,
        paint,
      );
      m.beam([s * 0.46, 0.95, -0.72], [s * 0.45, 1.45, -0.7], 0.06, paint);
      continue;
    }
    const drop = v === 1 && s > 0 ? 0.16 : 0;
    m.beam([s * 0.46, 1.1, 0.28], [s * 0.44, roof - drop, 0.12], 0.06, paint);
    m.beam(
      [s * 0.46, 0.95, -0.72],
      [s * 0.44, roof - drop, -0.62],
      0.06,
      paint,
    );
    m.beam(
      [s * 0.44, roof - drop, -0.66],
      [s * 0.44, roof - drop, 0.16],
      0.06,
      paint,
    );
  }
  if (v !== 2)
    for (let i = 0; i < 6; i++)
      m.beam(
        [-0.44, roof, -0.6 + i * 0.14],
        [0.44, roof - (v ? 0.16 : 0), -0.6 + i * 0.14],
        0.04,
        paint,
        i % 5 !== 0,
      );
  // Mast: two nested channel pairs, carriage, chains and forks.
  const z = 0.52,
    lift = [0.12, 0.62, 0.12][v]!;
  m.group([0, 0.12, z], [v === 1 ? 0.05 : -0.02, 0, 0], (g) => {
    for (const s of [-1, 1]) {
      g.box(s * 0.36, 1.03, 0, 0.09, 2.06, 0.13, 'iron');
      g.box(s * 0.27, 1.0, 0.02, 0.06, 1.94, 0.09, 'steel');
      g.box(s * 0.08, 0.95, 0.03, 0.03, 1.8, 0.02, 'rust', true);
      g.box(s * 0.36, 0.35, -0.12, 0.08, 0.2, 0.18, 'iron', true);
      if (v === 1 && s > 0) continue;
      g.tilt(
        'box',
        [s * 0.25, lift + 0.36, 0.15],
        [0.12, 0.76, 0.05],
        [0, 0, 0],
        'galvanized',
      );
      g.tilt(
        'box',
        [s * 0.25, lift - 0.02, 0.55],
        [0.12, 0.056, 0.82],
        [0.02, 0, 0],
        'galvanized',
      );
    }
    for (const h of [0.12, 1.98]) g.box(0, h, -0.02, 0.8, 0.1, 0.08, 'iron');
    g.box(0, 1.1, -0.03, 0.72, 0.08, 0.05, 'iron', true);
    g.rod('y', 0, 0.85, 0, 0.09, 1.5, 'galvanized', true);
    for (const h of [0.2, 0.62])
      g.box(0, lift + h, 0.09, 0.98, 0.09, 0.05, paint);
    for (const s of [-1, 1])
      g.box(s * 0.45, lift + 0.41, 0.09, 0.05, 0.4, 0.04, paint, true);
  });
  if (v === 1) {
    // One fork has dropped off its hooks and lies on the floor.
    m.tilt(
      'box',
      [0.3, 0.03, 1.0],
      [0.12, 0.056, 0.84],
      [0, 0.25, 0],
      'galvanized',
    );
    m.tilt(
      'box',
      [0.2, 0.09, 0.62],
      [0.12, 0.05, 0.4],
      [-0.2, 0.25, 0],
      'galvanized',
      true,
    );
  }
  m.box(0, 0.62, -1.14, 0.14, 0.14, 0.05, 'rust', true);
  m.rod('y', 0.44, 1.3, -0.78, 0.07, 0.6, 'rust', true);
  for (const s of [-1, 1])
    m.rod(
      'z',
      s * 0.5,
      1.1,
      0.34,
      0.13,
      0.08,
      s === 1 - v ? 'iron' : 'glass',
      true,
    );
  m.heap([0, 0.01, -0.2], 0.5, 0.7, 0.01, 6, 0.1, ['rust', 'iron'], roll, true);
};
const excavator: Build = (m, v, roll) => {
  const paint: Recipe = v === 1 ? 'rust' : 'steel',
    // Tracks run along z; the bucket lies ahead at +z.
    tz = -1.4;
  for (const s of [-1, 1]) {
    const x = s * 1.2,
      thrown = v === 2 && s < 0;
    m.box(x, 0.44, tz, 0.34, 0.34, 2.5, 'iron');
    m.rod('x', x, 0.44, tz - 1.4, 0.7, 0.3, 'rust');
    m.rod('x', x, 0.42, tz + 1.4, 0.64, 0.3, 'rust');
    for (let i = 0; i < 5; i++)
      m.rod('x', x, 0.2, tz - 1 + i * 0.5, 0.26, 0.36, 'iron', true);
    if (!thrown) {
      // Shoes top and bottom, wrapped over both ends.
      m.box(x, 0.035, tz, 0.56, 0.07, 2.7, 'iron');
      m.box(x, 0.83, tz, 0.56, 0.06, 2.9, 'iron');
      m.box(x, 0.7, tz, 0.3, 0.22, 0.16, 'iron');
      for (let i = 0; i < 13; i++) {
        m.box(x, 0.875, tz - 1.26 + i * 0.21, 0.54, 0.05, 0.05, 'rust', true);
        if (i % 2)
          m.box(
            x + s * 0.27,
            0.045,
            tz - 1.26 + i * 0.21,
            0.03,
            0.09,
            0.12,
            'rust',
            true,
          );
      }
      for (const e of [-1, 1])
        for (const [dy, dz, a] of [
          [0.62, 1.62, 0.9],
          [0.42, 1.76, QUARTER],
          [0.18, 1.64, 2.2],
        ] as const)
          m.tilt(
            'box',
            [x, dy, tz + e * dz],
            [0.56, 0.06, 0.32],
            [e * a, 0, 0],
            'iron',
          );
    } else {
      // Track thrown: laid out in a wave beside the frame.
      for (let i = 0; i < 9; i++)
        m.tilt(
          'box',
          [x + s * 0.02, 0.06 + (i % 4 === 1 ? 0.03 : 0), tz - 1.7 + i * 0.42],
          [0.54, 0.07, 0.4],
          [i % 2 ? 0.07 : -0.07, roll(-0.06, 0.06), 0],
          'iron',
          i % 2 === 1,
        );
    }
  }
  m.box(0, 0.55, tz, 2.1, 0.3, 1.2, 'iron');
  m.rod('y', 0, 0.86, tz, 1.3, 0.3, 'rust');
  // House slewed off line, cab on the left, engine and counterweight behind.
  const slew = [-0.18, 0.26, -0.08][v]!;
  m.group(
    [0, 1.0, tz],
    [v === 2 ? -0.006 : 0, slew, v === 2 ? 0.03 : 0],
    (g) => {
      g.box(0, 0.07, -0.15, 2.1, 0.14, 2.5, 'iron');
      g.box(-0.12, 0.62, -0.72, 1.76, 0.96, 1.16, paint);
      g.tilt(
        'box',
        [-0.12, 1.12, -0.72],
        [1.8, 0.05, 1.2],
        [v === 1 ? 0.16 : 0, 0, 0],
        v === 1 ? 'iron' : 'rust',
      );
      g.box(0, 0.5, -1.36, 2.02, 0.8, 0.2, 'iron');
      g.add('vaultX', 0, 0.96, -1.36, 1.98, 0.12, 0.24, 'iron');
      for (let i = 0; i < 6; i++)
        g.box(-1.01, 0.45 + i * 0.09, -0.72, 0.03, 0.035, 0.7, 'iron', true);
      g.rod('y', -0.62, 1.3, -0.9, 0.12, 0.5, 'rust');
      g.rod('y', -0.62, 1.22, -0.9, 0.2, 0.24, 'iron', true);
      g.box(-0.72, 0.4, 0.45, 0.56, 0.52, 0.9, paint);
      g.rivets([-1.01, 0.62, 0.1], [-1.01, 0.62, 0.82], 4, 0.04);
      // Cab frame, glass out, roof dented on one.
      const [cx, cz, cw, cd] = [0.6, 0.42, 0.84, 1.24],
        top = 2.32;
      g.box(cx, 0.48, cz, cw, 0.7, cd, paint);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          g.beam(
            [cx + x * (cw / 2 - 0.04), 0.8, cz + z * (cd / 2 - 0.04)],
            [cx + x * (cw / 2 - 0.06), top, cz + z * (cd / 2 - 0.1)],
            0.07,
            paint,
          );
      g.tilt(
        'box',
        [cx, top + 0.03, cz],
        [cw + 0.04, 0.07, cd - 0.02],
        [0, 0, v === 1 ? -0.12 : 0],
        paint,
      );
      g.box(cx, 1.55, cz - cd / 2 + 0.06, cw - 0.12, 1.44, 0.03, paint);
      g.box(cx, 1.3, cz - 0.2, 0.42, 0.5, 0.1, 'rubber');
      g.box(cx, 1.02, cz, 0.42, 0.12, 0.42, 'rubber');
      g.box(cx, 0.9, cz, 0.22, 0.16, 0.22, 'iron');
      if (v === 0)
        g.box(
          cx + cw / 2 - 0.05,
          1.5,
          cz - 0.1,
          0.016,
          1.1,
          0.8,
          'glass',
          true,
        );
      for (const x of [-0.2, 0.2])
        g.beam(
          [cx + x, 0.84, cz + 0.42],
          [cx + x, 1.24, cz + 0.36],
          0.03,
          'iron',
          true,
        );
      // Boom foot.
      for (const s of [-1, 1])
        g.box(-0.16 + s * 0.2, 0.5, 0.86, 0.08, 0.86, 0.5, 'iron');
      // Boom up, stick folded down, bucket curled on the ground.
      const x = -0.16,
        foot: P3 = [x, 0.62, 0.9],
        knee: P3 = [x, 2.08, 2.25],
        elbow: P3 = [x, 1.76, 4.12],
        wrist: P3 = [x, -0.42, 4.42];
      g.beam(foot, knee, 0.34, paint);
      g.beam(knee, elbow, 0.31, paint);
      g.beam([x, 2.06, 4.06], wrist, 0.24, v === 0 ? 'rust' : paint);
      g.rod('x', x, elbow[1], elbow[2], 0.2, 0.42, 'rust');
      g.rod('x', x, knee[1], knee[2], 0.36, 0.33, paint);
      g.rod('x', x, foot[1], foot[2], 0.2, 0.5, 'rust', true);
      for (const s of [-1, 1]) {
        g.beam(
          [x + s * 0.24, 0.36, 1.08],
          [x + s * 0.24, 1.16, 1.9],
          0.13,
          'iron',
        );
        g.beam(
          [x + s * 0.24, 1.08, 1.82],
          [x + s * 0.24, 1.9, 2.6],
          0.07,
          'galvanized',
        );
      }
      g.beam([x, 2.3, 2.4], [x, 2.22, 3.5], 0.13, 'iron');
      g.beam([x, 2.23, 3.4], [x, 2.08, 4.0], 0.07, 'galvanized', true);
      g.beam(
        [x - 0.08, 0.9, 0.95],
        [x - 0.08, 2.24, 1.95],
        0.04,
        'rubber',
        true,
      );
      g.beam(
        [x - 0.08, 2.24, 1.95],
        [x - 0.08, 1.95, 4.1],
        0.04,
        'rubber',
        true,
      );
      // Bucket: back, floor, two cheeks and teeth, open side towards the tracks.
      g.group([x, -0.62, 4.3], [v === 2 ? 0.42 : 0.18, 0, 0], (b) => {
        b.tilt(
          'box',
          [0, 0.05, 0.22],
          [0.86, 0.6, 0.06],
          [-0.12, 0, 0],
          'iron',
        );
        b.tilt(
          'box',
          [0, -0.27, -0.05],
          [0.86, 0.06, 0.58],
          [0.06, 0, 0],
          'iron',
        );
        for (const s of [-1, 1])
          b.box(s * 0.42, -0.02, -0.02, 0.05, 0.52, 0.52, 'rust');
        b.box(0, 0.3, 0.14, 0.4, 0.2, 0.2, 'iron');
        for (let i = 0; i < 5; i++)
          b.tilt(
            'box',
            [-0.36 + i * 0.18, -0.27, -0.38],
            [0.07, 0.06, 0.16],
            [0.06, 0, 0],
            'galvanized',
            true,
          );
        b.heap(
          [0, -0.24, 0],
          0.3,
          0.2,
          0.08,
          6,
          0.2,
          ['rust', 'iron'],
          roll,
          true,
        );
      });
    },
  );
};
export const YARD: Record<string, Build> = {
  forklift,
  'excavator-wreck': excavator,
};
