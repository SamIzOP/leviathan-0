import type { Part, Primitive, Recipe } from './forge-data';
import { Draft } from './forge-kit';
import type { Vec3 } from './types';
export type P3 = [number, number, number];
export type Axis = 'x' | 'y' | 'z';
export const QUARTER = Math.PI / 2;
/** One family's build function. */
export type Build = (m: Rig, variant: number, roll: Roll) => void;
/** Seeded number in a range, 0..1 by default. */
export type Roll = (min?: number, max?: number) => number;
/** mulberry32. (`seeded` lives in forge-data, which must load after us.) */
export function roller(seed: number): Roll {
  let s = seed | 0;
  return (min = 0, max = 1) => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return min + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min);
  };
}
/** How far a detail may stand proud of the solid parts (tests allow 5 cm). */
const SPILL = 0.04;
type M3 = number[];
/** Row-major rotation of an Euler XYZ, the order the renderer uses. */
function matrix(x: number, y: number, z: number): M3 {
  const [a, b, c, d, e, f] = [x, y, z].flatMap((r) => [
    Math.cos(r),
    Math.sin(r),
  ]) as [number, number, number, number, number, number];
  return [
    c * e,
    -c * f,
    d,
    a * f + b * e * d,
    a * e - b * f * d,
    -b * c,
    b * f - a * e * d,
    b * e + a * f * d,
    a * c,
  ];
}
function euler(m: M3): Vec3 {
  const y = Math.asin(Math.max(-1, Math.min(1, m[2]!)));
  return Math.abs(m[2]!) < 0.9999999
    ? { x: Math.atan2(-m[5]!, m[8]!), y, z: Math.atan2(-m[1]!, m[0]!) }
    : { x: Math.atan2(m[7]!, m[4]!), y, z: 0 };
}
const multiply = (a: M3, b: M3): M3 =>
  Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3) * 3,
      c = i % 3;
    return a[r]! * b[c]! + a[r + 1]! * b[c + 3]! + a[r + 2]! * b[c + 6]!;
  });
/** `y`, or more if a loose block of this size and tilt would reach under the
 * ground there: settle() would lift the rest of the model by as much. */
export function above(y: number, size: P3, r: P3): number {
  const R = matrix(...r);
  return Math.max(
    y,
    (Math.abs(R[3]!) * size[0] +
      Math.abs(R[4]!) * size[1] +
      Math.abs(R[5]!) * size[2]) /
      2,
  );
}
/** Euler that lays local +y along an axis. */
const LAY: Record<Axis, Vec3 | undefined> = {
  x: { x: 0, y: 0, z: QUARTER },
  y: undefined,
  z: { x: QUARTER, y: 0, z: 0 },
};
/** Drafting helpers for assemblies: turned sub-groups, round stock on any axis,
 * lattices, heaps of broken material. */
