import type { LevelKit } from '../../level-kit';
import type { Arch, Tier } from '../builder';
import type { FinishName } from '../finishes';
import { landmark } from '../registry';
import { ladder, ZONE } from './slag-kit';
/** Exact octagonal prism (or battered shaft, 60% at the top) from four crossed
 * slabs. `flats` is the width across the flats at the foot. */
function octagon(
  a: Arch,
  y: number,
  flats: number,
  h: number,
  finish: FinishName,
  options: { battered?: boolean; tone?: number; tier?: Tier } = {},
) {
  for (let i = 0; i < 4; i++)
    a.trim(
      options.battered ? 'taper' : 'box',
      0,
      y,
      0,
      flats,
      h,
      flats * 0.4142,
      finish,
      { ry: (i * Math.PI) / 4, tier: options.tier ?? 0, tone: options.tone },
    );
}
/** Square foot shared by all three chimneys: damp plinth, body, weathered
 * offset and an arched flue mouth on the north (route) side. */
function foot(
  a: Arch,
  size: number,
  h: number,
  finish: FinishName,
  mouth: 'void' | 'bricked' | 'steelDoor',
) {
  a.box('plinth', 0, 0, 0, size + 0.5, 0.9, size + 0.5, 'concreteDark');
  a.box('foot', 0, 0.9, 0, size, h - 0.9, size, finish);
  const n = a.face('back', size / 2);
  n.window(0, 0.9, 2.8, 2.6, mouth);
  n.shape('archFill', 0, 3.5, 2.8, 1.4, 0.05, 'iron', { tier: 0, tone: 0.4 });
  n.shape('archRing', 0, 3.5, 4, 2, 0.32, 'brickPale', { tier: 0 });
  for (const s of [-1, 1])
    n.trim(s * 1.72, 0.9, 0.6, 2.6, 0.3, 'brickPale', { tier: 0 });
  n.decal(0, 5.2, 4.6, h - 5.2, 'soot');
  n.decal(-size / 2 + 1.4, 0.9, 2.2, 2.6, 'damp');
  for (const side of ['front', 'back', 'left', 'right'] as const) {
    const f = a.face(side, size / 2);
    f.trim(0, h - 0.55, size + 0.5, 0.55, 0.26, 'trim', { tier: 0 });
    for (const s of [-1, 1])
      f.trim(s * (size / 2 - 0.55), 0.9, 1.1, h - 1.4, 0.16, 'brickSoot', {
        tier: 0,
      });
  }
  for (const s of [-1, 1])
    a.face(s < 0 ? 'left' : 'right', size / 2).decal(0, 1, 3, 4.6, 'streakB');
  return n;
}
/** 88 m, the oldest: square foot, eight-sided soot-black shaft bound with iron,
 * oversailing corbelled head with one broken lip. */
