import type { Recipe } from './forge-data';
import { circle, frame, polar, type P3 } from './forge-plant-kit';
import type { Plant } from './forge-plant-fittings';
/** Timber-louvred cooling cell with an induced-draught fan stack. */
export function coolingCell(m: Plant) {
  const v = m.variant,
    deck = 5.4;
  m.plate(-1.6, 0.62, 2.98, 0.4, 0.2);
  // Basin with standing water behind the kerb.
  m.box(0, 0.42, 0, 6, 0.84, 6, 'concrete');
  m.box(0, 0.9, 0, 5.86, 0.14, 5.86, 'concrete', true);
  // Dark fill inside a timber frame.
  m.box(0, 3.1, 0, 5.1, 4.5, 4.7, 'rubber');
  const posts = [-2.72, -0.92, 0.92, 2.72];
  for (const s of [-1, 1])
    for (const x of posts) {
      const corner = Math.abs(x) > 2;
      m.box(x, 3.1, s * 2.72, 0.17, 4.6, 0.17, 'wood', !corner);
    }
  for (const s of [-1, 1])
    for (const z of [-0.92, 0.92])
      m.box(s * 2.72, 3.1, z, 0.17, 4.6, 0.17, 'wood', true);
  // Louvre boards on the two air faces, bay by bay.
  for (const s of [-1, 1])
    for (let bay = 0; bay < 3; bay++)
      for (let i = 0; i < 9; i++) {
        const lost =
          (v === 1 && s > 0 && bay === 2 && i > 5) ||
          (v === 2 && s > 0 && bay === 0 && i > 2 && i < 7) ||
          (v === 2 && s > 0 && (i * 5 + bay * 3) % 11 === 4);
        if (lost) continue;
        const slipped = v > 0 && (i * 7 + bay * 5 + (s > 0 ? 0 : 3)) % 13 === 0;
        m.add(
          'box',
          -1.82 + bay * 1.82,
          1.3 + i * 0.44,
          s * 2.72,
          1.7,
          0.42,
          0.045,
          'wood',
          true,
          { x: s * 0.62, y: 0, z: slipped ? 0.13 : 0 },
        );
      }
  if (m.lod)
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        if (!(v === 2 && s > 0 && (i === 4 || i === 5)))
          m.box(0, 1.35 + i * 0.44, s * 2.7, 5.4, 0.25, 0.08, 'wood');
  if (v === 2)
    for (const [x, y, z, a] of [
      [-2.1, 1.62, 2.92, 0.2],
      [-0.8, 1.33, 2.96, 1.4],
    ] as const)
      m.add('box', x, y, z - 0.08, 0.42, 1.75, 0.045, 'wood', true, {
        x: -0.13,
        y: 0,
        z: a,
      });
  // Closed flanks: planking on rails with diagonal braces outside.
  for (const s of [-1, 1]) {
    m.box(s * 2.6, 3.1, 0, 0.12, 4.4, 5.3, 'wood');
    for (const y of [1.25, 3.1, 4.95])
      m.box(s * 2.74, y, 0, 0.12, 0.16, 5.5, 'wood', true);
    for (let i = 0; i < 7; i++)
      if (!(v === 2 && s > 0 && i === 3))
        m.box(s * 2.675, 3.1, -2.4 + i * 0.8, 0.05, 4.35, 0.05, 'iron', true);
    for (const [z0, z1] of [
      [-2.6, -0.95],
      [0.95, 2.6],
    ] as const)
      m.beam([s * 2.82, 1.3, z0], [s * 2.82, 4.9, z1], 0.11, 'wood', true);
  }
  // Fan deck, stack in bolted staves, and the drive on its beam.
  m.box(0, deck, 0, 5.8, 0.16, 5.8, 'wood');
  m.box(0, deck - 0.2, 0, 5.62, 0.24, 5.62, 'iron', true);
  m.shell('y', 0, deck + 0.14, 0, 3.7, 0.16, 'iron');
  if (m.lod) m.shell('y', 0, 6.2, 0, 3.4, 1.5, 'galvanized');
  else {
    m.tube(
      'y',
      0,
      6.1,
      0,
      3.4,
      1.35,
      v === 2 ? 'rust' : 'galvanized',
      true,
      'ring',
    );
    m.tube(
      'y',
      0,
      6.89,
      0,
      3.64,
      0.24,
      v === 1 ? 'rust' : 'galvanized',
      true,
      'ring',
    );
    m.tube('y', 0, 6.1, 0, 3.5, 0.08, 'iron', true, 'ring');
    // Dark throat, just proud of the solid curb.
    m.shell('y', 0, 5.6, 0, 3, 0.1, 'rubber', true);
    for (let a = 15; a < 360; a += 30)
      m.cleat('y', 0, 6.2, 0, 3.4, a, 0.07, 1.3, 0.07, 'iron');
  }
  for (const a of [45, 135, 225, 315]) {
    // Lugs that carry the stack's height through to the far model.
    const [x, z] = polar(1.72, a);
    m.box(x, 6.18, z, 0.12, 1.6, 0.12, 'iron');
  }
  m.box(0, 6.05, 0, 3.1, 0.18, 0.28, 'iron', true);
  m.shell('y', 0, 6.3, 0, 0.5, 0.4, 'iron', true);
  for (let i = 0; i < (v === 2 ? 3 : 5); i++) {
    const a = (i * Math.PI * 2) / 5 + 0.3,
      c = Math.cos(a),
      s = Math.sin(a);
    m.add(
      'box',
      c * 0.86,
      6.42,
      -s * 0.86,
      1.36,
      0.05,
      0.34,
      'galvanized',
      true,
      frame([c, 0, -s], [s * 0.3, 0.954, c * 0.3]),
    );
  }
  m.railing(
    [
      [-2.8, deck + 0.08, -2.8],
      [-1, deck + 0.08, -2.8],
      [1, deck + 0.08, -2.8],
      [2.8, deck + 0.08, -2.8],
      [2.8, deck + 0.08, 0],
      [2.8, deck + 0.08, 2.8],
      [1, deck + 0.08, 2.8],
      [-1, deck + 0.08, 2.8],
      [-2.8, deck + 0.08, 2.8],
      [-2.8, deck + 0.08, 0],
    ],
    1,
    true,
    v === 2 ? [4, 5, 6] : [4],
  );
  // Hot-water riser to the distribution header, ladder on the same flank.
  m.run(
    [
      [2.86, 0.84, -1.6],
      [2.86, 5.05, -1.6],
    ],
    0.26,
    'galvanized',
  );
  m.valve([2.84, 1.6, -1.6], 'y', 0.18, { up: '-z', bolts: false, wheel: 0.3 });
  m.climb(2.915, 1.8, 0.84, deck + 1.1, 90, false, 0.12);
}
/** Hyperboloid tower on raking columns over its pond. */
export function coolingTower(m: Plant) {
  const v = m.variant,
    base = 13,
    foot = 2.3,
    full = 21.5,
    // The wreck's last lift is separate panels, so its bite is a real gap.
    height = v === 2 ? full * 0.87 : full,
    // Outer profile of the `cooling` primitive.
    profile: [number, number][] = [
      [0, 0.5],
      [0.2, 0.41],
      [0.5, 0.29],
      [0.8, 0.32],
      [1, 0.39],
    ],
    radius = (t: number) => {
      const at = profile.findIndex(([p]) => p >= t),
        i = at < 0 ? profile.length - 1 : Math.max(1, at),
        [a, ra] = profile[i - 1]!,
        [b, rb] = profile[i]!;
      return (ra + ((rb - ra) * (t - a)) / (b - a)) * base;
    },
    on = (degrees: number, t: number, off = 0): P3 => {
      const [x, z] = polar(radius(t) + off, degrees);
      return [x, foot + t * height, z];
    },
    /** Panel lying on the shell, `off` proud. */
    slab = (
      deg: number,
      t: number,
      w: number,
      h: number,
      off: number,
      thick: number,
      recipe: Recipe,
      lean = 0,
      detail = true,
    ) => {
      const lo = on(deg, Math.max(0, t - 0.02)),
        hi = on(deg, t + 0.02),
        l = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]),
        [cx, cz] = polar(1, deg),
        c = Math.cos(lean),
        s = Math.sin(lean),
        x: P3 = [cz, 0, -cx],
        y: P3 = [(hi[0] - lo[0]) / l, (hi[1] - lo[1]) / l, (hi[2] - lo[2]) / l];
      m.add(
        'box',
        ...on(deg, t, off),
        w,
        h,
        thick,
        recipe,
        detail,
        frame(
          [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s],
          [y[0] * c - x[0] * s, y[1] * c - x[1] * s, y[2] * c - x[2] * s],
        ),
      );
    };
  m.shell('y', 0, 0.4, 0, 14, 0.8, 'concrete');
  m.shell('y', 0, 0.82, 0, 12.6, 0.06, 'rubber', true);
  m.shell('y', 0, 1.8, 0, 10.8, 2.4, 'rubber');
  m.add('cooling', 0, foot + height / 2, 0, base, height, base, 'concrete');
  const crown = full / height - 1;
  if (v === 2)
    for (let i = 0; i < 16; i++) {
      const rise = [0.4, 0, 0, 0, 0.16, 0.5, 0.86][i] ?? 1,
        deg = i * 22.5 + 11.25,
        whole = rise === 1;
      if (!rise) continue;
      // Broken panels are split in two, each snapped at its own height.
      for (const [turn, k] of whole
        ? [[0, 1]]
        : [
            [-5.4, i ? 0.7 : 1.1],
            [5.4, i ? 1.1 : 0.5],
          ]) {
        const up = crown * rise * k!,
          t = 1 + up / 2;
        slab(
          deg + turn!,
          t,
          radius(t) * (whole ? 0.4 : 0.2) + 0.05,
          height * up + 0.3,
          -0.2,
          0.34,
          'concrete',
          whole ? 0 : turn! * 0.02,
          false,
        );
      }
      if (m.lod) continue;
      for (const [t, thick] of whole
        ? [
            [1, 0.24],
            [1 + crown * 0.94, 0.4],
          ]
        : [[1, 0.24]])
        m.beam(
          on(i * 22.5, t!),
          on(i * 22.5 + 22.5, t!),
          thick!,
          'concrete',
          true,
        );
    }
  if (m.lod) {
    // Second shell turned half a facet rounds the distant silhouette.
    m.add(
      'cooling',
      0,
      foot + height / 2,
      0,
      base * 0.985,
      height * 0.998,
      base * 0.985,
      'concrete',
      false,
      { x: 0, y: Math.PI / 8, z: 0 },
    );
    return;
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 22.5,
      top = polar(6.42, a),
      [x0, z0] = polar(6.62, a - 8),
      [x1, z1] = polar(6.62, a + 8);
    if (!(v === 2 && (i === 1 || i === 2)))
      m.beam(
        [x0, 0.78, z0],
        [top[0], foot + 0.15, top[1]],
        0.32,
        'concrete',
        true,
      );
    if (!(v === 2 && i === 1))
      m.beam(
        [x1, 0.78, z1],
        [top[0], foot + 0.15, top[1]],
        0.32,
        'concrete',
        true,
      );
    // Ring beam, lift joint at the throat, coping.
    for (const [t, thick] of [
      [0.012, 0.42],
      [0.5, 0.16],
      [0.985, 0.4],
    ] as const) {
      if (v === 2 && t > 0.9) continue;
      m.beam(on(a, t), on(a + 22.5, t), thick, 'concrete', true);
    }
    if (i % 2 === 0)
      for (let k = 1; k < profile.length; k++)
        m.beam(
          on(a, profile[k - 1]![0]),
          on(a, profile[k]![0]),
          0.18,
          'concrete',
          true,
        );
  }
  // Rungs up the shell in a safety cage of flat bars.
  const at = 33.75,
    side = (t: number, s: number, off: number): P3 => {
      const p = on(at, t, off),
        [x, z] = polar(1, at + 90);
      return [p[0] + x * s, p[1], p[2] + z * s];
    };
  for (let k = 1; k < profile.length; k++)
    for (const s of [-0.28, 0.28])
      m.beam(
        side(profile[k - 1]![0], s, 0.12),
        side(profile[k]![0], s, 0.12),
        0.07,
        'galvanized',
        true,
      );
  for (let i = 1; i < 36; i++)
    m.beam(
      side(i / 36, -0.28, 0.12),
      side(i / 36, 0.28, 0.12),
      0.045,
      'galvanized',
      true,
    );
  for (let i = 1; i < 9; i++) {
    const t = 0.1 + i * 0.095,
      hoop: P3[] = [
        side(t, -0.3, 0.1),
        side(t, -0.42, 0.55),
        side(t, 0, 0.85),
        side(t, 0.42, 0.55),
        side(t, 0.3, 0.1),
      ];
    for (let k = 1; k < 5; k++)
      m.beam(hoop[k - 1]!, hoop[k]!, 0.05, 'galvanized', true);
  }
  // Riser main into the packing, inspection door over a landing.
  m.run(
    [
      [-3.1, 0.8, 5.85],
      [-3.1, 2.1, 5.85],
      [-2.7, 2.1, 5],
    ],
    0.55,
    'galvanized',
  );
  slab(11.25, 0.075, 1.1, 2, -0.06, 0.14, 'iron');
  slab(11.25, 0.022, 1.8, 0.12, 0.26, 0.58, 'galvanized');
  if (v === 1) {
    for (let i = 0; i < 16; i++)
      for (const t of [0.6, 0.66, 0.72])
        m.beam(
          on(i * 22.5, t, 0.07),
          on(i * 22.5 + 22.5, t, 0.07),
          0.13,
          'rust',
          true,
        );
    slab(-33.75, 0.42, 1.6, 2.4, -0.04, 0.12, 'steel', 0.06);
    slab(78.75, 0.24, 1.9, 1.8, -0.05, 0.12, 'galvanized', -0.05);
  }
  if (v === 2) {
    // Hole at the throat: many small breaks, bars still crossing it.
    for (let i = 0; i < 18; i++)
      slab(
        -11 + (m.random() - 0.5) * 13,
        0.45 + (m.random() - 0.5) * 0.085,
        0.4 + m.random() * 0.5,
        0.4 + m.random() * 0.7,
        -0.1 + i * 0.002,
        0.1,
        'rubber',
        (m.random() - 0.5) * 1.6,
      );
    for (const d of [-16, -11, -6])
      m.beam(on(d, 0.4, -0.03), on(d, 0.5, -0.03), 0.05, 'rust', true);
    m.beam(on(-20, 0.45, 0.02), on(-3, 0.46, 0.02), 0.05, 'rust', true);
    for (let i = 0; i < 9; i++) {
      const [x, z] = polar(5.7 + m.random() * 0.9, 12 + i * 8);
      m.add(
        'box',
        x,
        0.85 + m.random() * 0.08,
        z,
        0.5 + m.random() * 0.9,
        0.3,
        0.5 + m.random() * 0.5,
        'concrete',
        true,
        {
          x: m.random() - 0.5,
          y: m.random() * 3,
          z: m.random() - 0.5,
        },
      );
    }
    // Bars standing out of the broken lift.
    for (let i = 0; i < 9; i++) {
      const a = 25 + i * 8,
        p = on(a, 0.985, -0.2),
        k = 1 + (m.random() - 0.4) * 0.12;
      m.beam(
        p,
        [p[0] * k, p[1] + 0.8 + m.random() * 0.8, p[2] * k],
        0.06,
        'rust',
        true,
      );
    }
  }
  m.railing(
    circle(6.75, 0.8, 16, 11.25),
    1,
    true,
    v === 2 ? [0, 1, 2, 3, 9] : [1, 14],
  );
}
