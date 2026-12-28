import * as THREE from 'three';
import {
  ACTION,
  STATUS,
  eyeOf,
  RecoilController,
  SeenIds,
  adsTicks,
  recoilKick,
  shotPath,
  type CombatEvent,
  type CombatRules,
  type CombatStep,
  type Entity,
  type HitCause,
  type Level,
  type ShotPath,
  type World,
} from '@leviathan/shared';
import type { AudioManager } from '../audio';
import { effect } from '../movement-settings';
import { CombatAudio } from './audio';
import { CombatFx, type Quality } from './fx';
import { CombatHud } from './hud';
import { RemoteWeapons } from './remote-weapons';
import { ShootingStats } from './shooting-stats';
import { Viewmodel } from './viewmodel';
/** Everything the presentation needs once per rendered frame. */
export interface CombatFrame {
  dt: number;
  now: number;
  camera: THREE.PerspectiveCamera;
  /** Predicted local entity (its `combat` is the predicted weapon state). */
  local?: Entity;
  /** Latest authoritative local entity (health and status bits). */
  authoritative?: Entity;
  rules: CombatRules;
  /** The level being played: impact effects read its surfaces. */
  level?: Level;
  /** Look change this frame in radians, for viewmodel sway. */
  look: { yaw: number; pitch: number };
  playing: boolean;
  quality: Quality;
  names: Map<string, string>;
}
/** Combat entities from the renderer's interpolation pair. */
export interface CombatEntities {
  from: Entity[];
  to: Entity[];
  alpha: number;
  localId: string;
}
const smoothstep = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
/** Client combat presentation: first-person viewmodel, pooled FX, procedural audio
 * and the combat HUD. Simulation and authority live in the shared/server modules. */
