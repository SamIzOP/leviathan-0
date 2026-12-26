import type { Recipe } from './forge-data';
import {
  QUARTER,
  type Rig,
  type Build,
  type Roll,
} from './forge-structures-kit';
import { carWheel, engine, steering } from './forge-structures-car-parts';
/** Lorry axle: springs, tube and two to four rims. `kind` 0 tyre, 1 bare rim,
 * 2 hub only. */
function axle(
  m: Rig,
  z: number,
  half: number,
  dia: number,
  kind: [number, number],
  twin: boolean,
) {
  const y = dia / 2;
  m.rod('x', 0, y, z, 0.13, half * 2 - 0.1, 'iron');
  if (twin) m.add('ball', 0, y, z, 0.42, 0.42, 0.42, 'iron', true);
  for (const s of [-1, 1]) {
    const k = kind[s < 0 ? 0 : 1];
    for (let i = 0; i < 3; i++)
      m.box(
        s * 0.46,
        y + 0.1 + i * 0.035,
        z,
        0.08,
        0.03,
        0.95 - i * 0.22,
        'rust',
        true,
      );
    for (const q of twin ? [0, 0.25] : [0]) {
      const x = s * (half - 0.12 - q);
      if (k === 0) carWheel(m, x, z, q ? 'on' : 'flat', dia, 0.21);
      else if (k === 1) {
        // Burnt off to the steel: a rim with its disc, standing on the ground.
        // Far off a round plate with the disc on both faces; a six-sided tube
        // would hover.
        const r = dia * 0.36;
        if (m.lod) m.add('cylinderX', x, r, z, 0.2, r * 2, r * 2, 'rust');
        else m.hoop('x', x, r, z, r * 2, 0.2, 'rust', false);
        m.rod(
          'x',
          m.lod ? x : x - s * 0.02,
          r,
          z,
          dia * 0.6,
          m.lod ? 0.21 : 0.05,
          'iron',
        );
        m.rod('x', x, r, z, dia * 0.22, 0.16, 'rust', true);
      } else if (!q) m.rod('x', x, y, z, dia * 0.4, 0.16, 'rust');
    }
    if (k === 2) {
      m.box(s * (half - 0.45), 0.08, z, 0.5, 0.16, 0.36, 'wood');
      m.box(s * (half - 0.42), y * 0.62, z, 0.3, y * 0.75, 0.3, 'wood');
    }
  }
}
function chassis(m: Rig, y: number, z0: number, z1: number) {
  for (const s of [-1, 1]) {
    m.box(s * 0.44, y, (z0 + z1) / 2, 0.09, 0.2, z1 - z0, 'iron');
    m.rivets([s * 0.5, y, z0 + 0.4], [s * 0.5, y, z1 - 0.3], 8, 0.04);
  }
  for (let i = 0; i < 5; i++)
    m.box(
      0,
      y,
      z0 + 0.15 + (i * (z1 - z0 - 0.3)) / 4,
      0.86,
      0.12,
      0.09,
      'iron',
      i % 4 !== 0,
    );
  m.rod(
    'z',
    0.05,
    y - 0.12,
    (z0 + z1) / 2,
    0.09,
    (z1 - z0) * 0.5,
    'rust',
    true,
  );
}
/** Open cab shell: panels to the belt, posts, scuttle, roof, seat and wheel. */
function cab(
  m: Rig,
  z0: number,
  z1: number,
  w: number,
  y0: number,
  belt: number,
  top: number,
  paint: Recipe,
  doors: [boolean, boolean],
  sag: number,
) {
  const x = w / 2 - 0.05,
    rake = 0.16;
  // Floor inside the walls, clear of their outer faces and lower edges.
  m.box(0, y0 + 0.045, (z0 + z1) / 2, w - 0.06, 0.07, z1 - z0 - 0.04, 'iron');
  m.box(0, (y0 + belt) / 2, z0 + 0.04, w - 0.14, belt - y0, 0.07, paint);
  m.box(
    0,
    (y0 + belt + 0.1) / 2,
    z1 - 0.03,
    w - 0.04,
    belt + 0.1 - y0,
    0.06,
    paint,
  );
  m.box(0, top - 0.13, z1 - 0.03, w - 0.08, 0.2, 0.06, paint);
  for (const s of [-1, 1]) {
    const lift = top - (s > 0 ? sag : 0);
    if (doors[s < 0 ? 0 : 1]) {
      m.box(
        s * x,
        (y0 + belt) / 2,
        (z0 + z1) / 2,
        0.08,
        belt - y0 - 0.04,
        z1 - z0 - 0.14,
        paint,
      );
      m.box(
        s * (x + 0.05),
        belt - 0.2,
        z1 - 0.32,
        0.03,
        0.04,
        0.16,
        'galvanized',
        true,
      );
      m.box(
        s * (x + 0.042),
        (y0 + belt) / 2,
        z1 - 0.14,
        0.012,
        belt - y0 - 0.06,
        0.02,
        'iron',
        true,
      );
    }
    m.box(s * x, y0 + 0.02, (z0 + z1) / 2, 0.12, 0.1, z1 - z0 - 0.04, 'rust');
    m.beam(
      [s * x, belt - 0.05, z0 + 0.05],
      [s * (x - 0.05), lift, z0 + rake],
      0.07,
      paint,
    );
    m.beam(
      [s * x, y0 + 0.1, z1 - 0.04],
      [s * (x - 0.03), lift, z1 - 0.06],
      0.09,
      paint,
    );
  }
  const l = z1 - z0 - rake + 0.16,
    z = (z0 + rake + z1) / 2 - 0.02,
    tilt = Math.atan2(sag, w - 0.1);
  m.tilt(
    'box',
    [0, top - sag / 2 + 0.01, z],
    [w - 0.04, 0.05, l],
    [0, 0, -tilt],
    paint,
  );
  m.tilt(
    'vaultZ',
    [0, top - sag / 2 + 0.07, z],
    [w - 0.12, 0.08, l - 0.05],
    [0, 0, -tilt],
    paint,
  );
  m.box(0, y0 + 0.255, z1 - 0.42, w - 0.4, 0.35, 0.46, 'iron');
  m.box(0, y0 + 0.73, z1 - 0.16, w - 0.42, 0.6, 0.1, 'iron');
  m.box(0, belt - 0.04, z0 + 0.16, w - 0.2, 0.16, 0.2, 'iron');
  steering(m, [-0.42, belt + 0.06, z0 + 0.42], 0.46, 0.75, 'iron');
  m.beam(
    [-0.42, belt + 0.06, z0 + 0.42],
    [-0.42, y0 + 0.4, z0 + 0.12],
    0.04,
    'iron',
    true,
  );
  for (let i = 0; i < 6; i++)
    m.tilt(
      'box',
      [-0.6 + i * 0.24, y0 + 0.47, z1 - 0.42],
      [0.03, 0.1, 0.4],
      [0.2 * (i % 3) - 0.2, 0.3, 0.2],
      'rust',
      true,
    );
}
/** Plank platform on bearers with side and end boards that may be missing. */
function platform(
  m: Rig,
  z0: number,
  z1: number,
  w: number,
  y: number,
  warp: number,
  keep: [number, number, number],
  wood: Recipe,
  roll: Roll,
) {
  const l = z1 - z0,
    z = (z0 + z1) / 2;
  for (let i = 0; i < 5; i++)
    m.tilt(
      'box',
      [0, y - 0.1, z0 + 0.2 + (i * (l - 0.4)) / 4],
      [w - 0.06, 0.12, 0.1],
      [0, 0, warp * (i - 2) * 0.5],
      'iron',
      i % 2 === 1,
    );
  for (const s of [-1, 1])
    m.box(s * (w / 2 - 0.03), y - 0.02, z, 0.06, 0.14, l, 'rust');
  m.box(0, y - 0.02, z0 + 0.03, w, 0.14, 0.06, 'rust');
  m.box(0, y - 0.02, z1 - 0.03, w, 0.14, 0.06, 'rust');
  if (m.lod) m.box(0, y, z, w - 0.14, 0.04, l - 0.1, wood);
  for (let i = 0; i < 9; i++) {
    const cut = roll() < 0.35 ? roll(0.2, 0.6) : 0,
      bow = roll(-1, 1) * warp;
    if (roll() < warp * 3 || m.lod) continue;
    m.tilt(
      'box',
      [
        -w / 2 + 0.16 + (i * (w - 0.3)) / 8,
        y + 0.02 + Math.abs(bow) * 0.4,
        z - (cut * l) / 2,
      ],
      [(w - 0.3) / 8 - 0.02, 0.045, l * (1 - cut) - 0.12],
      [bow * 0.5, 0, bow],
      wood,
    );
  }
  const board = (s: number, frac: number) => {
    if (!frac) return;
    const len = l * frac;
    for (let i = 0; i < 2; i++)
      m.box(
        s * (w / 2 - 0.02),
        y + 0.17 + i * 0.22,
        z0 + len / 2,
        0.05,
        0.2,
        len - 0.02,
        wood,
      );
    for (let i = 0; i < 4; i++)
      if ((i + 0.5) / 4 < frac)
        m.box(
          s * (w / 2 + 0.005),
          y + 0.2,
          z0 + ((i + 0.5) * l) / 4,
          0.05,
          0.5,
          0.07,
          'iron',
          true,
        );
  };
  board(-1, keep[0]);
  board(1, keep[1]);
  if (keep[2] === 1) m.box(0, y + 0.26, z1 - 0.02, w - 0.1, 0.42, 0.05, wood);
}
const smallTruck: Build = (m, v, roll) => {
  const paint: Recipe = v === 0 ? 'steel' : v === 1 ? 'tarp' : 'rust',
    front = -2.93,
    [zf, zr] = [-2.05, 1.62];
  chassis(m, 0.66, front + 0.04, 2.72);
  for (const s of [-1, 1])
    for (const z of [zf, zr]) m.box(s * 0.46, 0.5, z, 0.08, 0.2, 0.1, 'iron');
  axle(m, zf, 1.02, 0.78, v === 0 ? [2, 0] : v === 1 ? [0, 0] : [0, 2], false);
  axle(m, zr, 1.06, 0.82, v === 2 ? [2, 0] : [0, 0], true);
  // Semi-forward cab with a stub bonnet and separate wings.
  cab(
    m,
    -2.32,
    -1.02,
    1.96,
    0.78,
    1.42,
    2.12,
    paint,
    [v !== 0, v !== 1],
    v === 2 ? 0.26 : 0,
  );
  for (const s of [-1, 1]) {
    m.box(s * 0.92, 0.98, zf + 0.02, 0.3, 0.1, 1.02, paint);
    m.box(s * 0.92, 0.8, zf - 0.56, 0.3, 0.4, 0.12, paint);
    m.tilt(
      'box',
      [s * 0.92, 0.74, zf + 0.56],
      [0.28, 0.5, 0.06],
      [-0.3, 0, 0],
      paint,
    );
    m.tilt(
      'arch',
      [s * 0.93, 0.68, zf],
      [1.12, 0.6, 0.3],
      [0, QUARTER, 0],
      paint,
      true,
    );
    m.rod('z', s * 0.82, 1.0, front + 0.32, 0.24, 0.14, 'galvanized', true);
    m.rod(
      'z',
      s * 0.82,
      1.0,
      front + 0.31,
      0.19,
      0.14,
      s === 1 - v ? 'iron' : 'glass',
      true,
    );
    m.beam([s * 0.98, 1.4, -2.2], [s * 1.12, 1.62, -2.24], 0.03, 'iron', true);
    m.box(s * 1.1, 1.72, -2.24, 0.04, 0.24, 0.13, 'iron', true);
  }
  m.box(0, 0.98, front + 0.24, 1.3, 0.7, 0.1, paint);
  m.box(0, 1.0, front + 0.18, 1.0, 0.5, 0.04, 'iron');
  for (let i = 0; i < 6; i++)
    if (i !== v + 1)
      m.box(
        -0.42 + i * 0.168,
        1.0,
        front + 0.15,
        0.04,
        0.48,
        0.04,
        'galvanized',
        true,
      );
  if (v === 0) {
    engine(m, 0.98, -2.28, 0.72);
    m.group([0, 1.36, -2.26], [0.95, 0, 0.03], (g) =>
      g.box(0, 0.03, -0.26, 1.22, 0.05, 0.56, 'rust'),
    );
  } else
    m.tilt('box', [0, 1.36, -2.5], [1.26, 0.06, 0.56], [-0.1, 0, 0], paint);
  if (v === 1)
    for (const s of [-1, 1])
      m.tilt(
        'box',
        [s * 0.43, 1.75, -2.23],
        [0.8, 0.62, 0.016],
        [0.2, 0, 0],
        'glass',
        true,
      );
  m.tilt(
    'box',
    [0, 0.6, front + 0.01],
    [2.24, 0.18, 0.08],
    [0, 0, v === 2 ? 0.05 : 0],
    v === 2 ? 'rust' : 'galvanized',
  );
  m.box(0, 0.62, front - 0.04, 0.42, 0.11, 0.03, 'pale', true);
  m.rod('z', 0.7, 0.6, 0.25, 0.44, 0.9, 'rust');
  m.box(-0.66, 0.6, 0.2, 0.36, 0.34, 0.5, 'iron');
  // Three bodies: loaded dropside, wrecked box, warped flatbed under scrap.
  const y = 1.04,
    [b0, b1] = [-0.9, 2.95];
  // Bearers carry the body clear of the chassis.
  for (const s of [-1, 1])
    m.box(s * 0.44, 0.875, 0.95, 0.09, 0.23, 3.5, 'wood');
  if (v !== 1) {
    platform(
      m,
      b0,
      b1,
      2.24,
      y,
      v === 2 ? 0.05 : 0.01,
      v === 0 ? [1, 0.5, 1] : [0.25, 1, 0],
      'wood',
      roll,
    );
    // Headboard and ladder rack give the full height.
    for (const x of [-1, 0, 1])
      m.box(x, 1.82, b0 + 0.06, 0.07, 1.5, 0.07, 'iron');
    for (const h of [1.5, 1.95, 2.53])
      m.box(0, h, b0 + 0.06, 2.1, 0.08, 0.05, h > 2 ? 'iron' : 'wood');
    if (v === 0) {
      m.box(0.2, 1.38, 1.9, 0.9, 0.62, 0.8, 'wood');
      m.rod('y', -0.6, 1.47, 1.5, 0.56, 0.84, 'rust');
      m.rod('x', -0.45, 1.34, 0.5, 0.56, 0.84, 'iron');
      m.tilt(
        'box',
        [1.2, 0.86, 1.95],
        [0.05, 0.42, 1.8],
        [0, 0.02, 0.1],
        'wood',
      );
    } else {
      m.heap(
        [0, 1.07, 0.95],
        0.7,
        1.15,
        0.4,
        26,
        0.5,
        ['rust', 'iron', 'concrete'],
        roll,
      );
      m.tilt('box', [0.1, 1.5, 1.2], [1.2, 0.04, 2.3], [0.1, 0.3, 0.2], 'rust');
    }
  } else {
    const top = 2.55;
    m.box(0, y, (b0 + b1) / 2, 2.2, 0.14, b1 - b0, 'iron');
    for (const s of [-1, 1]) {
      const torn = s > 0;
      m.box(
        s * 1.09,
        (y + top) / 2,
        torn ? b0 + 0.95 : (b0 + b1) / 2,
        0.05,
        top - y,
        torn ? 1.9 : b1 - b0,
        'galvanized',
      );
      if (torn)
        m.tilt(
          'box',
          [1.05, 1.6, 1.95],
          [0.05, 1.1, 1.8],
          [0.08, 0.06, 0.14],
          'rust',
        );
      for (let i = 0; i < 9; i++)
        if (!torn || i < 5)
          m.box(
            s * 1.12,
            (y + top) / 2,
            b0 + 0.2 + i * 0.43,
            0.04,
            top - y - 0.1,
            0.07,
            'steel',
            true,
          );
      for (const z of [b0, b1])
        m.box(s * 1.08, (y + top) / 2, z, 0.1, top - y, 0.1, 'iron');
      m.box(s * 1.08, top, (b0 + b1) / 2, 0.1, 0.1, b1 - b0, 'iron');
    }
    m.box(0, (y + top) / 2, b0 + 0.02, 2.16, top - y, 0.05, 'galvanized');
    m.box(0, top + 0.02, b0 + 0.9, 2.14, 0.05, 1.8, 'galvanized');
    m.tilt(
      'box',
      [0.1, top - 0.36, 1.9],
      [2, 0.05, 2.1],
      [0.3, 0.05, -0.1],
      'rust',
    );
    m.tilt(
      'box',
      [-0.62, 1.78, b1 - 0.02],
      [0.92, 1.4, 0.05],
      [0, 0, 0.04],
      'rust',
    );
    m.heap([0, 1.1, 0.9], 0.7, 1.5, 0.3, 16, 0.5, ['wood', 'rust'], roll, true);
  }
  for (const s of [-1, 1]) {
    m.box(s * 0.94, 0.71, 2.34, 0.4, 0.54, 0.03, 'rubber', true);
    m.box(s * 0.86, 0.93, 2.9, 0.14, 0.1, 0.05, 'rust', true);
  }
};
const burntTruck: Build = (m, v, roll) => {
  const front = -3.02,
    [zf, zr] = [-2.2, 1.75],
    skin: Recipe = v === 1 ? 'iron' : 'rust';
  chassis(m, 0.6, front + 0.07, 2.95);
  axle(m, zf, 1.02, 0.94, v === 1 ? [1, 2] : [1, 1], false);
  axle(m, zr, 1.1, 0.94, v === 2 ? [2, 1] : [1, 1], true);
  // Bonneted cab, doors gone, roof sagged by the heat.
  cab(
    m,
    -1.62,
    -0.42,
    1.82,
    0.74,
    1.42,
    2.16,
    skin,
    [v === 2, false],
    [0.16, 0.34, 0.05][v]!,
  );
  for (const s of [-1, 1]) {
    // Swept wings with running boards.
    m.add('vaultX', s * 0.86, 1.02, zf + 0.02, 0.32, 0.22, 1.12, skin);
    m.tilt(
      'box',
      [s * 0.86, 0.82, zf + 0.66],
      [0.3, 0.05, 0.66],
      [0.62, 0, 0],
      skin,
    );
    m.box(s * 0.94, 0.6, -0.95, 0.3, 0.05, 1.1, skin);
    m.rod('z', s * 0.66, 1.14, front + 0.42, 0.24, 0.16, 'iron', true);
    m.beam(
      [s * 0.66, 1.02, front + 0.44],
      [s * 0.6, 0.8, front + 0.44],
      0.05,
      'iron',
      true,
    );
    if (v !== 2 || s < 0) m.box(s * 0.36, 1.12, -2.18, 0.04, 0.34, 1.06, skin);
  }
  m.box(0, 1.04, front + 0.34, 0.78, 0.74, 0.12, 'iron');
  m.box(0, 1.44, front + 0.34, 0.6, 0.08, 0.14, skin);
  for (let i = 0; i < 5; i++)
    m.box(
      -0.28 + i * 0.14,
      1.04,
      front + 0.27,
      0.035,
      0.68,
      0.03,
      'rust',
      true,
    );
  engine(m, 0.98, -2.1, 1);
  if (v !== 1) {
    // Bonnet sheets folded up from the centre hinge, or slid off to one side.
    m.box(0, 1.37, -2.15, 0.1, 0.05, 1.08, skin);
    m.tilt(
      'box',
      [v ? 0.36 : -0.2, v ? 1.28 : 1.4, -2.15],
      [0.44, 0.03, 1.04],
      [0, 0, v ? -0.42 : 0.16],
      skin,
    );
  } else
    m.tilt(
      'box',
      [0.5, 1.33, -2.1],
      [0.72, 0.03, 1.02],
      [0.05, 0.2, -0.5],
      'rust',
    );
  m.tilt(
    'box',
    [0, 0.62, front + 0.04],
    [1.96, 0.16, 0.08],
    [0, 0, v === 0 ? -0.07 : 0],
    'iron',
  );
  m.rod('z', -0.68, 0.62, -0.2, 0.4, 0.62, 'rust');
  // Warped platform with a few charred boards and the tilt hoops.
  const y = 1.1,
    [b0, b1] = [-0.28, 3.06];
  for (const s of [-1, 1]) m.box(s * 0.44, 0.85, 1.33, 0.09, 0.32, 3, 'iron');
  platform(
    m,
    b0,
    b1,
    2.34,
    y,
    0.12,
    [
      [0.5, 0, 0],
      [0, 0.3, 1],
      [0.75, 0.5, 0],
    ][v] as [number, number, number],
    'iron',
    roll,
  );
  for (let i = 0; i < 4; i++) {
    const z = b0 + 0.1 + (i * (b1 - b0 - 0.2)) / 3,
      lean = [0, 0.05, -0.12, 0.3][(i + v) % 4]! * (i ? 1 : 0),
      top = i === 0 ? 2.67 : 2.6 - Math.abs(lean) * 0.6;
    if ((i === 2 && v === 1) || (i === 3 && v === 2)) {
      m.beam([-1.1, y, z], [-1.02, 1.95, z - 0.2], 0.055, 'rust');
      continue;
    }
    const at = (t: number): number => Math.min(b1 - 0.04, z + lean * t);
    for (const s of [-1, 1]) {
      m.beam(
        [s * 1.12, y - 0.05, z],
        [s * 1.08, top - 0.3, at(0.8)],
        0.055,
        'rust',
      );
      m.beam(
        [s * 1.08, top - 0.3, at(0.8)],
        [s * 0.72, top, at(1)],
        0.055,
        'rust',
      );
    }
    m.beam([-0.73, top, at(1)], [0.73, top, at(1)], 0.055, 'rust');
  }
  m.beam([0, 2.64, b0 + 0.1], [0.1, 2.5, b1 - 0.4], 0.052, 'rust', true);
  if (v === 1) {
    // Tarpaulin scraps baked on to the front hoop.
    m.tilt(
      'box',
      [-0.6, 2.26, b0 + 0.13],
      [0.8, 0.8, 0.03],
      [-0.12, 0, 0.08],
      'tarp',
    );
    m.tilt(
      'box',
      [0.5, 2.44, b0 + 0.13],
      [0.5, 0.46, 0.03],
      [-0.16, 0, -0.1],
      'tarp',
      true,
    );
  }
  m.heap(
    [0, y - 0.08, 1.3],
    0.8,
    1.2,
    0.12,
    20,
    0.28,
    ['iron', 'rust'],
    roll,
    true,
  );
  m.heap([0, 0.02, 0.4], 0.8, 2, 0.02, 14, 0.18, ['iron', 'rust'], roll, true);
};
export const TRUCKS: Record<string, Build> = {
  'small-truck-wreck': smallTruck,
  'burnt-truck': burntTruck,
};
