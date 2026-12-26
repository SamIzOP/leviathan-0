import type { Rig } from './forge-structures-kit';
export const WHEEL = 0.9;
/** Wheelset, axle boxes and what is left of them. `x` is half the gauge. */
export function wheelset(m: Rig, z: number, boxes = 1.02) {
  m.box(0, WHEEL / 2, z, boxes * 2, 0.13, 0.13, 'iron');
  for (const s of [-1, 1]) {
    // Keeps twelve sides at lod 1: a six-sided rod would rest on a flat and
    // leave the wagon hovering.
    m.add('cylinderX', s * 0.76, WHEEL / 2, z, 0.1, WHEEL, WHEEL, 'iron');
    m.rod('x', s * 0.72, WHEEL / 2, z, WHEEL + 0.06, 0.03, 'rust', true);
    m.box(s * boxes, WHEEL / 2, z, 0.2, 0.28, 0.3, 'iron');
    m.box(
      s * (boxes + 0.11),
      WHEEL / 2 - 0.03,
      z,
      0.04,
      0.17,
      0.2,
      'rust',
      true,
    );
    // Brake shoe on its hanger.
    m.box(s * 0.76, 0.52, z + 0.5, 0.1, 0.32, 0.07, 'rust', true);
    m.box(s * 0.76, 0.82, z + 0.52, 0.04, 0.36, 0.04, 'iron', true);
  }
}
/** Sleepers stacked where a wheelset has gone. */
export function crib(m: Rig, z: number, top: number) {
  const rows = Math.round(top / 0.2),
    h = top / rows;
  for (let i = 0; i < rows; i++)
    for (const s of [-1, 1])
      if (i % 2) m.box(s * 0.7, (i + 0.5) * h, z, 0.24, h - 0.01, 0.95, 'wood');
      else
        m.box(
          0,
          (i + 0.5) * h,
          z + s * 0.32,
          1.9 + s * 0.12,
          h - 0.01,
          0.24,
          'wood',
        );
}
/** Diamond-frame bogie; `gone` (-1 or 1) drops that wheelset onto a crib. */
export function bogie(m: Rig, z: number, base: number, gone = 0) {
  for (const e of [-1, 1]) {
    if (e === gone) crib(m, z + (e * base) / 2, 0.6);
    else wheelset(m, z + (e * base) / 2);
  }
  for (const s of [-1, 1]) {
    const x = s * 1.02,
      half = base / 2;
    m.box(x, 0.68, z, 0.12, 0.13, base + 0.5, 'steel');
    m.beam([x, 0.61, z - half + 0.18], [x, 0.3, z - 0.24], 0.09, 'steel');
    m.beam([x, 0.61, z + half - 0.18], [x, 0.3, z + 0.24], 0.09, 'steel');
    m.box(x, 0.29, z, 0.11, 0.09, 0.6, 'steel');
    for (const q of [-0.13, 0.13])
      m.box(x, 0.48, z + q, 0.13, 0.3, 0.13, 'rust', true);
    m.rivets(
      [x + s * 0.07, 0.68, z - half - 0.1],
      [x + s * 0.07, 0.68, z + half + 0.1],
      5,
    );
  }
  m.box(0, 0.8, z, 2.16, 0.18, 0.4, 'steel');
}
/** Solebars, headstocks, buffers, couplings and brake gear up to y = 1.18. */
export function underframe(
  m: Rig,
  length: number,
  width: number,
  lostBuffer = 0,
) {
  const end = length / 2 - 0.5,
    x = width / 2 - 0.16;
  for (const s of [-1, 1]) {
    m.box(s * x, 1.03, 0, 0.09, 0.28, end * 2 - 0.14, 'steel');
    for (const y of [0.9, 1.16])
      m.box(s * (x + 0.07), y, 0, 0.08, 0.035, end * 2 - 0.16, 'rust', true);
    m.box(s * width * 0.13, 1.02, 0, 0.09, 0.22, end * 2 - 0.14, 'iron');
    // Truss rods under the middle.
    m.beam(
      [s * 0.44, 0.92, -end * 0.55],
      [s * 0.44, 0.62, -end * 0.16],
      0.05,
      'iron',
      true,
    );
    m.beam(
      [s * 0.44, 0.62, -end * 0.16],
      [s * 0.44, 0.62, end * 0.16],
      0.05,
      'iron',
      true,
    );
    m.beam(
      [s * 0.44, 0.62, end * 0.16],
      [s * 0.44, 0.92, end * 0.55],
      0.05,
      'iron',
      true,
    );
    m.box(0, 1.02, s * end, width, 0.34, 0.14, 'steel');
    m.rivets(
      [-width * 0.45, 1.12, s * (end + 0.08)],
      [width * 0.45, 1.12, s * (end + 0.08)],
      6,
    );
    for (const q of [-1, 1]) {
      const at = s * 2 + q;
      m.rod('z', q * 0.87, 1.02, s * (end + 0.16), 0.24, 0.22, 'iron');
      if (at === lostBuffer) continue;
      m.rod('z', q * 0.87, 1.02, s * (end + 0.33), 0.13, 0.26, 'galvanized');
      m.rod('z', q * 0.87, 1.02, s * (end + 0.47), 0.42, 0.06, 'rust');
    }
    // Drawhook with two hanging links.
    m.box(0, 1.02, s * (end + 0.2), 0.09, 0.14, 0.32, 'iron', true);
    m.hoop('x', 0, 0.92, s * (end + 0.32), 0.26, 0.05, 'rust');
    m.box(0, 0.7, s * (end + 0.32), 0.05, 0.26, 0.05, 'rust', true);
    m.beam(
      [0.4, 0.95, s * (end + 0.08)],
      [0.42, 0.72, s * (end + 0.2)],
      0.05,
      'rubber',
      true,
    );
    m.beam(
      [0.42, 0.74, s * (end + 0.2)],
      [0.36, 0.5, s * (end + 0.24)],
      0.05,
      'rubber',
      true,
    );
  }
  m.rod('z', -0.42, 0.8, 0.5, 0.36, 0.9, 'iron');
  m.box(0.3, 0.8, 0, 0.05, 0.05, end * 1.36, 'rust', true);
}
/** Vertical brake staff with a wheel, on a headstock. */
export function brakeStaff(m: Rig, x: number, z: number, top: number) {
  m.rod('y', x, (1 + top) / 2, z, 0.05, top - 1, 'iron');
  m.handwheel('y', x, top - 0.03, z, 0.46, 'rust');
  m.box(x, 1.3, z, 0.12, 0.06, 0.14, 'iron', true);
}
export function rungs(m: Rig, x: number, z: number, y0: number, y1: number) {
  for (const s of [-1, 1])
    m.box(x + s * 0.19, (y0 + y1) / 2, z, 0.04, y1 - y0, 0.04, 'iron', true);
  for (let y = y0 + 0.15; y < y1; y += 0.3)
    m.box(x, y, z, 0.38, 0.03, 0.03, 'iron', true);
}
