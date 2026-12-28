import * as THREE from 'three';
import type { CombatRules, Cue, Entity } from '@leviathan/shared';
import { MuzzleFlash } from './flash';
import type { WorldAssets } from '../world-assets';
import { countTriangles, overrideParts } from './weapon-models';
import { WeaponRig } from './weapon-rig';
export interface ViewmodelFrame {
  dt: number;
  now: number;
  local?: Entity;
  rules: CombatRules;
  ads: number;
  look: { yaw: number; pitch: number };
  dead: boolean;
  /** 0 to 1 scale on bob, sway and breathing. */
  motion?: number;
  /** Daylight reaching the player: 1 outside, 0 in a closed dark room. */
  daylight?: number;
}
/** First-person weapon pass: its own scene, camera and lights, drawn over the
 * world after a depth clear, so it can neither clip into walls nor be fogged. */
export class Viewmodel {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.01, 6);
  rig: WeaponRig;
  visible = false;
  /** True while the marksman scope overlay replaces the weapon. */
  scoped = false;
  private flash = new MuzzleFlash(this.scene);
  private lights: { light: THREE.Light; full: number }[];
  private light = 1;
  private size = new THREE.Vector2();
  private tmp = new THREE.Vector3();
  private lastFov = 0;
  constructor() {
    this.rig = new WeaponRig();
    this.scene.add(this.rig.group);
    const key = new THREE.DirectionalLight('#e8edee', 1.7),
      rim = new THREE.DirectionalLight('#a9bac4', 0.7);
    key.position.set(-0.7, 1, 0.55);
    rim.position.set(0.9, 0.35, -0.8);
    const fill = new THREE.HemisphereLight('#b6c1c6', '#3c3f3e', 0.42);
    this.scene.add(fill, key, rim);
    this.lights = [fill, key, rim].map((light) => ({
      light,
      full: light.intensity,
    }));
    this.camera.updateMatrixWorld();
  }
  /** A predicted shot. Call it before reading `muzzleWorld` for the tracer: it
   * brings a sprinting weapon up first. `ads` is the eased fraction. */
  fire(slot: number, ads: number, seq: number, now: number) {
    this.rig.fire(slot, ads, seq, now);
    const h = this.rig.held[slot];
    if (!h) return;
    this.flash.fire(h.model.spec.id, h.model.muzzle, now, ads);
  }
  cue(cue: Cue, now: number) {
    if (cue === 'mag-out') this.rig.bump(-0.05, 0.25);
    else if (cue === 'mag-in') this.rig.bump(0.13, -0.5);
    else if (cue === 'shell-in') this.rig.bump(0.08, 0.3);
    else if (cue === 'rack') this.rig.bump(-0.09, -0.4);
    else if (cue === 'empty') this.rig.bump(-0.03, 0.1);
    void now;
  }
  /** Respawn: raise from below. */
  raise(now: number) {
    this.rig.raise(now);
  }
  update(f: ViewmodelFrame) {
    if (!f.local?.combat || f.dead) {
      this.visible = this.scoped = false;
      return;
    }
    this.rig.update({
      dt: f.dt,
      now: f.now,
      local: f.local,
      rules: f.rules,
      ads: f.ads,
      look: f.look,
      ...(f.motion === undefined ? {} : { motion: f.motion }),
    });
    this.flash.update(f.now);
    // The scope overlay replaces the marksman rifle when fully aimed.
    this.scoped =
      this.rig.active?.model.spec.id === 'longline' && this.rig.aim > 0.92;
    this.visible = !this.scoped;
    this.camera.fov = this.rig.fov;
    // Interiors dim the weapon, but a fill always keeps it readable.
    this.light +=
      ((f.daylight ?? 1) - this.light) * (1 - Math.exp(-f.dt / 0.5));
    const level = 0.5 + 0.5 * this.light;
    for (const l of this.lights) l.light.intensity = l.full * level;
    this.scene.environmentIntensity = 0.45 + 0.33 * this.light;
    this.rig.group.updateMatrixWorld();
  }
  /** A point of the weapon as a world-space point that appears where the
   * viewmodel pass draws it: projected by one camera, unprojected by the other. */
  private toWorld(
    point: THREE.Object3D,
    camera: THREE.PerspectiveCamera,
    out: THREE.Vector3,
  ) {
    point.updateWorldMatrix(true, false);
    out.setFromMatrixPosition(point.matrixWorld);
    const distance = Math.max(0.3, out.length());
    this.fit();
    out.project(this.camera);
    out.z = 0.5;
    out.unproject(camera);
    const origin = this.tmp.setFromMatrixPosition(camera.matrixWorld);
    return out.sub(origin).normalize().multiplyScalar(distance).add(origin);
  }
  muzzleWorld(camera: THREE.PerspectiveCamera, out: THREE.Vector3) {
    const m = this.rig.active?.model;
    return m
      ? this.toWorld(m.muzzle, camera, out)
      : out.setFromMatrixPosition(camera.matrixWorld);
  }
  /** Ejection port, for spent cases. */
  ejectWorld(camera: THREE.PerspectiveCamera, out: THREE.Vector3) {
    const m = this.rig.active?.model;
    return m
      ? this.toWorld(m.eject, camera, out)
      : out.setFromMatrixPosition(camera.matrixWorld);
  }
  private fit() {
    if (
      this.lastFov === this.camera.fov &&
      this.camera.aspect === this.rig.aspect
    )
      return;
    this.lastFov = this.camera.fov;
    this.camera.aspect = this.rig.aspect;
    this.camera.updateProjectionMatrix();
  }
  render(renderer: THREE.WebGLRenderer, environment: THREE.Texture | null) {
    if (!this.visible) return;
    const size = renderer.getSize(this.size);
    this.rig.aspect = size.x / Math.max(1, size.y);
    this.fit();
    this.scene.environment = environment;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = auto;
  }
  /** Draw every weapon and the flash once, so their buffers and textures are on the
   * GPU before the first is raised. */
  warm(renderer: THREE.WebGLRenderer, environment: THREE.Texture | null) {
    this.flash.fire('riveter', this.rig.held[0]!.model.muzzle, -1e9);
    const was: [THREE.Object3D, boolean, boolean][] = [];
    this.scene.traverse((o) => {
      was.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    });
    const { visible } = this;
    this.visible = true;
    this.render(renderer, environment);
    this.visible = visible;
    for (const [o, shown, culled] of was) {
      o.visible = shown;
      o.frustumCulled = culled;
    }
    this.flash.reset();
  }
  /** Replace weapon parts from `weapon.<id>` entries of the asset manifest. Missing
   * or broken files keep the procedural model. */
  async loadOverrides(
    assets: Pick<WorldAssets, 'manifest' | 'exists' | 'loader'>,
  ) {
    for (const { model } of this.rig.held) {
      const path = assets.manifest.models[`weapon.${model.spec.id}`];
      if (!path || !(await assets.exists(path))) continue;
      try {
        overrideParts(model, (await assets.loader.loadAsync(path)).scene);
      } catch {
        /* procedural model stays */
      }
    }
  }
  /** Visible viewmodel meshes (for perf reports; not called per frame). */
  drawCalls() {
    let calls = 0;
    if (this.visible)
      this.rig.group.traverseVisible((o) => {
        if (o instanceof THREE.Mesh) calls++;
      });
    return calls;
  }
  triangles() {
    const { active, arms } = this.rig;
    return active
      ? countTriangles(active.model.root) +
          countTriangles(arms.right.mesh) +
          countTriangles(arms.left.mesh)
      : 0;
  }
  reset() {
    this.rig.reset();
    this.visible = this.scoped = false;
    this.flash.reset();
  }
}
