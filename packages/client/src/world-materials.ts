import * as T from 'three';
import { randomSeed, type Surface } from '@leviathan/shared';
import { surface, surfaceUniforms, KIND } from './surface-shader';
import { worldPalette } from './theme';
/** Zone material sets: surface class -> CC0 material key in asset-manifest.json.
 * A missing key or file keeps the procedural canvas maps. */
export const ZONE_MATERIALS: Record<
  string,
  Partial<Record<Surface, string>>
> = {
  entrance: {
    asphalt: 'asphalt.wet',
    concrete: 'concrete.stained',
    brick: 'brick.red',
    metal: 'metal.painted',
    wood: 'wood.planks',
  },
  tenements: {
    asphalt: 'asphalt.wet',
    concrete: 'concrete.stained',
    brick: 'brick.soot',
    metal: 'metal.rusted',
    wood: 'wood.planks',
  },
  rail: {
    asphalt: 'asphalt.wet',
    concrete: 'concrete.stained',
    brick: 'brick.red',
    metal: 'metal.corrugated',
    wood: 'wood.planks',
  },
  pumps: {
    asphalt: 'concrete.floor',
    concrete: 'concrete.clean',
    brick: 'brick.red',
    metal: 'metal.painted',
    wood: 'wood.planks',
  },
  slag: {
    asphalt: 'rock.rubble',
    concrete: 'concrete.stained',
    brick: 'brick.soot',
    metal: 'metal.dark',
    wood: 'wood.planks',
  },
  hall: {
    asphalt: 'concrete.floor',
    concrete: 'concrete.floor',
    brick: 'brick.soot',
    metal: 'metal.plates',
    wood: 'wood.planks',
  },
  core: {
    asphalt: 'concrete.floor',
    concrete: 'concrete.stained',
    brick: 'brick.soot',
    metal: 'metal.dark',
    wood: 'wood.planks',
  },
  boundary: {
    asphalt: 'asphalt.wet',
    concrete: 'concrete.stained',
    brick: 'brick.soot',
    metal: 'metal.rusted',
  },
};
/** District wear: rust, soot, pale ash and surviving wall render, 0-1. */
const ZONE_WEAR: Record<
  string,
  { rust: number; soot: number; ash: number; render: number; plaster: string }
> = {
  entrance: { rust: 0.2, soot: 0.2, ash: 0, render: 0.75, plaster: '#a39d90' },
  tenements: { rust: 0.3, soot: 0.15, ash: 0, render: 1, plaster: '#a8a18f' },
  rail: { rust: 0.36, soot: 0.2, ash: 0, render: 0.4, plaster: '#8f979a' },
  pumps: { rust: 0.24, soot: 0.05, ash: 0, render: 0.6, plaster: '#9caaa4' },
  slag: { rust: 0.45, soot: 0.55, ash: 0.8, render: 0.15, plaster: '#8c8a86' },
  hall: { rust: 0.32, soot: 0.4, ash: 0.15, render: 0.3, plaster: '#949693' },
  core: { rust: 0.4, soot: 0.5, ash: 0.35, render: 0.2, plaster: '#938d85' },
  boundary: { rust: 0.3, soot: 0.25, ash: 0, render: 0.6, plaster: '#979a98' },
};
/** Dry linear albedo each family averages to, from measured material ranges.
 * Maps are normalised to it, so a district reads the same with downloaded
 * textures, 512 px copies or the procedural fallback. */
const ALBEDO: Record<string, number> = {
  asphalt: 0.125,
  concrete: 0.33,
  brick: 0.2,
  metal: 0.21,
  wood: 0.2,
  glass: 0.07,
};
const luminance = (c: { r: number; g: number; b: number }) =>
  0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/** Colour that brings a map averaging `average` to the surface's albedo.
 * Authored hex values set relative lightness and hue, not absolute darkness. */