function brickStack(k: LevelKit) {
  const h = 88,
    a = landmark(k, 'stack-0', ZONE, -22, -12, h, {
      prop: 'prop.smokestack',
      w: 10,
      d: 10,
    });
  foot(a, 9.2, 9.4, 'brickSoot', 'bricked');
  a.trim('pyramid', 0, 9.4, 0, 9.2, 5, 9.2, 'concreteDark', { tier: 0 });
  // Battered shaft: 8 m across the flats at 8 m, 4.8 m at 80 m.
  const flats = (y: number) => 8 * (1 - (0.4 * (y - 8)) / 72);
  octagon(a, 8, 8, 72, 'brickSoot', { battered: true });
  for (const [lo, hi] of [
    [8, 30],
    [30, 54],
    [54, 80],
  ] as const)
    a.mass(
      'core',
      'cylinder',
      0,
      lo,
      0,
      flats(hi) * 0.97,
      hi - lo,
      flats(hi) * 0.97,
      'brickSoot',
    );
  for (const y of [12, 13, 19, 27, 28, 36, 44, 53, 54, 62, 70, 76])
    octagon(a, y, flats(y) + 0.22, 0.34, 'rust', { tone: 0.94 });
  // Paler rebuilt lift where the shaft was repaired after a strike.
  octagon(a, 45.5, flats(45.5) + 0.05, 5.6, 'brick', { tone: 1.15 });
  // Head: three oversailing courses, a drum, a crown.
  octagon(a, 78.6, 5.5, 1, 'brickSoot');
  octagon(a, 79.6, 6.2, 1, 'brickPale', { tone: 1.08 });
  octagon(a, 80.6, 6.9, 1.6, 'brickSoot');
  octagon(a, 82.2, 5.7, 3.4, 'brick', { tone: 0.94 });
  octagon(a, 85.6, 6.4, 0.7, 'trim', { tone: 0.81 });
  a.mass('head', 'cylinder', 0, 80, 0, 5, 8, 5, 'brickSoot', { tone: 0.81 });
  // Dentils under the head and a lightning strap down one flat.
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4;
    a.trim(
      'box',
      Math.sin(t) * 2.95,
      83,
      Math.cos(t) * 2.95,
      0.9,
      1.8,
      0.3,
      'iron',
      { ry: t, tone: 0.68 },
    );
  }
  a.bar([0.9, 8, 4.1], [0.9, 80, 2.5], 0.12, 'rust', { tier: 0 });
  // Steeplejack's ladder: only the upper lengths are left.
  for (const s of [-0.3, 0.3])
    a.bar(
      [s - 1, 30, -flats(30) / 2 - 0.1],
      [s - 1, 78, -flats(78) / 2 - 0.1],
      0.09,
      'iron',
    );
  for (const [y, w, t] of [
    [9, 2.6, 9],
    [20, 2, 6.6],
    [55, 1.6, 7],
  ] as const)
    a.face('back', flats(y) / 2 + 0.08).decal(0.4, y, w, t, 'crack', {
      tone: 1.35,
    });
  a.face('front', 2.95).decal(0, 62, 2.2, 15, 'streakA');
}
/** 104 m of slip-formed concrete: cracked, strapped with a steel jacket,
 * patched, lettered, with a caged ladder up the north side. */