export class Rig extends Draft {
  /** Draw into a child frame turned by Euler XYZ `r` and moved to `o`. */
  group(o: P3, r: P3, draw: (g: Rig) => void) {
    const g = new Rig(this.lod),
      R = matrix(...r);
    draw(g);
    for (const p of g.parts) {
      const { x, y, z } = p.position,
        t = p.rotation;
      this.parts.push({
        ...p,
        position: {
          x: o[0] + R[0]! * x + R[1]! * y + R[2]! * z,
          y: o[1] + R[3]! * x + R[4]! * y + R[5]! * z,
          z: o[2] + R[6]! * x + R[7]! * y + R[8]! * z,
        },
        rotation: euler(t ? multiply(R, matrix(t.x, t.y, t.z)) : R),
      });
    }
  }
  /** `add` with a rotation tuple; `y` is the centre. */
  tilt(
    shape: Primitive,
    p: P3,
    size: P3,
    r: P3,
    recipe: Recipe,
    detail = false,
  ) {
    this.add(shape, ...p, ...size, recipe, detail, {
      x: r[0],
      y: r[1],
      z: r[2],
    });
  }
  /** Round bar, drum or disc along an axis. */
  rod(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    dia: number,
    length: number,
    recipe: Recipe,
    detail = false,
    shape: Primitive = 'cylinder',
  ) {
    this.add(shape, x, y, z, dia, length, dia, recipe, detail, LAY[axis]);
  }
  /** Open ring around an axis: rims, bands, handwheels. */
  hoop(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    dia: number,
    length: number,
    recipe: Recipe,
    detail = true,
  ) {
    this.rod(axis, x, y, z, dia, length, recipe, detail, 'tube');
  }
  /** Rim with two crossing spokes, always close detail. */
  handwheel(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    dia: number,
    recipe: Recipe = 'iron',
  ) {
    this.hoop(axis, x, y, z, dia, 0.04, recipe);
    const l = dia * 0.9;
    for (const [a, b] of [
      [l, 0.025],
      [0.025, l],
    ] as const)
      if (axis === 'x') this.box(x, y, z, 0.02, a, b, recipe, true);
      else if (axis === 'y') this.box(x, y, z, a, 0.02, b, recipe, true);
      else this.box(x, y, z, a, b, 0.02, recipe, true);
  }
  /** Row of rivet or bolt heads, both ends included. */
  rivets(a: P3, b: P3, count: number, size = 0.04, recipe: Recipe = 'rust') {
    for (let i = 0; i < count; i++) {
      const t = count < 2 ? 0.5 : i / (count - 1);
      this.box(
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
        size,
        size,
        size,
        recipe,
        true,
      );
    }
  }
  /** Four-chord lattice member from `a` to `b`, narrowed over the `foot` and
   * `head` fractions of its length. Front and back webs stay at lod 1, or only
   * the back ones with `oneSide`. */
  lattice(
    a: P3,
    b: P3,
    width: number,
    bays: number,
    recipe: Recipe,
    {
      chord = 0.09,
      web = 0.05,
      depth = width,
      foot = 0,
      head = 0,
      ties = true,
      oneSide = false,
      skip = (_bay: number, _face: number): boolean => false,
    } = {},
  ) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as P3,
      length = Math.hypot(...d),
      half = (t: number) =>
        0.5 *
        (foot && t < foot
          ? 0.35 + (0.65 * t) / foot
          : head && t > 1 - head
            ? 0.35 + (0.65 * (1 - t)) / head
            : 1),
      corner = (t: number, x: number, z: number): P3 => [
        x * half(t) * width,
        t * length,
        z * half(t) * depth,
      ];
    this.group(
      a,
      [Math.atan2(d[2], d[1]), 0, -Math.asin(d[0] / length)],
      (g) => {
        const breaks = [0, foot, 1 - head, 1].filter(
          (t, i, all) => !i || t > all[i - 1]! + 1e-6,
        );
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            breaks.slice(1).forEach((t, i) => {
              g.beam(corner(breaks[i]!, x, z), corner(t, x, z), chord, recipe);
            });
        for (let i = 0; i < bays; i++) {
          const [s, t] = [i / bays, (i + 1) / bays],
            flip = i % 2 ? 1 : -1;
          for (const side of [-1, 1]) {
            if (!skip(i, side))
              g.beam(
                corner(s, flip, side),
                corner(t, -flip, side),
                web,
                recipe,
                oneSide && side > 0,
              );
            if (!skip(i, side * 2))
              g.beam(
                corner(s, side, -flip),
                corner(t, side, flip),
                web,
                recipe,
                true,
              );
          }
          if (i && ties)
            for (const side of [-1, 1]) {
              g.beam(
                corner(s, -1, side),
                corner(s, 1, side),
                web,
                recipe,
                true,
              );
              g.beam(
                corner(s, side, -1),
                corner(s, side, 1),
                web,
                recipe,
                true,
              );
            }
        }
      },
    );
  }
  /** One broken lump of clearly random shape and attitude. */
  lump(
    p: P3,
    size: number,
    recipe: Recipe,
    roll: Roll,
    detail = false,
    flat = 0.6,
  ) {
    const shapes: Primitive[] = [
        'box',
        'prismX',
        'shedE',
        'taper',
        'box',
        'cabin',
        'shedN',
        'prismZ',
      ],
      shape = shapes[Math.floor(roll(0, shapes.length))]!;
    this.tilt(
      shape,
      p,
      [
        size * roll(0.7, 1.3),
        size * flat * roll(0.6, 1.3),
        size * roll(0.6, 1),
      ],
      [roll(-0.5, 0.5), roll(0, 6.3), roll(-0.5, 0.5)],
      recipe,
      detail,
    );
  }
  /** Loose material tipped over an ellipse: big lumps in, small lumps out. */
  heap(
    c: P3,
    rx: number,
    rz: number,
    height: number,
    count: number,
    size: number,
    recipes: Recipe[],
    roll: Roll,
    detail = false,
  ) {
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt((i + 0.5) / count),
        a = i * 2.4 + roll(-0.5, 0.5),
        s = size * (1.15 - 0.75 * r) * roll(0.7, 1.3);
      this.lump(
        [
          c[0] + Math.cos(a) * r * rx,
          c[1] + height * (1 - r) + s * 0.12,
          c[2] + Math.sin(a) * r * rz,
        ],
        s,
        recipes[i % recipes.length]!,
        roll,
        detail,
      );
    }
  }
  /** Low irregular bed of fines under a heap, close detail by default. */
  mound(
    c: P3,
    w: number,
    h: number,
    d: number,
    recipe: Recipe,
    roll: Roll,
    detail = true,
  ) {
    for (let i = 0; i < 4; i++) {
      const k = 1 - i * 0.14,
        s = i ? 0.24 : 0;
      this.tilt(
        i % 2 ? 'taper' : 'pyramid',
        [c[0] + roll(-s, s) * w, c[1] + (h * k) / 2, c[2] + roll(-s, s) * d],
        [w * k * 0.8, h * k * (i % 2 ? 0.5 : 1), d * k * 0.8],
        [0, i * 0.7 + roll(-0.2, 0.2), 0],
        recipe,
        detail,
      );
    }
  }
  /** Boards laid along x: separate planks close up, one slab at a distance.
   * `skip` leaves planks out. */
  boards(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    count: number,
    roll: Roll,
    skip = (_i: number): boolean => false,
    recipe: Recipe = 'wood',
  ) {
    const w = (z1 - z0) / count;
    if (this.lod) {
      const kept = Array.from({ length: count }, (_, i) => i).filter(
        (i) => !skip(i),
      );
      if (kept.length)
        this.box(
          (x0 + x1) / 2,
          y,
          z0 + ((kept[0]! + kept.at(-1)! + 1) / 2) * w,
          x1 - x0,
          0.05,
          (kept.at(-1)! - kept[0]! + 1) * w,
          recipe,
        );
    }
    for (let i = 0; i < count; i++) {
      const [a, b, turn, lift] = [
        roll(-0.09, 0.09),
        roll(-0.09, 0.09),
        roll(-0.012, 0.012),
        roll(0, 0.012),
      ];
      if (this.lod || skip(i)) continue;
      this.tilt(
        'box',
        [(x0 + x1) / 2 + (a + b) / 2, y + lift, z0 + (i + 0.5) * w],
        [x1 - x0 + b - a, 0.05, w - 0.015],
        [0, turn, 0],
        recipe,
      );
    }
  }
  /** Centre on x and z, stand the solid parts on y = 0, and drop or lift the
   * few loose details that would stick out past the solid outline. */
  settle() {
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity],
      reach = (p: Part) => {
        const R = matrix(
          p.rotation?.x ?? 0,
          p.rotation?.y ?? 0,
          p.rotation?.z ?? 0,
        );
        return [0, 1, 2].map(
          (i) =>
            (Math.abs(R[i * 3]!) * p.size.x +
              Math.abs(R[i * 3 + 1]!) * p.size.y +
              Math.abs(R[i * 3 + 2]!) * p.size.z) /
            2,
        );
      },
      centre = (p: Part) => [p.position.x, p.position.y, p.position.z];
    for (const p of this.parts) {
      const c = centre(p),
        e = reach(p);
      // Colliders drop slivers under 5 cm, so they may not set the bounds.
      if (p.detail || Math.min(...e) < 0.025) continue;
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i]!, c[i]! - e[i]!);
        hi[i] = Math.max(hi[i]!, c[i]! + e[i]!);
      }
    }
    const [x, y, z] = [(lo[0]! + hi[0]!) / 2, lo[1]!, (lo[2]! + hi[2]!) / 2],
      out: Part[] = [];
    for (const p of this.parts) {
      let lift = 0;
      if (p.detail) {
        const c = centre(p),
          e = reach(p);
        if (
          [0, 1, 2].some(
            (i) =>
              c[i]! + e[i]! > hi[i]! + SPILL ||
              (i !== 1 && c[i]! - e[i]! < lo[i]! - SPILL),
          )
        )
          continue;
        lift = Math.max(0, lo[1]! - SPILL - (c[1]! - e[1]!));
      }
      out.push({
        ...p,
        position: {
          x: p.position.x - x,
          y: p.position.y - y + lift,
          z: p.position.z - z,
        },
      });
    }
    return out;
  }
}
