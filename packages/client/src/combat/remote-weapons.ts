import * as THREE from 'three';
import { ACTION, WEAPONS, type Entity } from '@leviathan/shared';
import { DIGITS, solveGrip } from './hand-pose';
import { Spring, clamp01, smooth } from './weapon-anim';
import { Sculptor } from './weapon-geometry';
import { gloveFinish } from './glove-geometry';
import { weaponMaterial } from './weapon-material';
import { remoteWeaponGeometry, weaponSpec } from './weapon-models';
/** Where the weapon sits on the 1.8 m capsule: right, up from its middle, ahead. */
const CARRY = new THREE.Vector3(0.24, 0.36, -0.44),
  AIMED = new THREE.Vector3(0.12, 0.52, -0.47),
  /** Shoulders the simple arms reach from: inside the capsule (radius 0.35), so that
   * each sleeve leaves it once. */
  SHOULDER = [
    new THREE.Vector3(0.24, 0.42, -0.02),
    new THREE.Vector3(-0.24, 0.42, -0.02),
  ] as const;
const HALF = 0.9;
/** Recoil angle, travel (m) and settling speed by weapon id. */
const KICK: Record<string, readonly [number, number, number]> = {
  kestrel: [0.16, 0.03, 24],
  riveter: [0.04, 0.02, 30],
  breaker: [0.24, 0.07, 15],
  longline: [0.14, 0.05, 18],
  slag: [0.2, 0.08, 13],
};
interface Holder {
  group: THREE.Group;
  parent?: THREE.Object3D;
  mesh: THREE.Mesh;
  arms: THREE.Mesh[];
  /** Slot on show and the one it is changing to. */
  slot: number;
  yaw: number;
  pitch: number;
  swap: number;
  kick: Spring;
  aim: Spring;
  reload: Spring;
  blocked: Spring;
  time: number;
}
/** Simple weapons and arms on the interpolated capsule avatars. The weapon is a
 * child of the avatar group and is placed from the capsule's own transform, so it
 * cannot come loose in a slide, on a wall or during a mantle. */
