import { describe, expect, it } from 'vitest';
import { getLevel } from '@leviathan/shared';
import { PRESETS } from '../packages/client/src/graphics';
import {
  applyWeather,
  lighting,
  noiseTexture,
} from '../packages/client/src/world-lighting';
describe('overcast lighting', () => {
  it('rain wets and thickens the air without a large loss of light', () => {
    const level = getLevel(),
      fog = level.atmosphere.fog;
    applyWeather(level, 0, fog);
    const dry = {
      sun: lighting.uSunColor.value.g,
      wet: lighting.uWet.value,
      haze: lighting.uFog.value.x,
    };
    applyWeather(level, 1, fog);
    expect(lighting.uWet.value).toBeGreaterThan(dry.wet);
    expect(lighting.uFog.value.x).toBeGreaterThan(dry.haze);
    expect(lighting.uSunColor.value.g).toBeGreaterThan(dry.sun * 0.65);
    // Landmarks 200 m away keep at least a third of their contrast.
    expect(Math.exp(-lighting.uFog.value.x * 200)).toBeGreaterThan(0.33);
  });
  it('noise is deterministic, tiles and uses the full range', () => {
    const n = 64,
      a = noiseTexture(7, n).image.data as Uint8Array,
      b = noiseTexture(7, n).image.data as Uint8Array;
    expect(a).toEqual(b);
    const red = Array.from({ length: n * n }, (_, i) => a[i * 4]!);
    expect(Math.min(...red)).toBe(0);
    expect(Math.max(...red)).toBeGreaterThan(253);
    let seam = 0;
    for (let y = 0; y < n; y++)
      seam += Math.abs(red[y * n]! - red[y * n + n - 1]!) / n;
    expect(seam).toBeLessThan(30);
  });
  it('no preset lowers the internal resolution', () => {
    for (const p of Object.values(PRESETS)) expect(p.scale).toBe(1);
  });
});
