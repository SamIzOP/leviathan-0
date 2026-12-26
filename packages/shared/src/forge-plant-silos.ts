import type { Recipe } from './forge-data';
import { circle, frame, polar, skin } from './forge-plant-kit';
import type { Plant } from './forge-plant-fittings';
const RAD = Math.PI / 180;
/** 14 m bins: ground-standing, column-mounted with a hopper, and a wreck. */
export function silo(m: Plant) {
  const v = m.variant,
    d = 4.7,
    r = d / 2,
    raised = v === 1,
    low = raised ? 4.4 : 0.35,
    high = 11.7,
    body: Recipe = (['galvanized', 'steel', 'rust'] as const)[v]!;
  // Between two stiffeners, clear of the girts and the door.
  m.shellPlate('y', [-0.36, raised ? 5.2 : 2.08, -0.097], d, -15);
  m.shell('y', 0, 0.18, 0, 5.4, 0.36, 'concrete');
  m.shell('y', 0, (low + high) / 2, 0, d, high - low, body);
  if (raised) {
    m.dish('-y', 0, low + 0.02, 0, d - 0.06, 3.2, body, false, 'cone');
    m.shell('y', 0, low + 0.05, 0, d + 0.24, 0.3, 'iron');
    m.rod('y', 0, 1.65, 0, 0.62, 0.8, 'iron');
    m.box(0, 1.28, 0, 0.9, 0.12, 0.7, 'iron', true);
    m.box(0.6, 1.28, 0, 0.5, 0.07, 0.45, 'rust', true);
    for (let i = 0; i < 6; i++) {
      const [x, z] = polar(r - 0.08, 30 + i * 60);
      m.box(x, low / 2 + 0.2, z, 0.26, low - 0.4, 0.26, 'iron');
      m.box(x, 0.42, z, 0.5, 0.12, 0.5, 'iron', true);
      const [x2, z2] = polar(r - 0.08, 90 + i * 60);
      if (i % 3 !== 2)
        m.beam([x, 0.6, z], [x2, 4.1, z2], 0.09, 'rust', i % 2 === 1);
    }
  } else {
    // Discharge door with its chute, at the foot.
    m.box(0, 1.15, r, 1.5, 1.6, 0.5, 'iron');
    m.box(
      0,
      1.05,
      r + 0.26,
      1.06,
      1.24,
      0.05,
      v === 2 ? 'rubber' : 'steel',
      true,
    );
    for (const x of [-0.45, 0.45])
      m.box(x, 1.5, r + 0.3, 0.09, 0.09, 0.06, 'rust', true);
    m.beam([0, 0.42, r + 0.28], [0, 1.7, r + 0.28], 0.05, 'galvanized', true);
    if (v === 2)
      m.add('box', 0.98, 0.9, r + 0.13, 0.9, 1.15, 0.05, 'rust', true, {
        x: -0.12,
        y: 0.3,
        z: 0.06,
      });
  }
  // Rolled wind girts, closer together where the load is.
  const girts = raised
    ? [5.6, 6.6, 7.8, 9.2, 10.6]
    : [1.2, 2.3, 3.5, 4.9, 6.5, 8.2, 10];
  girts.forEach((y, i) =>
    m.shell('y', 0, y, 0, d + 0.12, 0.12, 'iron', i % 2 === 0),
  );
  for (let i = 0; i < 12; i++) {
    const a = 15 + i * 30;
    m.cleat(
      'y',
      0,
      (low + high) / 2,
      0,
      d,
      a,
      0.1,
      high - low - 0.1,
      0.09,
      body,
    );
  }
  m.studs('y', 0, low + 0.55, 0, d, 24, 0.06, 'iron', 0.06, true);
  m.shell('y', 0, high, 0, d + 0.3, 0.14, 'iron');
  m.dish('+y', 0, high + 0.04, 0, d + 0.1, 1.35, body, false, 'cone');
  // Head: fill box, filter and vent, reaching the full height.
  m.box(0, 13, 0, 0.95, 0.8, 0.95, 'steel');
  m.box(0, 13.43, 0, 1.1, 0.08, 1.1, 'iron', true);
  m.rod('y', 0.2, 13.67, 0.15, 0.26, 0.56, 'galvanized');
  m.rod('y', 0.2, 13.93, 0.15, 0.48, 0.12, 'iron');
  // Posts on the plate corners, so bay 1 opens squarely at the ladder.
  m.railing(
    circle(r - 0.06, high + 0.06, 12),
    1,
    true,
    v === 2 ? [1, 5, 6, 9] : [1],
  );
  const at = 45,
    [lx, lz] = polar(skin(r, at) + 0.24, at);
  m.climb(lx, lz, 0.36, high + 1, at, true, 0.24, true);
  // Pneumatic fill line, broken off short on the wreck.
  const [px, pz] = polar(r + 0.24, -45),
    end = v === 2 ? 5.2 : 12.9;
  m.run(
    v === 2
      ? [
          [px, 0.36, pz],
          [px, end, pz],
        ]
      : [
          [px, 0.36, pz],
          [px, end, pz],
          [px * 0.2, 13.1, pz * 0.2],
        ],
    0.18,
    'galvanized',
  );
  m.rod('z', px, 0.95, pz + 0.12, 0.17, 0.3, 'iron', true);
  m.flange('z', px, 0.95, pz + 0.27, 0.3, 6, 'iron', 0.05, true);
  for (const y of [2.6, 5, 7.6, 10.2])
    if (y < end) m.cleat('y', 0, y, 0, d, -45, 0.3, 0.09, 0.28, 'iron');
  for (const y of [3, 6, 9])
    if (y < end) m.flange('y', px, y, pz, 0.32, 6, 'iron', 0.07, true);
  if (v === 2) {
    m.beam(
      [px, 5.15, pz],
      [px - 0.45, 4.2, pz + 0.18],
      0.18,
      'galvanized',
      true,
      true,
    );
    // Two sprung sheets over a black void.
    m.cleat('y', 0, 7.35, 0, d, -15, 1.05, 1.4, 0.05, 'rubber');
    m.cleat('y', 0, 5.7, 0, d, 15, 1.05, 1.3, 0.05, 'rubber');
    m.add('box', -0.8, 6.9, r - 0.03, 1.05, 1.3, 0.03, 'galvanized', true, {
      x: 0.12,
      y: -0.2,
      z: 0.2,
    });
    m.add('box', 0.75, 5.3, r - 0.01, 1.05, 1.2, 0.03, 'rust', true, {
      x: 0.16,
      y: 0.3,
      z: -0.12,
    });
    m.add('box', 1.1, 12.35, 1, 1.5, 0.03, 1.2, 'rubber', true, {
      x: 0.52,
      y: 0,
      z: -0.52,
    });
  }
}
/** Gas bottles: capped, guarded valve, and one left with a dead regulator. */
export function gasCylinder(m: Plant) {
  const v = m.variant,
    body: Recipe = (['steel', 'rust', 'iron'] as const)[v]!,
    high = [1.18, 1.14, 1.2][v]!;
  m.shell('y', 0, high / 2, 0, 0.3, high, body);
  m.rod('y', 0, 0.04, 0, 0.32, 0.08, 'iron');
  if (m.lod) {
    m.dish('+y', 0, high, 0, 0.3, 0.2, body, false, 'cone');
    m.rod('y', 0, 1.4, 0, 0.12, 0.2, 'iron');
    return;
  }
  m.dish('+y', 0, high - 0.005, 0, 0.3, 0.15, body);
  m.shell('y', 0, high - 0.12, 0, 0.306, 0.1, 'pale', true);
  m.rod('y', 0, high + 0.15, 0, 0.1, 0.06, 'iron', true);
  m.cleat('y', 0, 0.78, 0, 0.3, 15, 0.075, 0.12, 0.004, 'pale');
  if (v === 0) {
    m.rod('y', 0, 1.41, 0, 0.13, 0.17, body);
    m.rod('y', 0, 1.49, 0, 0.07, 0.02, 'iron', true);
    for (const z of [-0.06, 0.06])
      m.box(0, 1.43, z, 0.03, 0.07, 0.02, 'rubber', true);
    return;
  }
  m.rod('y', 0, high + 0.2, 0, 0.055, 0.16, 'galvanized');
  m.rod('z', 0, high + 0.2, 0.05, 0.035, 0.09, 'galvanized', true);
  m.handwheel('y', 0, high + 0.285, 0, 0.09, 'iron');
  if (v === 1) {
    // Tulip guard, one post bent out.
    m.tube('y', 0, 1.47, 0, 0.23, 0.05, 'iron', false, 'ring');
    for (const a of [20, 140, 260]) {
      const bent = a === 260,
        [x, z] = polar(0.079, a),
        [ex, ez] = polar(bent ? 0.147 : 0.105, a);
      m.beam(
        [x, high + 0.08, z],
        [ex, bent ? 1.45 : 1.46, ez],
        0.022,
        'iron',
        true,
      );
    }
  } else {
    m.rod('y', 0, 1.475, 0, 0.05, 0.05, 'iron');
    m.gauge(-0.045, high + 0.2, 0.09, 0.075);
    m.gauge(0.045, high + 0.2, 0.09, 0.075);
    m.beam(
      [0, high + 0.19, 0.1],
      [0.06, high - 0.1, 0.145],
      0.022,
      'rubber',
      true,
    );
    m.beam(
      [0.06, high - 0.1, 0.145],
      [0.03, 0.55, 0.15],
      0.022,
      'rubber',
      true,
    );
  }
}
/** Cyclone separators in a braced stand over a dust bin. */
export function dustCyclone(m: Plant) {
  const v = m.variant,
    body: Recipe = (['galvanized', 'steel', 'rust'] as const)[v]!,
    deck = 3.7;
  for (const x of [-1.08, 1.08])
    for (const z of [-1.08, 1.08]) {
      m.box(x, 0.06, z, 0.26, 0.12, 0.26, 'concrete');
      m.box(x, deck / 2 + 0.08, z, 0.13, deck, 0.13, 'iron');
    }
  for (const s of [-1, 1]) {
    for (const y of [2, deck]) {
      m.box(0, y, s * 1.08, 2.05, 0.14, 0.1, 'iron', y < 3);
      m.box(s * 1.08, y, 0, 0.1, 0.14, 2.05, 'iron', y < 3);
    }
    m.beam([-1.05, 0.2, s * 1.08], [1.05, 1.95, s * 1.08], 0.06, 'rust', s > 0);
    m.beam([s * 1.08, 2.05, -1.05], [s * 1.08, 3.65, 1.05], 0.06, 'rust', true);
    m.beam([s * 1.08, 1.95, 1.05], [s * 1.08, 0.2, -1.05], 0.06, 'rust', true);
  }
  for (const s of [-1, 1]) {
    m.box(0, deck, s * 0.98, 0.3, 0.12, 0.2, 'iron');
    m.box(s * 0.98, deck, 0, 0.2, 0.12, 0.3, 'iron');
  }
  const unit = (x: number, d: number, tip: number) => {
    m.shell('y', x, deck + 0.7, 0, d, 1.36, body);
    m.dish('-y', x, deck + 0.03, 0, d - 0.03, deck - tip, body, false, 'cone');
    m.shell('y', x, deck + 0.05, 0, d + 0.12, 0.09, 'iron');
    m.shell('y', x, deck + 1.38, 0, d + 0.12, 0.08, 'iron', true);
    m.studs(
      'y',
      x,
      deck + 0.05,
      0,
      d + 0.06,
      16,
      0.035,
      'galvanized',
      0.14,
      true,
    );
    m.rod('y', x, tip + 0.35, 0, d * 0.24, 0.5, 'iron');
    m.flange('y', x, tip + 0.62, 0, d * 0.36, 8, 'iron', 0.06, true);
  };
  if (v === 1) {
    // Twin small-bore units under one clean-air box.
    unit(-0.53, 1, 1.2);
    unit(0.53, 1, 1.2);
    m.box(0, 5.36, 0, 2.05, 0.56, 1, 'steel');
    m.box(0, 5.36, 0, 2.12, 0.07, 1.07, 'iron', true);
    for (const x of [-0.53, 0.53])
      m.rod('y', x, 5.1, 0, 0.6, 0.3, 'iron', true);
    m.rod('y', 0, 5.78, 0, 0.5, 0.4, 'galvanized');
    m.rod('y', 0, 5.95, 0, 0.78, 0.1, 'iron');
    m.box(0, deck + 0.95, 0.72, 1.5, 0.5, 0.92, 'galvanized');
    m.box(0, deck + 0.95, 1.14, 1.66, 0.64, 0.07, 'iron');
    m.box(0, deck + 0.95, 1.18, 1.4, 0.4, 0.02, 'rubber', true);
    m.box(0, 1.24, 0, 1.7, 0.3, 0.5, 'steel');
    m.rod('y', 0, 0.98, 0, 0.3, 0.3, 'iron');
  } else {
    unit(0, 1.84, 1.05);
    m.rod('y', 0, 5.4, 0, 0.84, 0.75, body);
    m.flange('y', 0, 5.44, 0, 1.02, 12, 'iron', 0.07, true);
    if (v === 0) {
      for (const a of [0, 90, 180, 270]) {
        const [x, z] = polar(0.38, a);
        m.box(x, 5.8, z, 0.04, 0.16, 0.04, 'iron', true);
      }
      m.dish('+y', 0, 5.8, 0, 1.2, 0.2, 'steel', false, 'cone');
    } else {
      m.tube('y', 0, 5.86, 0, 0.84, 0.2, body, false, 'ring');
      m.rod('y', 0, 5.79, 0, 0.72, 0.03, 'rubber', true);
    }
    // Tangential inlet: square trunk with a bolted angle frame.
    const torn = v === 2;
    m.box(0.6, deck + 0.95, 0.55, 0.6, 0.72, torn ? 0.9 : 1.1, body);
    if (!torn) m.box(0.6, deck + 0.95, 1.12, 0.78, 0.9, 0.08, 'iron');
    m.box(
      0.6,
      deck + 0.95,
      torn ? 1.01 : 1.17,
      0.5,
      0.62,
      0.02,
      'rubber',
      true,
    );
    if (torn)
      m.add('box', 0.6, deck + 0.5, 1.1, 0.6, 0.03, 0.42, 'rust', true, {
        x: 0.9,
        y: 0,
        z: 0,
      });
    m.rod('x', 0, 1.02, 0, 0.42, 0.56, 'iron');
    m.flange('x', 0.3, 1.02, 0, 0.5, 8, 'iron', 0.05, true);
    m.shell('x', -0.45, 1.02, 0, 0.26, 0.4, 'steel', true);
  }
  // Dust bin, or the heap where it stood.
  if (v === 2) {
    m.dish('+y', 0, 0, 0, 1.9, 0.5, 'rubber', false, 'cone');
    m.rod('y', 0, 0.62, 0, 0.3, 0.45, 'iron', true);
    // Worn through at the cone.
    const slope = Math.atan(0.905 / 2.68),
      side = Math.cos(30 * RAD),
      out = Math.sin(30 * RAD),
      lie = frame(
        [side, 0, -out],
        [out * Math.sin(slope), Math.cos(slope), side * Math.sin(slope)],
      );
    for (const [y, w, h] of [
      [2.6, 0.24, 0.62],
      [2.78, 0.33, 0.26],
    ] as const) {
      const r = skin(((y - 1.05) / 2.68) * 0.905, 30) - 0.01;
      m.add('box', r * out, y, r * side, w, h, 0.05, 'rubber', true, lie);
    }
  } else {
    m.shell('y', 0, 0.42, 0, 0.92, 0.84, 'rust');
    m.shell('y', 0, 0.83, 0, 0.98, 0.06, 'iron', true);
    m.shell('y', 0, 0.45, 0, 0.96, 0.06, 'iron', true);
    m.rod('y', 0, 0.88, 0, 0.26, 0.12, 'rubber', true);
  }
  m.seam(
    'y',
    v === 1 ? 0.53 : 0,
    deck + 0.72,
    0,
    v === 1 ? 1 : 1.84,
    45,
    1.2,
    9,
    body,
    0.1,
  );
  m.climb(1.12, -0.35, 0.1, deck + 0.95, 90, false, 0.1);
}
