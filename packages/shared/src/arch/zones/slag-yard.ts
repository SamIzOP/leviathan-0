import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { roomFrame, wallFrame } from '../registry';
import {
  age,
  block,
  clad,
  cowl,
  off,
  pilasters,
  strip,
  ZONE,
} from './slag-kit';
/** ASH CONTROL: brick ground storey, rendered upper storey, a glazed control
 * cabin bracketed over the yard door and a slate roof with a lantern. */
export function ashControl(k: LevelKit): void {
  const { arch: a, w, d, h } = roomFrame(k, 'ash-control'),
    // Outer wall faces stand 0.3 m outside the room bounds.
    px = w / 2 + 0.3,
    pz = d / 2 + 0.3,
    n = a.face('back', pz),
    s = a.face('front', pz),
    // The rendered upper storey stands proud of the brick below.
    nUp = off(n, 0.1),
    sUp = off(s, 0.1);
  for (const f of [n, s]) {
    for (const u of [-5.3, 5.3])
      f.trim(u, 0, 5.9, 1, 0.14, 'concreteDark', { tier: 0 });
    pilasters(
      f,
      [-7.7, -2.75, 2.75, 7.7],
      [0, 6.2],
      0.8,
      0.28,
      'brickSoot',
      'concreteDark',
    );
    f.trim(0, 6.2, w + 0.6, 0.45, 0.34, 'trim', { tier: 0, tone: 1.01 });
    f.trim(0, 11.5, w + 0.6, 0.5, 0.4, 'trim', { tier: 0, tone: 0.94 });
    // Painted render over the upper storey, fallen away in places.
    f.trim(0, 6.65, w + 0.4, 4.85, 0.1, 'render', { tier: 0, tone: 0.84 });
  }
  // North door under the control cabin; nothing hangs below 4.5 m.
  const c = block(
    a,
    'cabin',
    [-4.2, 4.2],
    [4.7, 8.6],
    [-pz - 2, -pz],
    'steel',
    0.94,
  );
  a.mass('cabin-roof', 'shedS', 0, 8.6, -pz - 1, 9, 1.2, 2.6, 'iron');
  c.back.window(0, 6.1, 7.4, 1.9, 'gridLit');
  for (const u of [-3.7, -1.85, 0, 1.85, 3.7])
    c.back.trim(u, 5.9, 0.2, 2.3, 0.14, 'iron');
  c.back.trim(0, 5.7, 8.5, 0.2, 0.24, 'iron', { tier: 0 });
  c.back.trim(0, 4.7, 8.5, 0.3, 0.16, 'iron', { tier: 0 });
  c.back.text(0, 5, 6, 0.7, 'ASH CONTROL', { plate: true });
  for (const f of [c.left, c.right]) f.window(0, 6.1, 1.5, 1.9, 'grid');
  for (const x of [-3.9, 3.9]) {
    a.bar([x, 2.9, -pz], [x, 4.7, -pz - 1.8], 0.24, 'iron', { tier: 0 });
    a.trim('box', x, 2.7, -pz - 0.12, 0.4, 0.6, 0.26, 'concreteDark');
  }
  n.trim(0, 3.65, 4.9, 0.5, 0.24, 'trim');
  n.opening(-5.2, 1.6, 2, 3, 'sash', { frame: 'concrete' });
  n.opening(5.2, 1.6, 2, 3, 'sashBoarded', { frame: 'concrete' });
  nUp.opening(-6.3, 8, 1.7, 2.4, 'sashBroken', { frame: 'trim' });
  nUp.opening(6.3, 8, 1.7, 2.4, 'sash', { frame: 'trim' });
  age(nUp, [
    ['soot', 6.3, 9.8, 3, 1.7],
    ['streakA', -6.3, 6.7, 2.4, 1.1],
    ['spall', -7.2, 6.8, 1.4, 1.8],
  ]);
  n.decal(3.58, 1.1, 0.6, 1.6, 'rustStreak');
  // South door: sheet canopy on tie rods.
  s.trim(0, 3.65, 4.9, 0.5, 0.24, 'trim');
  s.trim(0, 4.5, 5.6, 0.16, 1.9, 'corrugatedDark', { tier: 0 });
  for (const x of [-2.5, 2.5])
    a.bar([x, 4.6, pz + 1.8], [x, 6.3, pz + 0.2], 0.07, 'iron');
  s.opening(-5.2, 1.6, 2, 3, 'bricked', { frame: 'concrete' });
  s.opening(5.2, 1.6, 2, 3, 'sash', { frame: 'concrete' });
  sUp.opening(0, 7.6, 2.4, 2.8, 'sashBroken', { frame: 'trim' });
  sUp.opening(-5.6, 7.6, 1.7, 2.8, 'sash', { frame: 'trim' });
  sUp.window(5.4, 7.8, 2.4, 2.4, 'louvre');
  sUp.decal(5.4, 9.6, 3.4, 1.9, 'soot');
  sUp.decal(-5.6, 6.65, 2.4, 0.75, 'streakA');
  // Sides: a stair window to the east, a chimney to the west.
  const e = a.face('right', px),
    l = a.face('left', px);
  // The tall stair window breaks through the string course and the render.
  for (const [f, runs] of [
    [
      e,
      [
        [-pz, -3.65],
        [-1.55, pz],
      ],
    ],
    [l, [[-pz, pz]]],
  ] as const) {
    f.trim(0, 0, d + 0.6, 1, 0.14, 'concreteDark', { tier: 0 });
    f.trim(0, 11.5, d + 0.6, 0.5, 0.4, 'trim', { tier: 0, tone: 0.94 });
    for (const [u0, u1] of runs) {
      const mid = (u0 + u1) / 2,
        run = u1 - u0;
      f.trim(mid, 6.2, run, 0.45, 0.34, 'trim', { tier: 0, tone: 1.01 });
      f.trim(mid, 6.65, run, 4.85, 0.1, 'render', { tier: 0, tone: 0.84 });
    }
  }
  e.opening(-2.6, 2, 1.6, 7, 'sashBroken', {
    arched: true,
    frame: 'concrete',
    proud: 0.2,
  });
  e.opening(2.6, 2, 2, 2.8, 'bricked', { frame: 'concrete' });
  off(e, 0.1).opening(2.6, 7.6, 1.7, 2.8, 'sash', { frame: 'trim' });
  off(e, 0.1).decal(2.6, 6.65, 2.4, 0.75, 'streakB');
  l.mass('flue', 'box', -2.8, 0, 2, 19.4, 1, 'brickSoot');
  a.trim('box', -px - 0.5, 19.4, -2.8, 1.5, 0.4, 2.5, 'concreteDark', {
    tier: 0,
  });
  for (const z of [-3.3, -2.3])
    a.trim('frustum:0.75', -px - 0.5, 19.8, z, 0.6, 1.1, 0.6, 'rust', {
      tier: 0,
    });
  l.opening(2.6, 2, 2, 2.8, 'sashBoarded', { frame: 'concrete' });
  off(l, 0.1).opening(2.6, 7.6, 1.7, 2.8, 'sash', { frame: 'trim' });
  // Roof: curb walls round the slab, slate pitch, lantern along the ridge.
  for (const z of [-pz, pz])
    a.box(
      'curb',
      0,
      h + 0.35,
      Math.sign(z) * (pz - 0.1),
      w + 0.4,
      1.1,
      0.4,
      'brickSoot',
    );
  a.mass('roof', 'prismX', 0, h + 1.45, 0, w + 1.6, 4.4, d + 1.8, 'slate');
  const top = block(
    a,
    'lantern',
    [-3.4, 2.6],
    [h + 4.2, h + 6.6],
    [-1.6, 1.6],
    'corrugatedDark',
    1.28,
  );
  a.mass('lantern-roof', 'prismX', -0.4, h + 6.6, 0, 6.8, 1.1, 4, 'iron');
  for (const f of [top.back, top.front])
    strip(f, 0, h + 5, ['louvre', 'louvre', 'sashBroken'], 1.5, 1.3, 0.3);
  clad(top, ['left', 'right'], 1.6, 'iron');
  cowl(a, 5.6, h + 5.5, 0, 1.3);
  for (const x of [-5.4, 5])
    a.trim('box', x, h + 3.28, -3.95, 2.6, 0.1, 2.2, 'rust', {
      rx: -Math.atan(4.4 / 6.9),
      tier: 0,
    });
}
/** Yard floor: coping and drains round the sunken yard, buried sidings, ash
 * heaps and the machines that explain the buildings beside them. */
