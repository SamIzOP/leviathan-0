import * as THREE from 'three';
import {
  OIL,
  STATUS,
  aimDirection,
  impactSurface,
  muzzlePoint,
  rayBox,
  raycastWorld,
  type Box,
  type CombatEvent,
  type ImpactSurface,
  type Shot,
  type ShotPath,
  type Throw,
  type Vec3,
  type WeaponStats,
} from '@leviathan/shared';
import { flashFactor } from '../flash-settings';
import { CELL } from './atlas';
import { flashLook } from './flash';
import { bottleMesh } from './fx-props';
import { COLOR, SPEC, WorldFx } from './fx-world';
import { CALIBRE, IMPACTS } from './impacts';
import { MODE, fogUniforms } from './pools';
import { Shells } from './shells';
export type Quality = 'LOW' | 'MEDIUM' | 'HIGH';
/** Per-quality pool caps. Flames are billboards per fire hazard; `amount` scales how
 * many particles and puffs one impact makes. */
export const CAPS = {
  LOW: {
    tracers: 48,
    decals: 48,
    particles: 192,
    flames: 4,
    shells: 8,
    puffs: 20,
    amount: 0.5,
  },
  MEDIUM: {
    tracers: 96,
    decals: 96,
    particles: 384,
    flames: 7,
    shells: 20,
    puffs: 48,
    amount: 0.85,
  },
  HIGH: {
    tracers: 128,
    decals: 160,
    particles: 512,
    flames: 10,
    shells: 32,
    puffs: 80,
    amount: 1,
  },
} as const;
const DOWN = { x: 0, y: -1, z: 0 },
  STILL = { x: 0, y: 0, z: 0 };
interface Flash {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  t0: number;
  id: string;
  local: boolean;
  drawn: boolean;
  rot: number;
  power: number;
  /** Height of the floor it lights, if there is one close below. */
  ground: number;
}
interface Projectile {
  kind: 'slag' | 'flask';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ox: number;
  oy: number;
  oz: number;
  age: number;
  life: number;
  gravity: number;
  alive: boolean;
}
/** Pooled combat effects: flashes, tracers, impacts, spent cases, projectiles, on top
 * of the world effects. Nothing here allocates geometry or materials per shot. */
