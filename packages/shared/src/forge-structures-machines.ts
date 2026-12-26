import type { Recipe } from './forge-data';
import { QUARTER, type Build, type P3 } from './forge-structures-kit';
/** Engine lathe, spindle along x, operator at +z. */
const lathe: Build = (m, v, roll) => {
  const paint: Recipe = v === 2 ? 'rust' : 'steel',
    way = 0.86;
  // Cast pedestals under a slotted bed, chip tray between them.
  for (const [x, w, d] of [
    [-1.12, 0.84, 0.66],
    [1.2, 0.56, 0.6],
  ] as const) {
    m.box(x, 0.33, 0, w, 0.6, d, paint);
    m.box(x, 0.03, 0, w + 0.1, 0.06, d + 0.1, 'iron');
    m.box(x, 0.36, d / 2 + 0.012, w * 0.6, 0.38, 0.025, 'iron', true);
    m.box(x + w * 0.2, 0.36, d / 2 + 0.03, 0.03, 0.1, 0.02, 'galvanized', true);
  }
  m.box(0, 0.635, 0.02, 3.0, 0.03, 0.86, 'iron');
  for (const s of [-1, 1])
    m.box(0, 0.665, 0.02 + s * 0.42, 3.0, 0.07, 0.025, 'iron', true);
  for (const s of [-1, 1]) {
    m.box(0.12, 0.75, s * 0.14, 2.86, 0.2, 0.1, paint);
    m.add(
      'prismX',
      0.42,
      way + 0.012,
      s * 0.14,
      2.2,
      0.04,
      0.06,
      'galvanized',
      true,
    );
  }
  for (let i = 0; i < 6; i++)
    m.box(-0.5 + i * 0.38, 0.75, 0, 0.06, 0.14, 0.2, paint, true);
  // Headstock with speed levers; the third machine has its gear cover off.
  m.add('bevel', -1.02, 1.12, 0, 0.8, 0.54, 0.5, paint);
  m.box(-1.02, 1.405, 0, 0.66, 0.03, 0.42, 'iron', true);
  for (const x of [-1.24, -1.02, -0.8]) {
    m.rod('z', x, 1.2, 0.27, 0.09, 0.06, 'iron', true);
    m.tilt(
      'box',
      [x, 1.26, 0.31],
      [0.025, 0.14, 0.025],
      [0.2, 0, roll(-0.6, 0.6)],
      'galvanized',
      true,
    );
  }
  m.box(-1.02, 1.03, 0.258, 0.5, 0.14, 0.02, 'iron', true);
  if (v === 2) {
    m.rod('x', -1.46, 1.16, 0.02, 0.36, 0.06, 'iron');
    m.rod('x', -1.49, 0.9, 0.08, 0.28, 0.05, 'galvanized');
    m.rod('x', -1.46, 0.7, -0.02, 0.22, 0.05, 'iron', true);
    m.tilt(
      'box',
      [-1.5, 0.345, 0.42],
      [0.06, 0.62, 0.36],
      [0.25, 0, 0],
      'steel',
    );
  } else {
    m.box(-1.51, 0.98, 0, 0.18, 0.86, 0.46, paint);
    m.box(-1.602, 0.98, 0, 0.02, 0.7, 0.32, 'iron', true);
  }
  // Chuck, jaws and a bar still between centres.
  m.rod('x', -0.55, 1.14, 0, 0.42, 0.14, 'iron');
  m.rod('x', -0.63, 1.14, 0, 0.26, 0.06, 'galvanized', true);
  for (let i = 0; i < 3; i++) {
    const a = 0.4 + (i * Math.PI * 2) / 3;
    m.tilt(
      'box',
      [-0.46, 1.14 + Math.cos(a) * 0.12, Math.sin(a) * 0.12],
      [0.08, 0.13, 0.06],
      [a, 0, 0],
      'galvanized',
      true,
    );
  }
  const slide = [0.12, 0.48, -0.08][v]!;
  if (v !== 2) {
    m.rod('x', 0.26, 1.14, 0, 0.09, 1.52, 'rust');
    // Tailstock with its quill and wheel.
    m.box(1.16, 0.92, 0, 0.42, 0.12, 0.4, 'iron');
    m.add('taper', 1.16, 1.1, 0, 0.36, 0.32, 0.3, paint);
    m.rod('x', 1.14, 1.14, 0, 0.2, 0.5, paint);
    m.handwheel('x', 1.4, 1.14, 0, 0.26, 'iron');
  } else m.rod('x', -0.24, 1.14, 0, 0.09, 0.5, 'rust');
  // Saddle, cross slide, tool post and apron.
  m.box(slide, 0.89, 0.02, 0.44, 0.08, 0.6, 'iron');
  m.box(slide, 0.97, 0.06, 0.2, 0.08, 0.42, 'galvanized');
  m.box(slide, 1.06, 0.1, 0.13, 0.12, 0.13, 'iron');
  m.box(slide - 0.06, 1.1, 0.04, 0.03, 0.03, 0.2, 'galvanized', true);
  m.box(slide, 0.72, 0.3, 0.46, 0.28, 0.08, paint);
  m.handwheel('z', slide - 0.12, 0.72, 0.44, 0.24, 'galvanized');
  m.rod('z', slide - 0.12, 0.72, 0.39, 0.05, 0.1, 'iron', true);
  m.handwheel('z', slide, 0.97, 0.42, 0.14, 'galvanized');
  m.rod('z', slide, 0.97, 0.34, 0.03, 0.16, 'galvanized', true);
  for (const [y, t] of [
    [0.76, 0.045],
    [0.66, 0.035],
  ] as const)
    m.rod('x', 0.1, y, 0.38, t, 2.5, 'galvanized', true);
  for (const x of [-1.1, 1.32])
    m.box(x, 0.71, 0.36, 0.08, 0.2, 0.12, 'iron', true);
  // Splash back and drive differ: line-shaft cone, or a motor and guard.
  if (v === 1) {
    m.box(-1.02, 0.52, -0.5, 0.3, 1.04, 0.1, 'iron');
    m.box(-1.02, 1.34, -0.5, 0.14, 0.72, 0.1, 'iron');
    for (let i = 0; i < 4; i++)
      m.rod(
        'x',
        -1.24 + i * 0.13,
        1.5,
        -0.42,
        0.22 + i * 0.05,
        0.12,
        i % 2 ? 'iron' : 'rust',
      );
    m.rod('x', -1.0, 1.5, -0.42, 0.06, 0.86, 'galvanized', true);
    m.tilt(
      'box',
      [-1.1, 1.34, -0.24],
      [0.09, 0.02, 0.5],
      [0.75, 0, 0],
      'rubber',
      true,
    );
    m.tilt(
      'box',
      [-1.1, 1.52, -0.17],
      [0.09, 0.02, 0.52],
      [0.5, 0, 0],
      'rubber',
      true,
    );
    m.box(-1.02, 1.67, -0.515, 0.5, 0.06, 0.23, 'iron');
  } else {
    m.box(0.3, 1.03, -0.42, 2.3, 0.76, 0.03, v === 2 ? 'galvanized' : 'steel');
    for (const x of [-0.6, 0.3, 1.2])
      m.box(x, 1.05, -0.445, 0.05, 0.72, 0.03, 'iron', true);
    m.tilt(
      'box',
      [v ? 0.6 : 0.3, 1.45, -0.38],
      [v ? 1.7 : 2.3, 0.2, 0.03],
      [v ? 0.7 : 0.42, 0, v ? 0.05 : 0],
      v === 2 ? 'galvanized' : 'steel',
    );
    // Lamp on a jointed arm holds the height.
    m.beam([-0.62, 1.38, -0.18], [-0.5, 1.66, -0.12], 0.052, 'iron');
    m.beam([-0.5, 1.66, -0.12], [-0.2, 1.62, 0.12], 0.04, 'iron', true);
    m.rod('y', -0.18, 1.55, 0.14, 0.17, 0.14, 'iron', true);
    m.rod('x', -1.12, 0.5, -0.48, 0.3, 0.46, 'iron');
    m.box(-1.12, 0.32, -0.42, 0.44, 0.06, 0.38, 'iron');
    for (let i = 0; i < 4; i++)
      m.box(-1.28 + i * 0.1, 0.5, -0.48, 0.02, 0.32, 0.32, 'steel', true);
  }
  m.box(0.9, 0.4, -0.36, 0.34, 0.46, 0.16, 'iron');
  // Swarf in the tray and a duckboard for the operator.
  m.heap(
    [0.1, 0.67, 0.08],
    0.85,
    0.26,
    0.05,
    14,
    0.13,
    ['galvanized', 'rust'],
    roll,
    true,
  );
  for (let i = 0; i < 3; i++)
    m.box(0.1, 0.07, 0.42 + i * 0.12, 1.5, 0.025, 0.09, 'wood', true);
  if (m.lod) m.box(0.1, 0.04, 0.52, 1.5, 0.08, 0.36, 'wood');
  else
    for (const x of [-0.5, 0.7])
      m.box(x, 0.029, 0.52, 0.08, 0.058, 0.36, 'wood');
};
/** Self-contained pneumatic forging hammer, dies at -x. */
const powerHammer: Build = (m, v, roll) => {
  const paint: Recipe = v === 1 ? 'rust' : 'steel',
    ram = -0.5;
  m.box(0, 0.09, 0, 2.2, 0.18, 1.8, 'concrete');
  m.box(0.34, 0.27, 0, 1.4, 0.2, 1.24, 'iron');
  for (const x of [-0.22, 0.9])
    for (const z of [-0.52, 0.52])
      m.rod('y', x, 0.41, z, 0.1, 0.1, 'rust', true);
  // Anvil block separate from the frame, scale all round it.
  m.add('taper', ram, 0.5, 0, 0.92, 0.66, 0.9, 'iron');
  m.box(ram, 0.88, 0, 0.42, 0.14, 0.44, 'rust');
  m.box(ram, 1.0, 0, 0.26, 0.12, 0.5, 'galvanized');
  // Curved C frame out of three castings.
  m.add('taper', 0.52, 1.18, 0, 1.12, 1.66, 1.02, paint);
  m.box(0.5, 1.9, 0, 0.78, 0.6, 0.72, paint);
  m.tilt('box', [0.02, 1.86, 0], [0.5, 0.62, 0.6], [0, 0, 0.62], paint);
  m.add('bevel', 0.06, 2.42, 0, 1.76, 0.72, 0.8, paint);
  m.box(0.06, 2.42, 0, 1.6, 0.4, 0.86, paint, true);
  m.rivets([0.86, 0.7, 0.485], [0.72, 1.7, 0.375], 5, 0.06);
  // Ram cylinder and compressor cylinder with bolted heads.
  m.rod('y', ram, 2.6, 0, 0.66, 1.4, paint);
  m.rod('y', ram, 1.88, 0, 0.74, 0.1, 'iron');
  m.rod('y', ram, 3.34, 0, 0.76, 0.1, 'iron');
  m.bolts('y', ram, 3.41, 0, 0.31, 8, 0.07);
  m.rod('y', 0.44, 3.05, 0, 0.74, 0.62, paint);
  m.rod('y', 0.44, 3.4, 0, 0.84, 0.1, 'iron');
  m.bolts('y', 0.44, 3.47, 0, 0.35, 8, 0.07);
  m.rod('y', 0.44, 3.52, 0, 0.18, 0.16, 'rust');
  // Air passage between the heads.
  m.rod('x', -0.04, 3.2, 0.2, 0.2, 0.5, 'rust', true);
  m.rod('x', -0.04, 2.95, -0.22, 0.16, 0.5, 'rust', true);
  // Tup, dropped on the work on the third hammer.
  const low = v === 2 ? 1.12 : 1.36;
  m.rod(
    'y',
    ram,
    (low + 0.24 + 1.9) / 2,
    0,
    0.32,
    1.9 - low - 0.1,
    'galvanized',
  );
  m.box(ram, low + 0.2, 0, 0.42, 0.2, 0.44, 'iron');
  m.box(ram, low + 0.06, 0, 0.24, 0.12, 0.48, 'galvanized');
  if (v !== 0)
    m.tilt(
      'box',
      [ram - 0.12, 1.09, 0.1],
      [0.72, 0.07, 0.09],
      [0, 0.25, 0],
      'rust',
    );
  // Flywheel and motor at the back; the wheel is guarded, bare or gone.
  if (v !== 2) {
    m.rod('z', 0.62, 1.72, -0.66, 1.02, 0.14, 'iron');
    m.hoop('z', 0.62, 1.72, -0.66, 1.06, 0.18, 'rust');
    m.rod('z', 0.62, 1.72, -0.57, 0.3, 0.46, 'rust');
  } else {
    m.rod('z', 0.62, 1.72, -0.57, 0.16, 0.48, 'galvanized');
    m.tilt(
      'cylinder',
      [0.74, 0.6, -0.72],
      [0.94, 0.12, 0.94],
      [QUARTER - 0.24, 0, 0],
      'rust',
    );
  }
  m.box(0.72, 0.42, -0.66, 0.56, 0.12, 0.42, 'iron');
  m.rod('x', 0.7, 0.66, -0.66, 0.38, 0.52, v === 1 ? 'iron' : 'steel', v === 2);
  if (v === 0) {
    m.box(0.64, 1.22, -0.8, 0.3, 1.2, 0.1, 'galvanized');
    m.rivets([0.64, 0.75, -0.86], [0.64, 1.75, -0.86], 4, 0.04);
  } else if (v === 1)
    for (const x of [0.32, 0.92])
      m.beam(
        [x, 1.6, -0.68],
        [x * 0.5 + 0.35, 0.7, -0.68],
        0.05,
        'rubber',
        true,
      );
  // Treadle loop around the anvil, control lever, oiler and plate.
  for (const s of [-1, 1])
    m.beam([0.3, 0.42, s * 0.6], [-0.98, 0.26, s * 0.62], 0.055, 'rust');
  m.box(-1.0, 0.255, 0, 0.055, 0.055, 1.28, 'rust');
  m.beam([-0.14, 2.3, 0.44], [-0.2, 1.62, 0.62], 0.045, 'galvanized', true);
  m.rod('y', -0.2, 1.6, 0.63, 0.08, 0.14, 'rubber', true);
  m.box(0.72, 2.2, 0.46, 0.24, 0.3, 0.16, 'iron', true);
  // Oil pipes up the frame, then into the compressor cylinder.
  for (let i = 0; i < 3; i++) {
    const bend: P3 = [0.31 + i * 0.13, 3.1 - i * 0.1, 0.45];
    m.beam([0.65 + i * 0.07, 2.3, 0.46], bend, 0.02, 'rust', true);
    m.beam(bend, [bend[0], bend[1], 0.33], 0.02, 'rust', true);
  }
  m.box(0.4, 1.95, 0.372, 0.34, 0.22, 0.02, 'galvanized', true);
  m.heap(
    [ram, 0.21, 0],
    0.42,
    0.72,
    0.01,
    18,
    0.12,
    ['iron', 'rust'],
    roll,
    true,
  );
  for (const s of [-1, 1])
    m.beam(
      [-0.95, 0.22, 0.72 + s * 0.03],
      [-0.2, 0.23, 0.76 - s * 0.03],
      0.03,
      'iron',
      true,
    );
};
/** Forging press: four-column hydraulic, or a flywheel crank press. */
const press: Build = (m, v, roll) => {
  const paint: Recipe = v === 1 ? 'rust' : 'steel';
  m.box(0, 0.06, 0, 2.4, 0.12, 2, 'concrete');
  if (v === 1) {
    // Straight-side frame with a crankshaft and flywheel on the end.
    for (const s of [-1, 1]) {
      m.box(-0.1 + s * 0.78, 1.42, 0, 0.36, 2.6, 1.24, paint);
      m.add('taper', -0.1 + s * 0.78, 0.4, 0, 0.56, 0.56, 1.7, paint);
      m.box(-0.1 + s * 0.78, 1.5, 0.63, 0.22, 1.7, 0.04, 'iron', true);
      m.rivets(
        [-0.1 + s * 0.92, 0.8, 0.64],
        [-0.1 + s * 0.92, 2.6, 0.64],
        7,
        0.05,
      );
      m.box(-0.1 + s * 0.52, 1.7, 0, 0.12, 1.3, 0.34, 'galvanized');
      m.rod('x', -0.1 + s * 0.8, 2.5, 0, 0.46, 0.44, 'iron', true);
    }
    m.box(-0.1, 2.72, 0, 1.92, 0.28, 1.3, paint);
    m.box(-0.1, 0.72, 0, 1.24, 0.5, 1.2, paint);
    m.box(-0.1, 1.0, 0, 1.12, 0.1, 1.1, 'iron');
    m.rod('x', 0.04, 2.36, 0, 0.2, 2.1, 'galvanized');
    m.rod('x', -0.1, 2.36, 0, 0.5, 0.26, 'iron');
    m.beam([-0.1, 2.3, 0.05], [-0.1, 1.75, 0], 0.26, 'iron');
    m.box(-0.1, 1.68, 0, 0.92, 0.46, 0.8, 'steel');
    m.box(-0.1, 1.41, 0, 0.7, 0.1, 0.6, 'iron');
    m.rod('x', 1.08, 2.32, 0, 1.3, 0.16, 'iron');
    m.hoop('x', 1.08, 2.32, 0, 1.35, 0.22, 'rust');
    m.rod('x', 1.12, 2.32, 0, 0.3, 0.16, 'rust', true);
    m.rod('x', 0.98, 0.6, -0.62, 0.42, 0.4, 'steel');
    m.box(0.98, 0.26, -0.62, 0.4, 0.28, 0.4, 'iron');
    for (const z of [-0.6, 0.55])
      m.beam(
        [1.08, 2.25, z],
        [1.08, 0.6, -0.62 + z * 0.3],
        0.04,
        'rubber',
        true,
      );
    m.box(-0.1, 2.93, 0, 0.6, 0.14, 0.5, 'iron');
  } else {
    const jam = v === 2 ? 0.07 : 0;
    m.add('bevel', -0.12, 0.44, 0, 1.96, 0.64, 1.5, paint);
    m.box(-0.12, 0.82, 0, 1.5, 0.14, 1.16, 'iron');
    for (const x of [-0.86, 0.62])
      for (const z of [-0.52, 0.52]) {
        // Four columns, one sheared on the wrecked press.
        if (v === 2 && x > 0 && z > 0) {
          m.rod('y', x, 1.05, z, 0.2, 0.7, 'galvanized');
          m.tilt(
            'cylinder',
            [x + 0.05, 2.0, z],
            [0.19, 0.44, 0.19],
            [0.05, 0, 0.09],
            'rust',
          );
        } else m.rod('y', x, 1.5, z, 0.2, 1.7, 'galvanized');
        m.rod('y', x, 0.83, z, 0.34, 0.14, 'rust', true);
        m.rod('y', x, 2.86, z, 0.32, 0.13, 'rust');
        m.rod('y', x, 2.13, z, 0.32, 0.12, 'rust', true);
      }
    m.tilt(
      'bevel',
      [-0.12, 2.5, 0],
      [2.0, 0.6, 1.42],
      [0, 0, -jam * 0.3],
      paint,
    );
    m.box(-0.12, 2.5, 0.72, 1.3, 0.3, 0.05, 'iron', true);
    m.rod('y', -0.12, 2.86, 0, 0.7, 0.26, 'iron');
    m.bolts('y', -0.12, 2.99, 0, 0.28, 8, 0.05);
    m.rod('y', -0.12, 2.0, 0, 0.42, 0.6, 'galvanized');
    const y = v === 2 ? 1.16 : 1.62;
    if (v === 2) m.rod('y', -0.12, 1.5, 0, 0.36, 0.6, 'galvanized');
    m.tilt('box', [-0.12, y, 0], [1.82, 0.24, 1.3], [0, 0, jam], paint);
    m.tilt('box', [-0.12, y - 0.18, 0], [1.2, 0.14, 0.9], [0, 0, jam], 'iron');
    if (v === 2)
      m.tilt(
        'box',
        [-0.3, 0.93, 0.2],
        [1.5, 0.05, 1.1],
        [0.02, 0.2, 0.03],
        'rust',
      );
    // Pump set, tank and pressure lines on the end.
    m.box(1.02, 0.46, -0.34, 0.32, 0.68, 0.9, 'iron');
    m.rod('z', 1.04, 0.94, -0.46, 0.28, 0.5, 'steel');
    m.box(1.02, 0.9, 0.0, 0.22, 0.2, 0.22, 'rust', true);
    m.pipe(
      [
        [1.06, 1.0, 0.02],
        [1.06, 2.94, 0.02],
        [0.2, 2.94, 0.02],
      ],
      0.07,
      'rust',
      true,
    );
    m.box(0.98, 1.3, 0.66, 0.24, 0.5, 0.2, 'steel');
    m.box(0.98, 0.58, 0.66, 0.08, 0.94, 0.08, 'iron');
    for (let i = 0; i < 3; i++)
      m.rod(
        'z',
        0.92 + (i % 2) * 0.1,
        1.2 + i * 0.1,
        0.77,
        0.05,
        0.04,
        i ? 'iron' : 'pale',
        true,
      );
    m.rod('z', 0.98, 1.65, 0.6, 0.16, 0.05, 'pale', true);
    m.beam([0.98, 1.5, 0.62], [0.98, 1.6, 0.6], 0.03, 'iron', true);
  }
  // Bolster hold-downs and scale on the slab.
  for (const s of [-1, 1])
    for (const z of [-0.8, 0.8])
      m.rod('y', -0.1 + s * 0.94, 0.16, z, 0.1, 0.12, 'rust', true);
  m.heap(
    [0.1, 0.13, 0.86],
    0.8,
    0.12,
    0.01,
    10,
    0.1,
    ['iron', 'rust'],
    roll,
    true,
  );
  if (v === 0) {
    const bars: P3[] = [
      [-0.9, 0.17, 0.9],
      [-0.6, 0.17, 0.86],
    ];
    for (const [x, y, z] of bars)
      m.tilt(
        'box',
        [x, y, z],
        [0.5, 0.08, 0.09],
        [0, 0.3 * x, 0],
        'rust',
        true,
      );
  }
};
export const MACHINES: Record<string, Build> = {
  'lathe-machine': lathe,
  'power-hammer': powerHammer,
  press,
};
