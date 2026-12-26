import type { Part, Primitive, Recipe } from './forge-data';
import type { Vec3 } from './types';
type P3 = [number, number, number];
/** Shared drafting helpers for authored forge families. Coordinates are metres,
 * the model stands on y = 0, centred on x and z. `y` is a part's CENTRE here,
 * as in the older forge files. Parts marked `detail` vanish at lod 1. */
export class Draft {
  readonly parts: Part[] = [];
  constructor(readonly lod: number) {}
  add(
    shape: Primitive,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    recipe: Recipe,
    detail = false,
    rotation?: Vec3,
  ) {
    if (detail && this.lod > 0) return;
    this.parts.push({
      shape,
      position: { x, y, z },
      size: { x: w, y: h, z: d },
      recipe,
      detail,
      collision: detail ? 'decor' : 'solid',
      ...(rotation ? { rotation } : {}),
    });
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    recipe: Recipe,
    detail = false,
  ) {
    this.add('box', x, y, z, w, h, d, recipe, detail);
  }
  /** Straight member between two points: legs, braces, pipes, rebar. */
  beam(
    a: P3,
    b: P3,
    thickness: number,
    recipe: Recipe,
    detail = false,
    round = false,
  ) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      length = Math.hypot(dx, dy, dz);
    if (length < 1e-4) return;
    this.add(
      round ? 'cylinder' : 'box',
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      thickness,
      length,
      thickness,
      recipe,
      detail,
      // Euler XYZ laying local +y along the member.
      { x: Math.atan2(dz, dy), y: 0, z: -Math.asin(dx / length) },
    );
  }
  /** Round pipe through points, ball joints at the bends. */
  pipe(points: P3[], diameter: number, recipe: Recipe, detail = false) {
    points.forEach((b, i) => {
      if (!i) return;
      this.beam(points[i - 1]!, b, diameter, recipe, detail, true);
      if (i < points.length - 1)
        this.add(
          'ball',
          b[0],
          b[1],
          b[2],
          diameter * 1.06,
          diameter * 1.06,
          diameter * 1.06,
          recipe,
          detail,
        );
    });
  }
  /** Ring of bolt heads around an axis (detail only). */
  bolts(
    axis: 'x' | 'y' | 'z',
    x: number,
    y: number,
    z: number,
    radius: number,
    count: number,
    size = 0.05,
    recipe: Recipe = 'rust',
  ) {
    for (let i = 0; i < count; i++) {
      const c = Math.cos((i / count) * Math.PI * 2) * radius,
        s = Math.sin((i / count) * Math.PI * 2) * radius,
        [ox, oy, oz] =
          axis === 'x' ? [0, c, s] : axis === 'y' ? [c, 0, s] : [c, s, 0];
      this.box(x + ox!, y + oy!, z + oz!, size, size, size, recipe, true);
    }
  }
}
