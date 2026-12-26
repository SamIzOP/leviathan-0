import * as T from 'three';
import { randomSeed } from '@leviathan/shared';
/** Noise fields, procedural surfaces and channel packing for the architecture
 * texture array. Nothing here needs the assets folder. */
const SIZE = 256;
type Fade = (t: number) => number;
const smooth: Fade = (t) => t * t * (3 - 2 * t);
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const step01 = (lo: number, hi: number, x: number) =>
  smooth(clamp01((x - lo) / (hi - lo)));
/** Stable 0..1 value for an integer lattice point. */
export const lattice = (x: number, y: number, salt = 0) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + salt * 97;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Remap values to a uniform 0..1 spread: "above 0.8" then always covers 20%. */
function equalise(a: Float32Array) {
  const order = Uint32Array.from(a.keys()).sort((i, j) => a[i]! - a[j]!),
    out = new Float32Array(a.length);
  order.forEach((i, rank) => (out[i] = rank / (a.length - 1)));
  return out;
}
/** Four tiling fields: 0 broad stains, 1 grain, 2 vertical water runs,
 * 3 distance from an irregular crack network (0 on the crack). */
export class NoiseField {
  readonly channels: Float32Array[];
  constructor(seed: number) {
    const rng = randomSeed(seed + 31),
      layer = (cells: number, rows = cells) => {
        const at = Float32Array.from({ length: cells * rows }, () => rng());
        return (u: number, v: number) => {
          const fx = (u - Math.floor(u)) * cells,
            fy = (v - Math.floor(v)) * rows,
            x = Math.floor(fx),
            y = Math.floor(fy),
            a = smooth(fx - x),
            b = smooth(fy - y),
            p = (i: number, j: number) => at[(j % rows) * cells + (i % cells)]!;
          return (
            (p(x, y) * (1 - a) + p(x + 1, y) * a) * (1 - b) +
            (p(x, y + 1) * (1 - a) + p(x + 1, y + 1) * a) * b
          );
        };
      },
      [warpU, warpV, a, b, c, d] = [5, 5, 4, 9, 19, 41].map((n) => layer(n)),
      [g1, g2, g3] = [37, 73, 121].map((n) => layer(n)),
      [r1, r2, r3] = [layer(88, 5), layer(37, 3), layer(11, 6)],
      N = 7,
      seeds = Float32Array.from({ length: N * N * 2 }, () => rng()),
      crack = (u: number, v: number) => {
        let near = 9,
          next = 9;
        const x = Math.floor(u * N),
          y = Math.floor(v * N);
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const k = (((y + j + N) % N) * N + ((x + i + N) % N)) * 2,
              l = Math.hypot(
                x + i + 0.1 + 0.8 * seeds[k]! - u * N,
                y + j + 0.1 + 0.8 * seeds[k + 1]! - v * N,
              );
            if (l < near) [near, next] = [l, near];
            else if (l < next) next = l;
          }
        return next - near;
      },
      make = (f: (u: number, v: number) => number) => {
        const out = new Float32Array(SIZE * SIZE);
        for (let y = 0; y < SIZE; y++)
          for (let x = 0; x < SIZE; x++)
            out[y * SIZE + x] = f(x / SIZE, y / SIZE);
        return equalise(out);
      },
      // Bent coordinates hide the lattice behind organic edges.
      bent =
        (f: (u: number, v: number) => number, k: number) =>
        (u: number, v: number) => {
          const w = (n: number) => n - Math.floor(n);
          return f(
            w(u + (warpU!(u, v) + c!(u, v) * 0.4 - 0.7) * k),
            w(v + (warpV!(u, v) + d!(u, v) * 0.3 - 0.65) * k),
          );
        };
    this.channels = [
      make(
        bent(
          (u, v) =>
            a!(u, v) * 0.42 + b!(u, v) * 0.3 + c!(u, v) * 0.18 + d!(u, v) * 0.1,
          0.13,
        ),
      ),
      make((u, v) => g1!(u, v) * 0.4 + g2!(u, v) * 0.35 + g3!(u, v) * 0.25),
      make((u, v) => r1(u, v) * 0.5 + r2(u, v) * 0.35 + r3(u, v) * 0.15),
      make(bent(crack, 0.09)),
    ];
  }
  /** Bilinear, wrapping. */
  at(channel: number, u: number, v: number) {
    const f = this.channels[channel]!,
      x = (u - Math.floor(u)) * SIZE,
      y = (v - Math.floor(v)) * SIZE,
      x0 = Math.floor(x) & 255,
      y0 = Math.floor(y) & 255,
      x1 = (x0 + 1) & 255,
      y1 = (y0 + 1) & 255,
      a = x - Math.floor(x),
      b = y - Math.floor(y);
    return (
      (f[y0 * SIZE + x0]! * (1 - a) + f[y0 * SIZE + x1]! * a) * (1 - b) +
      (f[y1 * SIZE + x0]! * (1 - a) + f[y1 * SIZE + x1]! * a) * b
    );
  }
  texture() {
    const data = new Uint8Array(SIZE * SIZE * 4);
    this.channels.forEach((c, k) =>
      c.forEach((v, i) => (data[i * 4 + k] = Math.round(v * 255))),
    );
    return dataTexture(data, SIZE, SIZE, T.RGBAFormat, true);
  }
}
export function dataTexture(
  data: Uint8Array<ArrayBuffer>,
  w: number,
  h: number,
  format: T.PixelFormat,
  repeat: boolean,
  mips = true,
) {
  const t = new T.DataTexture(data, w, h, format);
  t.wrapS = t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = mips ? T.LinearMipmapLinearFilter : T.LinearFilter;
  t.generateMipmaps = mips;
  t.needsUpdate = true;
  return t;
}
export const canvas = (w: number, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const s = i / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
});
/** One surface before packing. `height` stands in for a missing normal map. */
export interface SurfaceMaps {
  albedo: CanvasImageSource;
  normal?: CanvasImageSource | null;
  height?: CanvasImageSource | null;
  ao?: CanvasImageSource | null;
}
export interface PackOptions {
  /** Spread of light and dark around the mean. */
  contrast: number;
  /** How hard highlights (pale mortar, bare metal) are held down. */
  knee: number;
  saturation: number;
  /** Relief of a drawn height map. */
  relief: number;
  /** Keep the drawn brightness and hue: window atlases. */
  absolute?: boolean;
}
/** Packs a surface into one array slice, bottom row first so v runs upwards:
 * R square root of brightness (mean 0.5), G hue from steel blue to rust,
 * B and A tilt of the surface normal along u and v. One read therefore gives
 * colour and relief, and mipmaps flatten the relief with distance. */
