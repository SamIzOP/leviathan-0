import * as THREE from 'three';
import {
  FINGERS,
  STATUS,
  idHash,
  raycastWorld,
  type Entity,
  type Level,
  type Vec3,
  type World,
} from '@leviathan/shared';
import { flashFactor } from '../flash-settings';
import { CELL, DECAL } from './atlas';
import { crateMesh } from './fx-props';
import {
  Decals,
  MODE,
  Particles,
  Puffs,
  Quads,
  Tracers,
  type ParticleSpec,
} from './pools';
const col = (hex: string, k = 1) => new THREE.Color(hex).multiplyScalar(k);
export const COLOR = {
  tracer: col('#ffcf8f', 2.2),
  tracerCold: col('#dcecf6', 1.8),
  pale: col('#d3d9db'),
  gold: col('#ffe2a6'),
  ember: col('#ff7a2c'),
  fire: col('#ff8c3a'),
  oil: col('#0c0b0a'),
  smoke: col('#d5d8da'),
  water: col('#b4c2c6'),
};
export const SPEC: Record<string, ParticleSpec> = {
  spark: {
    life: 0.3,
    size: 0.03,
    color: col('#ffc98a', 1.6),
    cover: 0,
    gravity: 9,
    drag: 2.5,
  },
  dust: {
    life: 0.55,
    size: 0.07,
    color: col('#77736c'),
    cover: 1,
    gravity: 3,
    drag: 4,
  },
  robot: {
    life: 0.42,
    size: 0.04,
    color: col('#ffa04a', 1.7),
    cover: 0,
    gravity: 9,
    drag: 2,
  },
  flesh: {
    life: 0.26,
    size: 0.06,
    color: col('#e8f1f5', 1.3),
    cover: 0,
    gravity: 2,
    drag: 6,
  },
  ember: {
    life: 1.2,
    size: 0.045,
    color: col('#ff8a3a', 1.5),
    cover: 0,
    gravity: -1.6,
    drag: 1.4,
  },
  oil: {
    life: 0.9,
    size: 0.075,
    color: col('#0d0c0b'),
    cover: 1,
    gravity: 12,
    drag: 0.8,
  },
  glint: {
    life: 0.22,
    size: 0.03,
    color: col('#e9f1f4', 1.4),
    cover: 0,
    gravity: 5,
    drag: 2,
  },
  debris: {
    life: 1.1,
    size: 0.07,
    color: col('#2b2b2a'),
    cover: 1,
    gravity: 14,
    drag: 0.6,
  },
  holy: {
    life: 0.85,
    size: 0.06,
    color: col('#fff1d0', 1.6),
    cover: 0,
    gravity: 5,
    drag: 1.2,
  },
};
export type BlastKind = 'slag' | 'flask' | 'fingers' | 'ignite';
const LIFE: Record<BlastKind, number> = {
  slag: 1.9,
  flask: 0.85,
  fingers: 1.8,
  ignite: 0.5,
};
interface Blast {
  kind: BlastKind;
  x: number;
  y: number;
  z: number;
  ground: number;
  radius: number;
  t0: number;
  seed: number;
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const outCubic = (t: number) =>
  1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
/** Deterministic fraction in [0, 1) from a hash and an index. */
const frac = (h: number, i: number) =>
  (Math.imul(h ^ Math.imul(i + 1, 0x9e3779b1), 0x85ebca6b) >>> 0) / 4294967296;
/** The pools every combat effect draws from, and the effects that follow replicated
 * entities and blast events: fire, oil, strikes, explosions, crates. */
export class WorldFx {
  group = new THREE.Group();
  tracers = new Tracers();
  decals = new Decals();
  particles = new Particles();
  quads = new Quads();
  puffs = new Puffs();
  crates = crateMesh();
  world?: World;
  level?: Level;
  /** Daylight on dust, chips and smoke: 1 outside, less in a closed room. */
  light = 1;
  protected epoch = performance.now();
  protected blasts: Blast[] = [];
  private nextBlast = 0;
  protected from = new Map<string, Entity>();
  protected to: Entity[] = [];
  protected alpha = 0;
  protected localId = '';
  private hashes = new Map<string, number>();
  protected counts = { flames: 0, puddles: 0, projectiles: 0, crates: 0 };
  protected v = new THREE.Vector3();
  protected w = new THREE.Vector3();
  protected m = new THREE.Matrix4();
  protected q = new THREE.Quaternion();
  protected s = new THREE.Vector3(1, 1, 1);
  protected axis = new THREE.Vector3();
  /** Seconds on the FX clock for a performance.now() timestamp. */
  time(now: number) {
    return (now - this.epoch) / 1000;
  }
  protected hash(id: string) {
    let h = this.hashes.get(id);
    if (h === undefined) {
      if (this.hashes.size > 512) this.hashes.clear();
      h = idHash(id);
      this.hashes.set(id, h);
    }
    return h;
  }
  burst(
    spec: ParticleSpec,
    count: number,
    at: Vec3,
    dir: Vec3,
    speed: number,
    spread: number,
    up = 0,
    ground = -1e9,
  ) {
    for (let i = 0; i < count; i++) {
      const s = speed * (0.45 + Math.random() * 0.75);
      const vx = dir.x * s + (Math.random() - 0.5) * spread,
        vy = dir.y * s + (Math.random() - 0.5) * spread + up * Math.random(),
        vz = dir.z * s + (Math.random() - 0.5) * spread;
      this.particles.spawn(
        at.x,
        at.y,
        at.z,
        vx,
        vy,
        vz,
        spec,
        0.7 + Math.random() * 0.6,
        0.7 + Math.random() * 0.6,
        ground,
        this.light,
      );
    }
  }
  find(id: string): Entity | undefined {
    for (const e of this.to) if (e.id === id) return e;
    return this.from.get(id);
  }
  isRobot(id: string) {
    return this.find(id)?.type === 'robot';
  }
  entities(from: Entity[], to: Entity[], alpha: number, localId: string) {
    this.from.clear();
    for (const e of from) this.from.set(e.id, e);
    this.to = to;
    this.alpha = alpha;
    this.localId = localId;
  }
  /** Interpolated position of `e` (latest sample) into `out`. */
  protected lerp(e: Entity, out: THREE.Vector3) {
    const a = this.from.get(e.id);
    if (!a) return out.set(e.position.x, e.position.y, e.position.z);
    const k = this.alpha;
    return out.set(
      a.position.x + (e.position.x - a.position.x) * k,
      a.position.y + (e.position.y - a.position.y) * k,
      a.position.z + (e.position.z - a.position.z) * k,
    );
  }
  blast(now: number, kind: BlastKind, at: Vec3, radius: number) {
    const b = this.blasts[this.nextBlast]!;
    this.nextBlast = (this.nextBlast + 1) % this.blasts.length;
    b.kind = kind;
    b.x = at.x;
    b.y = at.y;
    b.z = at.z;
    b.radius = radius;
    b.t0 = this.time(now);
    b.seed = (Math.random() * 1e9) >>> 0;
    b.ground = at.y;
    const world = this.world;
    const down = world
      ? raycastWorld(
          world,
          { x: at.x, y: at.y + 0.5, z: at.z },
          { x: 0, y: -1, z: 0 },
          3,
        )
      : null;
    if (down) b.ground = down.point.y;
    const up = { x: 0, y: 1, z: 0 };
    const centre = { x: at.x, y: at.y + 0.2, z: at.z };
    if (kind === 'slag') {
      this.burst(SPEC.spark!, 34, centre, up, 9, 13, 3);
      this.burst(SPEC.debris!, 12, centre, up, 6, 8, 3);
      this.burst(SPEC.ember!, 10, centre, up, 2, 3, 1);
      if (down && down.distance < 1.6)
        this.decals.add(
          this.time(now),
          down.point,
          down.normal,
          radius * 1.15,
          DECAL.scorch,
          Math.random() * 6.28,
        );
    } else if (kind === 'flask') {
      this.burst(SPEC.oil!, 24, centre, up, 3.2, 5, 2);
      this.burst(SPEC.glint!, 10, centre, up, 3, 4, 1);
    } else if (kind === 'fingers') {
      this.burst(SPEC.holy!, 44, centre, up, 11, 9, 4);
      this.burst(SPEC.debris!, 14, centre, up, 7, 7, 3);
      this.burst(SPEC.ember!, 10, centre, up, 2, 4, 1);
      if (down && down.distance < 1.6)
        this.decals.add(
          this.time(now),
          down.point,
          down.normal,
          radius * 1.4,
          DECAL.scorch,
          Math.random() * 6.28,
        );
    } else this.burst(SPEC.ember!, 16, centre, up, 2.5, 3, 2);
  }
  protected drawHazards(t: number, covering: boolean, perFire: number) {
    const q = this.quads;
    let flames = 0,
      puddles = 0;
    for (const e of this.to) {
      if (e.type !== 'hazard') continue;
      const h = this.hash(e.id);
      const r = e.radius ?? 2;
      const left = (e.timer ?? -1) < 0 ? 99 : (e.timer ?? 0) / 60;
      const fade = Math.min(1, left / 1.2);
      const p = this.lerp(e, this.v);
      const y = p.y + 0.03;
      if (e.kind === 'oil') {
        if (!covering) continue;
        puddles++;
        const k = 0.95 * fade;
        q.push(
          p.x,
          y,
          p.z,
          r * 2.15,
          r * 2.15,
          frac(h, 1) * 6.28,
          MODE.ground,
          CELL.puddle,
          k,
          k,
          k,
          k,
        );
        continue;
      }
      if (e.kind !== 'fire') continue;
      if (covering) {
        // Charred, still-glossy base under the flames.
        const k = 0.85 * fade;
        q.push(
          p.x,
          y,
          p.z,
          r * 2.1,
          r * 2.1,
          frac(h, 1) * 6.28,
          MODE.ground,
          CELL.puddle,
          k * 0.55,
          k * 0.42,
          k * 0.36,
          k,
        );
        continue;
      }
      const n = Math.max(
        2,
        Math.round(perFire * Math.min(1, Math.max(0.5, r / 3))),
      );
      const size = Math.min(1.8, 0.95 + r * 0.28);
      const pulse = 0.85 + 0.15 * Math.sin(t * 7.1 + h);
      q.push(
        p.x,
        y + 0.02,
        p.z,
        r * 2.5,
        r * 2.5,
        t * 0.2,
        MODE.ground,
        CELL.glow,
        COLOR.fire.r * 0.42 * fade * pulse,
        COLOR.fire.g * 0.42 * fade * pulse,
        COLOR.fire.b * 0.42 * fade * pulse,
        0,
      );
      q.push(
        p.x,
        p.y + 0.7 * size,
        p.z,
        r * 2,
        r * 1.6,
        0,
        MODE.face,
        CELL.glow,
        COLOR.fire.r * 0.26 * fade * pulse,
        COLOR.fire.g * 0.22 * fade * pulse,
        COLOR.fire.b * 0.18 * fade * pulse,
        0,
      );
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + frac(h, i) * 0.7;
        const d = (i === 0 ? 0.1 : Math.sqrt((i + 0.4) / n)) * r * 0.62;
        const fx = p.x + Math.cos(a) * d,
          fz = p.z + Math.sin(a) * d;
        const flicker =
          0.76 +
          0.17 * Math.sin(t * 9.3 + i * 1.7 + h * 1e-3) +
          0.09 * Math.sin(t * 23.7 + i * 3.1);
        const height =
          (0.85 + 0.75 * frac(h, i + 7)) * size * flicker * (0.4 + 0.6 * fade);
        const width = height * 0.85 * (frac(h, i + 13) > 0.5 ? 1 : -1);
        const k = 1.15 * fade;
        q.push(
          fx,
          y - 0.05,
          fz,
          width,
          height,
          0.12 * Math.sin(t * 3.3 + i * 2.1),
          MODE.upright,
          CELL.flame,
          k,
          k,
          k,
          0,
        );
        flames++;
      }
    }
    if (covering) this.counts.puddles = puddles;
    else this.counts.flames = flames;
  }
  protected drawStrikes(t: number) {
    const q = this.quads,
      R = FINGERS.radius,
      telegraph = FINGERS.telegraph * 60;
    const first = q.count;
    for (const e of this.to) {
      if (e.type !== 'strike') continue;
      const before = this.from.get(e.id);
      const timer =
        before?.timer !== undefined && e.timer !== undefined
          ? before.timer + (e.timer - before.timer) * this.alpha
          : (e.timer ?? telegraph);
      const k = Math.max(0, Math.min(1, 1 - timer / telegraph));
      const h = this.hash(e.id);
      const p = this.lerp(e, this.v);
      const flick =
        0.72 +
        0.28 * Math.sin(t * 47 + h * 1e-3) * Math.sin(t * 13.3 + h * 2e-3);
      const ring = 0.25 + 0.95 * k;
      q.push(
        p.x,
        p.y + 0.06,
        p.z,
        R * 2.1,
        R * 2.1,
        t * 0.5,
        MODE.ground,
        CELL.ring,
        COLOR.gold.r * ring * 0.55,
        COLOR.gold.g * ring * 0.55,
        COLOR.gold.b * ring * 0.55,
        0,
      );
      // A second ring collapses onto the impact point as the strike nears.
      const s = R * 2 * (1.5 - 1.2 * k);
      q.push(
        p.x,
        p.y + 0.07,
        p.z,
        s,
        s,
        -t,
        MODE.ground,
        CELL.ring,
        COLOR.gold.r * ring,
        COLOR.gold.g * ring,
        COLOR.gold.b * ring,
        0,
      );
      const glow = 0.15 + 0.6 * k * k;
      q.push(
        p.x,
        p.y + 0.05,
        p.z,
        R * 2.6,
        R * 2.6,
        0,
        MODE.ground,
        CELL.glow,
        COLOR.gold.r * glow,
        COLOR.gold.g * glow,
        COLOR.gold.b * glow,
        0,
      );
      const beam = (0.25 + 1.2 * k * k) * flick;
      q.push(
        p.x,
        p.y,
        p.z,
        0.08 + 0.55 * k * k,
        FINGERS.skyHeight + 20,
        0,
        MODE.upright,
        CELL.beam,
        COLOR.pale.r * beam,
        COLOR.pale.g * beam,
        COLOR.pale.b * beam * 1.05,
        0,
      );
    }
    q.dim(first, flashFactor().light);
  }
  protected drawBlasts(t: number, covering: boolean) {
    const q = this.quads;
    for (const b of this.blasts) {
      const a = t - b.t0;
      if (a < 0 || a > LIFE[b.kind]) continue;
      const R = Math.max(1, b.radius),
        first = q.count;
      if (b.kind === 'slag') {
        if (covering) {
          for (let i = 0; i < 6; i++) {
            const sa = a - 0.06 - i * 0.02;
            if (sa <= 0 || sa > 1.7) continue;
            const ang = frac(b.seed, i) * 6.28;
            const d = R * 0.35 * (0.4 + sa * 0.9);
            const op = 0.62 * smooth(0, 0.18, sa) * Math.pow(1 - sa / 1.7, 1.2);
            const g = 0.11 + 0.03 * frac(b.seed, i + 9);
            q.push(
              b.x + Math.cos(ang) * d,
              b.y + 0.4 + sa * 1.3 + i * 0.12,
              b.z + Math.sin(ang) * d,
              R * (0.65 + sa * 0.85),
              R * (0.65 + sa * 0.85),
              ang + sa * 0.4,
              MODE.face,
              CELL.smoke,
              g * op,
              g * op,
              (g + 0.006) * op,
              op,
            );
          }
          continue;
        }
        if (a < 0.16) {
          const k = 2.4 * Math.pow(1 - a / 0.16, 2);
          const s = R * 1.5 * (0.6 + 2.5 * a);
          q.push(
            b.x,
            b.y + 0.4,
            b.z,
            s,
            s,
            0,
            MODE.face,
            CELL.glow,
            k,
            k * 0.78,
            k * 0.5,
            0,
          );
        }
        if (a < 0.1) {
          const k = 1.8 * (1 - a / 0.1);
          q.push(
            b.x,
            b.y + 0.3,
            b.z,
            R * 1.1,
            R * 1.1,
            b.seed,
            MODE.face,
            CELL.star,
            k,
            k * 0.9,
            k * 0.7,
            0,
          );
        }
        for (let i = 0; i < 7; i++) {
          const fa = a - i * 0.015;
          if (fa < 0 || fa > 0.45) continue;
          const ang = frac(b.seed, i + 3) * 6.28,
            lift = frac(b.seed, i + 5);
          const d = R * 0.3 * (0.2 + outCubic(fa / 0.45));
          const k = 2.1 * Math.pow(1 - fa / 0.45, 1.8);
          const s = R * (0.3 + 0.55 * outCubic(fa / 0.3));
          q.push(
            b.x + Math.cos(ang) * d,
            b.y + 0.25 + lift * R * 0.3 + fa * 1.8,
            b.z + Math.sin(ang) * d,
            s,
            s,
            ang + fa,
            MODE.face,
            CELL.glow,
            k,
            k * 0.5,
            k * 0.16,
            0,
          );
        }
        if (a < 0.4) {
          const k = 1.1 * (1 - a / 0.4),
            s = R * 2 * (0.25 + 1.6 * outCubic(a / 0.4));
          q.push(
            b.x,
            b.ground + 0.08,
            b.z,
            s,
            s,
            b.seed,
            MODE.ground,
            CELL.ring,
            k,
            k * 0.72,
            k * 0.48,
            0,
          );
        }
      } else if (b.kind === 'flask') {
        if (covering) {
          for (let i = 0; i < 5; i++) {
            const ang = frac(b.seed, i) * 6.28;
            const d = 0.15 + a * (1.2 + frac(b.seed, i + 4));
            const op = 0.92 * Math.pow(1 - a / LIFE.flask, 1.3);
            const c = COLOR.oil;
            q.push(
              b.x + Math.cos(ang) * d,
              b.y + 0.25 + a * 1.4 - 4.5 * a * a + frac(b.seed, i + 8) * 0.3,
              b.z + Math.sin(ang) * d,
              0.3 + a * 1.2,
              0.3 + a * 1.2,
              ang,
              MODE.face,
              CELL.splat,
              c.r * op,
              c.g * op,
              c.b * op,
              op,
            );
          }
          continue;
        }
        if (a < 0.1) {
          const k = 1.2 * (1 - a / 0.1);
          q.push(
            b.x,
            b.y + 0.25,
            b.z,
            0.7,
            0.7,
            b.seed,
            MODE.face,
            CELL.star,
            k,
            k,
            k,
            0,
          );
        }
      } else if (b.kind === 'fingers') {
        if (covering) {
          for (let i = 0; i < 4; i++) {
            const sa = a - 0.15 - i * 0.03;
            if (sa <= 0 || sa > 1.5) continue;
            const ang = frac(b.seed, i) * 6.28;
            const d = R * 0.4 * (0.5 + sa);
            const op = 0.45 * smooth(0, 0.2, sa) * Math.pow(1 - sa / 1.5, 1.2);
            const g = 0.2;
            q.push(
              b.x + Math.cos(ang) * d,
              b.y + 0.6 + sa * 1.6,
              b.z + Math.sin(ang) * d,
              R * (0.7 + sa * 0.9),
              R * (0.7 + sa * 0.9),
              ang,
              MODE.face,
              CELL.smoke,
              g * op,
              g * op,
              (g + 0.01) * op,
              op,
            );
          }
          continue;
        }
        const pale = COLOR.pale;
        if (a < 0.55) {
          const k = 1.9 * Math.pow(1 - a / 0.55, 1.6);
          q.push(
            b.x,
            b.y,
            b.z,
            R * 1.9 * (1 - 0.55 * (a / 0.55)),
            FINGERS.skyHeight + 30,
            0,
            MODE.upright,
            CELL.beam,
            pale.r * k,
            pale.g * k,
            pale.b * k * 1.06,
            0,
          );
        }
        if (a < 0.35) {
          const k = 2.6 * (1 - a / 0.35);
          q.push(
            b.x,
            b.y,
            b.z,
            0.75 * (1 - a / 0.35) + 0.05,
            FINGERS.skyHeight + 30,
            0,
            MODE.upright,
            CELL.beam,
            k,
            k,
            k,
            0,
          );
        }
        if (a < 0.3) {
          const k = 2 * Math.pow(1 - a / 0.3, 2);
          q.push(
            b.x,
            b.y + 1.2,
            b.z,
            R * 4 * (0.6 + a),
            R * 4 * (0.6 + a),
            0,
            MODE.face,
            CELL.glow,
            k,
            k * 0.93,
            k * 0.78,
            0,
          );
        }
        for (let r = 0; r < 2; r++) {
          const aa = a - r * 0.1;
          if (aa < 0 || aa > 0.6) continue;
          const k = 0.85 * Math.pow(1 - aa / 0.6, 1.5),
            s = R * 2 * (0.3 + 1.3 * outCubic(aa / 0.6));
          q.push(
            b.x,
            b.ground + 0.1 + r * 0.02,
            b.z,
            s,
            s,
            b.seed + r,
            MODE.ground,
            CELL.ring,
            COLOR.gold.r * k,
            COLOR.gold.g * k,
            COLOR.gold.b * k,
            0,
          );
        }
      } else if (!covering) {
        const k = 1.3 * Math.pow(1 - a / LIFE.ignite, 2);
        const s = 3.2 * (0.6 + a);
        q.push(
          b.x,
          b.y + 0.6,
          b.z,
          s,
          s,
          0,
          MODE.face,
          CELL.glow,
          COLOR.ember.r * k,
          COLOR.ember.g * k,
          COLOR.ember.b * k,
          0,
        );
      }
      if (!covering) q.dim(first, flashFactor().light);
    }
  }
  protected drawBurning(t: number) {
    const q = this.quads;
    for (const e of this.to) {
      if ((e.type !== 'robot' && e.type !== 'player') || e.id === this.localId)
        continue;
      const status = e.status ?? 0;
      if (!(status & STATUS.burning) || status & STATUS.dead) continue;
      const p = this.lerp(e, this.v);
      const h = this.hash(e.id);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + h * 1e-3;
        const flicker =
          0.75 + 0.2 * Math.sin(t * 11 + i * 2.3) + 0.08 * Math.sin(t * 27 + i);
        const height = (0.75 + 0.25 * i) * flicker;
        q.push(
          p.x + Math.cos(a) * 0.22,
          p.y + 0.25 + i * 0.25,
          p.z + Math.sin(a) * 0.22,
          height * 0.62 * (i % 2 ? -1 : 1),
          height,
          0.1 * Math.sin(t * 4 + i),
          MODE.upright,
          CELL.flame,
          1.1,
          1.1,
          1.1,
          0,
        );
      }
      q.push(
        p.x,
        p.y + 1,
        p.z,
        1.8,
        1.8,
        0,
        MODE.face,
        CELL.glow,
        COLOR.fire.r * 0.22,
        COLOR.fire.g * 0.2,
        COLOR.fire.b * 0.18,
        0,
      );
    }
  }
  protected drawCrates(t: number) {
    let n = 0;
    const q = this.quads;
    for (const e of this.to) {
      if (e.type !== 'pickup' || n >= 48) continue;
      const h = this.hash(e.id);
      const p = this.lerp(e, this.v);
      const y = p.y + 0.34 + Math.sin(t * 2.1 + h * 1e-3) * 0.05;
      this.q.setFromAxisAngle(
        this.axis.set(0, 1, 0),
        t * 0.7 + (h % 628) / 100,
      );
      this.w.set(p.x, y, p.z);
      this.m.compose(this.w, this.q, this.s);
      this.crates.setMatrixAt(n++, this.m);
      const k = 0.18 * (0.75 + 0.25 * Math.sin(t * 3 + h * 1e-3));
      q.push(
        p.x,
        p.y + 0.04,
        p.z,
        1.35,
        1.35,
        t * 0.3,
        MODE.ground,
        CELL.ring,
        COLOR.pale.r * k,
        COLOR.pale.g * k,
        COLOR.pale.b * k,
        0,
      );
    }
    this.crates.count = n;
    this.crates.visible = n > 0;
    if (n) this.crates.instanceMatrix.needsUpdate = true;
    this.counts.crates = n;
  }
  /** Nearest fire hazard to `p` (distance, position), for the crackle loop. */
  nearestFire(p: Vec3, out: THREE.Vector3) {
    let best = Infinity;
    for (const e of this.to) {
      if (e.type !== 'hazard' || e.kind !== 'fire') continue;
      const d =
        Math.hypot(e.position.x - p.x, e.position.y - p.y, e.position.z - p.z) -
        (e.radius ?? 0) * 0.6;
      if (d < best) {
        best = d;
        out.set(e.position.x, e.position.y + 0.5, e.position.z);
      }
    }
    return best;
  }
  liveBlasts(now: number) {
    const t = this.time(now);
    return this.blasts.filter((b) => t - b.t0 >= 0 && t - b.t0 <= LIFE[b.kind])
      .length;
  }
}
