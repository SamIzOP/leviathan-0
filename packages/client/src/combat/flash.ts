import * as THREE from 'three';
import { flashFactor } from '../flash-settings';
import { CELL, cellUv, fxAtlas } from './atlas';
/** How a weapon flashes: metres across in the world, its shape, the length of its
 * flame, how long it lasts (s), how much smoke and light it gives. */
export interface FlashLook {
  size: number;
  cell: number;
  jet: number;
  life: number;
  smoke: number;
  light: number;
  core: THREE.Color;
  edge: THREE.Color;
}
const look = (
  size: number,
  cell: number,
  jet: number,
  life: number,
  smoke: number,
  light: number,
  core = '#fff0d2',
  edge = '#ffb35c',
): FlashLook => ({
  size,
  cell,
  jet,
  life,
  smoke,
  light,
  core: new THREE.Color(core),
  edge: new THREE.Color(edge),
});
export const FLASH: Record<string, FlashLook> = {
  kestrel: look(0.26, CELL.flashTight, 0.26, 0.04, 1, 0.55),
  riveter: look(0.34, CELL.flashVented, 0.34, 0.036, 1, 0.7),
  breaker: look(0.46, CELL.flashWide, 0.6, 0.06, 3, 0.85, '#ffe9c2', '#ff9a42'),
  longline: look(0.5, CELL.flashVented, 0.6, 0.05, 2, 0.9),
  slag: look(0.6, CELL.flashWide, 0.4, 0.08, 3, 1, '#ffd29a', '#ff7a2a'),
};
export const flashLook = (id: string) => FLASH[id] ?? FLASH.riveter!;
/** First-person flash in the viewmodel's own scene: a front star, a crossed tongue of
 * flame, a soft glow that outlives both, and one lamp that lights gun and hands. The
 * lamp always exists (dark between shots), so no shader is ever recompiled. */
export class MuzzleFlash {
  private group = new THREE.Group();
  private fronts = new Map<number, THREE.BufferGeometry>();
  private front: THREE.Mesh;
  private jets: THREE.Mesh[];
  private glow: THREE.Mesh;
  private lamp = new THREE.PointLight('#ffc27a', 0, 1.6, 1.4);
  private bright: THREE.MeshBasicMaterial;
  private soft: THREE.MeshBasicMaterial;
  private look = FLASH.riveter!;
  private from = -1e9;
  private power = 1;
  private drawn = true;
  constructor(scene: THREE.Scene) {
    const material = () =>
      new THREE.MeshBasicMaterial({
        map: fxAtlas(),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      });
    this.bright = material();
    this.soft = material();
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const x = new THREE.Mesh(g, m);
      x.frustumCulled = false;
      x.renderOrder = 10;
      this.group.add(x);
      return x;
    };
    for (const cell of [CELL.flashTight, CELL.flashVented, CELL.flashWide])
      this.fronts.set(cell, cellUv(new THREE.PlaneGeometry(1, 1), cell));
    this.front = mesh(this.fronts.get(CELL.flashTight)!, this.bright);
    // The tongue lies along the barrel (-z), as two crossed planes.
    this.jets = [0, Math.PI / 2].map((roll) =>
      mesh(
        cellUv(new THREE.PlaneGeometry(0.6, 1), CELL.jet)
          .rotateX(-Math.PI / 2)
          .rotateZ(roll)
          .translate(0, 0, -0.5),
        this.bright,
      ),
    );
    this.glow = mesh(
      cellUv(new THREE.PlaneGeometry(1, 1), CELL.glow),
      this.soft,
    );
    this.group.visible = false;
    scene.add(this.lamp);
  }
  /** `ads` (0 to 1) shrinks it: aimed, the muzzle is right under the target. */
  fire(id: string, muzzle: THREE.Object3D, now: number, ads = 0) {
    this.look = flashLook(id);
    this.from = now;
    this.power = 0.85 + Math.random() * 0.3;
    this.front.geometry = this.fronts.get(this.look.cell)!;
    // The vented brake keeps its ports level; the others turn freely.
    this.front.rotation.z =
      this.look.cell === CELL.flashVented
        ? (Math.random() - 0.5) * 0.35
        : Math.random() * Math.PI * 2;
    const { size } = this.look,
      k = flashFactor().size * this.power * (1 - 0.45 * ads) * VIEW;
    this.front.scale.setScalar(size * k);
    for (const j of this.jets)
      j.scale.set(
        this.look.jet * k * 0.8,
        this.look.jet * k * 0.8,
        this.look.jet * k,
      );
    this.glow.scale.setScalar(size * k * 2.2);
    muzzle.add(this.group);
    this.drawn = false;
  }
  update(now: number) {
    const { life, light, core, edge } = this.look;
    // At a low frame rate it still gets one bright frame.
    if (!this.drawn) this.from = Math.max(this.from, now - life * 250);
    this.drawn = true;
    const age = (now - this.from) / 1000,
      on = age >= 0 && age < life * 2.4;
    this.group.visible = on;
    if (!on) {
      this.lamp.intensity = 0;
      return;
    }
    const level = flashFactor().light * this.power,
      sharp = Math.max(0, 1 - age / life),
      after = Math.max(0, 1 - age / (life * 2.4));
    this.front.visible = sharp > 0;
    for (const j of this.jets) j.visible = sharp > 0;
    this.bright.color.copy(core).multiplyScalar(level * (0.35 + 0.65 * sharp));
    this.soft.color.copy(edge).multiplyScalar(level * after * after * 0.28);
    this.lamp.intensity = level * light * after * after * 2.2;
    this.group.getWorldPosition(this.lamp.position);
  }
  reset() {
    this.from = -1e9;
    this.drawn = true;
    this.group.visible = false;
    this.lamp.intensity = 0;
  }
}
/** World flash sizes to the viewmodel's scale: its camera is close to the barrel. */
const VIEW = 0.55;
