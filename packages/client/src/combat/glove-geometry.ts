import * as THREE from 'three';
import { Sculptor, finish, type SkinOf } from './weapon-geometry';
import { DIGITS } from './hand-pose';
/** Glove, cuff and sleeve of one arm as a single skinned geometry, authored
 * straight: hand at the origin, forearm and upper arm behind it along +Z.
 * Bones: 0 upper arm, 1 forearm, 2 hand, then three per digit. */
export const UPPER_ARM = 0.29,
  FOREARM = 0.265;
const CANVAS = finish('#4c524f', 'cloth', 0.95, 1, 0),
  LEATHER = finish('#7d7264', 'cloth', 0.8, 0, 0),
  PALM = finish('#655b4e', 'cloth', 0.85, 0, 0),
  TIP = finish('#46433f', 'cloth', 0.9, 0, 0),
  GUARD = finish('#565d61', 'polymer', 0.62, 0, 1),
  STRAP = finish('#43484a', 'cloth', 0.9, 1, 0),
  BUCKLE = finish('#8f9698', 'steel', 0.4),
  BADGE = finish('#a07a3c', 'polymer', 0.7, 0, 0.6);
/** The three cloth finishes, for the simple arms of remote players. */
export const gloveFinish = { canvas: CANVAS, leather: LEATHER, tip: TIP };
const blend = (v: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const boneOf = (digit: number, joint: number) => 3 + digit * 3 + joint;
/** Weights along a digit from its distance past the first knuckle, in mm. */
const digitSkin = (digit: number): SkinOf => {
  const d = DIGITS[digit]!,
    axis = new THREE.Vector3(0, 0, -1).applyQuaternion(d.rest),
    base = d.base.clone().multiplyScalar(1000),
    p = new THREE.Vector3(),
    a = d.lengths[0] * 1000,
    b = a + d.lengths[1] * 1000;
  return (x, y, z) => {
    const s = p.set(x, y, z).sub(base).dot(axis);
    if (s < 9)
      return [2, boneOf(digit, 0), blend(s, digit ? -9 : -14, digit ? 9 : 16)];
    if (s < (a + b) / 2)
      return [boneOf(digit, 0), boneOf(digit, 1), blend(s, a - 8, a + 8)];
    return [boneOf(digit, 1), boneOf(digit, 2), blend(s, b - 7, b + 7)];
  };
};
const rigid =
  (bone: number): SkinOf =>
  () => [bone, bone, 0];
export function gloveGeometry(side: 1 | -1) {
  const s = new Sculptor();
  // Sleeve, elbow and cuff.
  const armSkin: SkinOf = (_x, _y, z) =>
    z > 200
      ? [1, 0, blend(z, FOREARM * 1000 - 34, FOREARM * 1000 + 34)]
      : [2, 1, blend(z, -8, 30)];
  s.skin = armSkin;
  const folds = (a: number, i: number) =>
    1 +
    0.06 * Math.sin(a * 2 + i * 1.1) * Math.sin(i * 1.35) +
    0.03 * Math.sin(a * 3 - i * 1.6);
  const sleeve: [number, number, number, number, number][] = [];
  const reach = (UPPER_ARM + FOREARM) * 1000;
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      f = -reach + (reach - 54) * t,
      thick = 49 - 17 * t ** 1.6 + (i % 2 ? 1.1 : -1.1) + (i === 26 ? -2 : 0);
    sleeve.push([0, 0, f, thick * 0.94, thick]);
  }
  s.loft(CANVAS, sleeve, 18, {}, 2.1, folds);
  // Hem, then the glove gauntlet tucked under it.
  s.loft(
    STRAP,
    [
      [0, 0, -70, 31, 34],
      [0, 0, -69, 33.6, 36.6],
      [0, 0, -57, 33, 36],
      [0, 0, -56, 26, 29],
    ],
    18,
    {},
    2.1,
  );
  s.loft(
    LEATHER,
    [
      [0, 0, -62, 27, 32],
      [0, 0, -46, 25.5, 31],
      [0, 0, -30, 22.5, 29],
      [0, 0, -14, 20, 27.5],
      [0, 0, 0, 18.5, 29],
    ],
    18,
    {},
    2.3,
    folds,
  );
  // Wrist strap with a steel buckle on the back of the wrist.
  s.loft(
    STRAP,
    [
      [0, 0, -25, 21, 27.5],
      [0, 0, -24, 23.8, 30.4],
      [0, 0, -9, 22, 30],
      [0, 0, -8, 19, 27],
    ],
    18,
  );
  s.skin = rigid(1);
  s.box(BUCKLE, [4, 17, 19], [24, 3, -17], undefined, 1.4);
  s.box(STRAP, [5, 11, 12], [24.4, 3, -17], undefined, 1.2);
  // Palm: tapered block with the heel and the little-finger edge fuller.
  s.skin = armSkin;
  s.loft(
    LEATHER,
    [
      [0, 0, -4, 18.4, 28.6],
      [0, -0.5, 14, 17.4, 33],
      [0, -0.5, 34, 17, 38],
      [0, 0, 56, 16.4, 41],
      [0.4, 0.6, 76, 15.4, 41.5],
      [0.6, 1, 90, 13.4, 40],
      [0.6, 1.4, 99, 9, 34],
      [0.6, 1.4, 102, 2, 20],
    ],
    20,
    {},
    2.9,
  );
  s.skin = rigid(2);
  // Grip patches on the palm, plated back of the hand, knuckle guard.
  s.box(PALM, [4, 58, 44], [-15.6, -2, 62], undefined, 1.8);
  s.box(PALM, [5, 28, 34], [-15.4, -16, 24], undefined, 2);
  s.profile(
    GUARD,
    [
      [18, -20, 4],
      [18, 18, 4],
      [44, 27, 5],
      [72, 25, 4],
      [72, -27, 4],
      [44, -27, 5],
    ],
    5,
    { at: [16.6, 0, 0], bevel: 1.6 },
  );
  for (const y of [-15, 0, 15])
    s.box(GUARD, [3, 7, 34], [19.6, y, 47], undefined, 1.2);
  s.box(BADGE, [1.6, 20, 4], [19, 0, 23.5], undefined, 0.5);
  s.label(GUARD, 'glove', 6, [19.25, 0, 68], 'right');
  // Digits.
  DIGITS.forEach((d, digit) => {
    const place = {
      at: [d.base.x * 1000, d.base.y * 1000, -d.base.z * 1000] as const,
      rot: ((): [number, number, number] => {
        const e = new THREE.Euler().setFromQuaternion(d.rest);
        return [e.x, e.y, e.z];
      })(),
    };
    const [l0, l1, l2] = d.lengths.map((v) => v * 1000) as [
        number,
        number,
        number,
      ],
      [r0, r1, r2] = d.radii.map((v) => v * 1000) as [number, number, number],
      b = l0 + l1,
      end = b + l2 + r2 * 0.55;
    s.skin = digitSkin(digit);
    const ring = (
      f: number,
      r: number,
    ): [number, number, number, number, number] => [0, 0, f, r * 0.97, r];
    const n = 12;
    const root = digit ? -12 : -16;
    s.loft(
      digit ? LEATHER : PALM,
      [
        ring(root, r0 * (digit ? 0.92 : 1.12)),
        ring(-4, r0 * (digit ? 1.03 : 1.14)),
        ring(5, r0 * 1.03),
        ring(l0 * 0.45, r0 * 0.97),
        ring(l0 - 9, r0 * 0.98),
        ring(l0 - 3, r1 * 1.1),
        ring(l0 + 3, r1 * 1.08),
        ring(l0 + 9, r1 * 0.99),
        ring(b - 8, r1 * 0.97),
        ring(b - 3, r2 * 1.09),
        ring(b + 2, r2 * 1.05),
      ],
      n,
      place,
    );
    // Sewn fingertip cap.
    s.loft(
      TIP,
      [
        ring(b + 0.5, r2 * 0.95),
        ring(b + 1.2, r2 * 1.12),
        ring(b + l2 * 0.5, r2 * 1.07),
        ring(end - r2 * 0.75, r2 * 0.98),
        ring(end - r2 * 0.3, r2 * 0.74),
        ring(end - r2 * 0.05, r2 * 0.36),
        ring(end, 0.2),
      ],
      n,
      place,
    );
    // Hard plates on the backs of the first two segments.
    const plate = (
      at: number,
      length: number,
      width: number,
      lift: number,
      joint: number,
    ) => {
      s.skin = rigid(boneOf(digit, joint));
      const c = new THREE.Vector3(lift, 0, -at)
        .applyQuaternion(d.rest)
        .add(d.base.clone().multiplyScalar(1000));
      s.box(GUARD, [4.4, width, length], [c.x, c.y, -c.z], place.rot, 1.6);
    };
    if (digit) {
      plate(l0 * 0.5, l0 * 0.62, r0 * 1.5, r0 * 0.86, 0);
      plate(l0 + l1 * 0.52, l1 * 0.58, r1 * 1.4, r1 * 0.86, 1);
      // Knuckle dome over the first joint.
      s.skin = rigid(2);
      s.lathe(
        GUARD,
        [
          [r0 * 0.98, 0],
          [r0 * 0.98, 3.4],
          [r0 * 0.72, 6.6],
          [0, 7.4],
        ],
        {
          at: [place.at[0] + r0 * 0.55, place.at[1], place.at[2] - 3],
          rot: [0, -Math.PI / 2, 0],
        },
        10,
      );
    } else plate(l0 + l1 * 0.5, l1 * 0.6, r1 * 1.4, r1 * 0.86, 1);
  });
  const g = s.build();
  if (side < 0) mirror(g);
  return g;
}
/** Reflect across x and restore the winding. */
function mirror(g: THREE.BufferGeometry) {
  for (const name of ['position', 'normal']) {
    const a = g.getAttribute(name);
    for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
  }
  for (const a of Object.values(g.attributes)) {
    const data = a.array,
      n = a.itemSize;
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < n; k++) {
        const t = data[(i + 1) * n + k]!;
        data[(i + 1) * n + k] = data[(i + 2) * n + k]!;
        data[(i + 2) * n + k] = t;
      }
  }
}