export class CombatFx extends WorldFx {
  bottles = bottleMesh();
  shells = new Shells();
  quality: Quality = 'MEDIUM';
  /** The local player's velocity, inherited by ejected cases. */
  carry: Vec3 = { x: 0, y: 0, z: 0 };
  /** Called for up to two impacts of each shot, for their sound. */
  struck?: (surface: ImpactSurface, at: Vec3) => void;
  private heat = 0;
  private fired = -1e9;
  private lastWisp = 0;
  private clock = 0;
  private aim = new THREE.Vector3();
  private flashes: Flash[] = [];
  private nextFlash = 0;
  private projectiles: Projectile[] = [];
  /** Interpolated robot feet positions (tracer stop tests). */
  private robots: Vec3[] = [];
  private robotCount = 0;
  private bmin = { x: 0, y: 0, z: 0 };
  private bmax = { x: 0, y: 0, z: 0 };
  private floor = 0;
  private dtAcc = 0;
  constructor(scene: THREE.Scene) {
    super();
    for (let i = 0; i < 8; i++)
      this.blasts.push({
        kind: 'slag',
        x: 0,
        y: 0,
        z: 0,
        ground: 0,
        radius: 0,
        t0: -1e9,
        seed: i,
      });
    for (let i = 0; i < 12; i++)
      this.flashes.push({
        x: 0,
        y: 0,
        z: 0,
        dx: 0,
        dy: 0,
        dz: -1,
        t0: -1e9,
        id: '',
        local: false,
        drawn: true,
        rot: 0,
        power: 1,
        ground: -1e9,
      });
    for (let i = 0; i < 8; i++)
      this.projectiles.push({
        kind: 'slag',
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        ox: 0,
        oy: 0,
        oz: 0,
        age: 0,
        life: 0,
        gravity: 0,
        alive: false,
      });
    for (let i = 0; i < 48; i++) this.robots.push({ x: 0, y: 0, z: 0 });
    this.group.name = 'combat-fx';
    this.group.add(
      this.decals.mesh,
      this.quads.mesh,
      this.tracers.mesh,
      this.particles.points,
      this.crates,
      this.bottles,
      this.shells.mesh,
    );
    scene.add(this.group);
  }
  // --- Shots ---------------------------------------------------------------------
  /** A bullet striking the world: mark, sparks, chips, dust or splash by surface. */
  impact(
    now: number,
    at: Vec3,
    normal: Vec3,
    weapon: string,
    box?: Box,
    ground = -1e9,
  ): ImpactSurface {
    const surface = this.level
        ? impactSurface(this.level, box, at)
        : 'concrete',
      look = IMPACTS[surface],
      { size, amount } = CALIBRE[weapon] ?? CALIBRE.riveter!,
      share = amount * CAPS[this.quality].amount,
      t = this.time(now),
      many = (n: number) => Math.floor(n * share + Math.random());
    const { mark, sparks, chips, dust } = look;
    if (mark)
      this.decals.add(
        t,
        at,
        normal,
        mark.size * size * (0.85 + Math.random() * 0.3),
        mark.cell + Math.floor(Math.random() * mark.variants),
        // Wood tears along its grain; everything else lands at any angle.
        mark.upright ? (Math.random() - 0.5) * 0.2 : Math.random() * 6.28,
        box,
      );
    // Start just clear of the face so nothing is born inside it.
    const p = {
      x: at.x + normal.x * 0.02,
      y: at.y + normal.y * 0.02,
      z: at.z + normal.z * 0.02,
    };
    if (sparks)
      this.burst(
        sparks.spec,
        many(sparks.count),
        p,
        normal,
        sparks.speed,
        sparks.speed * 0.9,
        1,
        ground,
      );
    if (chips)
      this.burst(
        chips.spec,
        many(chips.count),
        p,
        normal,
        chips.speed,
        chips.speed * 0.8,
        1.2,
        ground,
      );
    if (dust)
      for (let i = many(dust.count); i > 0; i--) {
        const speed = 0.6 + Math.random() * 1.6,
          drift = () => (Math.random() - 0.5) * 0.7;
        this.puffs.add({
          x: p.x + normal.x * 0.05,
          y: p.y + normal.y * 0.05,
          z: p.z + normal.z * 0.05,
          vx: normal.x * speed + drift(),
          vy: normal.y * speed + drift() + 0.25,
          vz: normal.z * speed + drift(),
          t0: t,
          life: 0.45 + Math.random() * 0.45,
          from: 0.07,
          to: dust.size * size * (0.75 + Math.random() * 0.5),
          color: dust.color,
          alpha: dust.alpha,
          cell: CELL.puff,
        });
      }
    if (look.splash && normal.y > 0.5) this.splash(t, at, size);
    return surface;
  }
  private splash(t: number, at: Vec3, size: number) {
    const still = { vx: 0, vy: 0, vz: 0, t0: t, color: COLOR.water };
    this.puffs.add({
      ...still,
      x: at.x,
      y: at.y,
      z: at.z,
      life: 0.42,
      from: 0.16,
      to: 0.75 * size,
      alpha: 0.6,
      cell: CELL.splash,
      mode: MODE.upright,
    });
    for (const [life, to] of [
      [0.9, 1.5],
      [1.4, 0.95],
    ] as const)
      this.puffs.add({
        ...still,
        x: at.x,
        y: at.y + 0.02,
        z: at.z,
        life,
        from: 0.08,
        to: to * size,
        alpha: 0.4,
        cell: CELL.ripple,
        mode: MODE.ground,
      });
  }
  /** The visible part of a shot stops where the bullet did, and at any corner between
   * the drawn muzzle and there. */
  private tracer(
    t: number,
    from: THREE.Vector3,
    to: THREE.Vector3,
    w: WeaponStats,
  ) {
    const d = this.axis.subVectors(to, from),
      length = d.length();
    if (length < 1.5) return;
    d.divideScalar(length);
    const hit = this.world
      ? raycastWorld(this.world, from, d, length - 0.1)
      : null;
    if (hit) {
      if (hit.distance < 1.5) return;
      to.set(hit.point.x, hit.point.y, hit.point.z);
    }
    if (w.id === 'longline')
      this.tracers.add(t, from, to, 900, 0.012, COLOR.tracerCold, 0.24);
    else
      this.tracers.add(
        t,
        from,
        to,
        w.pellets > 1 ? 260 : 340,
        w.pellets > 1 ? 0.007 : 0.011,
        COLOR.tracer,
      );
  }
  /** Which bullets glow: every fourth sidearm round, every third rifle round, three
   * of a scattergun's pellets, every marksman round. */
  private glows(w: WeaponStats, seq: number, pellet: number) {
    return w.pellets > 1
      ? pellet % 4 === 1
      : seq % ({ kestrel: 4, longline: 1 }[w.id] ?? 3) === 0;
  }
  /** Floor height under a point; `out` steps clear of the wall it lies on. */
  private below(p: Vec3, reach: number, out: Vec3 = STILL) {
    const from = {
        x: p.x + out.x * 0.1,
        y: p.y + out.y * 0.1,
        z: p.z + out.z * 0.1,
      },
      hit = this.world && raycastWorld(this.world, from, DOWN, reach);
    return hit ? hit.point.y : -1e9;
  }
  /** Flash (remote shooters only: the viewmodel draws the local one), the light it
   * throws on the ground, and smoke. */
  private flash(t: number, id: string, at: Vec3, dir: Vec3, local: boolean) {
    const f = this.flashes[this.nextFlash]!,
      look = flashLook(id);
    this.nextFlash = (this.nextFlash + 1) % this.flashes.length;
    f.x = at.x;
    f.y = at.y;
    f.z = at.z;
    f.dx = dir.x;
    f.dy = dir.y;
    f.dz = dir.z;
    f.t0 = t;
    f.id = id;
    f.local = local;
    f.drawn = false;
    f.rot = Math.random() * 6.28;
    f.power = 0.8 + Math.random() * 0.4;
    f.ground = this.quality === 'LOW' ? -1e9 : this.below(at, 2.6);
    const puffs = Math.ceil(look.smoke * CAPS[this.quality].amount);
    for (let i = 0; i < puffs; i++) {
      const speed = 1.5 + Math.random() * 2.5;
      this.puffs.add({
        x: at.x + dir.x * 0.08,
        y: at.y + dir.y * 0.08,
        z: at.z + dir.z * 0.08,
        vx: dir.x * speed + (Math.random() - 0.5) * 0.5,
        vy: dir.y * speed + 0.35,
        vz: dir.z * speed + (Math.random() - 0.5) * 0.5,
        t0: t,
        life: 0.4 + Math.random() * 0.35,
        from: 0.05,
        to: look.size * (0.9 + Math.random() * 0.5),
        color: COLOR.smoke,
        // Thin in first person: smoke must never hide the target.
        alpha: local ? 0.1 : 0.2,
        cell: CELL.puff,
      });
    }
  }
  /** A predicted local shot. `paths` holds `shotPath` for each of `shot.dirs`: tracers
   * run from the drawn muzzle to those ends (or the first rendered robot, without
   * sparks until the server confirms). The projectile weapon gets a predicted slug. */
  shotLocal(
    now: number,
    shot: Shot,
    paths: readonly ShotPath[],
    w: WeaponStats,
    muzzle: THREE.Vector3,
    eject?: THREE.Vector3,
  ) {
    const t = this.time(now);
    this.flash(t, w.id, muzzle, shot.dirs[0]!, true);
    this.heat = Math.min(1.5, this.heat + (w.pellets > 1 ? 0.3 : 0.07));
    this.fired = t;
    if (w.delivery === 'projectile') {
      const d = shot.dirs[0]!;
      this.launch(
        'slag',
        shot.origin,
        {
          x: d.x * w.projectileSpeed,
          y: d.y * w.projectileSpeed,
          z: d.z * w.projectileSpeed,
        },
        w.projectileGravity,
        w.projectileLife,
        muzzle,
      );
      return;
    }
    let ground: number | undefined,
      heard = 0;
    paths.forEach((path, i) => {
      const d = shot.dirs[i]!,
        reach = this.robotAlong(shot.origin, d, path.distance),
        robot = reach < path.distance - 1e-6;
      if (robot)
        this.v.set(
          shot.origin.x + d.x * reach,
          shot.origin.y + d.y * reach,
          shot.origin.z + d.z * reach,
        );
      else this.v.set(path.end.x, path.end.y, path.end.z);
      if (this.glows(w, shot.seq, i)) this.tracer(t, muzzle, this.v, w);
      if (robot || !path.normal) return;
      ground ??= this.below(path.end, 6, path.normal);
      const surface = this.impact(
        now,
        path.end,
        path.normal,
        w.id,
        path.box,
        ground,
      );
      if (heard++ < 2) this.struck?.(surface, path.end);
    });
    // The scattergun throws its hull when the action cycles, not when it fires.
    if (eject && w.mode !== 'pump') this.eject(w.id, eject, shot.yaw);
  }
  /** Throw a spent case out of a port, to the right of `yaw`. */
  eject(id: string, at: Vec3, yaw: number, carry: Vec3 = this.carry) {
    this.shells.eject(
      id,
      at,
      { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) },
      carry,
      this.world,
    );
  }
  /** A thread of smoke from a barrel that has just worked hard. Call once a frame
   * while `hot`. */
  smoulder(now: number, muzzle: Vec3) {
    const t = this.time(now);
    if (t - this.lastWisp < 0.055) return;
    this.lastWisp = t;
    this.puffs.add({
      x: muzzle.x,
      y: muzzle.y,
      z: muzzle.z,
      vx: (Math.random() - 0.5) * 0.12,
      vy: 0.55,
      vz: (Math.random() - 0.5) * 0.12,
      t0: t,
      life: 0.7,
      from: 0.012,
      to: 0.11,
      color: COLOR.smoke,
      alpha: 0.16 * Math.min(1, this.heat),
      cell: CELL.puff,
    });
  }
  get hot() {
    const quiet = this.clock - this.fired;
    return (
      this.quality !== 'LOW' && this.heat > 0.45 && quiet > 0.12 && quiet < 2
    );
  }
  /** Confirmed body hit: hot orange sparks for robots, a cold white puff for operators. */
  flesh(at: Vec3, robot: boolean, from?: Vec3, strength = 1) {
    let dx = 0,
      dy = 0.3,
      dz = 0;
    if (from) {
      dx = from.x - at.x;
      dy = from.y - at.y;
      dz = from.z - at.z;
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
    }
    const dir = { x: dx, y: dy, z: dz };
    if (robot) {
      this.burst(SPEC.robot!, Math.round(9 * strength), at, dir, 4, 4.5, 1.5);
      this.burst(SPEC.debris!, Math.round(2 * strength), at, dir, 2, 2, 1);
    } else
      this.burst(SPEC.flesh!, Math.round(6 * strength), at, dir, 1.5, 1.8, 0.5);
  }
  private robotAlong(o: Vec3, d: Vec3, reach: number) {
    let best = reach;
    for (let i = 0; i < this.robotCount; i++) {
      const r = this.robots[i]!;
      this.bmin.x = r.x - 0.4;
      this.bmin.y = r.y;
      this.bmin.z = r.z - 0.4;
      this.bmax.x = r.x + 0.4;
      this.bmax.y = r.y + 1.8;
      this.bmax.z = r.z + 0.4;
      const hit = rayBox(o, d, this.bmin, this.bmax, best);
      if (hit && hit.t < best) best = hit.t;
    }
    return best;
  }
  throwLocal(t: Throw, muzzle: THREE.Vector3) {
    this.launch(
      'flask',
      t.origin,
      t.velocity,
      OIL.gravity,
      OIL.flaskLife,
      muzzle,
    );
  }
  private launch(
    kind: 'slag' | 'flask',
    origin: Vec3,
    v: Vec3,
    gravity: number,
    life: number,
    muzzle: THREE.Vector3,
  ) {
    const p = this.projectiles.find((x) => !x.alive) ?? this.projectiles[0]!;
    p.kind = kind;
    p.x = origin.x;
    p.y = origin.y;
    p.z = origin.z;
    p.vx = v.x;
    p.vy = v.y;
    p.vz = v.z;
    p.ox = muzzle.x - origin.x;
    p.oy = muzzle.y - origin.y;
    p.oz = muzzle.z - origin.z;
    p.age = 0;
    p.life = life;
    p.gravity = gravity;
    p.alive = true;
  }
  /** Remote shot event: flash at the shooter's muzzle (or beside the eye when their
   * weapon is not drawn), tracers to the authoritative ends, marks and body sparks. */
  shotRemote(
    now: number,
    e: Extract<CombatEvent, { t: 'shot' }>,
    w: WeaponStats | undefined,
    muzzle?: THREE.Vector3,
  ) {
    const t = this.time(now),
      o = e.origin,
      first = e.ends[0],
      shooter = this.find(e.shooter),
      dir = this.aim.set(0, 0, -1);
    if (first) dir.set(first.x - o.x, first.y - o.y, first.z - o.z).normalize();
    else if (shooter)
      dir.copy(aimDirection(shooter.yaw, shooter.pitch) as THREE.Vector3);
    const yaw = Math.atan2(-dir.x, -dir.z),
      from = this.w;
    if (muzzle) from.copy(muzzle);
    else
      from.copy(muzzlePoint(o, yaw, Math.asin(dir.y), 0.75) as THREE.Vector3);
    this.flash(t, w?.id ?? '', from, dir, false);
    if (!w) return;
    let ground: number | undefined,
      heard = 0;
    for (let i = 0; i < e.ends.length; i++) {
      const end = e.ends[i]!,
        n = e.normals[i];
      this.v.set(end.x, end.y, end.z);
      if (this.glows(w, e.seq, i)) this.tracer(t, from, this.v, w);
      if (e.flesh[i])
        this.flesh(end, this.robotNear(end), o, w.pellets > 1 ? 0.5 : 1);
      else if (n) {
        // The event does not say what was hit: look at the face from just outside.
        const box =
          this.world &&
          raycastWorld(
            this.world,
            {
              x: end.x + n.x * 0.1,
              y: end.y + n.y * 0.1,
              z: end.z + n.z * 0.1,
            },
            { x: -n.x, y: -n.y, z: -n.z },
            0.2,
          )?.box;
        ground ??= this.below(end, 6, n);
        const surface = this.impact(now, end, n, w.id, box, ground);
        if (heard++ < 2) this.struck?.(surface, end);
      }
    }
    if (w.mode !== 'pump' && this.quality !== 'LOW')
      this.eject(w.id, from.addScaledVector(dir, -0.35), yaw, STILL);
  }
  private robotNear(p: Vec3) {
    for (let i = 0; i < this.robotCount; i++) {
      const r = this.robots[i]!;
      if (
        Math.abs(r.x - p.x) < 1 &&
        Math.abs(r.z - p.z) < 1 &&
        p.y > r.y - 0.2 &&
        p.y < r.y + 2.2
      )
        return true;
    }
    return false;
  }
  pickup(at: Vec3) {
    this.burst(
      SPEC.glint!,
      10,
      { x: at.x, y: at.y + 0.4, z: at.z },
      { x: 0, y: 1, z: 0 },
      2.5,
      2,
      1,
    );
  }
  // --- Frame -------------------------------------------------------------------
  update(
    dt: number,
    now: number,
    camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    quality: Quality,
    bufferHeight: number,
  ) {
    const caps = CAPS[quality];
    this.quality = quality;
    this.tracers.setLimit(caps.tracers);
    this.decals.setLimit(caps.decals);
    this.particles.setLimit(caps.particles);
    this.shells.setLimit(caps.shells);
    this.puffs.setLimit(caps.puffs);
    const t = (this.clock = this.time(now));
    this.heat = Math.max(0, this.heat - dt * 0.35);
    this.particles.uniforms.uTime.value = t % 1000;
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog?.isFogExp2) {
      fogUniforms.uFogColor.value.copy(fog.color);
      fogUniforms.uFogDensity.value = fog.density;
    } else fogUniforms.uFogDensity.value = 0;
    this.particles.uniforms.uScale.value =
      bufferHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    this.floor = this.world?.floor ?? 0;
    this.stepProjectiles(dt);
    this.robotCount = 0;
    for (const e of this.to)
      if (
        e.type === 'robot' &&
        !((e.status ?? 0) & STATUS.dead) &&
        this.robotCount < this.robots.length
      ) {
        this.lerp(e, this.v);
        const r = this.robots[this.robotCount++]!;
        r.x = this.v.x;
        r.y = this.v.y;
        r.z = this.v.z;
      }
    const q = this.quads;
    q.begin();
    // Covering layers first (oil, scorched ground, smoke), additive light after.
    this.drawHazards(t, true, caps.flames);
    this.drawBlasts(t, true);
    this.puffs.draw(q, t, this.light);
    this.drawHazards(t, false, caps.flames);
    this.drawStrikes(t);
    this.drawBlasts(t, false);
    this.drawFlashes(t, camera.position);
    this.drawProjectiles(t, dt);
    this.drawBurning(t);
    this.drawCrates(t);
    q.end();
    this.tracers.update(t);
    this.decals.update(t);
    this.particles.update(dt, this.floor);
    this.shells.update(dt, camera.position);
  }
  private stepProjectiles(dt: number) {
    this.dtAcc = Math.min(0.25, this.dtAcc + dt);
    const step = 1 / 60;
    while (this.dtAcc >= step) {
      this.dtAcc -= step;
      for (const p of this.projectiles) {
        if (!p.alive) continue;
        p.age += step;
        p.vy -= p.gravity * step;
        const sx = p.vx * step,
          sy = p.vy * step,
          sz = p.vz * step,
          len = Math.hypot(sx, sy, sz);
        const d = { x: sx / len, y: sy / len, z: sz / len };
        const o = { x: p.x, y: p.y, z: p.z };
        const hit = this.world ? raycastWorld(this.world, o, d, len) : null;
        const reach =
          p.kind === 'slag'
            ? this.robotAlong(o, d, hit ? hit.distance : len)
            : hit
              ? hit.distance
              : len;
        p.x += d.x * reach;
        p.y += d.y * reach;
        p.z += d.z * reach;
        // The authoritative blast/puddle follows from the server; the prediction ends here.
        if (reach < len - 1e-6 || p.age >= p.life) p.alive = false;
      }
    }
  }
  private drawFlashes(t: number, eye: THREE.Vector3) {
    const q = this.quads,
      { size: shrink, light } = flashFactor();
    for (const f of this.flashes) {
      const look = flashLook(f.id);
      // At a low frame rate it still gets one bright frame.
      if (!f.drawn) f.t0 = Math.max(f.t0, t - look.life * 0.25);
      f.drawn = true;
      const a = t - f.t0;
      if (a < 0 || a > look.life * 2.4) continue;
      const sharp = Math.max(0, 1 - a / look.life),
        after = Math.pow(1 - a / (look.life * 2.4), 2),
        k = f.power * light,
        e = look.edge;
      if (f.ground > -1e8) {
        // The light a shot throws on the ground: one additive pool, no real light.
        const g = k * after * look.light * 0.2,
          near = Math.max(0, 1 - (f.y - f.ground) / 3);
        q.push(
          f.x + f.dx * 0.8,
          f.ground + 0.03,
          f.z + f.dz * 0.8,
          4.2,
          4.2,
          0,
          MODE.ground,
          CELL.glow,
          e.r * g * near,
          e.g * g * near,
          e.b * g * near,
          0,
        );
      }
      if (f.local) continue;
      // Still a spark to somebody a hundred metres away.
      const far = Math.hypot(f.x - eye.x, f.y - eye.y, f.z - eye.z),
        s = look.size * 1.35 * f.power * shrink * Math.max(1, far / 40),
        c = look.core;
      if (sharp > 0) {
        const b = 3.4 * k * (0.4 + 0.6 * sharp);
        q.push(
          f.x,
          f.y,
          f.z,
          s,
          s,
          look.cell === CELL.flashVented ? 0 : f.rot,
          MODE.face,
          look.cell,
          c.r * b,
          c.g * b,
          c.b * b,
          0,
        );
        // Secondary: the tongue of flame ahead of the muzzle.
        const lobes = this.quality === 'LOW' ? 1 : 3;
        for (let i = 1; i <= lobes; i++) {
          const along = look.jet * shrink * f.power * (i / lobes) * 0.8,
            r = s * (0.62 - i * 0.12);
          q.push(
            f.x + f.dx * along,
            f.y + f.dy * along,
            f.z + f.dz * along,
            r,
            r,
            0,
            MODE.face,
            CELL.glow,
            e.r * b * 0.6,
            e.g * b * 0.6,
            e.b * b * 0.6,
            0,
          );
        }
      }
      const g = 0.75 * k * after;
      q.push(
        f.x,
        f.y,
        f.z,
        s * 2.6,
        s * 2.6,
        0,
        MODE.face,
        CELL.glow,
        e.r * g,
        e.g * g,
        e.b * g,
        0,
      );
    }
  }
  private drawProjectiles(t: number, dt: number) {
    const q = this.quads;
    let bottles = 0,
      count = 0;
    const slug = (
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
    ) => {
      const s = Math.hypot(vx, vy, vz) || 1;
      const k = 1.6;
      q.push(
        x,
        y,
        z,
        0.32,
        0.32,
        0,
        MODE.face,
        CELL.glow,
        k,
        k * 0.82,
        k * 0.6,
        0,
      );
      q.push(
        x,
        y,
        z,
        1.2,
        1.2,
        0,
        MODE.face,
        CELL.glow,
        COLOR.fire.r * 0.55,
        COLOR.fire.g * 0.45,
        COLOR.fire.b * 0.35,
        0,
      );
      for (let i = 1; i <= 4; i++) {
        const back = i * 0.32;
        const f = 1 - i / 5;
        q.push(
          x - (vx / s) * back,
          y - (vy / s) * back,
          z - (vz / s) * back,
          0.55 * f + 0.1,
          0.55 * f + 0.1,
          0,
          MODE.face,
          CELL.glow,
          COLOR.fire.r * 0.6 * f,
          COLOR.fire.g * 0.45 * f,
          COLOR.fire.b * 0.3 * f,
          0,
        );
      }
      if (Math.random() < dt * 45)
        this.particles.spawn(
          x,
          y,
          z,
          (Math.random() - 0.5) * 1.5,
          Math.random() * 1.2,
          (Math.random() - 0.5) * 1.5,
          SPEC.ember!,
          0.5,
        );
    };
    const bottle = (
      x: number,
      y: number,
      z: number,
      vx: number,
      vz: number,
      age: number,
    ) => {
      if (bottles >= 16) return;
      this.axis.set(vz, 0, -vx);
      if (this.axis.lengthSq() < 1e-6) this.axis.set(1, 0, 0);
      this.axis.normalize();
      this.q.setFromAxisAngle(this.axis, age * 11);
      this.w.set(x, y, z);
      this.m.compose(this.w, this.q, this.s);
      this.bottles.setMatrixAt(bottles++, this.m);
    };
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      count++;
      const blend = Math.max(0, 1 - p.age / 0.12);
      const x = p.x + p.ox * blend,
        y = p.y + p.oy * blend,
        z = p.z + p.oz * blend;
      if (p.kind === 'slag') slug(x, y, z, p.vx, p.vy, p.vz);
      else bottle(x, y, z, p.vx, p.vz, p.age);
    }
    for (const e of this.to) {
      if (e.type !== 'projectile' || e.owner === this.localId) continue;
      count++;
      const p = this.lerp(e, this.v);
      if (e.kind === 'flask')
        bottle(
          p.x,
          p.y,
          p.z,
          e.velocity.x,
          e.velocity.z,
          t + (this.hash(e.id) % 100),
        );
      else slug(p.x, p.y, p.z, e.velocity.x, e.velocity.y, e.velocity.z);
    }
    this.bottles.count = bottles;
    this.bottles.visible = bottles > 0;
    if (bottles) this.bottles.instanceMatrix.needsUpdate = true;
    this.counts.projectiles = count;
  }
  stats(now: number) {
    const t = this.time(now);
    const draws = [
      this.tracers.mesh,
      this.decals.mesh,
      this.particles.points,
      this.quads.mesh,
      this.crates,
      this.bottles,
      this.shells.mesh,
    ].filter((m) => m.visible).length;
    return {
      tracers: this.tracers.live(t),
      decals: this.decals.active,
      particles: this.particles.count,
      shells: this.shells.live,
      puffs: this.puffs.live(t),
      flames: this.counts.flames,
      puddles: this.counts.puddles,
      projectiles: this.counts.projectiles,
      crates: this.counts.crates,
      blasts: this.liveBlasts(now),
      quads: this.quads.count,
      drawCalls: draws,
    };
  }
  clearDecals() {
    this.decals.clear();
  }
  clearParticles() {
    this.particles.clear();
    this.puffs.clear();
    this.shells.clear();
  }
  reset() {
    this.tracers.clear();
    this.clearDecals();
    this.clearParticles();
    this.heat = 0;
    for (const b of this.blasts) b.t0 = -1e9;
    for (const f of this.flashes) f.t0 = -1e9;
    for (const p of this.projectiles) p.alive = false;
    this.to = [];
    this.from.clear();
    this.quads.begin();
    this.quads.end();
    this.crates.count = 0;
    this.crates.visible = false;
    this.bottles.count = 0;
    this.bottles.visible = false;
    this.counts = { flames: 0, puddles: 0, projectiles: 0, crates: 0 };
  }
}
