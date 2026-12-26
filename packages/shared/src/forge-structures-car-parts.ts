import type { Recipe } from './forge-data';
import { QUARTER, type Rig, type P3, type Roll } from './forge-structures-kit';
export const TYRE = 0.66;
/** Front is -z, as in the drivable cars. Lengths in metres from the middle. */
export interface Car {
  length: number;
  width: number;
  height: number;
  /** Top of doors and wings. */
  belt: number;
  axles: [number, number];
  /** Windscreen foot, roof front, roof back, back-window foot. */
  cabin: [number, number, number, number];
  pickup?: boolean;
}
export interface Damage {
  paint: Recipe;
  odd: Recipe;
  bonnet: 'shut' | 'sprung' | 'gone';
  boot: 'shut' | 'sprung' | 'gone';
  /** Side whose roof edge is crushed. */
  crushed: number;
  /** Side whose front door is missing. */
  doorless: number;
  /** Front left, front right, rear left, rear right. */
  wheels: [Wheel, Wheel, Wheel, Wheel];
}
export type Wheel = 'on' | 'flat' | 'off' | 'block';
/** Rear edge of the front door; it starts 0.42 behind the front axle. */
export const doorEnd = (c: Car) => c.axles[0] + 0.42 + (c.pickup ? 1 : 1.02);
/** Tyre and hub on an axle end, or what remains; `y` is the axle height. */
export function carWheel(
  m: Rig,
  x: number,
  z: number,
  state: Wheel,
  dia = TYRE,
  width = 0.19,
) {
  const y = dia / 2,
    s = Math.sign(x);
  if (state === 'on' || state === 'flat') {
    const sag = state === 'flat' ? 0.12 : 0,
      w = width + sag * 0.3;
    // Twelve-sided at both lods: a hexagon on its flat would hover.
    m.add(
      'cylinderX',
      x,
      y - sag * 0.48,
      z,
      w,
      dia - sag,
      dia + sag * 0.3,
      'rubber',
    );
    m.rod('x', x + s * 0.012, y, z, dia * 0.56, w + 0.01, 'rust', true);
    m.rod('x', x + s * 0.03, y, z, dia * 0.24, w, 'iron', true);
    return;
  }
  m.rod('x', x - s * 0.02, y, z, dia * 0.42, 0.14, 'rust');
  m.rod('x', x + s * 0.02, y, z, dia * 0.16, 0.14, 'iron', true);
  if (state === 'block') {
    m.box(x - s * 0.22, 0.1, z, 0.42, 0.2, 0.26, 'concrete');
    m.box(x - s * 0.2, y * 0.8, z, 0.26, y * 0.5, 0.4, 'wood');
  }
}
/** Wing-side sheet from z0 to z1 with a wheel opening cut around `axle`. */
export function flank(
  m: Rig,
  x: number,
  z0: number,
  z1: number,
  sill: number,
  belt: number,
  axle: number,
  recipe: Recipe,
) {
  const r = 0.42,
    lip = 0.74,
    s = Math.sign(x);
  if (axle - r - z0 > 0.04)
    m.box(
      x,
      (sill + belt) / 2,
      (z0 + axle - r) / 2,
      0.1,
      belt - sill,
      axle - r - z0,
      recipe,
    );
  if (z1 - axle - r > 0.04)
    m.box(
      x,
      (sill + belt) / 2,
      (z1 + axle + r) / 2,
      0.1,
      belt - sill,
      z1 - axle - r,
      recipe,
    );
  m.box(x, (lip + belt) / 2, axle, 0.1, belt - lip, r * 2, recipe);
  for (const e of [-1, 1])
    m.tilt(
      e > 0 ? 'shedS' : 'shedN',
      [x, lip - 0.1, axle + e * (r - 0.11)],
      [0.09, 0.2, 0.22],
      [0, 0, Math.PI],
      recipe,
      true,
    );
  // Dark wheel well and a rolled lip.
  m.box(x - s * 0.24, 0.55, axle, 0.36, 0.42, r * 2 - 0.02, 'iron');
  m.tilt(
    'arch',
    [x + s * 0.02, 0.545, axle],
    [r * 2 + 0.04, 0.42, 0.13],
    [0, QUARTER, 0],
    recipe,
    true,
  );
}
export function lamp(
  m: Rig,
  x: number,
  y: number,
  z: number,
  dia: number,
  lens: boolean,
) {
  m.rod('z', x, y, z, dia, 0.1, 'galvanized', true);
  m.rod('z', x, y, z - 0.012, dia * 0.78, 0.1, lens ? 'glass' : 'iron', true);
}
/** Jagged glass left along the bottom of a window opening. */
export function shards(m: Rig, a: P3, b: P3, count: number, roll: Roll) {
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      h = roll(0.03, 0.11),
      along = Math.hypot(b[0] - a[0], b[2] - a[2]) / count,
      turn = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? 0 : QUARTER;
    if (roll() < 0.3) continue;
    m.tilt(
      i % 2 ? 'shedE' : 'shedW',
      [a[0] + (b[0] - a[0]) * t, a[1] + h / 2, a[2] + (b[2] - a[2]) * t],
      [along * roll(0.6, 1), h, 0.015],
      [0, turn, 0],
      'glass',
      true,
    );
  }
}
/** Steering wheel on the end of its column: rim and one spoke. */
export function steering(
  m: Rig,
  p: P3,
  dia: number,
  tilt: number,
  recipe: Recipe,
) {
  m.tilt('tube', p, [dia, 0.03, dia], [tilt, 0, 0], recipe, true);
  m.tilt('box', p, [dia * 0.9, 0.02, 0.04], [tilt, 0, 0], 'iron', true);
}
/** Engine left in its bay: block, rocker cover, air filter, hoses, and the
 * crossmember that carries it. */
