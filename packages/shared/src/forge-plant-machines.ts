import type { Recipe } from './forge-data';
import { along, type P3 } from './forge-plant-kit';
import type { Plant } from './forge-plant-fittings';
/** Totally enclosed motor lying along x or z, its shaft end towards `drive`. */
function motor(
  m: Plant,
  axis: 'x' | 'z',
  p: P3,
  d: number,
  length: number,
  recipe: Recipe,
  drive: -1 | 1 = 1,
) {
  const at = (s: number) => along(p, `+${axis}`, s),
    lie = (l: number, h: number, w: number): P3 =>
      axis === 'x' ? [l, h, w] : [w, h, l];
  m.shell(axis, ...p, d, length, recipe);
  for (let a = 15; a < 360; a += 30)
    if (a < 140 || a > 220)
      for (const s of [-7, 7])
        m.cleat(axis, ...p, d, a + s, 0.03, length * 0.86, d * 0.07, recipe);
  for (const s of [-1, 1])
    m.rod(axis, ...at(s * length * 0.5), d * 1.08, 0.07, 'iron', true);
  m.dish(
    `${drive < 0 ? '+' : '-'}${axis}`,
    ...at(-drive * length * 0.5),
    d * 0.96,
    d * 0.2,
    'iron',
  );
  m.rod(axis, ...at(drive * length * 0.56), d * 0.45, 0.12, 'iron', true);
  m.box(
    p[0],
    p[1] + d * 0.52,
    p[2],
    ...lie(length * 0.36, d * 0.26, d * 0.42),
    'iron',
    true,
  );
  for (const s of [-1, 1]) {
    const [x, y, z] = at(s * length * 0.32);
    m.box(x, y - d * 0.45, z, ...lie(0.12, d * 0.3, d * 0.95), 'iron');
  }
}
/** Bedplate: rolled channel frame with foundation bolts. */
function bed(m: Plant, w: number, y: number, d: number, bolts: number[]) {
  m.box(0, y, 0, w, 0.06, d, 'iron');
  for (const s of [-1, 1]) {
    m.box(0, y - 0.07, s * (d / 2 - 0.04), w, 0.12, 0.05, 'iron');
    for (const x of bolts)
      m.box(
        x,
        y + 0.05,
        s * (d / 2 - 0.07),
        0.06,
        0.08,
        0.06,
        'galvanized',
        true,
      );
  }
}
export function pumpSet(m: Plant) {
  const v = m.variant,
    y = 0.78,
    body: Recipe = (['steel', 'iron', 'rust'] as const)[v]!;
  m.box(0, 0.1, 0, 2.6, 0.2, 1.2, 'concrete');
  bed(m, 2.3, 0.32, 0.86, [-1, 0, 1]);
  m.box(0, 0.26, 0, 2.2, 0.1, 0.76, 'iron', true);
  m.plate(-0.5, 0.33, 0.43, 0.24, 0.1);
  const rails = [-0.95, -0.4];
  for (const x of rails) m.box(x, 0.39, 0, 0.1, 0.1, 0.7, 'iron');
  if (v === 2) {
    // Motor lifted out: slide rails, studs and a cut cable remain.
    for (const x of rails)
      for (const z of [-0.26, 0.26])
        m.rod('y', x, 0.5, z, 0.035, 0.18, 'rust', true);
    m.beam([-1.05, 0.22, 0.52], [-0.75, 0.38, 0.1], 0.05, 'rubber', true, true);
    m.beam([-0.75, 0.38, 0.1], [-0.55, 0.62, 0.02], 0.05, 'rubber', true, true);
  } else motor(m, 'x', [-0.68, y, 0], 0.62, 0.84, v ? 'galvanized' : 'steel');
  // Coupling, under its guard where somebody has put it back.
  m.rod('x', 0, y, 0, 0.09, 0.8, 'galvanized');
  for (const x of v === 2 ? [0.08] : [-0.07, 0.06]) {
    m.rod('x', x, y, 0, 0.3, 0.09, 'iron', true);
    m.studs('x', x, y, 0, 0.22, 6, 0.03, 'galvanized', 0.14);
  }
  if (v === 0) {
    m.add('vaultX', -0.02, 0.74, 0, 0.36, 0.52, 0.42, 'galvanized');
    m.box(-0.02, 0.42, 0, 0.36, 0.2, 0.42, 'galvanized');
  } else if (v === 1)
    m.add('vaultX', 0.05, 0.5, 0.42, 0.36, 0.44, 0.3, 'rust', true, {
      x: 0.3,
      y: 0.3,
      z: 0,
    });
  // Bearing bracket and volute.
  m.rod('x', 0.33, y, 0, 0.26, 0.36, 'iron');
  m.box(0.33, 0.52, 0, 0.16, 0.36, 0.3, 'iron');
  m.rod('x', 0.52, y, 0, 0.62, 0.05, 'iron', true);
  m.studs('x', 0.53, y, 0, 0.54, 8, 0.035, 'galvanized', 0.1);
  m.shell('x', 0.72, y, 0, 0.84, 0.28, body);
  m.shell('x', 0.72, y, 0, 0.66, 0.4, body, true);
  m.box(0.72, 0.42, 0, 0.2, 0.18, 0.6, 'iron');
  // Suction in line, discharge off the side of the casing.
  m.rod('x', 1.04, y, 0, 0.34, 0.36, body);
  m.flange('x', 1.24, y, 0, 0.56, 10, 'iron', 0.07);
  m.rod('x', 1.275, y, 0, 0.28, 0.012, 'rubber', true);
  m.rod('y', 0.72, 1.18, -0.24, 0.27, 0.6, body);
  m.flange('y', 0.72, 1.46, -0.24, 0.46, 8, 'iron', 0.07);
  m.rod('y', 0.72, 1.497, -0.24, 0.22, 0.012, 'rubber', true);
  m.gauge(0.72, 1.33, -0.1, 0.18);
  m.gauge(1.02, 1.04, -0.02, 0.14);
  m.rod('y', 1.02, 0.98, 0, 0.035, 0.12, 'galvanized', true);
  m.run(
    [
      [0.72, 0.5, 0.3],
      [0.72, 0.24, 0.3],
      [0.72, 0.24, 0.52],
    ],
    0.05,
    'galvanized',
    true,
  );
  if (v === 1)
    m.run(
      [
        [0.5, 1.13, 0],
        [0.5, 1.28, 0],
        [0.33, 1.28, 0],
        [0.33, 0.88, 0],
      ],
      0.03,
      'galvanized',
      true,
    );
  if (v === 2) m.cleat('x', 0.72, y, 0, 0.84, 75, 0.2, 0.2, 0.012, 'rubber');
  m.add('ring', 0.72, y + 0.43, 0.1, 0.12, 0.03, 0.12, 'iron', true, {
    x: Math.PI / 2,
    y: 0,
    z: 0,
  });
}
/** Belt-driven two-cylinder compressor; shaft across, flywheel to the front. */
export function compressor(m: Plant) {
  const v = m.variant,
    fly: P3 = [0.62, 1, 0.52],
    pulley: P3 = [-1.05, 0.78, 0.52];
  m.box(0, 0.125, 0, 3, 0.25, 1.8, 'concrete');
  bed(m, 2.8, 0.34, 1.5, [-1.25, 0, 1.25]);
  // Crankcase with doors, bearing housings and oil sight.
  m.add('bevel', 0.62, 0.82, -0.22, 1.05, 0.9, 0.9, v === 2 ? 'rust' : 'steel');
  m.box(0.62, 0.42, -0.22, 1.25, 0.1, 1.05, 'iron');
  m.box(0.62, 1.27, -0.22, 1.12, 0.06, 0.96, 'iron', true);
  m.plate(0.98, 1.12, 0.22, 0.2, 0.1);
  for (const x of [0.36, 0.88]) {
    m.box(x, 0.84, -0.69, 0.42, 0.5, 0.05, 'iron', true);
    m.rod('y', x, 1.48, -0.22, 0.42, 0.44, v === 2 ? 'rust' : 'steel');
    const headless = v === 2 && x > 0.5;
    for (let i = 0; i < 4; i++)
      m.rod('y', x, 1.36 + i * 0.1, -0.22, 0.51, 0.03, 'iron', true);
    m.rod('y', x, 1.75, -0.22, 0.5, 0.1, 'iron');
    m.studs(
      'y',
      x,
      1.8,
      -0.22,
      0.42,
      8,
      0.035,
      'galvanized',
      headless ? 0.14 : 0.04,
    );
    if (headless) m.rod('y', x, 1.805, -0.22, 0.32, 0.012, 'rubber', true);
    else {
      m.box(x, 1.9, -0.22, 0.34, 0.2, 0.4, 'steel');
      for (let i = 0; i < 4; i++)
        m.box(x, 1.84 + i * 0.045, -0.22, 0.4, 0.015, 0.46, 'iron', true);
    }
  }
  // Air intake filter and the intercooler looped behind.
  m.rod('y', 0.36, 2.06, -0.22, 0.13, 0.2, 'galvanized');
  m.rod('y', 0.36, 2.13, -0.22, 0.3, 0.14, 'iron');
  if (v !== 2) {
    m.run(
      [
        [0.36, 1.92, -0.4],
        [0.36, 1.92, -0.74],
        [0.88, 1.92, -0.74],
        [0.88, 1.92, -0.4],
      ],
      0.11,
      'galvanized',
      true,
    );
    m.run(
      [
        [0.88, 1.92, -0.05],
        [1.32, 1.92, -0.05],
        [1.32, 0.3, -0.05],
      ],
      0.1,
      'galvanized',
    );
    m.valve([1.32, 0.95, -0.05], 'y', 0.1, { up: '-z', bolts: false });
  } else m.nozzle([1.12, 0.85, -0.3], '+x', 0.24, 0.13, 'steel', true, 6, true);
  // Flywheel on the shaft, belts to the motor pulley.
  m.rod('z', fly[0], fly[1], 0.44, 0.12, 0.44, 'galvanized');
  m.tube('z', ...fly, 1.3, 0.2, 'iron', false, m.lod ? 'tube' : 'ring');
  m.rod('z', ...fly, 0.26, 0.24, 'iron', true);
  for (let i = 0; i < 3; i++)
    m.add('box', ...fly, 0.1, 1.2, 0.07, 'iron', true, {
      x: 0,
      y: 0,
      z: 0.3 + (i * Math.PI) / 3,
    });
  motor(m, 'z', [pulley[0], pulley[1], -0.12], 0.54, 0.74, 'galvanized');
  m.rod('z', pulley[0], pulley[1], 0.3, 0.08, 0.5, 'galvanized', true);
  m.box(-1.05, 0.46, -0.12, 0.62, 0.18, 0.8, 'iron');
  m.rod('z', ...pulley, 0.34, 0.18, 'iron', true);
  if (v !== 2)
    for (const z of [0.47, 0.57])
      for (const s of [-1, 1])
        m.beam(
          [pulley[0] - s * 0.02, pulley[1] + s * 0.18, z],
          [fly[0] - s * 0.09, fly[1] + s * 0.655, z],
          0.04,
          'rubber',
          true,
        );
  // Belt guard: sheet on v1, open mesh frame on v0, thrown off on v2.
  const outline: P3[] = [
    [-1.32, 0.38, 0.74],
    [-1.32, 1.02, 0.74],
    [0.3, 1.74, 0.74],
    [0.95, 1.74, 0.74],
    [1.35, 1.36, 0.74],
    [1.35, 0.38, 0.74],
  ];
  if (v < 2) {
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]!;
      m.beam(p, q, 0.05, 'galvanized', i % 5 !== 0);
      m.beam([p[0], p[1], 0.32], p, 0.04, 'galvanized', true);
    });
    if (v === 0)
      for (let i = 0; i < 12; i++) {
        const x = -1.2 + i * 0.215,
          top =
            x < 0.3
              ? 1.02 + ((x + 1.32) / 1.62) * 0.72
              : x < 0.95
                ? 1.74
                : 1.74 - (x - 0.95) * 0.95;
        m.box(
          x,
          (0.38 + top) / 2,
          0.735,
          0.018,
          top - 0.38,
          0.018,
          'galvanized',
          true,
        );
        if (i < 6)
          m.box(
            0.0,
            0.52 + i * 0.1,
            0.75,
            2.6,
            0.016,
            0.016,
            'galvanized',
            true,
          );
      }
    else {
      // Lapped plates filling the outline, each a step behind the last.
      m.box(-0.74, 0.71, 0.72, 1.16, 0.66, 0.025, 'steel', true);
      m.box(0.575, 0.87, 0.715, 1.55, 0.98, 0.025, 'steel', true);
      m.add('box', -0.41, 1.15, 0.71, 1.77, 0.5, 0.025, 'steel', true, {
        x: 0,
        y: 0,
        z: 0.418,
      });
      m.box(0.625, 1.54, 0.705, 0.65, 0.4, 0.025, 'steel', true);
      m.add('box', 1.047, 1.441, 0.71, 0.55, 0.3, 0.025, 'steel', true, {
        x: 0,
        y: 0,
        z: -0.76,
      });
    }
  } else {
    // A slack belt lying on the plinth in front of the bed.
    const loop: P3[] = [
      [-0.1, 0.27, 0.82],
      [0.15, 0.27, 0.87],
      [0.9, 0.27, 0.875],
      [1.2, 0.27, 0.83],
      [0.95, 0.27, 0.785],
      [0.25, 0.27, 0.775],
    ];
    loop.forEach((p, i) => m.beam(p, loop[(i + 1) % 6]!, 0.04, 'rubber', true));
  }
  m.gauge(0.62, 1.42, 0.02, 0.18);
  m.rod('y', 0.62, 1.34, 0, 0.035, 0.16, 'galvanized', true);
}
/** Oil-filled transformer in its bund: radiators, conservator, bushings. */
export function transformerBank(m: Plant) {
  const v = m.variant,
    top = 2.25,
    body: Recipe = v === 1 ? 'galvanized' : 'steel';
  m.box(0, 0.09, 0, 4, 0.18, 2.6, 'concrete');
  for (const s of [-1, 1]) {
    m.box(0, 0.24, s * 1.24, 4, 0.2, 0.12, 'concrete');
    m.box(s * 1.94, 0.24, 0, 0.12, 0.2, 2.36, 'concrete');
    // Skid rails and jacking lugs.
    m.box(0, 0.27, s * 0.38, 2.7, 0.2, 0.12, 'iron');
    for (const x of [-0.92, 0.92])
      m.box(x, 0.62, s * 0.62, 0.2, 0.1, 0.18, 'iron', true);
  }
  m.box(-0.1, 1.3, 0, 2.3, 1.86, 1.12, body);
  m.box(-0.1, top, 0, 2.5, 0.09, 1.32, 'iron');
  for (let i = 0; i < 10; i++)
    for (const s of [-1, 1])
      m.box(
        -1.2 + i * 0.245,
        top + 0.02,
        s * 0.61,
        0.045,
        0.12,
        0.045,
        'galvanized',
        true,
      );
  for (const x of [-1.27, 1.07])
    for (const z of [-0.3, 0.3]) m.box(x, 1.3, z, 0.05, 1.7, 0.09, body, true);
  // Radiator banks on headers, both sides; one bank gone from the wreck. The
  // second type has fewer, thicker panels and a fan blowing on each bank.
  const fins = v === 1 ? 5 : 9,
    pitch = 0.92 / (fins - 1);
  for (const s of [-1, 1])
    for (const x of [-0.68, 0.48]) {
      const gone = v === 2 && s > 0 && x > 0;
      for (const y of [0.72, 1.88]) {
        m.box(x, y, s * 0.63, 0.12, 0.12, 0.22, 'iron');
        if (gone) m.flange('z', x, y, 0.75, 0.24, 6, 'rust', 0.05, true);
        else m.box(x, y, s * 0.775, 1.02, 0.12, 0.12, 'iron', true);
      }
      if (gone) continue;
      if (v === 1) {
        m.rod('z', x, 1.02, s * 1.19, 0.7, 0.1, 'iron');
        m.rod('z', x, 1.02, s * 1.25, 0.2, 0.05, 'galvanized', true);
      }
      if (m.lod) m.box(x, 1.3, s * 0.93, 1, 1.26, 0.4, body);
      else
        for (let i = 0; i < fins; i++)
          m.add(
            'box',
            x - 0.46 + i * pitch,
            1.3 + (v === 1 && i === 3 ? -0.05 : 0),
            s * 0.93,
            v === 1 ? 0.09 : 0.035,
            1.3,
            0.42,
            body,
            false,
            v === 1 && s > 0 && i > 2 ? { x: 0, y: 0.16, z: 0.03 } : undefined,
          );
    }
  if (v === 2)
    m.add('box', 0.72, 0.36, 0.92, 1.26, 0.05, 0.42, 'rust', true, {
      x: 0.75,
      y: 0.1,
      z: 0,
    });
  // High-voltage bushings: porcelain sheds over turrets.
  for (const [i, x] of [-0.95, -0.35, 0.25].entries()) {
    const broken = v === 2 && i === 2,
      h = broken ? 0.34 : 0.86;
    m.rod('y', x, top + 0.12, 0.28, 0.32, 0.2, 'iron');
    m.rod(
      'y',
      x,
      top + 0.2 + h / 2,
      0.28,
      0.12,
      h,
      broken ? 'iron' : 'concrete',
    );
    for (let k = 0; k < (broken ? 2 : 5); k++)
      m.dish(
        '+y',
        x,
        top + 0.24 + k * 0.17,
        0.28,
        0.32 - k * 0.022,
        0.12,
        'concrete',
        true,
        'cone',
      );
    if (!broken) {
      m.rod('y', x, top + 1.08, 0.28, 0.06, 0.14, 'galvanized');
      if (i) m.box(x - 0.3, top + 1.12, 0.28, 0.6, 0.03, 0.05, 'iron', true);
    }
    // Low-voltage row behind.
    m.box(x + 0.1, top + 0.22, -0.34, 0.07, 0.38, 0.07, 'galvanized', true);
    m.dish(
      '+y',
      x + 0.1,
      top + 0.16,
      -0.34,
      0.24,
      0.1,
      'concrete',
      true,
      'cone',
    );
    m.dish(
      '+y',
      x + 0.1,
      top + 0.27,
      -0.34,
      0.2,
      0.09,
      'concrete',
      true,
      'cone',
    );
  }
  // Conservator over the end, breather and relay pipe.
  const cx = 1.2,
    cy = 3.02;
  for (const z of [-0.4, 0.4]) {
    m.box(cx, 2.5, z, 0.1, 0.55, 0.1, 'iron');
    m.beam([0.85, 2.3, z], [cx, 2.74, z], 0.07, 'iron', true);
  }
  m.shell('z', cx, cy, 0, 0.62, 1.5, v === 2 ? 'rust' : body);
  for (const s of [-1, 1])
    m.dish(s < 0 ? '-z' : '+z', cx, cy, s * 0.74, 0.6, 0.1, 'iron');
  m.gauge(cx, cy + 0.02, 0.84, 0.24);
  m.rod('y', cx, 3.34, 0.25, 0.12, 0.1, 'iron');
  m.run(
    [
      [cx - 0.2, cy - 0.2, -0.1],
      [cx - 0.55, cy - 0.45, -0.1],
      [cx - 0.55, 2.25, -0.1],
    ],
    0.08,
    'iron',
    true,
  );
  m.run(
    [
      [cx + 0.2, cy - 0.15, 0.55],
      [cx + 0.42, cy - 0.35, 0.55],
      [cx + 0.42, 1.25, 0.55],
    ],
    0.05,
    'galvanized',
    true,
  );
  m.rod('y', cx + 0.42, 1.12, 0.55, 0.16, 0.3, 'glass', true);
  m.box(1.32, 1.12, 0.44, 0.56, 0.05, 0.1, 'iron', true);
  // Marshalling box on the free end.
  m.box(-1.52, 1.2, 0.1, 0.3, 0.9, 0.62, v === 1 ? 'steel' : 'galvanized');
  m.box(-1.32, 1.2, 0.1, 0.2, 0.2, 0.3, 'iron');
  m.box(-1.68, 1.2, 0.1, 0.03, 0.76, 0.5, v === 2 ? 'rubber' : 'steel', true);
  if (v === 2)
    m.add('box', -1.75, 1.14, 0.52, 0.03, 0.76, 0.46, 'galvanized', true, {
      x: 0,
      y: -0.5,
      z: 0,
    });
  for (const z of [-0.05, 0.1, 0.25])
    m.rod('y', -1.55, 0.47, z, 0.05, 0.58, 'rubber', true);
  m.plate(-1.08, 2.02, 0.56, 0.24, 0.16);
  m.valve([-0.1, 0.46, 0.62], 'z', 0.08, { bolts: false });
}
/** Diesel sets: housed, open on the skid, and a housing stripped of a door. */
export function generator(m: Plant) {
  const v = m.variant,
    open = v === 1;
  if (!open) {
    m.add('bevel', 0, 0.88, 0, 2.08, 0.96, 1.08, v ? 'rust' : 'steel');
    m.box(0, 1.39, 0, 2.18, 0.07, 1.18, 'iron');
    m.box(0, 0.4, 0, 2.12, 0.05, 1.12, 'iron', true);
    // Doors, louvre panels, hinges and catches on both faces.
    for (const s of [-1, 1]) {
      for (const [i, x] of [-0.7, 0.7].entries()) {
        const gone = v === 2 && s > 0 && i === 0;
        m.box(
          x,
          0.88,
          s * 0.545,
          0.6,
          0.76,
          0.03,
          gone ? 'rubber' : 'iron',
          true,
        );
        if (gone) continue;
        m.box(x, 0.88, s * 0.557, 0.55, 0.7, 0.03, v ? 'rust' : 'steel', true);
        for (let k = 0; k < 6; k++)
          m.add(
            'box',
            x,
            0.66 + k * 0.09,
            s * 0.578,
            0.42,
            0.06,
            0.012,
            'iron',
            true,
            { x: -s * 0.5, y: 0, z: 0 },
          );
        m.box(
          x + (i ? -0.24 : 0.24),
          0.84,
          s * 0.585,
          0.03,
          0.12,
          0.03,
          'galvanized',
          true,
        );
      }
    }
    if (v === 2) {
      for (let k = 0; k < 3; k++)
        m.rod('y', -0.86 + k * 0.16, 0.92, 0.545, 0.11, 0.4, 'iron', true);
      m.run(
        [
          [-0.92, 1.14, 0.56],
          [-0.5, 1.14, 0.56],
          [-0.5, 0.62, 0.56],
        ],
        0.045,
        'galvanized',
        true,
      );
      m.add('box', 0.1, 0.42, 0.56, 0.58, 0.78, 0.03, 'steel', true, {
        x: -0.1,
        y: 0,
        z: 0.22,
      });
    }
    // Radiator grille at the end.
    m.box(1.045, 0.88, 0, 0.03, 0.74, 0.84, 'rubber', true);
    for (let k = 0; k < 7; k++)
      m.box(1.06, 0.58 + k * 0.1, 0, 0.03, 0.03, 0.88, 'galvanized', true);
    m.box(-1.045, 0.95, 0.1, 0.05, 0.5, 0.5, 'iron', true);
    m.gauge(-1.06, 1.06, 0, 0.12, '-x');
    m.gauge(-1.06, 1.06, 0.2, 0.12, '-x');
    for (const x of [-0.7, 0.7])
      m.box(x, 1.45, 0, 0.09, 0.09, 0.3, 'iron', true);
  } else {
    // Fuel tank skid first: forge-data stencils the serial on it.
    m.box(0, 0.48, 0, 1.9, 0.22, 0.84, 'steel');
    m.box(0.42, 0.8, 0, 0.92, 0.52, 0.44, 'steel');
    m.box(0.42, 1.12, 0, 0.86, 0.14, 0.32, 'iron');
    for (let i = 0; i < 4; i++) {
      m.box(0.1 + i * 0.21, 1.21, 0, 0.16, 0.08, 0.3, 'steel', true);
      m.rod('z', 0.1 + i * 0.21, 1.02, 0.26, 0.07, 0.14, 'rust', true);
    }
    m.rod('x', 0.42, 1.02, 0.34, 0.12, 0.82, 'rust', true);
    m.shell('x', -0.52, 0.76, 0, 0.62, 0.72, 'galvanized');
    m.rod('x', -0.12, 0.76, 0, 0.7, 0.08, 'iron', true);
    for (let a = 45; a < 320; a += 30)
      m.cleat('x', -0.52, 0.76, 0, 0.62, a - 180, 0.04, 0.6, 0.03, 'iron');
    m.box(0.98, 0.92, 0, 0.16, 1, 0.92, 'iron');
    m.box(1.07, 0.92, 0, 0.03, 0.82, 0.76, 'rubber', true);
    for (let k = 0; k < 8; k++)
      m.box(1.085, 0.58 + k * 0.1, 0, 0.02, 0.025, 0.8, 'galvanized', true);
    m.rod('x', 0.9, 0.86, 0, 0.6, 0.03, 'galvanized', true);
    m.box(-0.5, 1.2, 0, 0.5, 0.34, 0.34, 'steel');
    m.gauge(-0.62, 1.24, 0.16, 0.13);
    m.gauge(-0.42, 1.24, 0.16, 0.13);
    m.box(-0.98, 0.62, 0, 0.12, 0.34, 0.5, 'iron');
    m.run(
      [
        [0.92, 1.3, 0.1],
        [0.6, 1.3, 0.1],
        [0.6, 1.15, 0.1],
      ],
      0.07,
      'rubber',
      true,
    );
  }
  // Skid runners with lifting eyes, fuel cap, silencer.
  for (const s of [-1, 1]) {
    m.box(0, 0.19, s * 0.52, 2.2, 0.38, 0.12, 'iron');
    for (const x of [-0.6, 0.6])
      m.box(x, 0.17, s * 0.585, 0.3, 0.13, 0.02, 'rubber', true);
    m.box(s * 0.92, 0.19, 0, 0.12, 0.28, 0.96, 'iron');
  }
  m.box(0, 0.24, 0, 1.76, 0.24, 0.86, 'steel');
  if (open) {
    m.run(
      [
        [0.82, 1.02, 0.34],
        [0.95, 1.02, 0.34],
        [0.95, 1.5, 0.34],
      ],
      0.08,
      'rust',
      true,
    );
    m.shell('x', 0.45, 1.5, 0.3, 0.2, 1, 'rust');
    for (const x of [0.15, 0.75])
      m.beam([x, 1.18, 0.12], [x, 1.42, 0.28], 0.04, 'iron', true);
  } else {
    m.rod('y', 0.62, 1.47, -0.2, 0.16, 0.22, 'rust');
    if (v === 0) m.box(0.62, 1.585, -0.17, 0.2, 0.025, 0.2, 'iron', true);
  }
  m.rod(
    'y',
    -0.78,
    open ? 0.62 : 1.45,
    open ? 0.36 : -0.3,
    0.11,
    0.1,
    'galvanized',
    true,
  );
}
