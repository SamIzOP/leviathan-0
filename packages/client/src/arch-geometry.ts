import * as T from 'three';
import { isLayered, section } from '../../shared/src/solid-shapes';
/** Unit shapes for the merged architecture layer. `face` stores, per vertex,
 * signed position on its own face (-0.5..0.5) and which size axis (0 x, 1 y,
 * 2 z, -1 none) scales it, so the shader knows how far every pixel is from the
 * nearest edge and from the top of its piece. Quads store atlas UVs instead. */
export interface Template {
  position: number[];
  normal: number[];
  face: number[];
  index: number[];
}
const NONE = -1;
const empty = (): Template => ({
  position: [],
  normal: [],
  face: [],
  index: [],
});
type P3 = [number, number, number];
function quad(
  t: Template,
  corners: [P3, P3, P3, P3],
  normals: [P3, P3, P3, P3],
  faces: [number, number][],
  axes: [number, number],
) {
  const base = t.position.length / 3;
  corners.forEach((p, i) => {
    t.position.push(...p);
    t.normal.push(...normals[i]!);
    t.face.push(faces[i]![0], faces[i]![1], axes[0], axes[1]);
  });
  t.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
const UV: [number, number][] = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
];
const same = (n: P3): [P3, P3, P3, P3] => [n, n, n, n];
function box(): Template {
  const t = empty(),
    h = 0.5;
  // Counter-clockwise from outside; second face axis is always "up" on walls.
  quad(
    t,
    [
      [-h, -h, h],
      [h, -h, h],
      [h, h, h],
      [-h, h, h],
    ],
    same([0, 0, 1]),
    UV,
    [0, 1],
  );
  quad(
    t,
    [
      [h, -h, -h],
      [-h, -h, -h],
      [-h, h, -h],
      [h, h, -h],
    ],
    same([0, 0, -1]),
    UV,
    [0, 1],
  );
  quad(
    t,
    [
      [h, -h, h],
      [h, -h, -h],
      [h, h, -h],
      [h, h, h],
    ],
    same([1, 0, 0]),
    UV,
    [2, 1],
  );
  quad(
    t,
    [
      [-h, -h, -h],
      [-h, -h, h],
      [-h, h, h],
      [-h, h, -h],
    ],
    same([-1, 0, 0]),
    UV,
    [2, 1],
  );
  quad(
    t,
    [
      [-h, h, h],
      [h, h, h],
      [h, h, -h],
      [-h, h, -h],
    ],
    same([0, 1, 0]),
    UV,
    [0, 2],
  );
  quad(
    t,
    [
      [-h, -h, -h],
      [h, -h, -h],
      [h, -h, h],
      [-h, -h, h],
    ],
    same([0, -1, 0]),
    UV,
    [0, 2],
  );
  return t;
}
/** A box without the faces set in `hidden` (bit order: +z -z +x -x +y -y). */
function openBox(hidden: number): Template {
  const t = box(),
    keep = (list: number[], size: number) =>
      list.filter((_, i) => !((hidden >> Math.floor(i / size)) & 1));
  const faces = 6 - keep([0, 1, 2, 3, 4, 5], 1).length;
  return {
    position: keep(t.position, 12),
    normal: keep(t.normal, 12),
    face: keep(t.face, 16),
    index: t.index.slice(0, (6 - faces) * 6),
  };
}
/** Lofts a layered solid from the same section function collision uses. */
function layered(shape: string): Template {
  if (!isLayered(shape)) throw new Error('Not a layered shape: ' + shape);
  const t = empty(),
    vault = shape.startsWith('vault'),
    steps = vault ? [0, 0.25, 0.48, 0.68, 0.83, 0.93, 0.985, 1] : [0, 1],
    normalOf = (a: P3, b: P3, c: P3): P3 => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        n: P3 = [
          u[1]! * w[2]! - u[2]! * w[1]!,
          u[2]! * w[0]! - u[0]! * w[2]!,
          u[0]! * w[1]! - u[1]! * w[0]!,
        ],
        l = Math.hypot(...n) || 1;
      return [n[0] / l, n[1] / l, n[2] / l];
    };
  const ring = (at: number): [P3, P3, P3, P3] => {
    const [x0, x1, z0, z1] = section(shape, at);
    return [
      [x0, at - 0.5, z1],
      [x1, at - 0.5, z1],
      [x1, at - 0.5, z0],
      [x0, at - 0.5, z0],
    ];
  };
  // Curved vault flanks shade smoothly: gradient of 4 r^2 + t^2 = 1.
  const curve = (p: P3): P3 => {
    const r = shape === 'vaultX' ? p[2] : p[0],
      n: P3 =
        shape === 'vaultX' ? [0, p[1] + 0.5, 4 * r] : [4 * r, p[1] + 0.5, 0],
      l = Math.hypot(...n) || 1;
    return [n[0] / l, n[1] / l, n[2] / l];
  };
  for (let i = 1; i < steps.length; i++) {
    const lo = ring(steps[i - 1]!),
      hi = ring(steps[i]!);
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4,
        corners: [P3, P3, P3, P3] = [
          lo[side]!,
          lo[next]!,
          hi[next]!,
          hi[side]!,
        ],
        flat = normalOf(corners[0], corners[1], corners[2]),
        along = side % 2 === 0 ? 0 : 2,
        curved = vault && (shape === 'vaultX') === (side % 2 === 0),
        n: [P3, P3, P3, P3] = curved
          ? [
              curve(corners[0]),
              curve(corners[1]),
              curve(corners[2]),
              curve(corners[3]),
            ]
          : same(
              Number.isFinite(flat[0]) && Math.hypot(...flat) > 0.5
                ? flat
                : [0, 1, 0],
            );
      quad(
        t,
        corners,
        n,
        corners.map((p) => [p[along]!, p[1]!] as [number, number]),
        [along, 1],
      );
    }
  }
  const top = ring(1),
    bottom = ring(0),
    [x0, x1, z0, z1] = section(shape, 1);
  if (x1 - x0 > 0.01 && z1 - z0 > 0.01)
    quad(
      t,
      top,
      same([0, 1, 0]),
      top.map((p) => [p[0], p[2]] as [number, number]),
      [0, 2],
    );
  quad(
    t,
    [bottom[3], bottom[2], bottom[1], bottom[0]],
    same([0, -1, 0]),
    [bottom[3], bottom[2], bottom[1], bottom[0]].map(
      (p) => [p[0], p[2]] as [number, number],
    ),
    [0, 2],
  );
  return t;
}
/** Side band between two radii. Vertices sit at multiples of 360/n degrees from
 * +z, matching the twelve-sided collision solid. */