export function engine(m: Rig, y: number, z: number, scale = 1) {
  m.box(0, y, z, 0.36 * scale, 0.34 * scale, 0.62 * scale, 'iron');
  m.box(0, y - 0.2, z, 0.9, 0.16, 0.12, 'iron');
  m.box(
    0,
    y + 0.21 * scale,
    z,
    0.2 * scale,
    0.1 * scale,
    0.52 * scale,
    'rust',
    true,
  );
  m.rod(
    'y',
    0.24 * scale,
    y + 0.2 * scale,
    z - 0.1,
    0.26 * scale,
    0.12 * scale,
    'steel',
    true,
  );
  m.rod('z', 0, y, z - 0.42 * scale, 0.36 * scale, 0.05, 'rust', true);
  m.beam(
    [-0.12, y + 0.1, z - 0.2],
    [-0.3, y + 0.15, z - 0.62 * scale],
    0.06,
    'rubber',
    true,
  );
}
/** Roof panel on six posts. The crushed side drops, the other holds the height. */
export function greenhouse(
  m: Rig,
  c: Car,
  d: Damage,
  belt: number,
  w: number,
  roll: Roll,
) {
  const [foot, front, back, tail] = c.cabin,
    top = c.height - 0.05,
    inner = w / 2 - 0.2,
    edge = (s: number) => top - (s === d.crushed ? 0.3 : 0.04),
    post = d.paint;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.07),
      y = edge(s),
      rx = s * inner,
      mid = (front + back) / 2 + 0.05,
      open = s === d.doorless,
      rail = open ? doorEnd(c) : foot + 0.05,
      buckle = s === d.crushed ? 0.12 : 0;
    m.beam([x, belt, foot], [rx, y, front], 0.065, post);
    m.beam([x, belt, mid + 0.06], [rx - s * buckle * 0.5, y, mid], 0.06, post);
    m.beam([x, belt, tail], [rx, y, back], 0.09, post);
    m.box(
      x,
      belt + 0.02,
      (rail + tail - 0.05) / 2,
      0.08,
      0.05,
      tail - 0.05 - rail,
      'iron',
      true,
    );
    m.beam([rx, y, front], [rx, y, back], 0.06, post);
    if (!open)
      shards(
        m,
        [x, belt + 0.03, foot + 0.2],
        [x, belt + 0.03, mid - 0.05],
        6,
        roll,
      );
    if (s !== d.crushed)
      m.tilt(
        'box',
        [(x + rx) / 2, (belt + y) / 2, (mid + tail) / 2 - 0.05],
        [0.015, y - belt - 0.06, (back - mid) * 0.72],
        [0, 0, s * 0.24],
        'glass',
        true,
      );
  }
  const l = back - front + 0.12,
    z = (front + back) / 2;
  if (d.crushed) {
    // Creased along the middle: one half held up, one half stove in.
    const s = d.crushed,
      a = Math.atan2(0.26, inner);
    m.box(-s * inner * 0.52, top - 0.01, z, inner * 1.06, 0.05, l, d.paint);
    m.tilt(
      'box',
      [s * inner * 0.5, top - 0.15, z],
      [inner * 1.08, 0.05, l - 0.04],
      [0.04, 0, -s * a],
      d.odd,
    );
    m.tilt(
      'box',
      [0, top - 0.02, z],
      [0.14, 0.07, l * 0.9],
      [0, 0.03, 0],
      'rust',
      true,
    );
  } else {
    m.box(0, top - 0.025, z, inner * 2 + 0.06, 0.05, l, d.paint);
    m.add('vaultZ', 0, top + 0.025, z, inner * 1.94, 0.05, l - 0.05, d.paint);
  }
  // Screens: one crazed pane left, the other out.
  const pane = (z0: number, z1: number, whole: boolean, lift: number) => {
    const y1 = top - lift,
      len = Math.hypot(z1 - z0, y1 - belt);
    if (whole)
      m.tilt(
        'box',
        [0, (belt + y1) / 2, (z0 + z1) / 2],
        [inner * 2 + 0.04, len - 0.05, 0.018],
        [Math.atan2(z1 - z0, y1 - belt), 0, 0],
        'glass',
        true,
      );
    else
      shards(
        m,
        [-inner - 0.05, belt + 0.03, z0],
        [inner + 0.05, belt + 0.03, z0],
        7,
        roll,
      );
  };
  pane(foot, front, !d.crushed && d.bonnet !== 'gone', 0.04);
  pane(tail, back, !d.crushed && d.boot === 'shut', 0.04);
}
/** Load bed behind a pickup cab: plank floor, sides, dropped tailgate. */
export function bed(
  g: Rig,
  c: Car,
  d: Damage,
  back: number,
  w: number,
  roll: Roll,
) {
  const z0 = c.cabin[3] + 0.06,
    l = back - z0,
    z = (z0 + back) / 2;
  g.box(0, (0.3 + c.belt) / 2, z0 - 0.1, w - 0.16, c.belt - 0.3, 0.05, d.paint);
  g.box(0, c.belt + 0.2, z0 - 0.09, w - 0.36, 0.42, 0.05, d.paint);
  g.box(0, 0.66, z, w - 0.2, 0.05, l, 'iron');
  for (let i = 0; i < 6; i++)
    if (roll() > 0.18)
      g.box(
        -0.62 + i * 0.25,
        0.705,
        z + roll(-0.05, 0.05),
        0.22,
        0.04,
        l - 0.12,
        'wood',
        true,
      );
  for (const s of [-1, 1]) {
    g.box(s * (w / 2 - 0.05), c.belt + 0.09, z, 0.09, 0.14, l, d.paint);
    g.box(s * (w / 2 - 0.05), c.belt + 0.18, z, 0.13, 0.05, l + 0.02, d.odd);
    for (let i = 0; i < 3; i++)
      g.box(
        s * (w / 2 - 0.12),
        0.95,
        z0 + 0.2 + i * 0.62,
        0.05,
        0.5,
        0.06,
        'iron',
        true,
      );
  }
  if (d.boot === 'shut')
    g.box(0, 0.92, back - 0.04, w - 0.2, 0.46, 0.06, d.paint);
  else if (d.boot === 'sprung')
    g.tilt(
      'box',
      [0.03, 0.46, back + 0.03],
      [w - 0.24, 0.44, 0.05],
      [0.1, 0, 0.05],
      d.odd,
    );
  g.heap(
    [0, 0.74, z],
    0.5,
    l * 0.36,
    0.12,
    14,
    0.24,
    ['rust', 'iron', 'wood'],
    roll,
    true,
  );
}
