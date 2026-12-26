import * as T from 'three';
import type { Level } from '@leviathan/shared';
/** One coherent overcast daylight model in scene-referred linear units: an
 * unobstructed sky averages about 1.0, so a surface's radiance is roughly its
 * albedo. The sky dome, filtered environment, fog, shafts and materials all
 * read these shared uniforms, so they cannot disagree with each other. */
export const SUN_DIRECTION = new T.Vector3(-0.52, 0.72, 0.46).normalize();
/** Uniform values are shared by reference across every world material. */
export const lighting = {
  uNoise: { value: null as T.Texture | null },
  uTime: { value: 0 },
  /** 0 LOW, 1 MEDIUM, 2 HIGH: coherent uniform branches, no recompiles. */
  uQuality: { value: 1 },
  uSunDir: { value: SUN_DIRECTION },
  uSunColor: { value: new T.Color() },
  /** Mean incident radiance for +X -X +Y -Y +Z -Z, read from the environment. */
  uAmbient: {
    value: Array.from({ length: 6 }, () => new T.Vector3(0.5, 0.5, 0.5)),
  },
  uAmbientScale: { value: 1 },
  uAmbientFloor: { value: 0.62 },
  uReflect: { value: 1 },
  /** Sky visibility volume: xz bent direction, rain exposure, visibility. */
  uVis: { value: null as T.Data3DTexture | T.Texture | null },
  uVisMin: { value: new T.Vector3() },
  uVisInv: { value: new T.Vector3(1, 1, 1) },
  uVisOn: { value: 1 },
  uShadowMap: { value: null as T.Texture | null },
  uShadowMatrix: { value: new T.Matrix4() },
  uShadowTexel: { value: 1 / 4096 },
  uShadowOn: { value: 1 },
  uWet: { value: 0.8 },
  uRain: { value: 0.5 },
  uSplat: { value: 1 },
  uInterior: { value: 1 },
  uCloud: { value: 0.92 },
  uWind: { value: new T.Vector2(1, 0) },
  /** x density, y height falloff per metre, z uniform share. */
  uFog: { value: new T.Vector3(0.0042, 0.035, 0.45) },
  uFogColor: { value: new T.Color(0.8, 0.86, 0.9) },
  uScatter: { value: 1 },
  uLampPos: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
  uLampColor: { value: Array.from({ length: 8 }, () => new T.Vector3()) },
  uLampCount: { value: 0 },
  uDebug: { value: 0 },
};
/** Dev-panel multipliers on the weather-driven values. */
export const tuning = { sun: 1, wet: 1 };
/** Weather drives sheen, haze and cloud motion, not overall brightness. */
export function applyWeather(level: Level, rain: number, fog: number) {
  const l = lighting,
    authored = level.atmosphere.fog || 0.0038;
  l.uRain.value = rain;
  l.uWet.value = tuning.wet * Math.min(1, 0.35 + 0.9 * rain);
  l.uCloud.value = 0.84 + 0.14 * rain;
  l.uFog.value.x = 0.0024 * (fog / authored) * (1 + 0.35 * rain);
  // Thicker cloud diffuses the sun; the sky itself gives most of it back.
  l.uSunColor.value
    .setRGB(1.0, 0.965, 0.9)
    .multiplyScalar((1.75 - 0.5 * rain) * tuning.sun);
  l.uWind.value.set(level.weather.wind.x, level.weather.wind.z);
}
/** Tiling noise: R low-frequency fbm, G mid fbm, B cell-edge cracks, A grain. */
export function noiseTexture(seed: number, n = 512) {
  const hash = (x: number, y: number, s: number) => {
    let h = (x * 374761393 + y * 668265263 + (s + seed) * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const value = (x: number, y: number, period: number, s: number) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10),
      u = f(x - xi),
      v = f(y - yi),
      x0 = xi % period,
      y0 = yi % period,
      x1 = (xi + 1) % period,
      y1 = (yi + 1) % period,
      a = hash(x0, y0, s),
      b = hash(x1, y0, s),
      c = hash(x0, y1, s),
      d = hash(x1, y1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x: number, y: number, base: number, oct: number, s: number) => {
    let sum = 0,
      amp = 0.5,
      total = 0;
    for (let o = 0, p = base; o < oct; o++, p *= 2) {
      sum += amp * value((x / n) * p, (y / n) * p, p, s + o);
      total += amp;
      amp *= 0.55;
    }
    return sum / total;
  };
  const cells = 9,
    crack = (x: number, y: number) => {
      const px = (x / n) * cells + 0.35 * (fbm(x, y, 16, 2, 91) - 0.5),
        py = (y / n) * cells + 0.35 * (fbm(x, y, 16, 2, 57) - 0.5),
        cx = Math.floor(px),
        cy = Math.floor(py);
      let f1 = 9,
        f2 = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const gx = (((cx + i) % cells) + cells) % cells,
            gy = (((cy + j) % cells) + cells) % cells,
            d = Math.hypot(
              cx + i + hash(gx, gy, 7) - px,
              cy + j + hash(gx, gy, 8) - py,
            );
          if (d < f1) {
            f2 = f1;
            f1 = d;
          } else if (d < f2) f2 = d;
        }
      return Math.min(1, (f2 - f1) * 5);
    };
  const data = new Uint8Array(n * n * 4),
    // Stretch the fbm channels to the full range so thresholds are portable.
    lo = [1, 1],
    hi = [0, 0],
    raw = [new Float32Array(n * n), new Float32Array(n * n)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        v = [fbm(x, y, 4, 5, 11), fbm(x, y, 9, 5, 31)];
      for (const c of [0, 1]) {
        raw[c]![i] = v[c]!;
        lo[c] = Math.min(lo[c]!, v[c]!);
        hi[c] = Math.max(hi[c]!, v[c]!);
      }
      data[i * 4 + 2] = crack(x, y) * 255;
      data[i * 4 + 3] = hash(x, y, 3) * 255;
    }
  for (let i = 0; i < n * n; i++)
    for (const c of [0, 1])
      data[i * 4 + c] = ((raw[c]![i]! - lo[c]!) / (hi[c]! - lo[c]!)) * 255;
  const t = new T.DataTexture(data, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