export function yard(k: LevelKit): void {
  const a = wallFrame(k, 'slag/yard', ZONE, 0, 0, 0);
  coping(a);
  // Siding let into the paving: from the load-out bays to the bunkers.
  for (const [x0, x1, z] of [
    [-30, -46, -100.6],
    [31, 47, -46.8],
  ] as const)
    for (const s of [-0.75, 0.75])
      a.trim(
        'box',
        (x0 + x1) / 2,
        0,
        z + s,
        Math.abs(x1 - x0),
        0.06,
        0.12,
        'rust',
      );
  for (const [x, z, w, d] of [
    [-31.2, -48, 0.9, 7],
    [29.6, -48, 0.9, 7],
    [29.6, -76, 0.9, 7],
    [-31.4, -80, 0.9, 5],
    [0, -21, 7, 0.9],
    [44, -21.4, 8, 0.9],
    [-46.6, -55, 0.9, 7],
    [-17, -94.9, 7, 0.9],
  ] as const)
    a.stain(x, 0, z, w, d, 'grille');
  for (const [x, z, w, d, tile, spin] of [
    [-34, -58, 9, 7, 'oilA', 0.3],
    [-24, -89, 8, 5, 'oilB', 1.1],
    [18, -90, 9, 6, 'oilB', 0.7],
    [34, -62, 6, 10, 'damp', 0.2],
    [8, -29, 10, 6, 'damp', 0.5],
    [-22, -19, 9, 6, 'oilB', 0],
    [22, -19, 9, 6, 'oilB', 0.4],
    [42, -87, 9, 7, 'oilA', 1.4],
    [-52, -50, 8, 9, 'oilB', 0.9],
    [-6, -39, 7, 6, 'crack', 0.9],
  ] as const)
    a.stain(x, 0, z, w, d, tile, { spin });
  // Ash heaps against walls: low cones, ankle deep.
  for (const [x, z, r] of [
    [-55.8, -62.5, 3.4],
    [-55.8, -67.4, 2.6],
    [11, -102.6, 3],
    [19, -102.6, 2.4],
    [-53.6, -82.8, 3],
    [-53.6, -77.2, 2.4],
  ] as const)
    a.trim('cone', x, 0, z, r, 0.34, r, 'concreteDark', { tone: 0.68 });
  a.model('digger', 'excavator-wreck', -51, 0, -98.6, {
    quarter: 1,
    tint: 0.2,
  });
  a.model('pot', 'slag-pot', -24.8, 0, -42.8, { tint: 0.15 });
  a.model('pot', 'slag-pot', -52, 0, -43.6, { tint: 0.15 });
  a.model('girders', 'girder-stack', 30.4, 0, -101.4, { tint: 0.2 });
  a.model('winch', 'winch', -50.8, 0, -70.6, { tint: 0.2 });
  a.model('switchgear', 'transformer-bank', 30, 0, -21.6, { tint: 0.2 });
  a.model('truck', 'burnt-truck', 48.6, 0, -25.6, { quarter: 1, tint: 0.15 });
  a.model('exchanger', 'heat-exchanger', -54.6, 0, -36, { tint: 0.2 });
}
/** Stone coping round the sunken yard, with hazard paint at the open edges. */
function coping(a: Arch) {
  for (const s of [-1, 1]) {
    a.trim('box', s * 20.35, 0, -60, 0.7, 0.1, 30, 'concreteDark', { tier: 0 });
    a.trim('box', 0, 0, -60 + s * 15.35, 41.4, 0.1, 0.7, 'concreteDark', {
      tier: 0,
    });
  }
  for (const [u, z] of [
    [-4, -75],
    [4, -75],
    [-4, -45],
    [4, -45],
  ] as const)
    a.stain(u, 0.1, z + (z < -60 ? -0.36 : 0.36), 5, 0.6, 'hazard');
}
