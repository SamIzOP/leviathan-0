import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  WEAPONS,
  shotPath,
  levelWorld,
  type Shot,
  type Vec3,
} from '../packages/shared/src/index';
import { buildFiringRange } from '../packages/shared/src/firing-range';
import type { AudioManager } from '../packages/client/src/audio';
import { apart, profile } from '../scripts/audio-dsp';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Accepts any property, call or construction: a canvas or audio node that does nothing. */
const anything = (extra: Record<string, unknown> = {}): any =>
  new Proxy(function () {}, {
    get: (_, key) =>
      key in extra
        ? extra[key as string]
        : key === Symbol.toPrimitive
          ? () => 0
          : anything(),
    set: (_, key, value) => {
      extra[key as string] = value;
      return true;
    },
    apply: () => anything(),
  });
const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => store.set(k, v),
});
vi.stubGlobal('document', {
  createElement: () =>
    anything({ width: 0, height: 0, getContext: () => anything() }),
});
vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));

const rate = 48000;
let fxModule: typeof import('../packages/client/src/combat/fx'),
  flash: typeof import('../packages/client/src/combat/flash'),
  settings: typeof import('../packages/client/src/flash-settings'),
  audio: typeof import('../packages/client/src/combat/audio'),
  mixer: typeof import('../packages/client/src/combat/mixer'),
  synth: typeof import('../packages/client/src/combat/synth');
beforeAll(async () => {
  fxModule = await import('../packages/client/src/combat/fx');
  flash = await import('../packages/client/src/combat/flash');
  settings = await import('../packages/client/src/flash-settings');
  audio = await import('../packages/client/src/combat/audio');
  mixer = await import('../packages/client/src/combat/mixer');
  synth = await import('../packages/client/src/combat/synth');
});
const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 500);
camera.position.set(34, 1.5, -20);
const shoot = (
  fx: InstanceType<typeof fxModule.CombatFx>,
  n: number,
  id = 'riveter',
) => {
  const w = WEAPONS.find((x) => x.id === id)!,
    origin: Vec3 = { x: 33 + (n % 60) / 30, y: 1.5, z: -24 },
    dirs = Array.from({ length: w.pellets }, (_, i) => ({
      x: i * 0.02,
      y: 0,
      z: -1,
    })),
    shot = {
      weapon: WEAPONS.indexOf(w),
      origin,
      yaw: 0,
      pitch: 0,
      dirs,
      seq: n,
      burst: 0,
    } as unknown as Shot;
  fx.shotLocal(
    performance.now(),
    shot,
    dirs.map((d) => shotPath(fx.world!, origin, 0, 0, d, w.range)),
    w,
    new THREE.Vector3(34.1, 1.4, -24.6),
    new THREE.Vector3(34.1, 1.4, -24.3),
  );
};

