import * as THREE from 'three';
import { dirScene, toScene, type Grip, type Solid } from './weapon-parts';
/** Hand anatomy and the solver that closes it on a weapon. The canonical hand is
 * the right one: fingers along −Z, palm facing −X, thumb side up (+Y). The left
 * hand mirrors x. Lengths in metres. */
const mm = (x: number, y: number, f: number) =>
  new THREE.Vector3(x / 1000, y / 1000, -f / 1000);
export const PALM_THICKNESS = 0.0165;
const PALM_REACH = 0.07;
export interface Digit {
  base: THREE.Vector3;
  lengths: readonly [number, number, number];
  radii: readonly [number, number, number];
  /** Rest orientation of the first bone (identity for the fingers). */
  rest: THREE.Quaternion;
}
const thumbRest = (() => {
  const d = new THREE.Vector3(-0.5, 0.5, -0.71).normalize(),
    toward = new THREE.Vector3(-0.45, -0.75, 0),
    axis = new THREE.Vector3().crossVectors(d, toward).normalize(),
    z = d.clone().negate(),
    x = new THREE.Vector3().crossVectors(axis, z);
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(x, axis, z),
  );
})();
const straight = new THREE.Quaternion();
/** Thumb, index, middle, ring, little. */
export const DIGITS: readonly Digit[] = [
  {
    base: mm(-7, 21, 20),
    lengths: [0.043, 0.034, 0.027],
    radii: [0.0145, 0.0118, 0.0102],
    rest: thumbRest,
  },
  {
    base: mm(0, 31, 92),
    lengths: [0.044, 0.026, 0.021],
    radii: [0.0107, 0.0098, 0.0086],
    rest: straight,
  },
  {
    base: mm(1.6, 10.6, 97),
    lengths: [0.048, 0.03, 0.022],
    radii: [0.011, 0.01, 0.0088],
    rest: straight,
  },
  {
    base: mm(0.8, -10, 92),
    lengths: [0.044, 0.028, 0.021],
    radii: [0.0105, 0.0096, 0.0084],
    rest: straight,
  },
  {
    base: mm(-1.4, -29.5, 83),
    lengths: [0.035, 0.022, 0.019],
    radii: [0.0096, 0.0088, 0.0078],
    rest: straight,
  },
];
/** Per digit: sideways swing, then flexion of the three joints. */
export const JOINTS = 4 * DIGITS.length;
export interface HandPose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  joints: Float32Array;
}
export const handPose = (): HandPose => ({
  position: new THREE.Vector3(),
  quaternion: new THREE.Quaternion(),
  joints: new Float32Array(JOINTS),
});
export function copyPose(out: HandPose, a: HandPose) {
  out.position.copy(a.position);
  out.quaternion.copy(a.quaternion);
  out.joints.set(a.joints);
  return out;
}
export function blendPose(out: HandPose, a: HandPose, b: HandPose, t: number) {
  out.position.lerpVectors(a.position, b.position, t);
  out.quaternion.slerpQuaternions(a.quaternion, b.quaternion, t);
  for (let i = 0; i < JOINTS; i++)
    out.joints[i] = a.joints[i]! + (b.joints[i]! - a.joints[i]!) * t;
  return out;
}
/** Relaxed, slightly cupped fingers for reaching and carrying. */
export const RELAXED = new Float32Array([
  0, 0.1, 0.25, 0.2, 0.06, 0.35, 0.45, 0.25, 0.01, 0.42, 0.5, 0.3, -0.04, 0.5,
  0.55, 0.32, -0.1, 0.55, 0.6, 0.35,
]);
const qa = new THREE.Quaternion(),
  qb = new THREE.Quaternion(),
  X = new THREE.Vector3(1, 0, 0),
  Y = new THREE.Vector3(0, 1, 0);
/** Local rotation of joint `j` of a digit; `side` is +1 for the right hand. */
export function jointRotation(
  digit: number,
  j: number,
  joints: ArrayLike<number>,
  side: 1 | -1,
  out: THREE.Quaternion,
) {
  const at = digit * 4;
  out.setFromAxisAngle(Y, joints[at + 1 + j]!);
  if (j === 0) {
    out.premultiply(qa.setFromAxisAngle(X, joints[at]!));
    out.premultiply(DIGITS[digit]!.rest);
  }
  // Mirroring across x negates the y and z parts of a rotation.
  if (side < 0) out.set(out.x, -out.y, -out.z, out.w);
  return out;
}
/** Joint centres and tip of a digit in hand space: four points. */
export function digitPoints(
  digit: number,
  joints: ArrayLike<number>,
  side: 1 | -1,
  out: THREE.Vector3[],
) {
  const d = DIGITS[digit]!;
  out[0]!.copy(d.base);
  if (side < 0) out[0]!.x *= -1;
  qb.identity();
  const q = new THREE.Quaternion();
  for (let j = 0; j < 3; j++) {
    qb.multiply(jointRotation(digit, j, joints, side, q));
    out[j + 1]!.set(0, 0, -d.lengths[j]!).applyQuaternion(qb).add(out[j]!);
  }
  return out;
}
interface Box {
  inverse: THREE.Matrix4;
  half: THREE.Vector3;
  round: number;
}
const boxes = (solids: readonly Solid[]): Box[] =>
  solids.map((s) => {
    const round = (s.round ?? 0) / 1000,
      m = new THREE.Matrix4().compose(
        toScene(s.at),
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            ...((s.rot ?? [0, 0, 0]) as [number, number, number]),
          ),
        ),
        new THREE.Vector3(1, 1, 1),
      );
    return {
      inverse: m.invert(),
      half: new THREE.Vector3(
        s.half[0] / 1000 - round,
        s.half[1] / 1000 - round,
        s.half[2] / 1000 - round,
      ),
      round,
    };
  });