function albedoTint(kind: Surface, color: string | undefined, average: number) {
  const base = new T.Color(
      worldPalette[kind as keyof typeof worldPalette] ?? worldPalette.metal,
    ),
    c = new T.Color(color ?? base),
    l = luminance(c),
    relative = Math.min(2.4, Math.max(0.3, l / luminance(base))) ** 0.75,
    target = Math.min(0.62, (ALBEDO[kind] ?? 0.2) * relative),
    // Mineral greys keep only a hint of the authored blue.
    chroma =
      kind === 'asphalt' || kind === 'concrete'
        ? 0.4
        : kind === 'metal'
          ? 0.8
          : 1.05;
  const tint = (v: number) =>
    (Math.max(0.2, 1 + (v / l - 1) * chroma) * target) / average;
  return new T.Color(tint(c.r), tint(c.g), tint(c.b));
}
export interface SurfaceMaps {
  albedo: T.Texture;
  /** RG tangent normal, B roughness, A occlusion. */
  pack: T.Texture;
  average: number;
  tile: number;
}
/** Average linear luminance of an image, for albedo normalisation. */
function averageAlbedo(image: CanvasImageSource) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0, 32, 32);
  const d = g.getImageData(0, 0, 32, 32).data,
    color = new T.Color();
  let sum = 0;
  for (let i = 0; i < d.length; i += 4)
    sum += luminance(
      color.setRGB(
        d[i]! / 255,
        d[i + 1]! / 255,
        d[i + 2]! / 255,
        T.SRGBColorSpace,
      ),
    );
  return Math.max(0.01, sum / 1024);
}
function packed(data: Uint8Array, n: number) {
  const t = new T.DataTexture(data, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
/** One packed texture replaces separate normal, roughness and AO maps. */
export function packMaps(images: {
  normal?: CanvasImageSource | null;
  roughness?: CanvasImageSource | null;
  ao?: CanvasImageSource | null;
  size: number;
}) {
  const n = images.size,
    out = new Uint8Array(n * n * 4);
  const read = (image?: CanvasImageSource | null) => {
    if (!image) return null;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    // Flip to match the bottom-up albedo upload.
    g.translate(0, n);
    g.scale(1, -1);
    g.drawImage(image, 0, 0, n, n);
    return g.getImageData(0, 0, n, n).data;
  };
  const normal = read(images.normal),
    rough = read(images.roughness),
    ao = read(images.ao);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = normal ? normal[i]! : 128;
    out[i + 1] = normal ? normal[i + 1]! : 128;
    out[i + 2] = rough ? rough[i]! : 215;
    out[i + 3] = ao ? ao[i]! : 255;
  }
  return packed(out, n);
}
/** Procedural fallback maps from one height field per surface, at real sizes:
 * 65 x 215 mm bricks, 200 mm boards, 1 m riveted plate, cast concrete lifts. */
function proceduralMaps(kind: Surface, seed: number): SurfaceMaps {
  const n = 512,
    rng = randomSeed(seed + kind.length * 17 + kind.charCodeAt(0)),
    grids = [8, 16, 32, 64, 128].map((size) => ({
      size,
      v: Float32Array.from({ length: size * size }, () => rng()),
    }));
  const noise = (x: number, y: number, g: number) => {
    const { size, v } = grids[g]!,
      px = (x / n) * size,
      py = (y / n) * size,
      xi = Math.floor(px),
      yi = Math.floor(py),
      fx = px - xi,
      fy = py - yi,
      u = fx * fx * (3 - 2 * fx),
      w = fy * fy * (3 - 2 * fy),
      a = v[(yi % size) * size + (xi % size)]!,
      b = v[(yi % size) * size + ((xi + 1) % size)]!,
      c = v[((yi + 1) % size) * size + (xi % size)]!,
      d = v[((yi + 1) % size) * size + ((xi + 1) % size)]!;
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
  const height = new Float32Array(n * n),
    pixels = new Uint8ClampedArray(n * n * 4),
    rough = new Uint8Array(n * n),
    step = (e: number, v: number) => Math.min(1, Math.max(0, v / e));
  const bricks = Array.from({ length: 8 * 26 }, () => rng()),
    boards = Array.from({ length: 10 }, () => rng());
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        big = noise(x, y, 0) * 0.6 + noise(x, y, 1) * 0.4,
        mid = noise(x, y, 2) * 0.55 + noise(x, y, 3) * 0.45,
        fine = noise(x, y, 4) * 0.5 + rng() * 0.5;
      let h = 0.5,
        r = 150,
        g = 150,
        b = 150,
        q = 0.8;
      if (kind === 'brick') {
        const row = Math.floor((y / n) * 26),
          bx = (x / n) * 8 + (row % 2) * 0.5,
          col = Math.floor(bx) % 8,
          ex = Math.min(bx % 1, 1 - (bx % 1)) * (n / 8),
          fy = ((y / n) * 26) % 1,
          ey = Math.min(fy, 1 - fy) * (n / 26),
          face = step(2, Math.min(ex, ey) - 1.1 - fine * 0.8),
          tone = bricks[row * 8 + col]!;
        h = face * (0.75 + mid * 0.2 + fine * 0.08) + (1 - face) * 0.2 * fine;
        const l = 0.72 + tone * 0.42 + (mid - 0.5) * 0.35 + (fine - 0.5) * 0.2;
        r = face * 138 * l + (1 - face) * (142 + fine * 34);
        g = face * (92 + tone * 14) * l + (1 - face) * (136 + fine * 32);
        b = face * (76 + tone * 18) * l + (1 - face) * (124 + fine * 30);
        q = 0.86 + 0.1 * (1 - face);
      } else if (kind === 'wood') {
        const p = (x / n) * 10,
          board = Math.floor(p),
          e = Math.min(p % 1, 1 - (p % 1)) * (n / 10),
          face = step(2, e - 0.8),
          grain =
            0.5 +
            0.5 *
              Math.sin(
                (x + 14 * noise(x, y, 0) + 5 * noise(x, y, 1)) * 0.9 +
                  boards[board]! * 40,
              );
        h = face * (0.7 + grain * 0.2);
        const l =
          (0.62 + boards[board]! * 0.4 + grain * 0.18 + (fine - 0.5) * 0.18) *
          (0.35 + 0.65 * face);
        r = 148 * l;
        g = 128 * l;
        b = 104 * l;
        q = 0.85;
      } else if (kind === 'metal' || kind === 'glass') {
        const px = ((x / n) * 2) % 1,
          py = ((y / n) * 2) % 1,
          ex = Math.min(px, 1 - px) * (n / 2),
          ey = Math.min(py, 1 - py) * (n / 2),
          e = Math.min(ex, ey),
          rx = ((px * 8) % 1) - 0.5,
          ry = ((py * 8) % 1) - 0.5,
          along = ex < ey ? ry : rx,
          rivet =
            e > 6 && e < 18
              ? step(1.5, 4.6 - Math.hypot(along * (n / 16), e - 12))
              : 0,
          seam = step(1.5, e - 0.6);
        h = seam * 0.55 + rivet * 0.35 + mid * 0.05;
        const l =
          (0.86 + (big - 0.5) * 0.3 + (fine - 0.5) * 0.12) *
          (0.45 + 0.55 * seam);
        r = 150 * l;
        g = 154 * l;
        b = 154 * l;
        q = 0.5 + 0.25 * mid;
      } else if (kind === 'concrete') {
        const pit = fine > 0.86 && mid > 0.5 ? 1 : 0,
          lift = step(1.6, Math.min(y % (n / 2), n / 2 - (y % (n / 2))) - 0.4);
        h = 0.6 + mid * 0.2 - pit * 0.3 - (1 - lift) * 0.3;
        const l =
          0.82 +
          (big - 0.5) * 0.36 +
          (mid - 0.5) * 0.18 +
          (fine - 0.5) * 0.12 -
          pit * 0.2 -
          (1 - lift) * 0.16;
        r = 166 * l;
        g = 164 * l;
        b = 157 * l;
        q = 0.82 + 0.12 * mid;
      } else {
        const stone = fine > 0.62 ? 1 : 0;
        h = 0.4 + stone * 0.3 * fine + mid * 0.2;
        const l =
          0.74 +
          stone * 0.34 * noise(x, y, 4) +
          (big - 0.5) * 0.28 +
          (fine - 0.5) * 0.3;
        r = 126 * l;
        g = 125 * l;
        b = 122 * l;
        q = 0.86;
      }
      height[i] = h;
      pixels.set([r, g, b, 255], i * 4);
      rough[i] = q * 255;
    }
  const pack = new Uint8Array(n * n * 4),
    strength = kind === 'asphalt' || kind === 'concrete' ? 1.6 : 2.6;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // Row order is flipped to match the bottom-up canvas upload.
      const at = (a: number, c: number) =>
          height[((c + n) % n) * n + ((a + n) % n)]!,
        dx = (at(x - 1, y) - at(x + 1, y)) * strength,
        dy = (at(x, y + 1) - at(x, y - 1)) * strength,
        l = Math.hypot(dx, dy, 1),
        o = ((n - 1 - y) * n + x) * 4;
      pack[o] = (dx / l) * 127 + 128;
      pack[o + 1] = (dy / l) * 127 + 128;
      pack[o + 2] = rough[y * n + x]!;
      pack[o + 3] = 150 + 105 * Math.min(1, at(x, y) * 1.5);
    }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  canvas.getContext('2d')!.putImageData(new ImageData(pixels, n, n), 0, 0);
  const albedo = new T.CanvasTexture(canvas);
  albedo.wrapS = albedo.wrapT = T.RepeatWrapping;
  albedo.colorSpace = T.SRGBColorSpace;
  albedo.anisotropy = 4;
  return {
    albedo,
    pack: packed(pack, n),
    average: averageAlbedo(canvas),
    tile: kind === 'asphalt' || kind === 'concrete' ? 3 : 2,
  };
}
export class WorldMaterials {
  materials = new Map<string, T.MeshStandardMaterial>();
  textures: T.Texture[] = [];
  private maps = new Map<Surface, SurfaceMaps>();
  constructor(public seed: number) {}
  procedural(kind: Surface) {
    let maps = this.maps.get(kind);
    if (!maps) {
      maps = proceduralMaps(kind, this.seed);
      this.textures.push(maps.albedo, maps.pack);
      this.maps.set(kind, maps);
    }
    return maps;
  }
  /** Assign a map set, normalised to the surface's albedo. */
  assign(m: T.MeshStandardMaterial, maps: SurfaceMaps) {
    m.map = maps.albedo;
    m.roughnessMap = maps.pack;
    m.color.copy(
      albedoTint(m.userData.worldSurface, m.userData.worldColor, maps.average),
    );
    const u = surfaceUniforms.get(m)!;
    u.uTile!.value = 1 / Math.max(0.25, maps.tile);
    u.uAverage!.value = maps.average;
    // Flaking-paint photographs read as camouflage at district scale,
    // and pale mortar on dark brick shimmers.
    u.uKeep!.value =
      m.userData.worldSurface === 'metal'
        ? 0.42
        : m.userData.materialKey === 'brick.soot'
          ? 0.5
          : 0.85;
  }
  /** The material that shows where the ground's top layer has worn through. */
  assignUnder(m: T.MeshStandardMaterial, maps: SurfaceMaps) {
    const u = surfaceUniforms.get(m)!;
    u.uMap2!.value = maps.albedo;
    u.uTile2!.value = 1 / Math.max(0.25, maps.tile);
    const k = 0.17 / maps.average;
    (u.uTint2!.value as T.Color).setRGB(k, k * 0.97, k * 0.92);
  }
  create(kind: Surface, color?: string, zone?: string, vertexColors = false) {
    const wear = ZONE_WEAR[zone ?? ''] ?? ZONE_WEAR.boundary!,
      m = new T.MeshStandardMaterial({
        roughness: kind === 'glass' ? 0.4 : 1,
        metalness: kind === 'metal' ? 0.18 : 0,
        vertexColors,
      });
    m.userData = { worldSurface: kind, worldColor: color, zone };
    surface(m, {
      kind: (kind in KIND ? kind : 'metal') as keyof typeof KIND,
      rust: wear.rust,
      soot: wear.soot,
      ash: wear.ash,
      uniforms: {
        uRender: { value: kind === 'brick' ? wear.render : 0 },
        uPlaster: { value: new T.Color(wear.plaster).multiplyScalar(1.05) },
      },
    });
    this.assign(m, this.procedural(kind));
    this.assignUnder(
      m,
      this.procedural(kind === 'asphalt' ? 'concrete' : 'asphalt'),
    );
    return m;
  }
  get(kind: Surface, color?: string): T.MeshStandardMaterial {
    const key = kind + (color ?? ''),
      existing = this.materials.get(key);
    if (existing) return existing;
    const m = this.create(kind, color);
    this.materials.set(key, m);
    return m;
  }
  /** A zone's variant of a surface: procedural maps until prepare() swaps in
   * the zone's CC0 set (userData.materialKey), with that district's wear. */
  getZoned(kind: Surface, zone: string | undefined, color?: string) {
    const materialKey = zone ? ZONE_MATERIALS[zone]?.[kind] : undefined;
    if (!materialKey) return this.get(kind, color);
    const key = `${kind}|${zone}|${color ?? ''}`;
    const existing = this.materials.get(key);
    if (existing) return existing;
    const m = this.create(kind, color, zone);
    m.userData.materialKey = materialKey;
    this.materials.set(key, m);
    return m;
  }
  dispose() {
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.materials.clear();
    this.maps.clear();
    this.textures = [];
  }
}
export { averageAlbedo };