function concreteStack(k: LevelKit) {
  const h = 104,
    a = landmark(k, 'stack-1', ZONE, 0, -12, h, {
      prop: 'prop.smokestack',
      w: 10,
      d: 10,
    });
  foot(a, 9.4, 6.4, 'concrete', 'steelDoor');
  const y0 = 6.4,
    y1 = 101,
    d = (y: number) => 8.6 * (1 - (0.44 * (y - y0)) / (y1 - y0));
  a.trim('frustum:0.56', 0, y0, 0, 8.6, y1 - y0, 8.6, 'concrete', { tier: 0 });
  for (const [lo, hi] of [
    [6.4, 34],
    [34, 66],
    [66, 101],
  ] as const)
    a.mass(
      'core',
      'cylinder',
      0,
      lo,
      0,
      d(hi) * 0.96,
      hi - lo,
      d(hi) * 0.96,
      'concrete',
    );
  a.trim('cylinder', 0, y0, 0, 9.2, 0.8, 9.2, 'concreteDark', { tier: 0 });
  // Lift joints every pour.
  for (let y = 12; y < 99; y += 7.2)
    a.trim(
      'cylinder',
      0,
      y,
      0,
      d(y) + 0.09,
      0.16,
      d(y) + 0.09,
      'concreteDark',
      { tier: 0 },
    );
  // Two dark faded warning bands and the oversailing rim.
  for (const y of [84, 92])
    a.trim('cylinder', 0, y, 0, d(y) + 0.07, 3.6, d(y) + 0.07, 'iron', {
      tier: 0,
      tone: 1.08,
    });
  a.trim('cylinder', 0, 99.4, 0, 5.9, 0.9, 5.9, 'concreteDark', { tier: 0 });
  a.mass('rim', 'cylinder', 0, 101, 0, 4.7, 3, 4.7, 'concreteDark', {
    tone: 0.81,
  });
  // Bolted steel jacket over the worst of the cracking.
  a.trim('cylinder', 0, 31, 0, d(31) + 0.3, 5.4, d(31) + 0.3, 'plate', {
    tier: 0,
    tone: 1.08,
  });
  for (const y of [31, 33.6, 36.2])
    a.trim('cylinder', 0, y, 0, d(31) + 0.62, 0.24, d(31) + 0.62, 'rust', {
      tier: 0,
    });
  // Cement patches let into the shell, at odd heights round the shaft.
  for (const [y, angle, w, t] of [
    [17, 2.6, 1.9, 3.4],
    [25.5, 0.5, 1.5, 2.2],
    [41, 3.5, 2, 4.2],
    [52, 2.2, 1.4, 2.4],
    [56.6, 0.2, 1.8, 3.2],
    [73, 3.9, 1.3, 3],
  ] as const) {
    const r = d(y + t) / 2 - 0.02;
    a.trim(
      'box',
      Math.sin(angle) * r,
      y,
      Math.cos(angle) * r,
      w,
      t,
      0.5,
      'render',
      { ry: angle, tier: 0, tone: 1.08 },
    );
  }
  // The name reads down both the north and the south side.
  for (const side of ['front', 'back'] as const)
    [...'RAVEL'].forEach((c, i) => {
      const y = 76 - i * 4;
      a.face(side, d(y) / 2 + 0.1).text(0, y, 2.4, 3.2, c, { tone: 1.35 });
    });
  for (const [side, y, w, t] of [
    ['back', 14, 2.2, 13],
    ['back', 40, 1.8, 14],
    ['left', 9, 2.4, 14],
    ['right', 44, 2, 12],
    ['front', 12, 2.4, 14],
  ] as const)
    a.face(side, d(y) / 2 + 0.06).decal(0.7, y, w, t, 'crack');
  for (const side of ['left', 'back', 'right', 'front'] as const)
    a.face(side, d(86) / 2 + 0.12).decal(0, 80, 2.2, 19, 'streakA');
  a.face('left', d(29) / 2).decal(0, 26, 2.4, 3.6, 'spall', { out: 0.1 });
  // Caged ladder on the north-west shoulder, out of reach from the ground.
  const foot0: [number, number, number] = [-1.6, y0 + 0.8, -d(y0) / 2 - 0.35],
    top: [number, number, number] = [-1.6, 99, -d(99) / 2 - 0.2],
    along = (t: number) =>
      foot0.map((p, i) => p + (top[i]! - p) * t) as [number, number, number];
  for (const s of [-0.28, 0.28])
    a.bar(
      [foot0[0] + s, foot0[1], foot0[2]],
      [top[0] + s, top[1], top[2]],
      0.1,
      'iron',
      { tier: 0 },
    );
  for (const [s, o] of [
    [-0.42, 0.5],
    [0, 0.85],
    [0.42, 0.5],
  ] as const)
    a.bar(
      [foot0[0] + s, foot0[1] + 2.5, foot0[2] - o],
      [top[0] + s, top[1], top[2] - o],
      0.06,
      'iron',
    );
  for (let i = 1; i <= 34; i++) {
    const [x, y, z] = along(i / 34);
    a.trim('ring', x, y, z - 0.4, 0.95, 0.1, 0.95, 'iron', {
      tier: i % 3 ? 2 : 1,
    });
  }
  // Rests between the letters of the name and the jacket.
  for (const t of [0.33, 0.55]) {
    const [x, y, z] = along(t);
    a.trim('box', x - 0.2, y, z - 0.5, 2.4, 0.12, 1.7, 'iron', { tier: 0 });
    a.bar([x - 1.2, y, z - 1.2], [x - 0.6, y - 1.6, z + 0.2], 0.12, 'iron');
    a.bar([x + 0.8, y, z - 1.2], [x + 0.4, y - 1.6, z + 0.2], 0.12, 'iron');
    a.trim('box', x - 0.2, y + 1.05, z - 1.3, 2.4, 0.07, 0.07, 'iron');
    for (const s of [-1.2, 1])
      a.bar([x + s, y, z - 1.3], [x + s, y + 1.1, z - 1.3], 0.07, 'iron');
  }
}
/** 118 m of riveted plate on a coned skirt: flanged drums in unequal states of
 * rust, a gallery ring, wire stays and a flared spark arrester. */
