import { describe, expect, it } from 'vitest';
import { getLevel } from '@leviathan/shared';
import { PRESETS } from '../packages/client/src/graphics';
import {
  applyWeather,
  lighting,
  noiseTexture,
} from '../packages/client/src/world-lighting';
import { Occluders } from '../packages/client/src/world-occlusion';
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
describe('occlusion', () => {
  it('never hides a box any part of which the eye can see', () => {
    let seed = 1,
      hidden = 0;
    const r = (a: number, b: number) =>
        a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a),
      axes = ['x', 'y', 'z'] as const;
    for (let n = 0; n < 4000; n++) {
      const wall = {
          position: { x: r(-5, 5), y: r(-2, 6), z: r(-5, 5) },
          size: { x: r(5.1, 30), y: r(3.1, 20), z: r(0.5, 10) },
        },
        eye = { x: r(-40, 40), y: r(-5, 20), z: r(-40, 40) },
        min = { x: r(-60, 60), y: r(-5, 25), z: r(-60, 60) },
        max = { x: min.x + r(0, 9), y: min.y + r(0, 9), z: min.z + r(0, 9) },
        occluders = new Occluders([wall]);
      occluders.look(eye);
      if (!occluders.hides({ min, max })) continue;
      hidden++;
      // A sight line to each corner has to pass through the wall.
      for (let corner = 0; corner < 8; corner++) {
        let enter = 0,
          leave = 1;
        axes.forEach((k, i) => {
          const d = (corner & (1 << i) ? min : max)[k] - eye[k],
            a = (wall.position[k] - wall.size[k] / 2 - eye[k]) / d,
            b = (wall.position[k] + wall.size[k] / 2 - eye[k]) / d;
          enter = Math.max(enter, Math.min(a, b));
          leave = Math.min(leave, Math.max(a, b));
        });
        expect(enter).toBeLessThanOrEqual(leave + 1e-9);
      }
    }
    expect(hidden).toBeGreaterThan(50);
  });
  it('ignores the part of a wall below the floor of a mirror image', () => {
    const occluders = new Occluders([
        { position: { x: 0, y: 0, z: 0 }, size: { x: 40, y: 10, z: 1 } },
      ]),
      eye = { x: 0, y: -2, z: 20 },
      behind = { min: { x: -1, y: -3, z: -9 }, max: { x: 1, y: -2, z: -8 } };
    occluders.look(eye);
    expect(occluders.hides(behind)).toBe(true);
    occluders.look(eye, 0);
    expect(occluders.hides(behind)).toBe(false);
  });
});