const local = new THREE.Vector3();
/** Signed distance to the nearest solid. */
export function clearance(p: THREE.Vector3, list: readonly Box[]) {
  let best = Infinity;
  for (const b of list) {
    local.copy(p).applyMatrix4(b.inverse);
    const x = Math.abs(local.x) - b.half.x,
      y = Math.abs(local.y) - b.half.y,
      z = Math.abs(local.z) - b.half.z;
    const d =
      Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) +
      Math.min(0, Math.max(x, y, z)) -
      b.round;
    if (d < best) best = d;
  }
  return best;
}
/** Glove padding gives this much before a finger counts as touching. */
const SQUASH = 0.0015;
const FLEX_LIMIT = [1.5, 1.75, 1.25] as const;
export interface SolvedGrip extends HandPose {
  /** Deepest finger overlap with the weapon, metres. Checked by the tests. */
  penetration: number;
}
/** Place the palm, then close each finger joint by joint until it touches. The
 * thumb and trigger finger reach for their own points instead. */
export function solveGrip(grip: Grip, side: 1 | -1): SolvedGrip {
  // A thick glove may not fit where the palm was asked to be: ease it off.
  let best = closeHand(grip, side, 0);
  for (let off = 1; off <= 4 && best.penetration > 0.0025; off++) {
    const next = closeHand(grip, side, off / 1000);
    if (next.penetration < best.penetration) best = next;
  }
  return best;
}
function closeHand(grip: Grip, side: 1 | -1, off: number): SolvedGrip {
  const pose = handPose(),
    palm = dirScene(grip.palm),
    fingers = dirScene(grip.fingers);
  fingers.addScaledVector(palm, -fingers.dot(palm)).normalize();
  const x = palm.clone().multiplyScalar(-side),
    z = fingers.clone().negate(),
    y = new THREE.Vector3().crossVectors(z, x);
  pose.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  pose.position
    .set(side * PALM_THICKNESS, 0, PALM_REACH)
    .applyQuaternion(pose.quaternion)
    .add(toScene(grip.contact))
    .addScaledVector(palm, -off);
  const solids = boxes(grip.solids),
    pts = [0, 1, 2, 3].map(() => new THREE.Vector3()),
    probe = new THREE.Vector3();
  const j = pose.joints;
  /** First segment of the digit that touches, or −1, and the overlap. */
  const contact = (digit: number, from: number) => {
    digitPoints(digit, j, side, pts);
    for (const p of pts) p.applyQuaternion(pose.quaternion).add(pose.position);
    let hit = -1,
      depth = 0;
    for (let s = from; s < 3; s++)
      for (const t of [0.3, 0.65, 1]) {
        probe.lerpVectors(pts[s]!, pts[s + 1]!, t);
        const over =
          DIGITS[digit]!.radii[s]! - SQUASH - clearance(probe, solids);
        if (over > 0) {
          if (hit < 0) hit = s;
          depth = Math.max(depth, over);
        }
      }
    return { hit, depth };
  };
  const reach = (digit: number, target: THREE.Vector3, start: number[]) => {
    const at = digit * 4,
      lo = digit ? [-0.25, -0.25, 0, 0] : [-0.7, -0.8, -0.35, -0.3],
      hi = digit ? [0.3, 1.4, 1.5, 1] : [0.8, 1, 1, 1.1];
    const cost = () => {
      const { depth } = contact(digit, digit ? 0 : 1);
      // The pad touches, not the bone: aim one radius short of the tip.
      const reachError = Math.max(
        0,
        pts[3]!.distanceTo(target) - DIGITS[digit]!.radii[2]!,
      );
      let bend = 0;
      for (let k = 0; k < 4; k++) bend += (j[at + k]! - start[k]!) ** 2;
      return reachError ** 2 * 4e4 + depth ** 2 * 15e5 + bend * 0.12;
    };
    for (let k = 0; k < 4; k++) j[at + k] = start[k]!;
    let best = cost();
    for (let step = 0.3; step > 0.01; step *= 0.6)
      for (let pass = 0; pass < 6; pass++) {
        let moved = false;
        for (let k = 0; k < 4; k++)
          for (const s of [step, -step]) {
            const old = j[at + k]!;
            j[at + k] = Math.max(lo[k]!, Math.min(hi[k]!, old + s));
            const c = cost();
            if (c < best - 1e-9) {
              best = c;
              moved = true;
            } else j[at + k] = old;
          }
        if (!moved) break;
      }
  };
  const splay = [0, 0.05, 0.01, -0.03, -0.08];
  for (let digit = 1; digit < 5; digit++) {
    const at = digit * 4;
    if (digit === 1 && grip.trigger) {
      reach(1, toScene(grip.trigger), [0.05, 0.25, 0.5, 0.3]);
      continue;
    }
    j[at] = splay[digit]!;
    // Open past straight if the weapon is already in the way.
    while (j[at + 1]! > -0.4 && contact(digit, 0).hit >= 0) j[at + 1]! -= 0.03;
    for (let k = 0; k < 3; k++) {
      const stop = grip.limit?.[k] ?? FLEX_LIMIT[k]!;
      while (j[at + 1 + k]! < stop) {
        j[at + 1 + k]! += 0.025;
        const { hit } = contact(digit, k);
        if (hit < 0) continue;
        j[at + 1 + k]! -= 0.025;
        break;
      }
    }
  }
  if (grip.thumb) reach(0, toScene(grip.thumb), [0, 0.1, 0.15, 0.1]);
  else j.set(RELAXED.subarray(0, 4), 0);
  let penetration = 0;
  for (let digit = 0; digit < 5; digit++)
    penetration = Math.max(penetration, contact(digit, digit ? 0 : 1).depth);
  return { ...pose, penetration };
}