function steelStack(k: LevelKit) {
  const h = 118,
    a = landmark(k, 'stack-2', ZONE, 22, -12, h, {
      prop: 'prop.smokestack',
      w: 10,
      d: 10,
    });
  foot(a, 8.8, 7, 'brick', 'void');
  a.trim('frustum:0.66', 0, 7, 0, 8.2, 10, 8.2, 'plate', {
    tier: 0,
    tone: 1.08,
  });
  a.mass('skirt', 'cylinder', 0, 7, 0, 5.3, 10, 5.3, 'plate');
  // Gusset plates round the skirt.
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) * Math.PI) / 4;
    a.bar(
      [Math.sin(t) * 4.1, 7, Math.cos(t) * 4.1],
      [Math.sin(t) * 2.85, 16.6, Math.cos(t) * 2.85],
      0.22,
      'iron',
      { tier: 0 },
    );
  }
  const drums: [number, number, FinishName, number][] = [
    [26, 5.2, 'plate', 1.01],
    [35, 5.2, 'rust', 1.22],
    [45, 5.2, 'plate', 1.15],
    [54, 5.2, 'iron', 1.1],
    [64, 4.8, 'plate', 0.94],
    [74, 4.8, 'rust', 1.01],
    [84, 4.8, 'plate', 1.08],
    [94, 4.4, 'iron', 1.35],
    [104, 4.4, 'plate', 1.01],
    [115, 4.4, 'rust', 0.81],
  ];
  // Three hidden cores carry the collision of the ten drums.
  for (const [lo, hi, dia] of [
    [17, 54, 5],
    [54, 84, 4.6],
    [84, 115, 4.2],
  ] as const)
    a.mass('core', 'cylinder', 0, lo, 0, dia, hi - lo, dia, 'iron');
  let y = 17;
  for (const [top, dia, finish, tone] of drums) {
    a.trim('cylinder', 0, y, 0, dia, top - y, dia, finish, { tier: 0, tone });
    a.trim('cylinder', 0, y - 0.2, 0, dia + 0.5, 0.4, dia + 0.5, 'iron', {
      tier: 0,
      tone: 1.08,
    });
    // Lap seam half way up each drum, and rust run-off from its flange.
    a.trim('cylinder', 0, (y + top) / 2, 0, dia + 0.1, 0.14, dia + 0.1, 'iron');
    a.face(y % 2 ? 'back' : 'left', dia / 2 + 0.05).decal(
      0.2,
      y + 1.5,
      2,
      top - y - 2,
      'rustStreak',
    );
    y = top;
  }
  a.trim('frustum:1.35', 0, 114, 0, 4.6, 2.4, 4.6, 'iron', {
    tier: 0,
    tone: 0.94,
  });
  a.trim('cylinder', 0, 116.4, 0, 6.2, 0.35, 6.2, 'rust', { tier: 0 });
  a.trim('cylinder', 0, 116.6, 0, 4.2, 1.4, 4.2, 'iron', {
    tier: 0,
    tone: 0.68,
  });
  // Gallery ring at 84 m and a smaller one under the arrester.
  for (const [at, dia] of [
    [84, 8.2],
    [108, 7],
  ] as const) {
    a.trim('cylinder', 0, at, 0, dia, 0.22, dia, 'iron', { tier: 0 });
    for (const up of [0.6, 1.15])
      a.trim('ring', 0, at + up, 0, dia, 0.1, dia, 'iron', {
        tier: up > 1 ? 0 : 1,
      });
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4,
        r = dia / 2 - 0.1;
      a.bar(
        [Math.sin(t) * r, at, Math.cos(t) * r],
        [Math.sin(t) * 2.2, at - 2.4, Math.cos(t) * 2.2],
        0.16,
        'iron',
      );
      a.bar(
        [Math.sin(t) * r, at, Math.cos(t) * r],
        [Math.sin(t) * r, at + 1.2, Math.cos(t) * r],
        0.09,
        'iron',
      );
    }
  }
  ladder(a.face('right', 2.62), 0, 17, 63);
  ladder(a.face('right', 2.42), 0, 64, 114);
  // Stays from two collars to the heads of the surrounding buildings.
  for (const [at, r] of [
    [62, 2.7],
    [82, 2.6],
  ] as const) {
    a.trim('cylinder', 0, at, 0, r * 2 + 0.3, 0.6, r * 2 + 0.3, 'iron', {
      tier: 0,
    });
    for (const [x, top, z] of STAYS) {
      const n = Math.hypot(x - 22, z + 12);
      a.bar(
        [((x - 22) / n) * r, at + 0.3, ((z + 12) / n) * r],
        [x - 22, top, z + 12],
        0.09,
        'iron',
        { tier: 0 },
      );
    }
  }
}
/** Stay anchors in world coordinates: two on the south wall head, one on the
 * sinter shed's hoist tower, one on the bunker row tail house. */
const STAYS: readonly [number, number, number][] = [
  [45, 25, -1.2],
  [-3, 25, -1.2],
  [12, 24, -39.6],
  [52, 21, -36],
];
export function stacks(k: LevelKit): void {
  brickStack(k);
  concreteStack(k);
  steelStack(k);
}