describe('combat effects', () => {
  it('keeps every pool within its limit and builds nothing per shot', () => {
    const level = buildFiringRange(),
      scene = new THREE.Scene(),
      fx = new fxModule.CombatFx(scene);
    fx.level = level;
    fx.world = levelWorld(level);
    const heard: string[] = [];
    fx.struck = (s) => heard.push(s);
    for (const quality of ['HIGH', 'LOW'] as const) {
      fx.quality = quality;
      fx.update(0.016, performance.now(), camera, scene, quality, 1080);
      const geometry = vi.spyOn(THREE.BufferGeometry.prototype, 'setAttribute');
      for (let i = 0; i < 300; i++) shoot(fx, i, i % 3 ? 'riveter' : 'breaker');
      expect(geometry).not.toHaveBeenCalled();
      geometry.mockRestore();
      fx.update(0.016, performance.now(), camera, scene, quality, 1080);
      const s = fx.stats(performance.now()),
        caps = fxModule.CAPS[quality];
      expect(s.shells).toBeGreaterThan(0);
      expect(s.shells).toBeLessThanOrEqual(caps.shells);
      expect(s.puffs).toBeLessThanOrEqual(caps.puffs);
      expect(s.decals).toBeLessThanOrEqual(caps.decals);
      expect(s.particles).toBeLessThanOrEqual(caps.particles);
      expect(s.tracers).toBeLessThanOrEqual(caps.tracers);
    }
    expect(new Set(heard)).toContain('concrete');
    let lights = 0;
    scene.traverse((o) => (lights += Number(o instanceof THREE.Light)));
    expect(lights).toBe(0);
  });
  it('dims and shrinks the muzzle flash when flashes are reduced', () => {
    const measure = () => {
      const scene = new THREE.Scene(),
        muzzle = new THREE.Object3D(),
        f = new flash.MuzzleFlash(scene);
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      f.fire('breaker', muzzle, 1000);
      f.update(1000);
      vi.restoreAllMocks();
      const front = muzzle.children[0]!.children[0] as THREE.Mesh,
        lamp = scene.children.find((o) => o instanceof THREE.PointLight)!;
      return {
        size: front.scale.x,
        colour: (front.material as THREE.MeshBasicMaterial).color.r,
        lamp: (lamp as THREE.PointLight).intensity,
      };
    };
    settings.setReducedFlash(false);
    const full = measure();
    settings.setReducedFlash(true);
    const reduced = measure();
    expect(store.get('flashSettings')).toBe('{"reduced":true}');
    settings.setReducedFlash(false);
    expect(reduced.size / full.size).toBeCloseTo(0.55);
    expect(reduced.colour / full.colour).toBeCloseTo(0.25);
    expect(reduced.lamp / full.lamp).toBeCloseTo(0.25);
  });
});

describe('combat audio', () => {
  it('never holds more voices than the pool, and own shots outrank the rest', () => {
    const channel = new Float32Array(rate * 2),
      context = anything({
        state: 'running',
        sampleRate: rate,
        currentTime: 0,
        createBuffer: (_: number, length: number) => ({
          duration: length / rate,
          length,
          getChannelData: () =>
            length <= channel.length ? channel : new Float32Array(length),
        }),
      }),
      sound = new audio.CombatAudio({
        context,
        gains: { sfx: anything() },
        events: {},
        fallbacksPlayed: 0,
        assetsPlayed: 0,
      } as unknown as AudioManager);
    const at = { x: 5, y: 1, z: 0 };
    for (let i = 0; i < 40; i++) {
      sound.fire(1, at);
      sound.impact('steel', at);
      sound.casing(false, at);
      expect(sound.voices.length).toBeLessThanOrEqual(mixer.MAX_VOICES);
    }
    const kinds = (k: string) =>
      sound.voices.filter((v) => v.kind === k).length;
    expect(kinds('remote')).toBeLessThanOrEqual(16);
    expect(kinds('impact')).toBeLessThanOrEqual(7);
    expect(kinds('casing')).toBeLessThanOrEqual(4);
    for (let i = 0; i < 60; i++) {
      sound.fire(1);
      expect(sound.voices.length).toBeLessThanOrEqual(mixer.MAX_VOICES);
    }
    sound.casing(false, at);
    expect(sound.voices.every((v) => v.priority === mixer.PRIORITY.own)).toBe(
      true,
    );
  });
  it('gives the three weapons clearly different spectra, without clipping', () => {
    const shape = (id: string) => {
      const x = synth.report(id, 0, rate);
      expect(
        x.reduce((m, v) => Math.max(m, Math.abs(v)), 0),
      ).toBeLessThanOrEqual(1);
      return profile(x);
    };
    const [a, b, c] = ['kestrel', 'riveter', 'breaker'].map(shape);
    expect(apart(a!, b!)).toBeGreaterThan(6);
    expect(apart(a!, c!)).toBeGreaterThan(6);
    expect(apart(b!, c!)).toBeGreaterThan(6);
    // Two takes of one weapon differ, but far less than two weapons do.
    expect(apart(a!, profile(synth.report('kestrel', 1, rate)))).toBeLessThan(
      4,
    );
  });
});
