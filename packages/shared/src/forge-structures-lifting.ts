import type { Recipe } from './forge-data';
import type { Build, P3, Rig, Roll } from './forge-structures-kit';
/** Rope falls, sheave block and hook hanging from (x, top, z). */
function hookBlock(
  m: Rig,
  x: number,
  z: number,
  top: number,
  y: number,
  size = 1,
) {
  for (const s of [-1, 1])
    m.beam(
      [x, top, z + s * 0.12 * size],
      [x, y + 0.5 * size, z + s * 0.12 * size],
      0.04,
      'iron',
    );
  m.box(x, y + 0.3 * size, z, 0.16 * size, 0.55 * size, 0.42 * size, 'rust');
  m.rod('x', x, y + 0.36 * size, z, 0.5 * size, 0.1 * size, 'iron');
  m.box(x, y - 0.06 * size, z, 0.1 * size, 0.24 * size, 0.1 * size, 'iron');
  // Hook: an open bowl of four short bars.
  const bowl: P3[] = [
    [0, -0.16, 0],
    [0, -0.24, 0.17],
    [0, -0.42, 0.15],
    [0, -0.5, -0.04],
    [0, -0.4, -0.2],
    [0, -0.27, -0.2],
  ];
  bowl.slice(1).forEach((b, i) => {
    const a = bowl[i]!;
    m.beam(
      [x, y + a[1] * size, z + a[2] * size],
      [x, y + b[1] * size, z + b[2] * size],
      0.085 * size,
      'iron',
      true,
    );
  });
}
/** Rope drum on two cheeks with its gear train and motor, axis along x. */
function hoist(m: Rig, w: number, dia: number, roll: Roll, motor = true) {
  const y = dia * 0.62;
  m.rod('x', 0, y, 0, dia * 0.62, w * 0.62, 'rust');
  m.rod('x', 0, y, 0, dia * 0.2, w * 0.74, 'iron');
  for (const s of [-1, 1]) {
    m.rod('x', s * w * 0.31, y, 0, dia, 0.05, 'iron');
    m.add(
      'taper',
      s * (w * 0.37),
      y * 0.62,
      0,
      0.09,
      y * 1.24,
      dia * 0.9,
      'steel',
    );
  }
  // Rope wraps: slack turns at one end of the drum.
  for (let i = 0; i < 4; i++)
    m.rod(
      'x',
      -w * 0.2 + i * w * 0.1,
      y,
      0,
      dia * (0.68 + roll(0, 0.05)),
      w * 0.075,
      'iron',
      true,
    );
  m.rod('x', w * 0.42, y, 0, dia * 1.05, 0.08, 'rust', true);
  m.rod('x', w * 0.42, y * 0.6, dia * 0.62, dia * 0.3, 0.1, 'iron', true);
  if (motor) {
    m.rod('x', w * 0.12, y * 0.6, dia * 0.78, dia * 0.46, w * 0.42, 'steel');
    m.box(w * 0.12, y * 0.2, dia * 0.78, w * 0.3, y * 0.4, dia * 0.3, 'iron');
    m.box(
      w * 0.12,
      y * 0.6 + dia * 0.25,
      dia * 0.78,
      0.2,
      0.1,
      0.18,
      'iron',
      true,
    );
  }
}
/** Small operator's cab, origin at its floor centre, windows on +z and sides. */
function cab(
  m: Rig,
  w: number,
  h: number,
  d: number,
  broken: number,
  skin: Recipe,
) {
  m.box(0, 0.05, 0, w, 0.1, d, 'iron');
  m.box(0, h * 0.24, 0, w - 0.04, h * 0.42, d - 0.04, skin);
  m.box(0, h - 0.04, 0, w + 0.12, 0.08, d + 0.12, 'rust');
  m.box(0, h * 0.7, -d / 2 + 0.04, w - 0.04, h * 0.54, 0.06, skin);
  for (const x of [-1, 1])
    m.box(
      x * (w / 2 - 0.05),
      h * 0.7,
      d / 2 - 0.05,
      0.08,
      h * 0.54,
      0.08,
      'iron',
    );
  const pane = (x: number, z: number, pw: number, pd: number) =>
    m.box(x, h * 0.7, z, pw, h * 0.5, pd, 'glass', true);
  if (broken !== 1) pane(-w * 0.22, d / 2 - 0.05, w * 0.4, 0.02);
  else
    m.tilt(
      'shedE',
      [-w * 0.3, h * 0.56, d / 2 - 0.05],
      [w * 0.24, h * 0.2, 0.02],
      [0, 0, 0],
      'glass',
      true,
    );
  if (broken !== 2) pane(w * 0.22, d / 2 - 0.05, w * 0.4, 0.02);
  m.box(0, h * 0.7, d / 2 - 0.05, 0.05, h * 0.5, 0.05, 'iron', true);
  pane(-w / 2 + 0.05, 0, 0.02, d - 0.2);
  if (broken)
    m.box(w / 2 - 0.05, h * 0.6, 0, 0.02, h * 0.2, d - 0.2, 'glass', true);
  else pane(w / 2 - 0.05, 0, 0.02, d - 0.2);
  m.box(0, h * 0.49, d * 0.2, w * 0.7, h * 0.1, 0.25, 'iron', true);
  m.box(0, h * 0.45 + 0.25, -d * 0.15, 0.4, 0.5, 0.36, 'rubber', true);
}
/** Vertical ladder with safety hoops facing +z up to `cage`, 0 for none. */
function cagedLadder(
  m: Rig,
  x: number,
  z: number,
  y0: number,
  y1: number,
  cage = y1,
) {
  for (const s of [-1, 1])
    m.box(x + s * 0.21, (y0 + y1) / 2, z, 0.05, y1 - y0, 0.05, 'galvanized');
  for (let y = y0 + 0.3; y < y1; y += y1 - y0 > 15 ? 0.6 : 0.42)
    m.box(x, y, z, 0.42, 0.03, 0.03, 'galvanized', true);
  if (!cage) return;
  for (let y = y0 + 2.4; y < cage; y += 2.1) {
    for (const s of [-1, 1])
      m.box(x + s * 0.32, y, z + 0.3, 0.03, 0.05, 0.6, 'iron', true);
    m.box(x, y, z + 0.6, 0.64, 0.05, 0.03, 'iron', true);
  }
  for (const s of [-0.3, 0, 0.3])
    m.box(
      x + s,
      (y0 + 2.4 + cage) / 2,
      z + 0.62,
      0.03,
      cage - y0 - 2.4,
      0.03,
      'iron',
      true,
    );
}
function railing(m: Rig, a: P3, b: P3, posts: number, lost = -1, height = 1) {
  for (let i = 0; i < posts; i++) {
    const t = i / (posts - 1),
      x = a[0] + (b[0] - a[0]) * t,
      y = a[1] + (b[1] - a[1]) * t,
      z = a[2] + (b[2] - a[2]) * t;
    m.box(x, y + height / 2, z, 0.05, height, 0.05, 'galvanized', true);
    if (i === posts - 1 || i === lost) continue;
    const u = (i + 1) / (posts - 1);
    for (const h of [0.52, 1])
      m.beam(
        [x, y + h * height, z],
        [
          a[0] + (b[0] - a[0]) * u,
          a[1] + (b[1] - a[1]) * u + h * height,
          a[2] + (b[2] - a[2]) * u,
        ],
        0.045,
        'galvanized',
        true,
      );
  }
}
const derrickCrane: Build = (m, v, roll) => {
  const mastX = -1.9,
    top = v === 1 ? 13.6 : 10.8,
    skin: Recipe = v === 1 ? 'rust' : 'steel',
    tip: P3 = v === 1 ? [4.12, 9.4, 0] : [4.12, 13.5, 0];
  // Footing, slewing ring and mast.
  m.box(mastX, 0.16, 0, 2.5, 0.32, 2.5, 'concrete');
  m.rod('y', mastX, 0.42, 0, 1.9, 0.2, 'iron');
  for (let i = 0; i < 10; i++)
    m.box(
      mastX + Math.cos(i * 0.628) * 0.88,
      0.55,
      Math.sin(i * 0.628) * 0.88,
      0.09,
      0.08,
      0.09,
      'rust',
      true,
    );
  m.box(mastX, 0.62, 0, 1.3, 0.24, 1.1, 'iron');
  m.lattice([mastX, 0.7, 0], [mastX, top, 0], 0.82, 9, skin, {
    chord: 0.11,
    web: 0.06,
    oneSide: true,
    skip: (i, f) => v === 2 && i === 5 && f === 1,
  });
  m.box(mastX, top, 0, 1, 0.18, 1, 'iron');
  m.rod('z', mastX + 0.3, top + 0.2, 0, 0.42, 0.5, 'rust');
  // Two stiff legs back to ballasted sills; the third crane has lost one to a guy.
  for (const s of [-1, 1]) {
    const foot: P3 = [-3.95, 0.6, s * 2.95];
    m.beam([mastX, 0.34, s * 0.6], [foot[0], 0.34, foot[2]], 0.24, skin);
    m.box(foot[0] + 0.05, 0.42, foot[2], 1.1, 0.36, 1.1, 'concrete');
    const blocks = v === 2 && s > 0 ? 1 : 3;
    for (let i = 0; i < blocks; i++)
      m.tilt(
        'box',
        [foot[0] + 0.06, 0.79 + i * 0.37, foot[2]],
        [0.96 - i * 0.04, 0.35, 0.92],
        [0, roll(-0.07, 0.07), 0],
        'concrete',
      );
    if (v === 2 && s > 0) {
      m.beam([mastX, top, 0.2], [foot[0], 0.95, foot[2] - 0.2], 0.05, 'iron');
      m.beam(
        [mastX, top - 0.2, 0.2],
        [foot[0] + 0.2, 0.95, foot[2]],
        0.05,
        'iron',
        true,
      );
    } else
      m.lattice(
        [foot[0] + 0.1, 0.9, foot[2] - s * 0.05],
        [mastX - 0.1, top - 0.15, s * 0.25],
        0.42,
        8,
        skin,
        {
          chord: 0.075,
          web: 0.045,
          foot: 0.08,
          head: 0.08,
          ties: false,
          oneSide: true,
        },
      );
  }
  // Jib, buckled near its head on the second crane.
  const heel: P3 = [mastX + 0.75, 0.95, 0];
  if (v === 1) {
    const knee: P3 = [2.2, 7.9, 0.15];
    m.lattice(heel, knee, 0.72, 8, skin, { chord: 0.09, foot: 0.14 });
    m.lattice(knee, tip, 0.6, 3, skin, {
      chord: 0.09,
      head: 0.5,
      skip: (i) => i === 0,
    });
    m.beam([1.9, 8.3, 0.4], [2.9, 7.4, 0.5], 0.07, 'rust', true);
  } else
    m.lattice(heel, tip, 0.74, 12, skin, {
      chord: 0.09,
      foot: 0.1,
      head: 0.16,
      skip: (i, f) => i === 7 && f < 0,
    });
  m.rod('z', heel[0], heel[1], 0, 0.22, 1.1, 'iron');
  m.rod('z', tip[0] + 0.12, tip[1] + 0.2, 0, 0.5, 0.16, 'iron');
  for (const s of [-1, 1]) {
    m.beam(
      [mastX + 0.3, top + 0.3, s * 0.16],
      [tip[0], tip[1] + 0.32, s * 0.12],
      0.04,
      'iron',
    );
    m.box(
      tip[0] + 0.08,
      tip[1] + 0.16,
      s * 0.13,
      0.36,
      0.52,
      0.05,
      'rust',
      true,
    );
    m.beam(
      [mastX + 0.4, 1.5, s * 0.1],
      [mastX + 0.45, top, s * 0.12],
      0.035,
      'iron',
      true,
    );
  }
  hookBlock(m, tip[0] + 0.1, 0, tip[1] + 0.1, v === 2 ? 7.2 : 2.6, 0.9);
  // Winch deck behind the mast, sheltered on two of the cranes.
  m.box(mastX - 1.35, 0.6, 0, 1.6, 0.14, 2.3, 'iron');
  for (const s of [-1, 1])
    m.box(mastX - 1.35, 0.28, s * 0.9, 1.4, 0.56, 0.18, skin, true);
  m.group([mastX - 1.35, 0.66, 0], [0, Math.PI / 2, 0], (g) =>
    hoist(g, 1.7, 0.86, roll),
  );
  if (v !== 2) {
    for (const x of [-1.98, -0.72])
      for (const z of [-1.08, 1.08])
        m.box(mastX + x, 1.6, z, 0.09, 1.95, 0.09, 'iron');
    m.tilt(
      'box',
      [mastX - 1.35, 2.66, 0],
      [1.6, 0.05, 2.5],
      [0, 0, 0.13],
      'rust',
    );
    m.box(mastX - 2.02, 1.75, 0, 0.04, 1.5, 2.1, 'rust');
    if (v === 0) m.box(mastX - 1.35, 1.9, -1.12, 1.25, 1.2, 0.04, 'steel');
  }
  // Control levers on a bracket from the mast.
  m.box(mastX - 0.36, 1.04, 0.63, 0.1, 0.07, 0.4, 'iron', true);
  for (let i = 0; i < 4; i++)
    m.beam(
      [mastX - 0.5 + i * 0.02, 1.5, 0.5 + i * 0.07],
      [mastX - 0.35, 1.05, 0.55 + i * 0.07],
      0.03,
      'galvanized',
      true,
    );
  cagedLadder(m, mastX, 0.5, 0.75, top - 0.4, 0);
};
const gantryCrane: Build = (m, v, roll) => {
  const skin: Recipe = v === 1 ? 'rust' : 'steel',
    under = 24.2,
    over = 26.3;
  for (const s of [-1, 1]) {
    const x = s * 10.4;
    // Travelling sill with paired wheels.
    m.box(x, 1.05, 0, 0.9, 0.7, 3.14, skin);
    for (const z of [-1.05, 1.05]) {
      for (const q of [0.4, 1.2])
        m.add('cylinderX', x, 0.35, Math.sign(z) * q, 0.16, 0.7, 0.7, 'iron');
      m.box(x, 0.62, z * 0.78, 0.5, 0.34, 1.1, 'iron');
      m.box(x + s * 0.28, 0.5, z * 0.78, 0.08, 0.5, 0.94, 'rust', true);
    }
    m.box(x, 0.42, 1.45, 0.12, 0.36, 0.1, 'rust', true);
    if (s < 0) {
      // Fixed leg: a pair of raking box columns with X bracing.
      for (const z of [-1, 1]) {
        m.beam([x, 1.3, z * 1.18], [x, under + 0.2, z * 0.92], 0.52, skin);
        m.beam([x, 13, z * 1.05], [x + 3.2, under + 0.1, z * 0.92], 0.26, skin);
        m.rivets(
          [x - 0.28, 2, z * 1.17],
          [x - 0.28, under - 1, z * 0.93],
          7,
          0.07,
        );
      }
      for (let i = 0; i < 6; i++) {
        const y = 1.6 + i * 3.75;
        if (v === 1 && i === 3) {
          m.beam([x, y, -1.1], [x + 0.35, y + 1.6, 0.5], 0.14, 'rust');
          continue;
        }
        m.beam([x, y, -1.1], [x, y + 3.6, 1.02], 0.14, skin);
        m.beam([x, y, 1.1], [x, y + 3.6, -1.02], 0.13, skin, true);
        m.box(x, y, 0, 0.2, 0.2, 2.1, skin, true);
      }
      // The cage stops under the girder; the ladder runs on between its webs.
      cagedLadder(m, x - 0.62, 0.35, 1.5, over + 1.1, under - 0.2);
      for (let y = 4; y < under; y += 5)
        m.box(x - 0.435, y, 0.25, 0.83, 0.08, 0.2, 'iron');
    } else
      m.lattice([x, 1.3, 0], [x, under + 0.1, 0], 1, 13, skin, {
        depth: 2.1,
        chord: 0.2,
        web: 0.09,
        foot: 0.1,
      });
  }
  if (v === 2) {
    // Plate girders with stiffeners.
    for (const z of [-0.95, 0.95]) {
      m.box(0, (under + over) / 2, z, 24.1, over - under, 0.09, skin);
      for (const y of [under, over]) m.box(0, y, z, 24.14, 0.09, 0.42, 'iron');
      for (let i = 0; i < 15; i++)
        m.box(
          -11.4 + i * 1.63,
          (under + over) / 2,
          z * 1.09,
          0.08,
          over - under - 0.1,
          0.12,
          'iron',
          true,
        );
    }
    for (let i = 0; i < 9; i++)
      m.box(-11.4 + i * 2.85, under + 0.4, 0, 0.16, 0.5, 1.8, 'iron');
  } else {
    m.lattice(
      [-12.03, (under + over) / 2, 0],
      [12.03, (under + over) / 2, 0],
      over - under,
      14,
      skin,
      {
        depth: 2,
        chord: 0.17,
        web: 0.09,
        ties: false,
        skip: (i, f) => v === 1 && i === 9 && f === 1,
      },
    );
    for (const s of [-1, 1])
      m.box(s * 10.4, under - 0.02, 0, 1.3, 0.3, 2.3, 'iron');
  }
  // Trolley rails, trolley and winch house.
  for (const z of [-0.92, 0.92])
    m.box(0, over + 0.14, z, 23.6, 0.2, 0.12, 'iron');
  const at = [3.4, -4.2, 6.6][v]!;
  m.box(at, over + 0.62, 0, 3, 0.26, 2.3, 'iron');
  for (const x of [-1.1, 1.1])
    for (const z of [-0.92, 0.92])
      m.rod('z', at + x, over + 0.42, z, 0.4, 0.14, 'rust');
  if (v === 1) {
    // House sheets gone: bare frame around the hoist.
    m.group([at, over + 0.75, 0], [0, 0, 0], (g) => hoist(g, 2.2, 1, roll));
    for (const x of [-1.35, 1.35])
      for (const z of [-1.05, 1.05])
        m.box(at + x, over + 1.65, z, 0.1, 1.9, 0.1, 'iron');
    m.tilt(
      'box',
      [at - 0.6, over + 2.62, 0],
      [1.9, 0.06, 2.3],
      [0, 0, 0],
      'rust',
    );
    for (const z of [-1.05, 1.05])
      m.box(at, over + 2.55, z, 2.8, 0.1, 0.1, 'iron');
  } else {
    m.box(at, over + 1.5, 0, 2.7, 1.5, 2.1, 'steel');
    m.add('prismX', at, over + 2.5, 0, 3, 0.5, 2.45, 'rust');
    for (const x of [-0.8, 0, 0.8])
      m.box(at + x, over + 1.7, 1.07, 0.5, 0.5, 0.05, 'glass', true);
    for (let i = 0; i < 8; i++)
      m.box(
        at - 1.25 + i * 0.36,
        over + 1.5,
        -1.06,
        0.06,
        1.46,
        0.05,
        'iron',
        true,
      );
    m.box(at + 1.37, over + 1.3, 0.3, 0.05, 1.1, 0.7, 'iron', true);
  }
  m.box(at, under - 0.35, 0, 0.8, 0.3, 0.8, 'iron');
  m.beam([at, under - 0.2, 0], [at, over + 0.6, 0], 0.3, 'iron');
  if (v === 1) {
    // Hook gone; one frayed fall left swinging.
    m.beam([at, under - 0.4, 0.1], [at + 0.7, 12.5, 0.2], 0.07, 'iron');
    m.beam([at, under - 0.4, -0.1], [at - 0.2, 19, -0.1], 0.07, 'iron');
  } else hookBlock(m, at, 0, under - 0.4, v ? 14 : 6.5, 1.9);
  // Walkway along one flange, cab slung below the fixed end.
  m.box(-1.4, over + 0.105, 1.32, 20, 0.13, 0.5, 'galvanized');
  railing(
    m,
    [-11.2, over + 0.17, 1.52],
    [8.5, over + 0.17, 1.52],
    14,
    4 + v * 3,
  );
  m.group([-7.2, under - 2.75, 0.1], [0, v === 1 ? 0.04 : 0, 0], (g) =>
    cab(g, 1.9, 2.3, 1.9, v, skin),
  );
  for (const x of [-0.8, 0.8])
    m.box(-7.2 + x, under - 0.3, 0, 0.12, 0.8, 1.7, 'iron');
  m.box(-8.9, under - 2.7, 0.1, 1.7, 0.08, 0.7, 'galvanized');
  railing(m, [-9.7, under - 2.66, 0.44], [-8.2, under - 2.66, 0.44], 3);
};
const overheadCrane: Build = (m, v, roll) => {
  const skin: Recipe = v === 1 ? 'rust' : 'steel',
    rail = 10.3;
  for (const s of [-1, 1]) {
    const x = s * 11.55;
    // Laced stanchion, corbel and runway girder.
    for (const z of [-1.1, 1.1]) {
      m.box(x, 5, z, 0.42, 10, 0.2, skin);
      m.box(x, 0.12, z, 0.85, 0.24, 0.62, 'concrete');
      m.rivets([x - 0.32, 0.27, z + 0.22], [x + 0.32, 0.27, z + 0.22], 2, 0.07);
    }
    for (let i = 0; i < 6; i++) {
      const y = 0.6 + i * 1.55,
        f = i % 2 ? 1 : -1;
      m.beam([x, y, -f], [x, y + 1.45, f], 0.1, skin);
    }
    m.box(x, rail - 0.35, 0, 0.12, 0.62, 3.1, 'iron');
    for (const y of [rail - 0.66, rail - 0.04])
      m.box(x, y, 0, 0.44, 0.06, 3.14, 'iron');
    m.box(x, rail + 0.05, 0, 0.1, 0.12, 3.12, 'galvanized');
    for (const z of [-1.4, -0.45, 0.45, 1.4])
      m.box(x, rail - 0.35, z, 0.36, 0.54, 0.05, 'iron', true);
    // End carriage.
    m.box(x, rail + 0.5, 0, 0.5, 0.5, 2.9, skin);
    for (const z of [-1.05, 1.05])
      m.rod('x', x, rail + 0.28, z, 0.46, 0.2, 'iron');
    m.box(x + s * 0.385, rail + 0.45, 0, 0.27, 0.4, 0.6, 'rust');
  }
  const base = rail + 0.75;
  // Twin bridge girders: plate, or trussed underneath on the second crane.
  for (const z of [-0.78, 0.78]) {
    if (v === 1) {
      m.box(0, base + 0.95, z, 23.2, 0.2, 0.3, skin);
      m.box(0, base - 0.05, z, 17.5, 0.16, 0.24, skin);
      for (const s of [-1, 1]) {
        m.beam(
          [s * 8.7, base - 0.03, z],
          [s * 11.3, base + 0.85, z],
          0.17,
          skin,
        );
        m.box(s * 11.4, base + 0.45, z, 0.3, 0.9, 0.3, skin);
      }
      for (let i = 0; i < 12; i++) {
        const x = -8.7 + i * 1.45,
          f = i % 2;
        m.beam(
          [x, base + (f ? 0.9 : 0), z],
          [x + 1.45, base + (f ? 0 : 0.9), z],
          0.1,
          skin,
          z < 0,
        );
      }
    } else {
      m.box(0, base + 0.45, z, 22.9, 1.05, 0.1, skin);
      for (const y of [-0.08, 0.98])
        m.box(0, base + y, z, 23, 0.07, 0.36, 'iron');
      for (let i = 0; i < 14; i++)
        m.box(
          -10.7 + i * 1.645,
          base + 0.45,
          z * 1.1,
          0.06,
          0.98,
          0.1,
          'iron',
          true,
        );
    }
    m.box(0, base + 1.08, z, 22.8, 0.1, 0.09, 'galvanized');
  }
  const at = [-3.2, 4.6, 7.4][v]!;
  m.box(at, base + 1.34, 0, 2.5, 0.2, 2, 'iron');
  for (const x of [-0.95, 0.95])
    for (const z of [-0.78, 0.78])
      m.rod('z', at + x, base + 1.24, z, 0.32, 0.12, 'rust');
  m.group([at, base + 1.4, -0.2], [0, 0, 0], (g) => hoist(g, 2, 0.62, roll));
  m.box(at - 1, base + 1.7, 0.6, 0.4, 0.5, 0.5, 'steel');
  if (v === 2) {
    // Lifting beam with two ladle hooks.
    for (const x of [-1, 1])
      m.beam([at + x * 0.5, base + 1.3, 0], [at + x, 5.9, 0], 0.06, 'iron');
    m.box(at, 5.7, 0, 2.8, 0.42, 0.3, 'rust');
    for (const x of [-1.2, 1.2]) {
      m.box(at + x, 4.9, 0, 0.16, 1.4, 0.2, 'iron');
      m.box(at + x, 4.2, 0.2, 0.16, 0.18, 0.56, 'iron');
      m.box(at + x, 4.4, 0.42, 0.16, 0.4, 0.13, 'iron');
    }
  } else hookBlock(m, at, 0, base + 1.3, v ? 7.4 : 3.6, 1.4);
  // Walkway, cab, and the pendant cable festooned along the bridge.
  m.box(0, base + 0.2, 1.17, 22.6, 0.05, 0.68, 'galvanized');
  railing(
    m,
    [-11.2, base + 0.22, 1.48],
    [11.2, base + 0.22, 1.48],
    14,
    [6, 10, 2][v]!,
    0.95,
  );
  for (let i = 0; i < 8; i++)
    m.beam(
      [-10.5 + i * 3, base + 0.15, 0.85],
      [-10.5 + i * 3, base + 0.15, 1.45],
      0.07,
      'iron',
      true,
    );
  m.group([-8.9, base - 2.45, 0], [0, 0, 0], (g) =>
    cab(g, 1.8, 2.2, 1.9, v, skin),
  );
  for (const x of [-9.6, -8.2])
    for (const z of [-0.78, 0.78])
      m.box(x, base - 0.2, z, 0.1, 0.5, 0.1, 'iron');
  // It starts clear of the cab roof.
  for (let i = 0; i < 9; i++) {
    const x = -7.8 + i * 1.15,
      drop = 0.5 + roll(0, 0.25);
    m.beam(
      [x, base - 0.1, -0.88],
      [x + 0.57, base - drop, -0.88],
      0.035,
      'rubber',
      true,
    );
    m.beam(
      [x + 0.57, base - drop, -0.88],
      [x + 1.15, base - 0.1, -0.88],
      0.035,
      'rubber',
      true,
    );
  }
};
const winch: Build = (m, v, roll) => {
  // Skid of two channels and ties.
  for (const s of [-1, 1]) {
    m.box(0, 0.09, s * 0.71, 2, 0.16, 0.1, 'iron');
    m.box(0, 0.175, s * 0.71, 1.96, 0.03, 0.17, 'iron', true);
    m.box(s * 0.72, 0.1, 0, 0.12, 0.13, 1.4, 'iron');
    m.rivets([-0.85, 0.2, s * 0.71], [0.85, 0.2, s * 0.71], 4, 0.05);
  }
  m.box(0, 0.19, 0.08, 1.8, 0.03, 1.3, 'rust');
  const y = 0.76,
    z = -0.14;
  // Side frames, drum and flanges.
  for (const s of [-1, 1]) {
    m.add('taper', s * 0.66, 0.5, z, 0.08, 0.66, 0.98, 'steel');
    m.box(s * 0.66, y + 0.05, z, 0.14, 0.24, 0.26, 'iron');
    m.rod('x', s * 0.5, y, z, 0.98, 0.05, 'iron');
    m.rivets([s * 0.72, 0.3, z - 0.34], [s * 0.72, 0.3, z + 0.34], 3, 0.045);
  }
  m.rod('x', 0, y, z, 0.1, 1.76, 'galvanized');
  m.rod('x', 0, y, z, v === 2 ? 0.44 : 0.52, 0.98, 'rust');
  const turns = v === 2 ? 3 : 7;
  for (let i = 0; i < turns; i++)
    m.rod(
      'x',
      -0.42 + i * 0.13,
      y,
      z,
      (v === 2 ? 0.5 : 0.66) + roll(0, 0.06),
      0.11,
      i === 3 ? 'rust' : 'iron',
      true,
    );
  // Bull gear with teeth, pinion shaft.
  m.rod('x', 0.84, y, z, 1.02, 0.08, 'iron');
  m.rod('x', 0.89, y, z, 0.3, 0.06, 'rust', true);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    m.tilt(
      'box',
      [0.84, y + Math.cos(a) * 0.53, z + Math.sin(a) * 0.53],
      [0.08, 0.07, 0.08],
      [a, 0, 0],
      'iron',
      true,
    );
  }
  m.rod('x', 0.2, 0.42, z + 0.64, 0.07, 1.5, 'galvanized');
  m.rod('x', 0.84, 0.42, z + 0.64, 0.24, 0.12, 'rust', true);
  // Band brake and lever reaching up to the full height.
  m.hoop('x', -0.6, y, z, 1.03, 0.07, 'rust');
  m.beam([-0.78, 0.19, z - 0.2], [-0.78, 1.37, z - 0.44], 0.06, 'iron');
  m.rod('y', -0.78, 1.34, z - 0.44, 0.08, 0.12, 'rubber');
  if (v === 1) {
    // Hand winch: a crank on each end of the shaft.
    for (const s of [-1, 1]) {
      const x = 0.2 + s * 0.74;
      m.tilt(
        'box',
        [x, 0.5 + s * 0.1, z + 0.64],
        [0.05, 0.42, 0.06],
        [s > 0 ? 0 : Math.PI, 0, 0],
        'iron',
      );
      m.rod(
        'x',
        x + s * 0.05 - (s > 0 ? 0.03 : 0),
        0.5 + s * 0.28,
        z + 0.64,
        0.05,
        0.14,
        'wood',
        true,
      );
    }
    m.box(-0.1, 0.46, z + 0.64, 0.12, 0.5, 0.14, 'steel', true);
  } else {
    m.rod('x', -0.18, 0.48, 0.47, 0.44, 0.72, 'steel');
    for (let i = 0; i < 5; i++)
      m.box(-0.42 + i * 0.12, 0.48, 0.47, 0.03, 0.47, 0.47, 'iron', true);
    m.box(-0.18, 0.24, 0.47, 0.6, 0.1, 0.4, 'iron');
    m.box(-0.12, 0.75, 0.47, 0.24, 0.13, 0.2, 'iron', true);
    if (v === 0) m.box(0.42, 0.42, 0.47, 0.34, 0.42, 0.36, 'rust');
  }
  // Rope paying off over the skid.
  if (v === 2) {
    let p: P3 = [-0.1, 0.55, z - 0.2];
    for (let i = 0; i < 6; i++) {
      const q: P3 = [
        -0.1 + Math.sin(i * 1.7) * 0.3,
        Math.max(0.24, 0.5 - i * 0.12),
        0.05 + i * 0.1,
      ];
      m.beam(p, q, 0.035, 'galvanized', true);
      p = q;
    }
  } else
    m.beam([0.1, y + 0.33, z], [0.16, 0.24, -0.72], 0.035, 'galvanized', true);
};
export const LIFTING: Record<string, Build> = {
  'derrick-crane': derrickCrane,
  'gantry-crane': gantryCrane,
  'overhead-crane': overheadCrane,
  winch,
};
