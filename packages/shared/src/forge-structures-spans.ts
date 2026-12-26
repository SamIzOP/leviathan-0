import type { Recipe } from './forge-data';
import type { Rig, Build, P3 } from './forge-structures-kit';
/** Rail-and-lattice parapet along z between two stations. */
function parapet(
  m: Rig,
  x: number,
  y: number,
  z0: number,
  z1: number,
  recipe: Recipe,
  lost: (panel: number) => boolean = () => false,
) {
  const n = Math.max(1, Math.round((z1 - z0) / 1.1)),
    step = (z1 - z0) / n,
    out = Math.sign(x) * 0.02;
  m.box(x, y, (z0 + z1) / 2, 0.12, 0.2, z1 - z0, recipe);
  for (let i = 0; i <= n; i++) {
    const z = z0 + i * step;
    m.box(
      x,
      y + 0.6,
      z,
      0.07,
      1.1,
      0.07,
      recipe,
      i % 3 > 0 && i < n && !lost(i) && !lost(i - 1),
    );
    if (i === n || lost(i)) continue;
    m.box(x, y + 1.14, z + step / 2, 0.11, 0.09, step - 0.02, recipe);
    m.beam([x + out, y + 0.12, z], [x + out, y + 1.1, z + step], 0.045, recipe);
    m.beam(
      [x - out, y + 1.1, z],
      [x - out, y + 0.12, z + step],
      0.045,
      recipe,
      true,
    );
    m.box(x, y + 0.61, z + step / 2, 0.08, 0.12, 0.12, 'iron', true);
  }
}
/** Steep open steps along z from (z0, y0) up to (z1, y1). */
function steps(
  m: Rig,
  x: number,
  w: number,
  z0: number,
  z1: number,
  y1: number,
  recipe: Recipe,
  lost = -1,
) {
  for (const s of [-1, 1]) {
    m.beam(
      [x + (s * w) / 2, 0.12, z0],
      [x + (s * w) / 2, y1, z1],
      0.14,
      recipe,
    );
    m.beam(
      [x + (s * w) / 2, 1.2, z0],
      [x + (s * w) / 2, y1 + 1.1, z1],
      0.055,
      recipe,
    );
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.3) / 4;
      m.box(
        x + (s * w) / 2,
        0.68 + y1 * t,
        z0 + (z1 - z0) * t,
        0.045,
        1.05,
        0.045,
        recipe,
        true,
      );
    }
  }
  const n = Math.round(y1 / 0.24),
    d = Math.abs(z1 - z0) / n;
  for (let i = 0; i < n; i++)
    if (i !== lost && i !== lost + 1)
      m.box(
        x,
        (i + 0.8) * (y1 / n),
        z0 + ((z1 - z0) * (i + 0.8)) / n,
        w - 0.06,
        0.04,
        d + 0.09,
        'galvanized',
        i % 3 > 0,
      );
  m.box(x, 0.05, z0, w + 0.3, 0.1, 0.4, 'concrete');
}
/** Two raked legs with cross bracing under a deck at height y. */
function bent(
  m: Rig,
  z: number,
  y: number,
  top: number,
  foot: number,
  recipe: Recipe,
  broken = false,
) {
  for (const s of [-1, 1]) {
    m.beam([s * top, y, z], [s * foot, 0.1, z], 0.18, recipe);
    m.box(s * foot, 0.09, z, 0.42, 0.18, 0.5, 'concrete');
    m.rivets([s * foot, 0.2, z - 0.17], [s * foot, 0.2, z + 0.17], 2, 0.06);
  }
  const w = (h: number) => foot + ((top - foot) * h) / y;
  for (const [a, b] of [
    [0.35, y * 0.5],
    [y * 0.5, y - 0.1],
  ] as const) {
    m.beam([-w(a), a, z - 0.04], [w(b), b, z - 0.04], 0.08, recipe);
    if (!broken || a > 1)
      m.beam([w(a), a, z + 0.04], [-w(b), b, z + 0.04], 0.08, recipe, true);
    m.box(0, b, z, w(b) * 2, 0.1, 0.1, recipe, true);
  }
}
const footbridge: Build = (m, v, roll) => {
  const steel: Recipe = v === 1 ? 'rust' : 'steel',
    y = 4.32,
    // Steps at both ends, at one end, or none: a through deck on brackets.
    z0 = v === 1 ? -6.95 : -4.15,
    z1 = v === 0 ? 4.15 : 6.95;
  for (const s of [-1, 1])
    parapet(
      m,
      s * 0.9,
      y,
      z0,
      z1,
      steel,
      (i) =>
        (v === 1 && s > 0 && (i === 7 || i === 8)) ||
        (v === 2 && s < 0 && i === 2),
    );
  for (let z = z0 + 0.1; z <= z1; z += 1.1)
    m.box(0, y - 0.02, z, 1.8, 0.14, 0.09, steel, true);
  // Cross-laid deck with rotten gaps.
  const planks = Math.round((z1 - z0) / 0.36),
    pitch = (z1 - z0) / planks;
  if (m.lod) m.box(0, y + 0.09, (z0 + z1) / 2, 1.66, 0.05, z1 - z0, 'wood');
  for (let i = 0; i < planks; i++) {
    const turn = roll(-0.03, 0.03),
      gone = roll() < (v === 1 ? 0.14 : 0.05) || (v === 1 && i > 22 && i < 26);
    if (!m.lod && !gone)
      m.tilt(
        'box',
        [0, y + 0.09, z0 + (i + 0.5) * pitch],
        [1.68, 0.05, pitch - 0.02],
        [0, turn, 0],
        'wood',
      );
  }
  if (v === 1)
    m.tilt(
      'box',
      [0.35, y - 0.35, 1.75],
      [1.2, 0.05, 0.3],
      [0.9, 0.3, 0.35],
      'wood',
    );
  for (const z of v === 0
    ? [-3.7, 3.7]
    : v === 1
      ? [-5.2, 0.2, 5.2]
      : [-3.7, 1.4, 6.2])
    bent(m, z, y - 0.08, 0.86, 1.28, steel, v === 1);
  for (const [end, z] of [
    [-1, z0],
    [1, z1],
  ] as const) {
    if (Math.abs(z) < 5)
      steps(
        m,
        0,
        1.6,
        end * 6.78,
        z + end * 0.02,
        y,
        steel,
        v === 2 ? 6 : v === 0 && end > 0 ? 11 : -5,
      );
    else {
      // Bearing shoes and knee brackets where the span lands on masonry.
      for (const s of [-1, 1]) {
        m.box(s * 0.9, y - 0.2, z - end * 0.25, 0.3, 0.22, 0.5, 'iron');
        m.beam(
          [s * 0.9, y - 0.15, z - end * 0.7],
          [s * 1.02, y - 1.5, z - end * (v === 1 ? 1.75 : 0.75)],
          0.09,
          steel,
          true,
        );
      }
      m.box(0, y + 0.45, z - end * 0.06, 1.72, 0.06, 0.05, 'rust');
      m.box(0, y + 0.95, z - end * 0.06, 1.72, 0.06, 0.05, 'rust', true);
    }
  }
  // Lamp bracket and a loose cable under the span.
  m.box(0.9, y + 1.23, -2.2, 0.08, 0.1, 0.08, 'iron');
  let p: P3 = [-1, y - 0.1, z0 + 0.4];
  for (let i = 1; i <= 8; i++) {
    const q: P3 = [
      -1,
      y - 0.1 - (i % 2 ? 0.28 : 0.02),
      z0 + 0.4 + (i * (z1 - z0 - 0.8)) / 8,
    ];
    m.beam(p, q, 0.035, 'rubber', true);
    p = q;
  }
};
const catwalk: Build = (m, v, roll) => {
  const steel: Recipe = v === 1 ? 'rust' : 'steel';
  for (const s of [-1, 1]) {
    m.box(s * 1.17, 0.12, 0, 0.09, 0.24, 6.04, steel);
    m.box(s * 1.21, 0.015, 0, 0.05, 0.03, 6, 'iron', true);
    // Posts, two rails and a toe board; a length is torn off on two variants.
    const lost = (i: number) =>
      (v === 1 && s > 0 && (i === 1 || i === 2)) ||
      (v === 2 && s < 0 && i === 3);
    for (let i = 0; i < 6; i++) {
      const z = -2.96 + i * 1.184;
      if (!(lost(i) && lost(i - 1)))
        m.box(s * 1.19, 0.78, z, 0.055, 1.1, 0.055, 'galvanized');
      m.box(s * 1.19, 0.26, z, 0.1, 0.06, 0.16, 'iron', true);
      if (i === 5) continue;
      if (lost(i)) {
        if (i === 1)
          m.beam(
            [s * 1.19, 1.31, z],
            [s * 0.7, 0.3, z + 1.5],
            0.052,
            'galvanized',
          );
        continue;
      }
      m.box(s * 1.19, 1.313, z + 0.592, 0.055, 0.055, 1.18, 'galvanized');
      m.box(s * 1.19, 0.83, z + 0.592, 0.045, 0.045, 1.18, 'galvanized', true);
      m.box(s * 1.13, 0.33, z + 0.592, 0.02, 0.16, 1.16, 'rust', true);
    }
  }
  for (let i = 0; i < 6; i++)
    m.box(0, 0.11, -2.96 + i * 1.184, 2.28, 0.16, 0.08, steel);
  // Bar grating: slats over a dark tray so it stays cheap and opaque far off.
  for (let bay = 0; bay < 5; bay++) {
    if (v === 1 && bay === 2) {
      m.tilt(
        'box',
        [0.2, 0.12, -2.96 + 2.5 * 1.184],
        [2, 0.04, 1.1],
        [0.12, 0.05, 0.03],
        'rust',
      );
      continue;
    }
    const z = -2.96 + (bay + 0.5) * 1.184,
      sag = v === 2 && bay === 1 ? 0.03 : 0;
    m.tilt('box', [0, 0.2 - sag, z], [2.24, 0.02, 1.15], [sag, 0, 0], 'iron');
    for (let i = 0; i < 9; i++)
      m.tilt(
        'box',
        [0, 0.225 - sag, z - 0.52 + i * 0.13],
        [2.24, 0.045, 0.025],
        [0, 0, 0],
        roll() < 0.12 ? 'rust' : 'galvanized',
        true,
      );
    for (const x of [-0.75, 0, 0.75])
      m.box(x, 0.235 - sag, z, 0.02, 0.04, 1.12, 'iron', true);
  }
};
const truss: Build = (m, v) => {
  const steel: Recipe = v === 0 ? 'steel' : 'rust',
    opts = { chord: 0.08, web: 0.045 };
  if (v === 0) m.lattice([-2.48, 0.3, 0], [2.48, 0.3, 0], 0.51, 8, steel, opts);
  else if (v === 1) {
    // Kinked where a load folded it; turned about y so the webs stay upright.
    m.group([-2.45, 0.295, -0.07], [0, -0.039, 0], (g) =>
      g.lattice([0, 0, 0], [2.952, 0, 0], 0.4, 5, steel, {
        ...opts,
        skip: (i, f) => i === 4 && f < 0,
      }),
    );
    m.group([0.5, 0.295, 0.045], [0, 0.0586, 0], (g) =>
      g.lattice([0, 0, 0], [1.963, 0, 0], 0.4, 3, steel, opts),
    );
    m.tilt('box', [0.5, 0.3, 0.07], [0.12, 0.5, 0.44], [0, 0.06, 0], 'iron');
  } else {
    m.lattice([-2.48, 0.3, 0], [1.1, 0.3, 0], 0.51, 6, steel, {
      ...opts,
      skip: (i, f) => (i === 3 && f > 0) || i === 5,
    });
    // Torn chords carry on past the break at their own angles.
    m.beam([1.05, 0.52, 0.22], [2.4, 0.44, 0.1], 0.08, steel);
    m.beam([1.05, 0.08, 0.22], [2.45, 0.05, 0.24], 0.08, steel);
    m.beam([1.05, 0.08, -0.22], [1.9, 0.1, -0.1], 0.08, steel);
    m.beam([1.05, 0.52, -0.22], [1.55, 0.4, -0.24], 0.08, steel);
  }
  for (const x of v === 2 ? [-2.44] : [-2.44, 2.44]) {
    const z = v === 1 ? -0.07 : 0;
    m.box(x, 0.29, z, 0.07, 0.58, v === 1 ? 0.46 : 0.58, 'iron');
    m.rivets(
      [x, 0.52, z + (v === 1 ? 0.24 : 0.3)],
      [x, 0.06, z + (v === 1 ? 0.24 : 0.3)],
      4,
      0.05,
    );
  }
  if (v !== 1)
    for (let i = 0; i < (v ? 3 : 4); i++)
      for (const s of [-1, 1])
        m.box(
          -1.86 + i * 0.93,
          0.3 + s * 0.23,
          0.265,
          0.22,
          0.14,
          0.09,
          'iron',
          true,
        );
};
const collapsedOverpass: Build = (m, v, roll) => {
  // Reinforced deck on steel girders: a standing span, a fallen one, and one
  // that has dropped its far end on to a broken pier.
  const span = (o: P3, angle: number, length: number, ragged: number) =>
    m.group(o, [0, 0, angle], (g) => {
      g.box(length / 2, 0.2, 0, length, 0.36, 5.4, 'concrete');
      g.box(length / 2, 0.4, 0, length - 0.15, 0.05, 4.4, 'iron');
      for (const z of [-2.2, -0.75, 0.75, 2.2]) {
        g.box(length / 2, -0.42, z, length - 0.4, 0.86, 0.12, 'rust');
        g.box(
          length / 2,
          -0.86,
          z,
          length - 0.4,
          0.07,
          0.4,
          'iron',
          Math.abs(z) < 1,
        );
        for (let i = 0; i < 4; i++)
          g.box(
            ((i + 0.5) * length) / 4,
            -0.42,
            z + Math.sign(z) * 0.12,
            0.05,
            0.8,
            0.14,
            'iron',
            true,
          );
      }
      for (const s of [-1, 1]) {
        g.box(length / 2, 0.62, s * 2.56, length, 0.5, 0.26, 'concrete');
        const n = Math.round(length / 1.4);
        for (let i = 0; i <= n; i++)
          if (roll() > 0.12)
            g.box(
              0.1 + (i * (length - 0.2)) / n,
              1.2,
              s * 2.56,
              0.07,
              0.72,
              0.07,
              'steel',
              i % 2 === 1,
            );
        g.box(
          length / 2,
          1.24,
          s * 2.56,
          length - 0.2,
          0.05,
          0.05,
          'steel',
          true,
        );
        g.box(length / 2, 1.54, s * 2.56, length - 0.1, 0.09, 0.09, 'steel');
      }
      // Broken edge: tongues of slab with bars drooping out.
      for (const [end, x] of [
        [-1, 0],
        [1, length],
      ] as const) {
        if (!(ragged & (end < 0 ? 1 : 2))) continue;
        for (let i = 0; i < 6; i++) {
          const z = -2.3 + i * 0.92,
            l = roll(0.2, 0.9);
          g.tilt(
            end < 0 ? 'shedE' : 'shedW',
            [x + end * l * 0.5, 0.18, z],
            [l, 0.34, roll(0.6, 0.95)],
            [0, roll(-0.15, 0.15), 0],
            'concrete',
            true,
          );
          for (const q of [-0.2, 0.2]) {
            const reach = roll(0.5, 1.3),
              droop = roll(0.1, 0.7);
            g.beam(
              [x, 0.18, z + q],
              [x + end * reach, 0.18 - droop * 0.3, z + q * 1.1],
              0.045,
              'rust',
              true,
            );
            g.beam(
              [x + end * reach, 0.18 - droop * 0.3, z + q * 1.1],
              [x + end * (reach + 0.3), 0.1 - droop, z + q * 1.2],
              0.045,
              'rust',
              true,
            );
          }
        }
      }
    });
  const pier = (x: number, h: number, broken = false) => {
    m.box(x, 0.35, 0, 2.2, 0.7, 5.2, 'concrete');
    for (const z of [-1.6, 1.6]) {
      m.rod('y', x, h / 2, z, 1.15, h - 0.1, 'concrete');
      m.hoop('y', x, h * 0.45, z, 1.2, 0.18, 'rust');
      for (let i = 0; i < 3; i++)
        m.box(
          x + 0.5,
          1.4 + i * 0.6 + roll(0, 0.5),
          z + roll(-0.25, 0.25),
          0.2,
          0.7,
          0.36,
          'iron',
          true,
        );
    }
    if (!broken) {
      m.box(x, h + 0.35, 0, 1.5, 0.8, 5.3, 'concrete');
      for (const z of [-2.2, -0.75, 0.75, 2.2])
        m.box(x, h + 0.8, z, 0.8, 0.12, 0.5, 'iron');
      return;
    }
    m.tilt(
      'box',
      [x, h - 0.05, -0.2],
      [1.4, 0.7, 4.6],
      [0.05, 0, 0.1],
      'concrete',
    );
    for (let i = 0; i < 10; i++) {
      const [z, dx] = [i % 2 ? 1.6 : -1.6, roll(-0.4, 0.4)];
      m.beam(
        [x + dx, h, z + roll(-0.4, 0.4)],
        [x + dx * 1.8, h + roll(0.6, 1.2), z + roll(-0.7, 0.7)],
        0.05,
        'rust',
        true,
      );
    }
  };
  const deck = 11.75;
  pier(-13.4, 10);
  pier(-3.6, 10);
  pier(5.8, v === 1 ? 7.4 : 10, v === 1);
  pier(13.9, v === 2 ? 3.2 : 5.9, true);
  span([-15.5, deck, 0], 0, 12.7, 2);
  // Middle span: down on one end, against a pier or flat broken-backed.
  if (v === 1) {
    span([-2.4, 0.95, 0.05], Math.atan2(6.9, 8.6), 10.2, 2);
    span([6.6, 8.5, 0], -0.26, 7.7, 1);
  } else {
    span([-1.9, 1, 0], Math.atan2(7.6, 6.3), 9.4, 2);
    span([5.2, deck, 0], v === 2 ? -0.72 : -0.45, v === 2 ? 10.9 : 9.5, 2);
  }
  m.box(-9.5, deck + 1.55, 2.56, 0.16, 0.12, 0.16, 'iron');
  m.rod('y', -9.5, deck + 1.6, -2.5, 0.14, 2.14, 'iron');
  m.beam([-9.5, deck + 2.6, -2.5], [-9.5, deck + 2.62, -1.3], 0.09, 'iron');
  // Wreckage under the break.
  m.mound([-0.2, 0, 0], 5, 1.1, 3.6, 'concrete', roll, false);
  m.heap(
    [-0.4, 0.04, 0],
    2.6,
    2.2,
    0.85,
    26,
    1.1,
    ['concrete', 'concrete', 'rust'],
    roll,
    true,
  );
  m.heap([10.3, 0.06, 0], 2.4, 2.2, 0.1, 20, 0.85, ['concrete'], roll, true);
};
const chainLinkFence: Build = (m, v) => {
  const high = v === 2 ? 1.78 : 2.08,
    lean = v === 2 ? 0.03 : 0;
  // Diamond mesh: two families of slanted wires clipped to each panel.
  const mesh = (
    x0: number,
    w: number,
    keep: (x: number, y: number) => boolean,
  ) => {
    const pitch = m.lod ? 0.85 : 0.3,
      t = m.lod ? 0.024 : 0.014;
    for (const f of [-1, 1])
      for (let c = pitch / 2; c < w + high; c += pitch) {
        const from = Math.max(0, c - high),
          to = Math.min(w, c),
          at = (x: number): P3 => [
            x0 + (f > 0 ? x : w - x),
            0.08 + (c - x) * ((high - 0.08) / high),
            f * 0.008,
          ];
        // Walk the wire and draw each run that is still there.
        let start = -1;
        const n = 14;
        for (let i = 0; i <= n + 1; i++) {
          const x = from + ((to - from) * Math.min(i, n)) / n,
            p = at(x),
            ok = i <= n && keep(p[0], p[1]);
          if (ok && start < 0) start = x;
          else if (!ok && start >= 0) {
            const end = i > n ? to : from + ((to - from) * (i - 1)) / n;
            m.beam(at(start), at(end), t, 'galvanized');
            start = -1;
          }
        }
      }
  };
  // The second fence is cut open below a dropped rail.
  const hole = (x: number, y: number) =>
    v !== 1 ||
    (y < high - 0.245 * x && (x < 0.5 || y > 1.35 - Math.abs(x - 1.35) * 1.5));
  mesh(-1.95, 1.93, () => true);
  mesh(0.02, 1.93, hole);
  for (const [i, x] of [-1.965, 0, 1.965].entries()) {
    m.tilt(
      'cylinder',
      [x, 1.09, i === 1 ? lean : 0],
      [0.07, 2.18, 0.07],
      [i === 1 ? lean : 0, 0, 0],
      'steel',
    );
    m.box(x, 0.06, 0, i === 1 ? 0.24 : 0.07, 0.12, 0.2, 'concrete');
    for (const y of [0.3, 0.9, 1.5])
      m.box(x, y, 0, 0.09, 0.04, 0.09, 'rust', true);
  }
  if (v !== 1) m.box(0, high, 0, 3.9, 0.05, 0.05, 'steel');
  else {
    m.box(-0.98, high, 0, 1.94, 0.05, 0.05, 'steel');
    m.beam([0.02, high, 0], [1.9, 1.62, 0.02], 0.05, 'steel');
    // Mesh curled back from the cut.
    for (let i = 0; i < 6; i++)
      m.beam(
        [0.47 + i * 0.07, 0.18 + i * 0.12, 0],
        [0.8 + i * 0.08, 0.05 + i * 0.09, 0.075],
        0.014,
        'galvanized',
        true,
      );
  }
  m.box(0, 0.1, 0.012, 3.9, 0.018, 0.018, 'iron', true);
  if (v === 2) {
    for (const [i, y] of [1.9, 2.02, 2.14].entries()) {
      m.beam(
        [-1.96, y, 0.02 * i],
        [0, y - 0.05, 0.02 * i + 0.02],
        0.014,
        'rust',
        true,
      );
      m.beam(
        [0, y - 0.05, 0.02 * i + 0.02],
        [1.96, y, 0.02 * i],
        0.014,
        'rust',
        true,
      );
    }
    m.tilt(
      'box',
      [-1.1, 0.62, 0.04],
      [1.05, 1.12, 0.025],
      [0, 0, 0.06],
      'rust',
    );
    for (let i = 0; i < 6; i++)
      m.tilt(
        'box',
        [-1.55 + i * 0.18, 0.62, 0.06],
        [0.05, 1.1, 0.02],
        [0, 0, 0.06],
        'iron',
        true,
      );
  }
};
export const SPANS: Record<string, Build> = {
  footbridge,
  catwalk,
  truss,
  'collapsed-overpass': collapsedOverpass,
  'chain-link-fence': chainLinkFence,
};
