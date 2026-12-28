import * as THREE from 'three';
import { raycastWorld, type Vec3, type World } from '@leviathan/shared';
import { mergeColored, tinted } from './fx-props';
interface Case {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Tumble axis angles and their speeds. */
  a: number;
  b: number;
  sa: number;
  sb: number;
  ground: number;
  /** Metres it may still travel sideways before the wall found at the start. */
  room: number;
  age: number;
  scale: number;
  length: number;
  hull: boolean;
  resting: boolean;
  alive: boolean;
}
/** Case length and radius in metres (a little under life size: they pass close to
 * the eye), and colour, by weapon id. */
const CASE: Record<string, readonly [number, number, string, hull?: true]> = {
  kestrel: [0.018, 0.0042, '#cbab6c'],
  riveter: [0.032, 0.0043, '#b9935a'],
  breaker: [0.05, 0.0085, '#7a2c22', true],
  longline: [0.054, 0.006, '#b98b3f'],
};
const LIFE = 5,
  UNIT = 0.01;
/** Spent cases: one instanced mesh, a short ballistic arc, two bounces, gone after a
 * few seconds. The floor and the nearest wall are found once, at ejection. */
export class Shells {
  readonly max = 40;
  limit = 24;
  mesh: THREE.InstancedMesh;
  /** Called when a case first touches the ground. */
  land?: (hull: boolean, at: Vec3) => void;
  private cases: Case[];
  private next = 0;
  private color = new THREE.Color();
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  constructor() {
    // One centimetre of radius by one of length; instances stretch it.
    const geometry = mergeColored([
      tinted(new THREE.CylinderGeometry(UNIT, UNIT, UNIT, 9), '#ffffff'),
      tinted(
        new THREE.CylinderGeometry(
          UNIT * 1.12,
          UNIT * 1.12,
          UNIT * 0.09,
          9,
        ).translate(0, -UNIT * 0.46, 0),
        '#c9b08a',
      ),
      tinted(
        new THREE.CylinderGeometry(
          UNIT * 0.8,
          UNIT * 0.8,
          UNIT * 0.02,
          9,
        ).translate(0, UNIT * 0.495, 0),
        '#17130e',
      ),
    ]);
    this.mesh = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.55,
        roughness: 0.38,
      }),
      this.max,
    );
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.max; i++) this.mesh.setColorAt(i, this.color);
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.cases = Array.from({ length: this.max }, () => ({
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      a: 0,
      b: 0,
      sa: 0,
      sb: 0,
      ground: 0,
      room: 0,
      age: 0,
      scale: 1,
      length: 1,
      hull: false,
      resting: false,
      alive: false,
    }));
  }
  /** `right` is the unit vector out of the ejection port, `carry` the shooter's own
   * velocity. */
  eject(id: string, at: Vec3, right: Vec3, carry: Vec3, world?: World) {
    const look = CASE[id];
    if (!look) return;
    const i = this.next,
      c = this.cases[i]!,
      rand = (k: number) => (Math.random() - 0.5) * k,
      speed = 2.3 + Math.random() * 0.9;
    this.next = (this.next + 1) % this.limit;
    c.x = at.x;
    c.y = at.y;
    c.z = at.z;
    c.vx = carry.x + right.x * speed + rand(0.5);
    c.vy = Math.max(0, carry.y) * 0.5 + 1.5 + Math.random() * 0.8;
    c.vz = carry.z + right.z * speed + rand(0.5);
    c.a = Math.random() * 6.28;
    c.b = Math.random() * 6.28;
    c.sa = 14 + rand(16);
    c.sb = 9 + rand(16);
    c.age = 0;
    [c.length, c.scale] = look;
    c.hull = !!look[3];
    c.resting = false;
    c.alive = true;
    const flat = Math.hypot(c.vx, c.vz) || 1,
      ray = world && {
        wall: raycastWorld(
          world,
          at,
          { x: c.vx / flat, y: 0, z: c.vz / flat },
          4,
        ),
        down: raycastWorld(
          world,
          {
            x: at.x + (c.vx / flat) * 0.2,
            y: at.y,
            z: at.z + (c.vz / flat) * 0.2,
          },
          { x: 0, y: -1, z: 0 },
          40,
        ),
      };
    c.room = ray?.wall ? Math.max(0, ray.wall.distance - 0.05) : 1e9;
    c.ground = (ray?.down?.point.y ?? 0) + c.scale;
    this.mesh.setColorAt(i, this.color.set(look[2]));
    this.mesh.instanceColor!.needsUpdate = true;
  }
  setLimit(limit: number) {
    if (limit === this.limit) return;
    this.limit = Math.min(this.max, limit);
    for (let i = this.limit; i < this.max; i++) this.cases[i]!.alive = false;
    this.next %= this.limit;
  }
  update(dt: number, eye: Vec3) {
    let last = -1;
    for (let i = 0; i < this.max; i++) {
      const c = this.cases[i]!;
      if (!c.alive) continue;
      c.age += dt;
      // Nobody can see a finger-long case across the yard.
      if (
        c.age > LIFE ||
        Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z) > 30
      )
        c.alive = false;
      else if (!c.resting) this.step(c, dt);
      // Shrinks away at the end instead of blinking out.
      const k = c.alive ? Math.min(1, (LIFE - c.age) / 0.4) : 0;
      this.q.setFromEuler(this.e.set(c.a, c.b, 0));
      this.m.compose(
        this.p.set(c.x, c.y, c.z),
        this.q,
        this.s.set(
          (c.scale / UNIT) * k,
          (c.length / UNIT) * k,
          (c.scale / UNIT) * k,
        ),
      );
      this.mesh.setMatrixAt(i, this.m);
      last = i;
    }
    this.mesh.count = last + 1;
    this.mesh.visible = last >= 0;
    if (last >= 0) this.mesh.instanceMatrix.needsUpdate = true;
  }
  private step(c: Case, dt: number) {
    c.vy -= 12 * dt;
    const dx = c.vx * dt,
      dz = c.vz * dt;
    c.room -= Math.hypot(dx, dz);
    if (c.room < 0) {
      c.vx *= -0.3;
      c.vz *= -0.3;
      c.room = 1e9;
    } else {
      c.x += dx;
      c.z += dz;
    }
    c.y += c.vy * dt;
    c.a += c.sa * dt;
    c.b += c.sb * dt;
    if (c.y > c.ground || c.vy > 0) return;
    c.y = c.ground;
    if (c.vy < -1.5) this.land?.(c.hull, c);
    if (c.vy > -0.9) {
      // Comes to rest on its side.
      c.resting = true;
      c.a = Math.PI / 2;
      return;
    }
    c.vy *= -0.32;
    c.vx *= 0.55;
    c.vz *= 0.55;
    c.sa *= 0.6;
  }
  get live() {
    return this.cases.reduce((n, c) => n + Number(c.alive), 0);
  }
  clear() {
    for (const c of this.cases) c.alive = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }
}