export class CombatClient {
  private fx: CombatFx;
  private built?: Viewmodel;
  /** Building it costs a third of a second: the first use is behind the loading
   * screen, not at page start. */
  private get vm() {
    return (this.built ??= new Viewmodel());
  }
  private sound: CombatAudio;
  private hud = new CombatHud();
  /** Weapons on the other players' avatars; the renderer poses them. */
  readonly remote = new RemoteWeapons();
  private overridden = false;
  private present?: Entity[];
  private camera?: THREE.PerspectiveCamera;
  private rules?: CombatRules;
  private wasPlaying = false;
  private adsTarget = 0;
  private zoomTo = 1;
  private recoil = new RecoilController();
  /** Hit events already shown: a repeat never confirms twice. */
  private seen = new SeenIds();
  readonly shooting = new ShootingStats();
  /** Development switch: shots no longer move the view. */
  noRecoil = false;
  /** Where the last predicted shot went (diagnostics). */
  lastPaths: ShotPath[] = [];
  private bufferHeight = innerHeight * Math.min(devicePixelRatio, 1.5);
  private size = new THREE.Vector2();
  private muzzle = new THREE.Vector3();
  private port = new THREE.Vector3();
  private fire = new THREE.Vector3();
  private strikes = new Set<string>();
  private reloading = new Map<string, number>();
  private lastThud = 0;
  private lastFireArc = 0;
  private vmState: 'cold' | 'compiling' | 'ready' = 'cold';
  constructor(
    public scene: THREE.Scene,
    public audio: AudioManager,
  ) {
    this.fx = new CombatFx(scene);
    this.sound = new CombatAudio(audio);
    this.fx.struck = (surface, at) => this.sound.impact(surface, at);
    this.fx.shells.land = (hull, at) => this.sound.casing(hull, at);
  }
  private useWorld(world: World) {
    // levelWorld() is cached per level, so a new object means a new level.
    if (this.fx.world && this.fx.world !== world) this.clearWorld();
    this.fx.world = world;
  }
  private clearWorld() {
    this.fx.reset();
    this.hud.reset();
    this.strikes.clear();
  }
  /** A predicted local tick (shots, throws, cues). */
  local(
    step: CombatStep,
    before: Entity,
    rules: CombatRules,
    world: World,
    tickSeconds: number,
  ) {
    this.useWorld(world);
    this.shooting.step(step, rules, tickSeconds);
    this.rules = rules;
    const now = performance.now();
    const c = step.entity.combat;
    const needMuzzle = step.shots.length > 0 || step.throws.length > 0;
    if (needMuzzle) {
      if (this.camera && this.vm.visible)
        this.vm.muzzleWorld(this.camera, this.muzzle);
      else {
        const eye = eyeOf(before);
        this.muzzle.set(eye.x, eye.y - 0.1, eye.z);
      }
    }
    for (const shot of step.shots) {
      const w = rules.table[shot.weapon];
      if (!w) continue;
      const aimed = Math.min(1, (c?.ads ?? 0) / adsTicks(w, tickSeconds));
      this.vm.fire(shot.weapon, this.ads, shot.seq, now);
      const drawn = !!this.camera && this.vm.visible;
      if (drawn) {
        this.vm.muzzleWorld(this.camera!, this.muzzle);
        this.vm.ejectWorld(this.camera!, this.port);
      }
      this.lastPaths = shot.dirs.map((d) =>
        shotPath(world, shot.origin, shot.yaw, shot.pitch, d, w.range),
      );
      this.fx.shotLocal(
        now,
        shot,
        this.lastPaths,
        w,
        this.muzzle,
        drawn ? this.port : undefined,
      );
      this.sound.fire(shot.weapon);
      if (!this.noRecoil)
        this.recoil.kick(w, recoilKick(w, shot.burst, c?.seed ?? 0, aimed));
    }
    for (const t of step.throws) {
      this.fx.throwLocal(t, this.muzzle);
      this.sound.cue('raise');
    }
    if (step.fingers) this.sound.call();
    for (const cue of step.cues) {
      this.vm.cue(cue, now);
      this.sound.cue(cue, c?.slot);
      if (cue === 'cycle' && this.camera && this.vm.visible)
        this.fx.eject(
          rules.table[c?.slot ?? 0]!.id,
          this.vm.ejectWorld(this.camera, this.port),
          step.entity.yaw,
        );
    }
  }
  /** Once per rendered frame: recoil to add to the player's real aim, in radians. The
   * crosshair, the camera and the next command all use that same aim. */
  view(dt: number, look: { yaw: number; pitch: number }, pitch: number) {
    return this.recoil.update(Math.min(dt, 0.25), look, pitch);
  }
  get recoilOffset() {
    return this.recoil.offset;
  }
  /** Focus loss, respawn, reconnect: nothing left over may move the view. */
  settle() {
    this.recoil.reset();
    this.seen.clear();
  }
  private label(id: string, names: Map<string, string>) {
    if (!id) return '';
    const name = names.get(id);
    if (name) return name;
    const e = this.fx.find(id);
    if (e?.type === 'robot')
      return (e.status ?? 0) & STATUS.dummy ? 'DUMMY' : 'ROBOT';
    return 'UNKNOWN';
  }
  private cause(cause: HitCause) {
    if (typeof cause === 'number')
      return this.rules?.table[cause]?.name ?? `T${cause + 1}`;
    return cause === 'fire'
      ? 'FIRE'
      : cause === 'fingers'
        ? 'FINGERS'
        : 'BLAST';
  }
  /** Authoritative events from a snapshot. */
  events(
    events: CombatEvent[],
    localId: string,
    names: Map<string, string>,
    world: World,
    tickSeconds: number,
  ) {
    this.useWorld(world);
    const now = performance.now();
    for (const e of events) {
      if (e.t === 'hit' && !this.seen.first(e.id)) continue;
      if (this.rules)
        this.shooting.confirm(e, localId, this.rules, tickSeconds);
      switch (e.t) {
        case 'shot':
          if (e.shooter === localId) break;
          this.fx.shotRemote(
            now,
            e,
            this.rules?.table[e.weapon],
            this.remote.muzzle(e.shooter, this.muzzle)
              ? this.muzzle
              : undefined,
          );
          this.remote.fire(e.shooter);
          this.sound.fire(e.weapon, e.origin);
          break;
        case 'hit': {
          const weapon = typeof e.cause === 'number';
          if (e.source === localId && e.target !== localId) {
            const kind = e.kill ? 'kill' : e.crit ? 'head' : 'body';
            this.hud.damageNumber(
              now,
              e.at,
              e.amount,
              e.target,
              e.crit,
              e.kill,
            );
            // Burn ticks stay quiet; a kill always confirms.
            if (e.cause !== 'fire' || e.kill) {
              this.hud.hitMarker(kind);
              this.sound.hit(kind);
            }
            if (weapon) this.fx.flesh(e.at, this.fx.isRobot(e.target), e.from);
          }
          if (e.target === localId) {
            const tick = e.cause === 'fire';
            if (!tick || now - this.lastFireArc > 600) {
              this.lastFireArc = now;
              this.hud.damageTaken(
                now,
                e.from,
                e.amount,
                e.amount >= 20 || e.kill,
              );
            }
            if (!tick || now - this.lastThud > 450) {
              this.lastThud = now;
              this.sound.damage(e.amount);
            }
          }
          if (e.kill) {
            const attacker = this.label(e.source, names),
              victim = this.label(e.target, names) || 'UNKNOWN';
            const cause = this.cause(e.cause);
            this.hud.killFeed(
              now,
              attacker,
              cause,
              victim,
              e.source === localId,
              e.target === localId,
            );
            if (e.target === localId)
              this.hud.killedBy(
                attacker ? `BY ${attacker} [${cause}]` : `CAUSE // ${cause}`,
              );
          }
          break;
        }
        case 'blast':
          this.fx.blast(now, e.kind, e.at, e.radius);
          this.sound.blast(e.kind, e.at);
          break;
        case 'ignite':
          this.fx.blast(now, 'ignite', e.at, 1.5);
          this.sound.ignite(e.at);
          break;
        case 'pickup':
          this.fx.pickup(e.at);
          if (e.player === localId) {
            this.hud.toast('+AMMO');
            this.sound.pickup(true);
          } else this.sound.pickup(false, e.at);
          break;
        case 'respawn':
          if (e.player === localId) {
            this.settle();
            this.vm.raise(now);
          }
          break;
      }
    }
  }
  entities(e: CombatEntities) {
    // Once per snapshot: drop the weapons of players who left.
    if (this.present !== e.to) {
      this.present = e.to;
      this.remote.prune(new Set(e.to.map((x) => x.id)));
    }
    this.fx.entities(e.from, e.to, e.alpha, e.localId);
    let present = false;
    for (const x of e.to) {
      if (x.type !== 'strike') continue;
      present = true;
      if (this.strikes.has(x.id)) continue;
      this.strikes.add(x.id);
      this.sound.hum(x.position, (x.timer ?? 60) / 60, performance.now());
    }
    this.handling(e);
    if (!present && this.strikes.size) this.strikes.clear();
  }
  /** Reload sounds of nearby players, from their public action bits. */
  private handling(e: CombatEntities) {
    for (const x of e.to) {
      if (x.type !== 'player' || x.id === e.localId) continue;
      const now = (x.action ?? 0) & ACTION.reload,
        before = this.reloading.get(x.id) ?? 0;
      if (now === before) continue;
      this.reloading.set(x.id, now);
      this.sound.cue(now ? 'mag-out' : 'rack', x.slot, eyeOf(x));
    }
  }
  frame(f: CombatFrame) {
    this.camera = f.camera;
    this.rules = f.rules;
    if (!f.playing) {
      if (this.wasPlaying) this.reset();
      this.wasPlaying = false;
      this.hud.update({
        now: f.now,
        dt: 0,
        playing: false,
        camera: f.camera,
        rules: f.rules,
        ads: 0,
        scoped: false,
      });
      return;
    }
    this.wasPlaying = true;
    const dt = Math.min(0.1, Math.max(0, f.dt));
    const local = f.local,
      c = local?.combat;
    const dead = !!(
      (f.authoritative?.status ?? local?.status ?? 0) & STATUS.dead
    );
    // Eased ADS: smoothstep of the predicted tick fraction, filtered to display rate.
    const ease = 1 - Math.exp(-dt / 0.03);
    if (c && !dead) {
      const w = f.rules.table[c.slot]!;
      const raw = smoothstep(c.ads / Math.max(1, Math.round(w.adsTime * 60)));
      this.adsTarget = raw;
      // A switch while aimed glides to the next weapon's zoom instead of jumping.
      this.zoomTo = this.ads
        ? this.zoomTo + (w.adsZoom - this.zoomTo) * ease
        : w.adsZoom;
    } else this.adsTarget = 0;
    this.ads += (this.adsTarget - this.ads) * ease;
    if (Math.abs(this.ads - this.adsTarget) < 1e-3) this.ads = this.adsTarget;
    this.zoom = 1 + (this.zoomTo - 1) * this.ads;
    // Under a roof the weapon and the smoke lose the sky light.
    const open = this.sound.space === 'street' || this.sound.space === 'alley';
    this.vm.update({
      dt,
      now: f.now,
      local,
      rules: f.rules,
      ads: this.ads,
      look: f.look,
      dead,
      motion: effect('bob'),
      daylight: open ? 1 : 0.3,
    });
    this.fx.level = f.level;
    if (local) this.fx.carry = local.velocity;
    this.sound.listen(this.fx.world, f.camera.position, f.now);
    // Dust and smoke are unlit: dim them where the sky is out of sight.
    this.fx.light +=
      ((open ? 1 : 0.45) - this.fx.light) * (1 - Math.exp(-dt / 0.5));
    if (this.fx.hot && this.vm.visible)
      this.fx.smoulder(f.now, this.vm.muzzleWorld(f.camera, this.port));
    this.fx.update(
      dt,
      f.now,
      f.camera,
      this.scene,
      f.quality,
      this.bufferHeight,
    );
    if (local) {
      const d = this.fx.nearestFire(local.position, this.fire);
      this.sound.fires(d, this.fire, f.now);
    }
    this.hud.update({
      now: f.now,
      dt,
      playing: true,
      camera: f.camera,
      local,
      authoritative: f.authoritative,
      rules: f.rules,
      ads: this.ads,
      scoped: this.vm.scoped,
    });
  }
  /** Viewmodel pass, drawn after the world. */
  overlay(renderer: THREE.WebGLRenderer) {
    this.bufferHeight = renderer.getDrawingBufferSize(this.size).y;
    this.warm(renderer);
    if (this.vmState === 'ready')
      this.vm.render(renderer, this.scene.environment);
  }
  /** Build, compile and draw every weapon once. Called each frame while the world
   * loads, so none of it happens when a weapon is first seen. */
  warm(renderer: THREE.WebGLRenderer) {
    if (this.vmState !== 'cold') return;
    this.vmState = 'compiling';
    this.vm.scene.environment = this.scene.environment;
    const done = () => {
      this.vm.warm(renderer, this.scene.environment);
      this.vmState = 'ready';
    };
    renderer.compileAsync(this.vm.scene, this.vm.camera).then(done, done);
  }
  /** Eased ADS zoom (1 = hip) for the camera; ADS fraction for look scaling. */
  zoom = 1;
  ads = 0;
  /** Remote weapons follow the avatars the renderer has just posed. */
  avatar(e: Entity, group: THREE.Object3D, dt: number) {
    if (e.type !== 'player') return;
    this.remote.update(e, group, dt);
    this.remote.show(e.id, !((e.status ?? 0) & STATUS.dead));
  }
  set damageNumbers(on: boolean) {
    this.hud.showDamage = on;
  }
  clearDecals() {
    this.fx.clearDecals();
  }
  clearParticles() {
    this.fx.clearParticles();
  }
  /** Optional authored weapon models, once the asset manifest is there. */
  loadOverrides(assets: Parameters<Viewmodel['loadOverrides']>[0]) {
    if (this.overridden) return;
    this.overridden = true;
    void this.vm.loadOverrides(assets);
  }
  reset() {
    this.settle();
    this.remote.dispose();
    this.fx.reset();
    this.hud.reset();
    this.sound.reset();
    this.built?.reset();
    this.strikes.clear();
    this.reloading.clear();
    this.zoom = 1;
    this.ads = 0;
    this.adsTarget = 0;
  }
  stats(): Record<string, number> {
    const now = performance.now();
    const fx = this.fx.stats(now);
    const viewmodel = this.vm.drawCalls();
    const hud = this.hud.active();
    return {
      ...fx,
      voices: this.sound.active,
      hudNodes: this.hud.nodes,
      damageNumbers: hud.numbers,
      damageArcs: hud.indicators,
      killFeed: hud.feed,
      viewmodelCalls: viewmodel,
      totalCalls: fx.drawCalls + viewmodel,
      ads: this.ads,
      zoom: this.zoom,
      scoped: Number(this.vm.scoped),
    };
  }
}
