import * as THREE from 'three';
import { MARKS, type MarkKey } from './weapon-material';
/** Hard-surface construction kit for weapons and gloves. Authored in millimetres:
 * x right, y up and `f` forward (−Z). One vertex layout serves every part, so a
 * whole weapon draws with one material; chamfers carry their own wear. */
export type V3 = readonly [number, number, number];
/** Outline point: forward, up, optional corner radius. */
export type P2 = readonly [number, number, number?];
/** How the surface shader treats wear: bare steel, chipped paint, rubbed
 * polymer/rubber, or woven/leather cloth. */
export const KIND = { steel: 0, paint: 1, polymer: 2, cloth: 3 } as const;
export interface Finish {
  color: THREE.Color;
  metal: number;
  rough: number;
  wear: number;
  kind: number;
}
export const finish = (
  color: string,
  kind: keyof typeof KIND,
  rough: number,
  metal = kind === 'steel' ? 0.85 : 0,
  wear = 1,
): Finish => ({
  color: new THREE.Color(color),
  metal,
  rough,
  wear,
  kind: KIND[kind],
});
const CREASE = Math.cos((32 * Math.PI) / 180);
const v1 = new THREE.Vector3(),
  v2 = new THREE.Vector3(),
  v3 = new THREE.Vector3();