function round(sides: number, top = 1, axis: 'x' | 'y' | 'z' = 'y'): Template {
  const t = empty(),
    slope = (0.5 - 0.5 * top) as number,
    at = (i: number, r: number, y: number): P3 => {
      const a = (i / sides) * Math.PI * 2;
      return [Math.sin(a) * r, y, Math.cos(a) * r];
    };
  for (let i = 0; i < sides; i++) {
    const n = (j: number): P3 => {
      const [x, , z] = at(j, 1, 0),
        l = Math.hypot(1, slope);
      return [x / l, slope / l, z / l];
    };
    quad(
      t,
      [
        at(i, 0.5, -0.5),
        at(i + 1, 0.5, -0.5),
        at(i + 1, 0.5 * top, 0.5),
        at(i, 0.5 * top, 0.5),
      ],
      [n(i), n(i + 1), n(i + 1), n(i)],
      [
        [0, -0.5],
        [0, -0.5],
        [0, 0.5],
        [0, 0.5],
      ],
      [NONE, 1],
    );
  }
  for (const [y, r, up] of [
    [0.5, 0.5 * top, 1],
    [-0.5, 0.5, -1],
  ] as const) {
    if (r < 0.005) continue;
    const base = t.position.length / 3;
    for (let i = 0; i < sides; i++) {
      t.position.push(...at(i, r, y));
      t.normal.push(0, up, 0);
      t.face.push(0, 0, NONE, NONE);
    }
    for (let i = 2; i < sides; i++)
      t.index.push(
        base,
        base + (up > 0 ? i - 1 : i),
        base + (up > 0 ? i : i - 1),
      );
  }
  if (axis === 'y') return t;
  // Same axis swaps as the lying collision solids (length runs along x or z).
  const turn = (a: number[]) => {
    for (let i = 0; i < a.length; i += 3) {
      const [x, y, z] = [a[i]!, a[i + 1]!, a[i + 2]!];
      if (axis === 'x') [a[i], a[i + 1], a[i + 2]] = [y, -x, z];
      else [a[i], a[i + 1], a[i + 2]] = [x, -z, y];
    }
  };
  turn(t.position);
  turn(t.normal);
  for (let i = 0; i < t.face.length; i += 4) {
    t.face[i + 1] = t.position[(i / 4) * 3 + 1]!;
    t.face[i + 3] = 1;
  }
  return t;
}
/** Convert any three geometry (forge primitives, domes, bends) to a template. */
export function fromGeometry(g: T.BufferGeometry, dispose = true): Template {
  const p = g.attributes.position!,
    n = g.attributes.normal!,
    t = empty();
  for (let i = 0; i < p.count; i++) {
    t.position.push(p.getX(i), p.getY(i), p.getZ(i));
    t.normal.push(n.getX(i), n.getY(i), n.getZ(i));
    t.face.push(0, p.getY(i), NONE, 1);
  }
  if (g.index)
    for (let i = 0; i < g.index.count; i++) t.index.push(g.index.getX(i));
  else for (let i = 0; i < p.count; i++) t.index.push(i);
  if (dispose) g.dispose();
  return t;
}
function arch(ring: boolean, sides: number): Template {
  const s = new T.Shape();
  s.absarc(0, 0, 0.5, 0, Math.PI, false);
  if (ring) {
    s.lineTo(-0.41, 0);
    s.absarc(0, 0, 0.41, Math.PI, 0, true);
  }
  s.closePath();
  const g = new T.ExtrudeGeometry(s, {
    depth: 1,
    bevelEnabled: false,
    // Three.js doubles this for an arc: a half-round of 10 or 20 pieces.
    curveSegments: sides > 8 ? 10 : 5,
  });
  // Unit height: the half-round is 0.5 tall before scaling.
  g.scale(1, 2, 1);
  g.translate(0, -0.5, -0.5);
  g.computeVertexNormals();
  return fromGeometry(g);
}
function atlasQuad(): Template {
  const t = empty();
  quad(
    t,
    [
      [-0.5, -0.5, 0],
      [0.5, -0.5, 0],
      [0.5, 0.5, 0],
      [-0.5, 0.5, 0],
    ],
    same([0, 0, 1]),
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    [NONE, NONE],
  );
  return t;
}
const cache = new Map<string, Template>();
/** `sides` only affects round shapes: thin or distant ones need fewer. */
export function template(shape: string, sides = 12): Template {
  const key = `${shape}/${sides}`;
  let t = cache.get(key);
  if (!t) cache.set(key, (t = build(shape, sides)));
  return t;
}
function build(shape: string, sides: number): Template {
  if (shape === 'box') return box();
  if (shape.startsWith('box:')) return openBox(Number(shape.slice(4)));
  if (shape === 'quad') return atlasQuad();
  if (isLayered(shape)) return layered(shape);
  if (shape === 'cylinder') return round(sides);
  if (shape === 'cylinderX') return round(sides, 1, 'x');
  if (shape === 'cylinderZ') return round(sides, 1, 'z');
  if (shape === 'cone') return round(sides, 0);
  if (shape.startsWith('frustum:'))
    return round(sides, Math.max(0, Number(shape.slice(8)) || 0));
  if (shape === 'ball') return fromGeometry(new T.SphereGeometry(0.5, 8, 6));
  if (shape === 'dome')
    return fromGeometry(
      new T.SphereGeometry(0.5, sides, 4, 0, Math.PI * 2, 0, Math.PI / 2)
        .scale(1, 2, 1)
        .translate(0, -0.5, 0),
    );
  if (shape === 'archRing') return arch(true, sides);
  if (shape === 'archFill') return arch(false, sides);
  if (shape === 'elbow')
    // Pipe diameter is 0.4 of the size; the bend enters at -y and leaves at +x.
    return fromGeometry(
      new T.TorusGeometry(0.8, 0.2, 6, 6, Math.PI / 2)
        .rotateZ(Math.PI / 2)
        .translate(0.5, -0.5, 0),
    );
  if (shape === 'ring')
    return fromGeometry(
      new T.LatheGeometry(
        [
          new T.Vector2(0.44, -0.5),
          new T.Vector2(0.5, -0.5),
          new T.Vector2(0.5, 0.5),
          new T.Vector2(0.44, 0.5),
          new T.Vector2(0.44, -0.5),
        ],
        sides,
      ),
    );
  throw new Error('Unknown architecture shape: ' + shape);
}
/** The same unit shape as a plain geometry, for collision proxies and tests. */
export function templateGeometry(shape: string): T.BufferGeometry {
  if (shape === 'box') return new T.BoxGeometry();
  const t = template(shape),
    g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(t.position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(t.normal, 3));
  // Box projection: the game maps textures by world position, but exported GLBs
  // are opened in other tools and need UVs.
  const uv: number[] = [];
  for (let i = 0; i < t.position.length; i += 3) {
    const [x, y, z] = t.position.slice(i, i + 3) as [number, number, number],
      [nx, ny, nz] = [0, 1, 2].map((k) => Math.abs(t.normal[i + k]!)) as [
        number,
        number,
        number,
      ];
    uv.push(
      (nx > ny && nx > nz ? z : x) + 0.5,
      (ny >= nx && ny >= nz ? z : y) + 0.5,
    );
  }
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex([...t.index]);
  return g;
}
export interface Paint {
  /** sRGB 0..1, already multiplied by tone. */
  rgb: [number, number, number];
  /** Paint slot (layerIndex in arch-material.ts), 0..31. */
  layer: number;
}
const pieceSeed = (x: number, y: number, z: number) => {
  const h = Math.imul(
    Math.round(x * 8) * 73 + Math.round(y * 8) * 179 + Math.round(z * 8) * 283,
    2654435761,
  );
  return h >>> 29;
};
type Numbers =
  | Float32Array<ArrayBuffer>
  | Int8Array<ArrayBuffer>
  | Uint8Array<ArrayBuffer>
  | Uint16Array<ArrayBuffer>
  | Uint32Array<ArrayBuffer>;
