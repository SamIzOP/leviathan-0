import type { Recipe } from './forge-data';
import type { Vec3 } from './types';
import { Draft } from './forge-kit';
export type P3 = [number, number, number];
export type Axis = 'x' | 'y' | 'z';
export type Dir = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';
const RAD = Math.PI / 180,
  THIN = 0.05,
  QUARTER = Math.PI / 2,
  LYING: Record<Axis, Vec3 | undefined> = {
    x: { x: 0, y: 0, z: QUARTER },
    y: undefined,
    z: { x: QUARTER, y: 0, z: 0 },
  };
/** Rotation that turns local +y towards `dir` (domes, cones). */
const TOWARDS: Record<Dir, Vec3 | undefined> = {
  '+y': undefined,
  '-y': { x: Math.PI, y: 0, z: 0 },
  '+x': { x: 0, y: 0, z: -QUARTER },
  '-x': { x: 0, y: 0, z: QUARTER },
  '+z': { x: QUARTER, y: 0, z: 0 },
  '-z': { x: -QUARTER, y: 0, z: 0 },
};
export const vector = (dir: Dir): P3 => {
  const s = dir[0] === '-' ? -1 : 1;
  return dir[1] === 'x' ? [s, 0, 0] : dir[1] === 'y' ? [0, s, 0] : [0, 0, s];
};
export const along = (p: P3, dir: Dir, distance: number): P3 => {
  const v = vector(dir);
  return [
    p[0] + v[0] * distance,
    p[1] + v[1] * distance,
    p[2] + v[2] * distance,
  ];
};
/** Rotation whose local x and y point along two square unit vectors. */
export function frame(x: P3, y: P3): Vec3 {
  const z: P3 = [
    x[1] * y[2] - x[2] * y[1],
    x[2] * y[0] - x[0] * y[2],
    x[0] * y[1] - x[1] * y[0],
  ];
  return Math.abs(z[0]) < 0.99999
    ? {
        x: Math.atan2(-z[1], z[2]),
        y: Math.asin(z[0]),
        z: Math.atan2(-y[0], x[0]),
      }
    : { x: Math.atan2(y[2], y[1]), y: Math.asin(Math.sign(z[0])), z: 0 };
}
/** Shells are twelve-sided: distance from the axis to the plate at an angle. */
export const skin = (radius: number, degrees: number) =>
  (radius * Math.cos(15 * RAD)) /
  Math.cos(((((degrees % 30) + 30) % 30) - 15) * RAD);
/** Point on a circle, degrees from +z towards +x. */
export const polar = (r: number, degrees: number): [number, number] => [
  Math.sin(degrees * RAD) * r,
  Math.cos(degrees * RAD) * r,
];
/** Points on a level circle, for ring railings and columns. */
export const circle = (
  r: number,
  y: number,
  count: number,
  from = 0,
  sweep = 360,
) =>
  Array.from({ length: count }, (_, i): P3 => {
    const n = sweep === 360 ? count : count - 1,
      [x, z] = polar(r, from + (i / n) * sweep);
    return [x, y, z];
  });
