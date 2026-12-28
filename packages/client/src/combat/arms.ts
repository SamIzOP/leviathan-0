import * as THREE from 'three';
import { DIGITS, jointRotation, type HandPose } from './hand-pose';
import { FOREARM, UPPER_ARM, gloveGeometry } from './glove-geometry';
import { weaponMaterial } from './weapon-material';
/** Result of the two-bone solve, in the same space as its inputs. */
export interface ArmSolution {
  shoulder: THREE.Vector3;
  elbow: THREE.Vector3;
}
export const armSolution = (): ArmSolution => ({
  shoulder: new THREE.Vector3(),
  elbow: new THREE.Vector3(),
});
const axis = new THREE.Vector3(),
  pole = new THREE.Vector3(),
  wanted = new THREE.Vector3();
/** Longest reach before the shoulder follows; short of straight so the elbow
 * never locks or flips. */
export const MAX_REACH = (UPPER_ARM + FOREARM) * 0.96;
/** Two-bone IK. The elbow sits on its circle as near as possible to where the
 * hand wants the forearm, so wrists stay straight; a fixed hint keeps it down and
 * out. An arm that cannot reach moves its unseen shoulder instead of stretching. */
export function solveArm(
  shoulder: THREE.Vector3,
  hand: Pick<HandPose, 'position' | 'quaternion'>,
  hint: THREE.Vector3,
  out: ArmSolution,
) {
  const wrist = hand.position;
  out.shoulder.copy(shoulder);
  axis.subVectors(wrist, out.shoulder);
  let d = axis.length();
  const least = Math.abs(UPPER_ARM - FOREARM) + 0.06;
  if (d > MAX_REACH || d < least) {
    if (d < 1e-6) axis.set(0, 0, -1);
    else axis.divideScalar(d);
    d = Math.max(least, Math.min(MAX_REACH, d));
    out.shoulder.copy(wrist).addScaledVector(axis, -d);
  } else axis.divideScalar(d);
  wanted
    .set(0, 0, FOREARM)
    .applyQuaternion(hand.quaternion)
    .add(wrist)
    .addScaledVector(hint, 0.09);
  pole.subVectors(wanted, out.shoulder);
  pole.addScaledVector(axis, -pole.dot(axis));
  if (pole.lengthSq() < 1e-8)
    pole.copy(hint).addScaledVector(axis, -hint.dot(axis));
  pole.normalize();
  const along = (UPPER_ARM * UPPER_ARM - FOREARM * FOREARM + d * d) / (2 * d),
    off = Math.sqrt(Math.max(0, UPPER_ARM * UPPER_ARM - along * along));
  out.elbow
    .copy(out.shoulder)
    .addScaledVector(axis, along)
    .addScaledVector(pole, off);
  return out;
}
/** Angle between the forearm and the straight hand, radians. */
export function wristBend(
  s: ArmSolution,
  hand: Pick<HandPose, 'position' | 'quaternion'>,
) {
  return axis
    .subVectors(hand.position, s.elbow)
    .angleTo(wanted.set(0, 0, -1).applyQuaternion(hand.quaternion));
}
const m = new THREE.Matrix4(),
  back = new THREE.Vector3(),
  up = new THREE.Vector3(),
  right = new THREE.Vector3();
/** Orient a limb bone: −Z along the segment, +Y as near `toward` as possible. */
function aim(
  bone: THREE.Bone,
  from: THREE.Vector3,
  to: THREE.Vector3,
  toward: THREE.Vector3,
) {
  bone.position.copy(from);
  back.subVectors(from, to).normalize();
  right.crossVectors(toward, back).normalize();
  up.crossVectors(back, right);
  bone.quaternion.setFromRotationMatrix(m.makeBasis(right, up, back));
}
/** One gloved arm: a single skinned mesh posed from a wrist target. */
export class Arm {
  mesh: THREE.SkinnedMesh;
  readonly solution = armSolution();
  readonly hand: THREE.Bone;
  private upper = new THREE.Bone();
  private fore = new THREE.Bone();
  private digits: THREE.Bone[][] = [];
  private roll = new THREE.Vector3();
  private hint: THREE.Vector3;
  constructor(
    public side: 1 | -1,
    material: THREE.Material = weaponMaterial(),
  ) {
    this.hand = new THREE.Bone();
    this.hint = new THREE.Vector3(side * 0.55, -0.8, 0.2).normalize();
    this.upper.position.z = UPPER_ARM + FOREARM;
    this.fore.position.z = FOREARM;
    const bones = [this.upper, this.fore, this.hand];
    DIGITS.forEach((d, i) => {
      let parent: THREE.Bone = this.hand;
      const chain: THREE.Bone[] = [];
      for (let j = 0; j < 3; j++) {
        const b = new THREE.Bone();
        if (j === 0) {
          b.position.copy(d.base);
          b.position.x *= side;
          jointRotation(i, 0, new Float32Array(20), side, b.quaternion);
        } else b.position.z = -d.lengths[j - 1]!;
        parent.add(b);
        parent = b;
        chain.push(b);
        bones.push(b);
      }
      this.digits.push(chain);
    });
    this.mesh = new THREE.SkinnedMesh(gloveGeometry(side), material);
    this.mesh.name = side > 0 ? 'right-arm' : 'left-arm';
    this.mesh.frustumCulled = false;
    this.mesh.add(this.upper, this.fore, this.hand);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(bones));
  }
  /** Pose in the mesh's parent space (camera space for the viewmodel). */
  pose(target: HandPose, shoulder: THREE.Vector3) {
    const s = solveArm(shoulder, target, this.hint, this.solution);
    this.roll.set(0, 1, 0).applyQuaternion(target.quaternion);
    aim(this.upper, s.shoulder, s.elbow, this.roll);
    aim(this.fore, s.elbow, target.position, this.roll);
    this.hand.position.copy(target.position);
    this.hand.quaternion.copy(target.quaternion);
    this.digits.forEach((chain, i) =>
      chain.forEach((b, j) =>
        jointRotation(i, j, target.joints, this.side, b.quaternion),
      ),
    );
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
  }
}