export function packSurface(
  out: Uint8Array,
  offset: number,
  n: number,
  maps: SurfaceMaps,
  o: PackOptions,
) {
  const c = canvas(n).getContext('2d', { willReadFrequently: true })!,
    read = (source: CanvasImageSource) => {
      c.setTransform(1, 0, 0, -1, 0, n);
      c.drawImage(source, 0, 0, n, n);
      return c.getImageData(0, 0, n, n).data;
    },
    rgb = read(maps.albedo),
    ao = maps.ao ? read(maps.ao) : undefined,
    normal = maps.normal ? read(maps.normal) : undefined,
    height = !normal && maps.height ? read(maps.height) : undefined,
    count = n * n,
    light = new Float32Array(count),
    hue = new Float32Array(count);
  let sum = 0,
    warm = 0;
  for (let i = 0; i < count; i++) {
    const r = LINEAR[rgb[i * 4]!]!,
      g = LINEAR[rgb[i * 4 + 1]!]!,
      b = LINEAR[rgb[i * 4 + 2]!]!,
      l =
        Math.sqrt(0.2126 * r + 0.7152 * g + 0.0722 * b) *
        (ao ? 0.25 + (0.75 * ao[i * 4]!) / 255 : 1),
      h = (r - b) / (r + b + 0.004);
    light[i] = l;
    hue[i] = h;
    sum += l;
    warm += h;
  }
  const mean = Math.max(0.02, sum / count),
    cast = o.absolute ? 0 : warm / count;
  for (let i = 0; i < count; i++) {
    let nx = 0,
      ny = 0;
    if (normal) {
      nx = normal[i * 4]! / 127.5 - 1;
      ny = normal[i * 4 + 1]! / 127.5 - 1;
    } else if (height) {
      const x = i % n,
        y = i - x,
        k = (o.relief * n) / (512 * 255);
      nx =
        (height[(y + ((x + n - 1) % n)) * 4]! -
          height[(y + ((x + 1) % n)) * 4]!) *
        k;
      ny =
        (height[((i + count - n) % count) * 4]! -
          height[((i + n) % count) * 4]!) *
        k;
      const l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= l;
      ny *= l;
    }
    // Upward edges catch the overcast sky, so relief survives without lights.
    let v = light[i]! * (1 + 0.32 * ny);
    if (!o.absolute) {
      v = 0.5 + ((0.5 * v) / mean - 0.5) * o.contrast;
      if (v > 0.5) v = 0.5 + (v - 0.5) / (1 + (v - 0.5) * o.knee);
    }
    const p = offset + i * 4;
    out[p] = clamp01(v) * 255;
    out[p + 1] = clamp01(0.5 + 0.5 * (hue[i]! - cast) * o.saturation) * 255;
    out[p + 2] = clamp01(0.502 + nx * 0.5) * 255;
    out[p + 3] = clamp01(0.502 + ny * 0.5) * 255;
  }
}
/** [brightness 0..1, warmth -1..1, height 0..1] at a point of the tile. */
type Texel = [number, number, number];
type Draw = (u: number, v: number) => Texel;
/** Masonry courses: rounded, individually toned units with recessed joints. */
function courses(
  f: NoiseField,
  rows: number,
  cols: number,
  joint: number,
  look: { spread: number; dome: number; mortar: number; warmth: number },
): Draw {
  return (u, v) => {
    const wob = (f.at(1, u * 2, v * 2) - 0.5) * 0.14,
      y = v * rows + wob,
      row = Math.floor(y),
      x = u * cols + (((row % 2) + 2) % 2) * 0.5 + wob * 0.6,
      col = Math.floor(x),
      wrap = (a: number, n: number) => ((a % n) + n) % n,
      id = [wrap(col, cols), wrap(row, rows)] as const,
      dx = (0.5 - Math.abs(x - col - 0.5)) / (joint * (cols / rows)),
      dy = (0.5 - Math.abs(y - row - 0.5)) / joint,
      d = Math.min(dx, dy) + (f.at(1, u * 5, v * 5) - 0.5) * 0.9,
      unit = step01(0.45, 1.3, d),
      tone = lattice(id[0], id[1], 3),
      grain = f.at(1, u * 3 + tone, v * 3) - 0.5,
      stain = f.at(0, u, v) - 0.5,
      face = 0.48 + (tone - 0.5) * look.spread + grain * 0.16 + stain * 0.12,
      dome = look.dome * step01(0, 6, Math.min(dx, dy));
    return [
      look.mortar * (0.85 + grain * 0.4) * (1 - unit) + face * unit,
      unit * (lattice(id[0], id[1], 8) - 0.4) * look.warmth,
      0.2 + unit * (0.42 + dome + grain * 0.12 + (tone - 0.5) * 0.12),
    ];
  };
}
/** Drawn stand-ins; `setts` has no imported counterpart and is always drawn. */
function drawSurface(key: string, f: NoiseField): Draw {
  if (key === 'setts')
    return courses(f, 12, 8, 0.1, {
      spread: 0.34,
      dome: 0.3,
      mortar: 0.2,
      warmth: 0.25,
    });
  if (key === 'brick.red')
    return courses(f, 26, 8, 0.085, {
      spread: 0.26,
      dome: 0.05,
      mortar: 0.27,
      warmth: 0.5,
    });
  if (key === 'brick.soot')
    return courses(f, 16, 4, 0.09, {
      spread: 0.2,
      dome: 0.05,
      mortar: 0.26,
      warmth: 0.2,
    });
  const grain = (u: number, v: number, k: number) =>
    f.at(1, u * k, v * k) - 0.5;
  if (key === 'metal.corrugated')
    return (u, v) => {
      const wave = Math.sin(u * Math.PI * 2 * 10),
        rib = clamp01(0.5 + wave * 0.75),
        run = f.at(2, u, v) - 0.5;
      return [
        0.34 + 0.2 * rib + run * 0.12 + grain(u, v, 2) * 0.07,
        step01(0.8, 1, f.at(0, u, v) + run * 0.3) * 0.5,
        rib,
      ];
    };
  if (key === 'metal.painted')
    return (u, v) => {
      const chip = step01(
        0.74,
        0.78,
        f.at(0, u * 2, v * 2) * 0.62 + f.at(1, u * 2, v * 2) * 0.38,
      );
      return [
        0.52 - chip * 0.2 + grain(u, v, 3) * (0.08 + chip * 0.2),
        chip * 0.7,
        0.7 - chip * 0.3 + grain(u, v, 4) * 0.08,
      ];
    };
  if (key === 'metal.plates')
    return (u, v) => {
      const row = Math.floor(v * 3),
        x = u * 2 + (row % 2) * 0.5,
        dx = Math.min(x % 1, 1 - (x % 1)) / 2,
        dy = Math.min((v * 3) % 1, 1 - ((v * 3) % 1)) / 3,
        seam = 1 - step01(0.002, 0.007, Math.min(dx, dy)),
        near = Math.min(Math.abs(dx - 0.02), Math.abs(dy - 0.02)),
        along = (dx < dy ? v : u) * 40,
        rivet =
          Math.min(dx, dy) < 0.03 && Math.max(dx, dy) > 0.02
            ? 1 -
              step01(0.004, 0.009, Math.hypot(near, ((along % 1) - 0.5) / 40))
            : 0,
        run = f.at(2, u, v),
        rust = step01(0.62, 0.95, run * 0.6 + f.at(0, u, v) * 0.4);
      return [
        0.5 + rivet * 0.12 - seam * 0.34 - rust * 0.12 + grain(u, v, 3) * 0.12,
        rust * 0.7 - 0.1,
        0.5 + rivet * 0.35 - seam * 0.4 + (f.at(0, u, v) - 0.5) * 0.2,
      ];
    };
  if (key === 'metal.rusted')
    return (u, v) => {
      const n = f.at(0, u * 2, v * 2) * 0.5 + f.at(1, u * 2, v * 2) * 0.5,
        rust = step01(0.35, 0.6, n);
      return [
        0.6 - rust * 0.24 + grain(u, v, 5) * 0.2,
        rust * 0.55,
        0.5 + grain(u, v, 4) * 0.4,
      ];
    };
  if (key === 'wood.planks')
    return (u, v) => {
      const y = v * 8,
        row = Math.floor(y),
        gap = 1 - step01(0.02, 0.07, Math.min(y - row, 1 - (y - row))),
        streak = f.at(2, v * 1.5, u + lattice(row, 0) * 3) - 0.5;
      return [
        0.46 + (lattice(row, 1) - 0.5) * 0.24 + streak * 0.24 - gap * 0.34,
        (lattice(row, 2) - 0.5) * 0.4,
        0.7 - gap * 0.6 + streak * 0.2,
      ];
    };
  if (key === 'rock.rubble')
    return (u, v) => {
      // Clinker at two sizes, bedded in fines.
      const big = step01(0.25, 0.7, f.at(3, u * 2, v * 2)),
        small = step01(0.2, 0.6, f.at(3, u * 5 + 0.3, v * 5)),
        lump = big * step01(0.35, 0.6, f.at(0, u, v)),
        n = grain(u, v, 4);
      return [
        0.3 + small * 0.14 + lump * 0.16 + n * 0.22,
        (f.at(0, u * 3, v * 3) - 0.5) * 0.5,
        0.2 + small * 0.25 + lump * 0.4 + n * 0.2,
      ];
    };
  if (key === 'concrete.floor')
    return (u, v) => {
      const pit = step01(0.9, 0.97, f.at(1, u * 3, v * 3));
      return [
        0.5 + grain(u, v, 6) * 0.2 + grain(u, v, 2) * 0.1 - pit * 0.12,
        (f.at(0, u, v) - 0.5) * 0.1,
        0.6 + grain(u, v, 5) * 0.3 - pit * 0.4,
      ];
    };
  // Cast walls: board marks and blow holes; the stained mix is blotchier.
  const blotch = key === 'concrete.stained' ? 0.34 : 0.12;
  return (u, v) => {
    const y = v * 14,
      row = Math.floor(y),
      board = 1 - step01(0.02, 0.08, Math.min(y - row, 1 - (y - row))),
      hole = step01(0.94, 0.97, f.at(1, u * 2.0, v * 2.0));
    return [
      0.52 +
        (f.at(0, u, v) - 0.5) * blotch +
        (lattice(row, 5) - 0.5) * 0.05 +
        grain(u, v, 4) * 0.1 -
        board * 0.05 -
        hole * 0.2,
      (f.at(0, u + 0.4, v) - 0.5) * 0.2,
      0.6 - board * 0.12 - hole * 0.5 + grain(u, v, 4) * 0.12,
    ];
  };
}
/** Rasterise a drawn surface to an albedo and a height canvas. */
export function surfaceMaps(
  key: string,
  size: number,
  field: NoiseField,
): SurfaceMaps {
  const draw = drawSurface(key, field),
    albedo = canvas(size),
    height = canvas(size),
    ac = albedo.getContext('2d')!,
    hc = height.getContext('2d')!,
    a = ac.createImageData(size, size),
    h = hc.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [l, warm, z] = draw(x / size, 1 - (y + 0.5) / size),
        i = (y * size + x) * 4,
        q = clamp01(l) * 255;
      a.data[i] = q * (1 + warm * 0.28);
      a.data[i + 1] = q;
      a.data[i + 2] = q * (1 - warm * 0.34);
      h.data[i] = h.data[i + 1] = h.data[i + 2] = clamp01(z) * 255;
      a.data[i + 3] = h.data[i + 3] = 255;
    }
  ac.putImageData(a, 0, 0);
  hc.putImageData(h, 0, 0);
  return { albedo, height };
}