export class RemoteWeapons {
  private holders = new Map<string, Holder>();
  private weapons = new Map<string, THREE.BufferGeometry>();
  private arm?: THREE.BufferGeometry;
  private grips = new Map<
    string,
    { hands: THREE.Vector3[]; muzzle: THREE.Vector3 }
  >();
  private v = new THREE.Vector3();
  private w = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private body = new THREE.Quaternion();
  private e = new THREE.Euler(0, 0, 0, 'YXZ');
  private geometry(id: string) {
    let g = this.weapons.get(id);
    if (!g) this.weapons.set(id, (g = remoteWeaponGeometry(id)));
    return g;
  }
  private grip(id: string) {
    let g = this.grips.get(id);
    if (!g) {
      const spec = weaponSpec(id),
        pivot = spec.parts[spec.supportOn]?.pivot ?? [0, 0, 0],
        right = solveGrip(spec.right, 1),
        left = solveGrip(spec.support, -1);
      left.position.add(
        this.v.set(pivot[0] / 1000, pivot[1] / 1000, -pivot[2] / 1000),
      );
      g = {
        hands: [right.position, left.position],
        muzzle: new THREE.Vector3(
          spec.muzzle[0] / 1000,
          spec.muzzle[1] / 1000,
          -spec.muzzle[2] / 1000,
        ),
      };
      this.grips.set(id, g);
    }
    return g;
  }
  private holder(e: Entity, avatar: THREE.Object3D): Holder {
    let h = this.holders.get(e.id);
    if (!h) {
      this.arm ??= armGeometry();
      const material = weaponMaterial(),
        group = new THREE.Group(),
        slot = e.slot ?? 0,
        mesh = new THREE.Mesh(this.geometry(WEAPONS[slot]?.id ?? ''), material),
        arms = [0, 1].map(() => new THREE.Mesh(this.arm!, material));
      group.name = 'remote-weapon';
      group.add(mesh);
      h = {
        group,
        mesh,
        arms,
        slot,
        yaw: e.yaw,
        pitch: e.pitch,
        swap: 0,
        kick: new Spring(24, 0.6),
        aim: new Spring(14, 1),
        reload: new Spring(12, 1),
        blocked: new Spring(12, 1),
        time: 0,
      };
      this.holders.set(e.id, h);
    }
    // A respawned or reconnected player may get a new avatar group.
    if (h.parent !== avatar) {
      avatar.add(h.group, ...h.arms);
      h.parent = avatar;
    }
    return h;
  }
  /** Once per rendered frame for each remote player, after the avatar is posed.
   * `yaw` and `pitch` may carry interpolated angles; the entity's are the fallback. */
  update(
    e: Entity,
    avatar: THREE.Object3D,
    dt: number,
    yaw = e.yaw,
    pitch = e.pitch,
  ) {
    const h = this.holder(e, avatar),
      action = e.action ?? 0,
      wanted = e.slot ?? 0,
      body = avatar.children.find(
        (o) => o !== h.group && (o as THREE.Mesh).isMesh,
      );
    h.time += dt;
    // Change hands: down, swap the model while it is low, up again.
    if (wanted !== h.slot) {
      h.swap = Math.min(1, h.swap + dt / 0.16);
      if (h.swap >= 1) {
        h.slot = wanted;
        h.mesh.geometry = this.geometry(WEAPONS[wanted]?.id ?? '');
      }
    } else h.swap = Math.max(0, h.swap - dt / 0.2);
    // Snapshots carry the angle in steps; ease along the shorter way round.
    const k = 1 - Math.exp(-dt / 0.045);
    h.yaw += Math.atan2(Math.sin(yaw - h.yaw), Math.cos(yaw - h.yaw)) * k;
    h.pitch += (pitch - h.pitch) * k;
    const aim = h.aim.step(dt, action & ACTION.ads ? 1 : 0),
      reload = h.reload.step(dt, action & ACTION.reload ? 1 : 0),
      blocked = h.blocked.step(dt, action & ACTION.blocked ? 1 : 0),
      kick = h.kick.step(dt),
      down = smooth(h.swap),
      id = WEAPONS[h.slot]?.id ?? '',
      [, back] = KICK[id] ?? KICK.riveter!;
    // Shell loading rocks in time with each shell; a magazine swap dips once.
    const work =
      reload *
      Math.sin(h.time * Math.PI * 2 * (action & ACTION.shell ? 2.08 : 1.1));
    this.v.copy(CARRY).lerp(AIMED, clamp01(aim) * (1 - reload));
    this.v.y -= 0.34 * down + 0.05 * reload + 0.012 * work;
    this.v.z += kick * back + 0.12 * blocked + 0.05 * reload;
    const height = body ? body.scale.y : 1;
    this.v.y *= height;
    // Lean and roll with the capsule, but always face where the player looks.
    this.e.set(body?.rotation.x ?? 0, 0, body?.rotation.z ?? 0);
    this.body.setFromEuler(this.e);
    this.e.set(0, h.yaw, 0);
    this.q.setFromEuler(this.e).multiply(this.body);
    this.v.applyQuaternion(this.q);
    h.group.position.set(
      this.v.x,
      (body?.position.y ?? HALF) + this.v.y,
      this.v.z,
    );
    this.e.set(
      h.pitch * (1 - 0.5 * reload) +
        kick * (KICK[id] ?? KICK.riveter!)[0] +
        0.28 * reload -
        0.55 * blocked -
        0.9 * down,
      h.yaw + 0.25 * reload,
      (body?.rotation.z ?? 0) - 0.45 * reload + 0.06 * work,
    );
    h.group.quaternion.setFromEuler(this.e);
    // Arms stretch from the capsule to the grips; the left one works the reload.
    const { hands } = this.grip(id);
    h.arms.forEach((arm, i) => {
      const from = this.w.copy(SHOULDER[i]!);
      from.y *= height;
      from.applyQuaternion(this.q);
      from.y += body?.position.y ?? HALF;
      arm.position.copy(hands[i]!);
      if (i && reload > 0.01) {
        arm.position.y -= reload * (0.1 + 0.05 * Math.sin(h.time * 9));
        arm.position.z += reload * 0.12;
      }
      arm.position.applyQuaternion(h.group.quaternion).add(h.group.position);
      const to = from.sub(arm.position),
        length = to.length();
      arm.scale.set(1, 1, Math.max(0.3, length));
      arm.quaternion.setFromUnitVectors(FORWARD, to.divideScalar(length));
    });
  }
  /** Fire kick for a remote shot. */
  fire(id: string) {
    const h = this.holders.get(id);
    if (!h) return;
    const [, , speed] = KICK[WEAPONS[h.slot]?.id ?? ''] ?? KICK.riveter!;
    h.kick.tune(speed, 0.6);
    h.kick.punch(1);
  }
  /** World position of a remote muzzle, for its flash and tracer. */
  muzzle(id: string, out: THREE.Vector3) {
    const h = this.holders.get(id);
    if (!h?.parent) return false;
    h.group.updateWorldMatrix(true, false);
    out
      .copy(this.grip(WEAPONS[h.slot]?.id ?? '').muzzle)
      .applyMatrix4(h.group.matrixWorld);
    return true;
  }
  /** Hide with the avatar's own state (for example while incapacitated). */
  show(id: string, visible: boolean) {
    const h = this.holders.get(id);
    if (!h) return;
    h.group.visible = visible;
    for (const a of h.arms) a.visible = visible;
  }
  /** The player left: forget it. Shared geometry stays for the others. */
  remove(id: string) {
    const h = this.holders.get(id);
    if (!h) return;
    h.group.removeFromParent();
    for (const a of h.arms) a.removeFromParent();
    this.holders.delete(id);
  }
  /** Drop holders whose player is no longer present. */
  prune(present: ReadonlySet<string>) {
    for (const id of this.holders.keys()) if (!present.has(id)) this.remove(id);
  }
  dispose() {
    for (const id of [...this.holders.keys()]) this.remove(id);
    for (const g of this.weapons.values()) g.dispose();
    this.weapons.clear();
    this.arm?.dispose();
    this.arm = undefined;
  }
}
const FORWARD = new THREE.Vector3(0, 0, 1);
/** A closed glove at the origin and a sleeve one metre long along +Z, scaled to the
 * distance between grip and shoulder (about half a metre, so the glove is authored
 * long along that axis). Rings run from back to front, or the faces turn inside out. */
export function armGeometry() {
  const s = new Sculptor(true),
    { leather, canvas, tip } = gloveFinish,
    r = DIGITS[2]!.radii[0] * 1000;
  s.loft(
    leather,
    [
      [0, 0, -130, r * 2.2, r * 2.5],
      [0, 0, 45, r * 2.4, r * 3.2],
      [0, 0, 180, r * 2, r * 2.6],
      [0, 0, 210, 2, 2],
    ],
    8,
  );
  s.loft(
    tip,
    [
      [0, 0, -200, 35, 35],
      [0, 0, -110, 34, 34],
    ],
    8,
  );
  s.loft(
    canvas,
    [
      [0, 0, -1000, 62, 64],
      [0, 0, -500, 42, 44],
      [0, 0, -180, 33, 33],
    ],
    8,
  );
  return s.build();
}