/** Shells, seams and pipework on top of the shared Draft. */
export class Pipework extends Draft {
  private state: number;
  constructor(
    lod: number,
    readonly variant: number,
    seed: number,
  ) {
    super(lod);
    this.state = (seed + variant * 7919) | 0;
  }
  /** Same generator as forge-data's seeded(); importing it would be a cycle. */
  random() {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) | 0;
    return (this.state >>> 0) / 4294967296;
  }
  /** Big round body: stays twelve-sided at lod 1. */
  shell(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    length: number,
    recipe: Recipe,
    detail = false,
  ) {
    if (axis === 'y' && !this.lod)
      this.add('cylinder', x, y, z, diameter, length, diameter, recipe, detail);
    else
      this.add(
        'cylinderX',
        x,
        y,
        z,
        length,
        diameter,
        diameter,
        recipe,
        detail,
        axis === 'x'
          ? undefined
          : axis === 'y'
            ? { x: 0, y: 0, z: QUARTER }
            : { x: 0, y: QUARTER, z: 0 },
      );
  }
  /** Small round stock: six-sided at lod 1, square bar when under 5 cm. */
  rod(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    length: number,
    recipe: Recipe,
    detail = false,
  ) {
    this.add(
      detail && diameter <= THIN ? 'box' : 'cylinder',
      x,
      y,
      z,
      diameter,
      length,
      diameter,
      recipe,
      detail,
      LYING[axis],
    );
  }
  /** Hollow pipe or open rim, wall 10% of the diameter. */
  tube(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    length: number,
    recipe: Recipe,
    detail = false,
    shape: 'tube' | 'ring' = 'tube',
  ) {
    this.add(
      shape,
      x,
      y,
      z,
      diameter,
      length,
      diameter,
      recipe,
      detail,
      LYING[axis],
    );
  }
  /** Pressed end bulging towards `dir` from its rim at (x, y, z). */
  dish(
    dir: Dir,
    x: number,
    y: number,
    z: number,
    diameter: number,
    depth: number,
    recipe: Recipe,
    detail = false,
    shape: 'dome' | 'cone' = 'dome',
  ) {
    const c = along([x, y, z], dir, depth / 2);
    this.add(
      // A shallow end reads the same as a cone far away, at a third of the cost.
      this.lod && depth < diameter * 0.3 ? 'cone' : shape,
      ...c,
      diameter,
      depth,
      diameter,
      recipe,
      detail,
      TOWARDS[dir],
    );
  }
  /** Heads on a circle; `faceted` keeps them on a twelve-sided plate. */
  studs(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    count: number,
    size: number,
    recipe: Recipe = 'rust',
    length = size,
    faceted = false,
    from = 0,
    to = 360,
  ) {
    if (this.lod) return;
    const n = to - from < 360 ? count - 1 : count;
    for (let i = 0; i < count; i++) {
      const a = from + ((i + (n === count ? 0.5 : 0)) / n) * (to - from),
        [s, c] = polar(faceted ? skin(diameter / 2, a) : diameter / 2, a);
      if (axis === 'y')
        this.box(x + s, y, z + c, size, length, size, recipe, true);
      else if (axis === 'z')
        this.box(x + s, y + c, z, size, size, length, recipe, true);
      else this.box(x, y + c, z + s, length, size, size, recipe, true);
    }
  }
  /** Plate, strap or streak lying on a round shell. The centre is the shell's
   * axis at that station; degrees run from +z (upright) or the top (lying). */
  cleat(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    degrees: number,
    width: number,
    length: number,
    proud: number,
    recipe: Recipe,
    detail = true,
  ) {
    const depth = proud + 0.04,
      r = skin(diameter / 2, degrees) + proud - depth / 2,
      [s, c] = polar(r, degrees),
      a = degrees * RAD;
    if (axis === 'y')
      this.add('box', x + s, y, z + c, width, length, depth, recipe, detail, {
        x: 0,
        y: a,
        z: 0,
      });
    else if (axis === 'z')
      this.add('box', x + s, y + c, z, width, depth, length, recipe, detail, {
        x: 0,
        y: 0,
        z: -a,
      });
    else
      this.add('box', x, y + c, z + s, length, depth, width, recipe, detail, {
        x: a,
        y: 0,
        z: 0,
      });
  }
  /** Lapped seam along a shell with its rivets. */
  seam(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    degrees: number,
    length: number,
    rivets: number,
    recipe: Recipe,
    width = 0.16,
  ) {
    if (this.lod) return;
    this.cleat(axis, x, y, z, diameter, degrees, width, length, 0.012, recipe);
    for (let i = 0; i < rivets; i++) {
      const t = ((i + 0.5) / rivets - 0.5) * length;
      this.cleat(
        axis,
        x + (axis === 'x' ? t : 0),
        y + (axis === 'y' ? t : 0),
        z + (axis === 'z' ? t : 0),
        diameter,
        degrees,
        0.045,
        0.045,
        0.035,
        'iron',
      );
    }
  }
  /** Flanged joint: a disc and a circle of through bolts. */
  flange(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    bolts = 8,
    recipe: Recipe = 'iron',
    thickness = Math.max(0.05, diameter * 0.12),
    detail = false,
  ) {
    // Wide flanges keep twelve sides at lod 1, like the shells they join.
    this[diameter > 0.8 ? 'shell' : 'rod'](
      axis,
      x,
      y,
      z,
      diameter,
      thickness,
      recipe,
      detail,
    );
    const size = Math.max(0.022, Math.min(0.06, diameter * 0.075));
    this.studs(
      axis,
      x,
      y,
      z,
      diameter * 0.84,
      bolts,
      size,
      'galvanized',
      thickness + size * 1.5,
    );
  }
  /** Quarter bend; `u` and `v` point from the corner back along both legs. */
  elbow(corner: P3, u: P3, v: P3, diameter: number, recipe: Recipe) {
    const s = diameter * 2.5;
    this.add(
      'elbow',
      corner[0] + 0.3 * s * (u[0] + v[0]),
      corner[1] + 0.3 * s * (u[1] + v[1]),
      corner[2] + 0.3 * s * (u[2] + v[2]),
      s,
      s,
      s * 1.1,
      recipe,
      true,
      frame(v, [-u[0], -u[1], -u[2]]),
    );
  }
  /** Pipe through points with swept bends (centre-line radius two diameters)
   * where the legs are square and long enough, ball joints elsewhere. */
  run(points: P3[], diameter: number, recipe: Recipe, detail = false) {
    const bend = diameter * 2;
    let from = points[0]!;
    const round = !detail || diameter > THIN;
    for (let i = 1; i < points.length; i++) {
      const at = points[i]!,
        next = points[i + 1];
      if (!next || this.lod) {
        this.beam(from, at, diameter, recipe, detail, round);
        from = at;
        continue;
      }
      const unit = (a: P3, b: P3): [P3, number] => {
          const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
            l = Math.hypot(...d) || 1;
          return [[d[0] / l, d[1] / l, d[2] / l], l];
        },
        [u, before] = unit(at, from),
        [v, after] = unit(at, next),
        square = Math.abs(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) < 0.01;
      if (round && square && before > bend - 1e-3 && after > bend - 1e-3) {
        this.elbow(at, u, v, diameter, recipe);
        this.beam(
          from,
          [at[0] + u[0] * bend, at[1] + u[1] * bend, at[2] + u[2] * bend],
          diameter,
          recipe,
          detail,
          round,
        );
        from = [at[0] + v[0] * bend, at[1] + v[1] * bend, at[2] + v[2] * bend];
      } else {
        this.beam(from, at, diameter, recipe, detail, round);
        const d = diameter * 1.04;
        if (round) this.add('ball', ...at, d, d, d, recipe, true);
        from = at;
      }
    }
  }
}
