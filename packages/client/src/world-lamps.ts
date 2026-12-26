import * as T from 'three';
import type { Level, Vec3 } from '@leviathan/shared';
import { lighting } from './world-lighting';
interface Lamp {
  position: T.Vector3;
  color: T.Color;
  intensity: number;
  radius: number;
  importance: number;
  halo: number;
  flicker: number;
  zone: string;
}
/** Active lights per quality step; every other fixture is emissive plus halo. */
const BUDGET = [2, 4, 8];
const SODIUM = '#ffb36b',
  TUBE = '#dff0e6',
  EMERGENCY = '#ff5a3c',
  FURNACE = '#ff8a45',
  FLOOD = '#ffe2b8';
/** Street, ceiling, furnace and emergency lights. A fixed number of shader
 * slots follows the most relevant fixtures and cross-fades when they change. */
export class WorldLamps {
  lamps: Lamp[] = [];
  points: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private slots: { lamp?: Lamp; fade: number }[] = Array.from(
    { length: 8 },
    () => ({ fade: 0 }),
  );
  private nextPick = 0;
  private wanted = new Set<Lamp>();
  constructor(private level: Level) {
    const zoneOf = (p: Vec3) =>
      level.zones.find(
        (z) =>
          z.bounds &&
          p.x >= z.bounds.min.x &&
          p.x <= z.bounds.max.x &&
          p.z >= z.bounds.min.z &&
          p.z <= z.bounds.max.z,
      )?.id ?? '';
    const add = (
      p: Vec3,
      color: string,
      intensity: number,
      radius: number,
      importance: number,
      halo: number,
    ) => {
      const i = this.lamps.length;
      this.lamps.push({
        position: new T.Vector3(p.x, p.y, p.z),
        color: new T.Color(color),
        intensity,
        radius,
        importance,
        halo,
        // One ageing fixture in nine flickers now and then.
        flicker: i % 9 === 4 ? 1 : 0,
        zone: zoneOf(p),
      });
    };
    for (const l of level.lights) {
      const indoors = level.interiors.some(
        (b) =>
          l.position.x > b.min.x &&
          l.position.x < b.max.x &&
          l.position.z > b.min.z &&
          l.position.z < b.max.z,
      );
      if (indoors) add(l.position, TUBE, 9, 17, 1.6, 1.1);
      else add(l.position, SODIUM, 7, 15, 1, 1.5);
    }
    for (const lm of level.landmarks ?? [])
      if (/furnace/.test(lm.id))
        add({ ...lm.position, y: 5 }, FURNACE, 34, 34, 2.5, 0);
    for (const m of level.markers ?? [])
      if (m.kind === 'burn')
        add({ ...m.position, y: m.position.y + 1.4 }, FURNACE, 16, 20, 2, 1.6);
    for (const g of level.gates) {
      const box = g as unknown as { position?: Vec3 };
      if (box.position)
        add({ ...box.position, y: 4.6 }, EMERGENCY, 2.6, 9, 0.7, 0.7);
    }
    for (const r of level.rooms ?? []) {
      // One flood over each enterable building's front door.
      const o = r.openings[0];
      if (o)
        add(
          {
            x: o.position.x,
            y: 4.3,
            z:
              o.position.z +
              Math.sign(o.position.z - (r.bounds.min.z + r.bounds.max.z) / 2) *
                0.9,
          },
          FLOOD,
          5,
          12,
          0.8,
          0.9,
        );
    }
    const n = this.lamps.length,
      geometry = new T.BufferGeometry(),
      position = new Float32Array(n * 3),
      color = new Float32Array(n * 3),
      halo = new Float32Array(n * 2);
    for (const [i, l] of this.lamps.entries()) {
      l.position.toArray(position, i * 3);
      l.color.toArray(color, i * 3);
      halo.set([l.halo, l.flicker ? i : -1], i * 2);
    }
    geometry.setAttribute('position', new T.BufferAttribute(position, 3));
    geometry.setAttribute('tint', new T.BufferAttribute(color, 3));
    geometry.setAttribute('halo', new T.BufferAttribute(halo, 2));
    // All halos in one draw call.
    this.points = new T.Points(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: {
          uTime: lighting.uTime,
          scale: { value: 800 },
        },
        vertexShader: `attribute vec3 tint;attribute vec2 halo;uniform float uTime,scale;varying vec3 c;
        float h(float x){return fract(sin(x*91.3)*4371.5);}
        void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;
          float f=halo.y<0.?1.:mix(1.,.35,step(.93,h(floor(uTime*9.)+halo.y))*step(.7,h(floor(uTime*.31)+halo.y)));
          c=tint*f*exp(-d*.012);mv.xyz+=normalize(-mv.xyz)*.35;
          gl_Position=projectionMatrix*mv;gl_PointSize=min(halo.x*1.5*scale/max(d,.5),420.);}`,
        fragmentShader: `varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
          float a=pow(1.-r,3.)*.3+smoothstep(.13,.05,r)*2.2;gl_FragColor=vec4(c*a,1.);}`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 12;
  }
  update(now: number, dt: number, camera: T.PerspectiveCamera, height: number) {
    this.points.material.uniforms.scale!.value =
      height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const budget = BUDGET[lighting.uQuality.value] ?? 4;
    if (now > this.nextPick) {
      this.nextPick = now + 200;
      const forward = camera.getWorldDirection(new T.Vector3()),
        to = new T.Vector3();
      const zone = this.level.zones.find(
        (z) =>
          z.bounds &&
          camera.position.x >= z.bounds.min.x &&
          camera.position.x <= z.bounds.max.x &&
          camera.position.z >= z.bounds.min.z &&
          camera.position.z <= z.bounds.max.z,
      )?.id;
      const scored = this.lamps.map((l) => {
        to.copy(l.position).sub(camera.position);
        const d = to.length(),
          ahead = d < l.radius || to.dot(forward) > -l.radius * 0.5 ? 1 : 0.08;
        return {
          l,
          score:
            d > 90 + l.radius
              ? 0
              : (l.importance *
                  l.radius *
                  ahead *
                  (l.zone === zone ? 1.5 : 1)) /
                (d + 8),
        };
      });
      scored.sort((a, b) => b.score - a.score);
      this.wanted = new Set(
        scored
          .slice(0, budget)
          .filter((s) => s.score > 0)
          .map((s) => s.l),
      );
    }
    const step = Math.min(1, dt * 3.5);
    const held = new Set(this.slots.map((s) => s.lamp));
    for (const s of this.slots) {
      const keep = s.lamp && this.wanted.has(s.lamp);
      s.fade = Math.max(0, Math.min(1, s.fade + (keep ? step : -step)));
      if (!keep && s.fade === 0) {
        s.lamp = [...this.wanted].find((l) => !held.has(l));
        held.add(s.lamp);
      }
    }
    // Slots past the budget are empty once faded, so the loop can stop early.
    const active = this.slots.filter((s) => s.lamp && s.fade > 0);
    lighting.uLampCount.value = active.length;
    active.forEach((s, i) => {
      const l = s.lamp!;
      lighting.uLampPos.value[i]!.set(
        l.position.x,
        l.position.y,
        l.position.z,
        1 / (l.radius * l.radius),
      );
      lighting.uLampColor.value[i]!.set(
        l.color.r,
        l.color.g,
        l.color.b,
      ).multiplyScalar(l.intensity * s.fade);
    });
  }
  get active() {
    return lighting.uLampCount.value;
  }
  dispose() {
    this.points.geometry.dispose();
    this.points.material.dispose();
    lighting.uLampCount.value = 0;
  }
}