/** Area-weighted normals, smoothed only across edges flatter than the crease. */
function creased(p: ArrayLike<number>, crease = CREASE) {
  const tris = p.length / 9,
    face = new Float32Array(tris * 3),
    unit = new Float32Array(tris * 3),
    out = new Float32Array(p.length),
    at = new Map<string, number[]>();
  for (let t = 0; t < tris; t++) {
    const i = t * 9;
    v1.set(p[i + 3]! - p[i]!, p[i + 4]! - p[i + 1]!, p[i + 5]! - p[i + 2]!);
    v2.set(p[i + 6]! - p[i]!, p[i + 7]! - p[i + 1]!, p[i + 8]! - p[i + 2]!);
    v3.crossVectors(v1, v2).toArray(face, t * 3);
    v3.normalize().toArray(unit, t * 3);
    for (let k = 0; k < 3; k++) {
      const key = `${Math.round(p[i + k * 3]! * 50)},${Math.round(p[i + k * 3 + 1]! * 50)},${Math.round(p[i + k * 3 + 2]! * 50)}`;
      const list = at.get(key);
      if (list) list.push(t * 3 + k);
      else at.set(key, [t * 3 + k]);
    }
  }
  for (const list of at.values())
    for (const a of list) {
      const ta = Math.floor(a / 3) * 3;
      v1.set(0, 0, 0);
      for (const b of list) {
        const tb = Math.floor(b / 3) * 3;
        const d =
          unit[ta]! * unit[tb]! +
          unit[ta + 1]! * unit[tb + 1]! +
          unit[ta + 2]! * unit[tb + 2]!;
        if (d >= crease)
          v1.add(v2.set(face[tb]!, face[tb + 1]!, face[tb + 2]!));
      }
      v1.normalize().toArray(out, a * 3);
    }
  return { normals: out, unit };
}
/** Replace corners that carry a radius with a short arc. */
function filleted(points: readonly P2[], steps = 4) {
  const out: THREE.Vector2[] = [];
  points.forEach(([x, y, r], i) => {
    if (!r) return void out.push(new THREE.Vector2(x, y));
    const a = points[(i + points.length - 1) % points.length]!,
      b = points[(i + 1) % points.length]!;
    const da = Math.hypot(a[0] - x, a[1] - y),
      db = Math.hypot(b[0] - x, b[1] - y);
    const ka = Math.min(r, da * 0.49) / da,
      kb = Math.min(r, db * 0.49) / db;
    const p = [x + (a[0] - x) * ka, y + (a[1] - y) * ka],
      q = [x + (b[0] - x) * kb, y + (b[1] - y) * kb];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps,
        u = 1 - t;
      out.push(
        new THREE.Vector2(
          u * u * p[0]! + 2 * u * t * x + t * t * q[0]!,
          u * u * p[1]! + 2 * u * t * y + t * t * q[1]!,
        ),
      );
    }
  });
  return out;
}
/** Bone influences for a point of a skinned mesh, at most two. */
export type SkinOf = (
  x: number,
  y: number,
  z: number,
) => [number, number, number];
export interface Place {
  /** Position in mm: x, y, forward. */
  at?: V3;
  /** Radians about x, y, z (three.js axes). */
  rot?: V3;
}
export class Sculptor {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private surf: number[] = [];
  private uv: number[] = [];
  private mark: number[] = [];
  private skinI: number[] = [];
  private skinW: number[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private one = new THREE.Vector3(1, 1, 1);
  /** Current skin binding (gloves only). */
  skin?: SkinOf;
  /** Reduced detail: the remote variant skips fine parts and lowers segments. */
  constructor(public low = false) {}
  get triangles() {
    return this.pos.length / 9;
  }
  /** Append non-indexed triangles. `edge` marks worn chamfer faces. */
  raw(
    positions: ArrayLike<number>,
    f: Finish,
    place: Place = {},
    edge?: (nx: number, ny: number, nz: number, tri: number) => boolean,
    uvs?: ArrayLike<number>,
    crease?: number,
  ) {
    const { normals, unit } = creased(positions, crease);
    const at = place.at ?? [0, 0, 0],
      rot = place.rot ?? [0, 0, 0];
    this.m.compose(
      v1.set(at[0], at[1], -at[2]),
      this.q.setFromEuler(this.e.set(rot[0], rot[1], rot[2])),
      this.one,
    );
    const c = f.color,
      rgba = [c.r * 255, c.g * 255, c.b * 255, 255];
    for (let i = 0; i < positions.length; i += 3) {
      const t = Math.floor(i / 9) * 3;
      v1.set(positions[i]!, positions[i + 1]!, positions[i + 2]!).applyMatrix4(
        this.m,
      );
      v2.set(normals[i]!, normals[i + 1]!, normals[i + 2]!).applyQuaternion(
        this.q,
      );
      v3.set(unit[t]!, unit[t + 1]!, unit[t + 2]!);
      const worn = edge?.(v3.x, v3.y, v3.z, t / 3) ? f.wear : 0;
      v3.applyQuaternion(this.q);
      this.pos.push(v1.x / 1000, v1.y / 1000, v1.z / 1000);
      this.nor.push(v2.x, v2.y, v2.z);
      this.col.push(rgba[0]!, rgba[1]!, rgba[2]!, rgba[3]!);
      this.surf.push(f.metal * 255, f.rough * 255, worn * 255, f.kind * 85);
      if (uvs) this.uv.push(uvs[(i / 3) * 2]!, uvs[(i / 3) * 2 + 1]!);
      else {
        // Box projection picked per face; the grain runs along the bore.
        const ax = Math.abs(v3.x),
          ay = Math.abs(v3.y),
          az = Math.abs(v3.z);
        if (ax >= ay && ax >= az) this.uv.push(v1.z / 160, v1.y / 160);
        else if (ay >= az) this.uv.push(v1.z / 160, v1.x / 160 + 0.37);
        else this.uv.push(v1.x / 160 + 0.61, v1.y / 160);
      }
      this.mark.push(0, 0);
      if (this.skin) {
        const [a, b, w] = this.skin(v1.x, v1.y, v1.z);
        this.skinI.push(a, b, 0, 0);
        this.skinW.push(1 - w, w, 0, 0);
      }
    }
    return this;
  }
  /** Side profile extruded across x, with every edge chamfered. */
  profile(
    f: Finish,
    outline: readonly P2[],
    width: number,
    opts: Place & { bevel?: number; holes?: readonly (readonly P2[])[] } = {},
  ) {
    const bevel = this.low ? 0 : Math.min(opts.bevel ?? 1.2, width * 0.45);
    const shape = new THREE.Shape(filleted(outline, this.low ? 1 : 4));
    if (!this.low)
      for (const h of opts.holes ?? [])
        shape.holes.push(new THREE.Path(filleted(h, 3)));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: width - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
      steps: 1,
    });
    // Shape plane to (forward, up), extrusion to x.
    g.translate(0, 0, -(width - 2 * bevel) / 2).rotateY(Math.PI / 2);
    const p = (g.index ? g.toNonIndexed() : g).getAttribute('position').array;
    g.dispose();
    return this.raw(
      p,
      f,
      opts,
      (nx) => Math.abs(nx) > 0.2 && Math.abs(nx) < 0.97,
    );
  }
  /** Section across x and y, extruded along the bore: housings and handguards. */
  section(
    f: Finish,
    outline: readonly P2[],
    length: number,
    opts: Place & { bevel?: number; holes?: readonly (readonly P2[])[] } = {},
  ) {
    const bevel = this.low ? 0 : Math.min(opts.bevel ?? 1.2, length * 0.45);
    const shape = new THREE.Shape(filleted(outline, this.low ? 1 : 4));
    for (const h of opts.holes ?? [])
      shape.holes.push(new THREE.Path(filleted(h, 3)));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: length - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
      steps: 1,
    });
    g.translate(0, 0, -(length - 2 * bevel) / 2);
    const p = (g.index ? g.toNonIndexed() : g).getAttribute('position').array;
    g.dispose();
    return this.raw(
      p,
      f,
      opts,
      (_x, _y, nz) => Math.abs(nz) > 0.2 && Math.abs(nz) < 0.97,
    );
  }
  /** Soft tube through elliptical rings: fingers, palm, cuffs and sleeves.
   * Ring: centre x, y, forward, radius x, radius y; `square` flattens it. */
  loft(
    f: Finish,
    rings: readonly (readonly [number, number, number, number, number])[],
    segments: number,
    place: Place = {},
    square = 2.3,
    ripple?: (angle: number, ring: number) => number,
  ) {
    const p: number[] = [],
      uv: number[] = [];
    const point = (i: number, k: number) => {
      const [cx, cy, cf, rx, ry] = rings[i]!,
        a = ((k % segments) / segments) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a),
        r =
          (Math.abs(c) ** square + Math.abs(s) ** square) ** (-1 / square) *
          (ripple?.(a, i) ?? 1);
      return [cx + c * rx * r, cy + s * ry * r, -cf];
    };
    const at = (i: number, k: number) => [
      (k / segments) *
        Math.max(1, Math.round((rings[0]![3] + rings[0]![4]) / 26)) *
        0.5,
      rings[i]![2] / 160,
    ];
    for (let i = 0; i + 1 < rings.length; i++)
      for (let k = 0; k < segments; k++)
        for (const [a, b] of [
          [0, 0],
          [1, 1],
          [0, 1],
          [0, 0],
          [1, 0],
          [1, 1],
        ] as const) {
          p.push(...point(i + a, k + b));
          uv.push(...at(i + a, k + b));
        }
    return this.raw(p, f, place, undefined, uv, 0.2);
  }
  /** Box with all twelve edges chamfered. Size: x, y, forward. */
  box(f: Finish, size: V3, at: V3, rot?: V3, bevel = 0.8) {
    const h = [size[0] / 2, size[1] / 2, size[2] / 2] as const,
      b = Math.min(bevel, h[0] * 0.6, h[1] * 0.6, h[2] * 0.6),
      p: number[] = [];
    // Corner (sx, sy, sz) pushed out to the face of `axis`.
    const corner = (s: number[], axis: number) =>
      [0, 1, 2].map((i) => s[i]! * (i === axis ? h[i]! : h[i]! - b));
    const tri = (a: number[], c: number[], d: number[], n: number[]) => {
      v1.set(c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!);
      v2.set(d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!);
      const flip = v1.cross(v2).dot(v3.set(n[0]!, n[1]!, n[2]!)) < 0;
      p.push(...a, ...(flip ? d : c), ...(flip ? c : d));
    };
    const signs = [-1, 1];
    for (let axis = 0; axis < 3; axis++)
      for (const s of signs) {
        const u = (axis + 1) % 3,
          w = (axis + 2) % 3;
        const c = (su: number, sw: number) => {
          const k = [0, 0, 0];
          k[axis] = s;
          k[u] = su;
          k[w] = sw;
          return k;
        };
        const n = c(0, 0);
        const q = [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)].map((k) =>
          corner(k, axis),
        );
        tri(q[0]!, q[1]!, q[2]!, n);
        tri(q[0]!, q[2]!, q[3]!, n);
      }
    if (b > 0 && !this.low) {
      for (let axis = 0; axis < 3; axis++)
        for (const su of signs)
          for (const sw of signs) {
            const u = (axis + 1) % 3,
              w = (axis + 2) % 3;
            const c = (sa: number) => {
              const k = [0, 0, 0];
              k[axis] = sa;
              k[u] = su;
              k[w] = sw;
              return k;
            };
            const n = c(0);
            const a = corner(c(-1), u),
              d = corner(c(-1), w),
              e = corner(c(1), u),
              g = corner(c(1), w);
            tri(a, d, e, n);
            tri(d, g, e, n);
          }
      for (const x of signs)
        for (const y of signs)
          for (const z of signs) {
            const k = [x, y, z];
            tri(corner(k, 0), corner(k, 1), corner(k, 2), k);
          }
    }
    return this.raw(
      p,
      f,
      { at, ...(rot ? { rot } : {}) },
      (x, y, z) => Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 0.98,
    );
  }
  /** Turned part along the bore. Profile: radius, forward. */
  lathe(
    f: Finish,
    profile: readonly (readonly [number, number])[],
    place: Place = {},
    segments = 20,
  ) {
    const n = this.low ? Math.min(6, segments) : segments,
      p: number[] = [],
      worn: boolean[] = [];
    for (let i = 0; i + 1 < profile.length; i++) {
      const [r0, z0] = profile[i]!,
        [r1, z1] = profile[i + 1]!;
      const chamfer =
        Math.abs(r1 - r0) > 0.1 &&
        Math.abs(z1 - z0) > 0.1 &&
        Math.hypot(r1 - r0, z1 - z0) < 5;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2,
          b = ((k + 1) / n) * Math.PI * 2;
        const A = [Math.cos(a) * r0, Math.sin(a) * r0, -z0],
          B = [Math.cos(b) * r0, Math.sin(b) * r0, -z0],
          C = [Math.cos(b) * r1, Math.sin(b) * r1, -z1],
          D = [Math.cos(a) * r1, Math.sin(a) * r1, -z1];
        if (r0 > 0) {
          p.push(...A, ...C, ...B);
          worn.push(chamfer);
        }
        if (r1 > 0) {
          p.push(...A, ...D, ...C);
          worn.push(chamfer);
        }
      }
    }
    return this.raw(p, f, place, (_x, _y, _z, t) => worn[t]!);
  }
  /** Pin, screw or rivet head facing sideways: `side` is the outward x sign. */
  stud(
    f: Finish,
    r: number,
    height: number,
    at: V3,
    side: 1 | -1,
    slot = false,
  ) {
    if (this.low) return this;
    const c = Math.min(r, height) * 0.4;
    this.lathe(
      f,
      [
        [0, height],
        [r - c, height],
        [r, height - c],
        [r, 0],
      ]
        .map(([a, b]) => [a!, b!] as const)
        .reverse(),
      { at, rot: [0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0] },
      r > 3 ? 12 : 8,
    );
    if (slot)
      this.box(
        RECESS,
        [0.3, r * 0.45, r * 1.5],
        [at[0] + side * height, at[1], at[2]],
        [0.6, 0, 0],
        0,
      );
    return this;
  }
  /** Marking quad: `facing` is the outward direction; text reads from outside. */
  label(
    f: Finish,
    key: MarkKey,
    height: number,
    at: V3,
    facing: 'left' | 'right' | 'top' | 'back',
  ) {
    if (this.low) return this;
    const cell = MARKS[key],
      w = (height * cell.w) / cell.h / 2,
      h = height / 2;
    const p = [-w, -h, 0, w, -h, 0, w, h, 0, -w, -h, 0, w, h, 0, -w, h, 0];
    const rot: Record<typeof facing, V3> = {
      left: [0, -Math.PI / 2, 0],
      right: [0, Math.PI / 2, 0],
      top: [-Math.PI / 2, 0, 0],
      back: [0, 0, 0],
    };
    const from = this.mark.length;
    this.raw(p, f, { at, rot: rot[facing] });
    const { u0, v0, u1, v1: top } = cell;
    this.mark.splice(
      from,
      12,
      ...[u0, v0, u1, v0, u1, top, u0, v0, u1, top, u0, top],
    );
    return this;
  }
  /** The same construction on both sides; `s` is the outward x sign. */
  both(make: (s: 1 | -1) => void) {
    make(1);
    make(-1);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    const set = (
      name: string,
      data: THREE.TypedArray,
      size: number,
      norm = false,
    ) => g.setAttribute(name, new THREE.BufferAttribute(data, size, norm));
    set('position', new Float32Array(this.pos), 3);
    set('normal', new Float32Array(this.nor), 3);
    set('color', new Uint8Array(this.col.map(Math.round)), 4, true);
    set('surf', new Uint8Array(this.surf.map(Math.round)), 4, true);
    set('uv', new Float32Array(this.uv), 2);
    set('uv1', new Float32Array(this.mark), 2);
    if (this.skin) {
      set('skinIndex', new Uint8Array(this.skinI), 4);
      set('skinWeight', new Float32Array(this.skinW), 4);
    }
    return g;
  }
}
/** Openings read as depth without a real cavity behind them. */
export const RECESS = finish('#23272a', 'polymer', 0.95, 0, 0);