function resized<A extends Numbers>(from: A, length: number): A {
  const to = new (from.constructor as new (length: number) => A)(length);
  to.set(from);
  return to;
}
/** Appends transformed templates into one compact geometry (28 bytes a vertex). */
export class MergeBuffer {
  // Typed, because the level writes some 100 million numbers here: as plain
  // arrays they were most of the garbage that froze a frame after loading.
  private position = new Float32Array(0);
  private normal = new Int8Array(0);
  private paint = new Uint8Array(0);
  /** Half floats. */
  private face = new Uint16Array(0);
  private index = new Uint32Array(0);
  private vertices = 0;
  private indices = 0;
  get empty() {
    return !this.indices;
  }
  private reserve(vertices: number, indices: number) {
    if (vertices * 3 > this.position.length) {
      const n = Math.max(vertices, this.vertices * 2, 256);
      this.position = resized(this.position, n * 3);
      this.normal = resized(this.normal, n * 4);
      this.paint = resized(this.paint, n * 4);
      this.face = resized(this.face, n * 4);
    }
    if (indices > this.index.length)
      this.index = resized(
        this.index,
        Math.max(indices, this.indices * 2, 384),
      );
  }
  /** `m` is a row-major 3 x 4 matrix; `size` scales the per-face coordinates;
   * `uv` [u0, v0, u1, v1] maps atlas quads instead. */
  add(
    t: Template,
    m: ArrayLike<number>,
    size: ArrayLike<number>,
    { rgb, layer }: Paint,
    uv?: ArrayLike<number>,
    /** Window kind for quads: see GLAZING in arch-shader.ts. */
    mode = 0,
  ) {
    const base = this.vertices,
      n = t.position.length / 3,
      // Inverse-transpose directions for non-uniform scale: columns / length^2.
      l0 = m[0]! ** 2 + m[4]! ** 2 + m[8]! ** 2 || 1,
      l1 = m[1]! ** 2 + m[5]! ** 2 + m[9]! ** 2 || 1,
      l2 = m[2]! ** 2 + m[6]! ** 2 + m[10]! ** 2 || 1,
      r = Math.min(255, Math.max(0, Math.round(rgb[0] * 255))),
      g = Math.min(255, Math.max(0, Math.round(rgb[1] * 255))),
      b = Math.min(255, Math.max(0, Math.round(rgb[2] * 255))),
      // Three spare bits give each piece its own stains, damp line and repairs.
      code = layer + 32 * pieceSeed(m[3]!, m[7]!, m[11]!);
    this.reserve(base + n, this.indices + t.index.length);
    const { position, normal, paint, face, index } = this,
      half = T.DataUtils.toHalfFloat;
    for (let i = 0; i < n; i++) {
      const p = (base + i) * 3,
        q = (base + i) * 4,
        x = t.position[i * 3]!,
        y = t.position[i * 3 + 1]!,
        z = t.position[i * 3 + 2]!,
        a = t.normal[i * 3]! / l0,
        c = t.normal[i * 3 + 1]! / l1,
        d = t.normal[i * 3 + 2]! / l2;
      position[p] = m[0]! * x + m[1]! * y + m[2]! * z + m[3]!;
      position[p + 1] = m[4]! * x + m[5]! * y + m[6]! * z + m[7]!;
      position[p + 2] = m[8]! * x + m[9]! * y + m[10]! * z + m[11]!;
      const nx = m[0]! * a + m[1]! * c + m[2]! * d,
        ny = m[4]! * a + m[5]! * c + m[6]! * d,
        nz = m[8]! * a + m[9]! * c + m[10]! * d,
        l = Math.hypot(nx, ny, nz) || 1;
      normal[q] = Math.round((nx / l) * 127);
      normal[q + 1] = Math.round((ny / l) * 127);
      normal[q + 2] = Math.round((nz / l) * 127);
      paint[q] = r;
      paint[q + 1] = g;
      paint[q + 2] = b;
      paint[q + 3] = code;
      const fu = t.face[i * 4]!,
        fv = t.face[i * 4 + 1]!,
        au = t.face[i * 4 + 2]!,
        av = t.face[i * 4 + 3]!;
      if (uv) {
        face[q] = half(uv[0]! + (uv[2]! - uv[0]!) * fu);
        face[q + 1] = half(uv[1]! + (uv[3]! - uv[1]!) * fv);
        face[q + 2] = half(mode);
      } else {
        const su = au < 0 ? 0 : size[au]!,
          sv = av < 0 ? 0 : size[av]!;
        face[q] = half(fu * su);
        face[q + 1] = half(fv * sv);
        face[q + 2] = half(au < 0 ? 1000 : su / 2);
        face[q + 3] = half(av < 0 ? 1000 : sv / 2);
      }
    }
    for (let i = 0; i < t.index.length; i++)
      index[this.indices + i] = base + t.index[i]!;
    this.vertices += n;
    this.indices += t.index.length;
  }
  build(): T.BufferGeometry {
    const g = new T.BufferGeometry(),
      n = this.vertices;
    g.setAttribute(
      'position',
      new T.BufferAttribute(this.position.slice(0, n * 3), 3),
    );
    g.setAttribute(
      'normal',
      new T.BufferAttribute(this.normal.slice(0, n * 4), 4, true),
    );
    g.setAttribute(
      'paint',
      new T.BufferAttribute(this.paint.slice(0, n * 4), 4, false),
    );
    g.setAttribute(
      'face',
      new T.Float16BufferAttribute(this.face.slice(0, n * 4), 4),
    );
    g.setIndex(new T.BufferAttribute(this.index.slice(0, this.indices), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}
