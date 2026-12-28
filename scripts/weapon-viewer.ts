/** Browser half of scripts/weapon-sheet.ts: deterministic weapon poses tiled into
 * one canvas, lit by the game's own sky environment. */
import * as T from 'three';
import { WorldSky } from '../packages/client/src/world-sky';
import { lighting, noiseTexture } from '../packages/client/src/world-lighting';
import {
  buildWeapon,
  countTriangles,
  remoteWeaponGeometry,
} from '../packages/client/src/combat/weapon-models';
import { Arm } from '../packages/client/src/combat/arms';
import {
  solveGrip,
  type HandPose,
} from '../packages/client/src/combat/hand-pose';
import { Viewmodel } from '../packages/client/src/combat/viewmodel';
import {
  ScenarioRun,
  TICK,
} from '../packages/client/src/combat/weapon-scenarios';
import { WEAPONS, type Entity } from '@leviathan/shared';
import { RemoteWeapons } from '../packages/client/src/combat/remote-weapons';
import { weaponMaterial } from '../packages/client/src/combat/weapon-material';
export interface OrbitTile {
  kind: 'orbit';
  weapon: string;
  yaw: number;
  pitch: number;
  distance: number;
  target?: [number, number, number];
  low?: boolean;
  /** Close both hands on their resting grips, or on the named one (left). */
  hands?: 'support' | 'load' | 'rack';
}
/** First-person frames of one scripted run, one tile per time. */
export interface StripTile {
  kind: 'strip';
  weapon: string;
  scenario: string;
  times: number[];
  /** Fixed camera instead of the player's eye (hands seen from the side). */
  side?: boolean;
}
/** A remote player's capsule, posed as the renderer poses it. */
export interface AvatarTile {
  kind: 'avatar';
  slot: number;
  action?: number;
  yaw?: number;
  pitch?: number;
  height?: number;
  lean?: number;
  side?: number;
  /** Seconds to run; a shot is fired this long before the end. */
  time?: number;
  shot?: number;
}
export type Tile = OrbitTile | StripTile | AvatarTile;
const canvas = document.querySelector('canvas')!,
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
renderer.setPixelRatio(1);
lighting.uNoise.value = noiseTexture(71017);
lighting.uSunColor.value.setRGB(1, 0.965, 0.9).multiplyScalar(1.5);
const environment = new WorldSky().relight(renderer, 128);
const scene = new T.Scene();
scene.environment = environment;
scene.background = new T.Color('#8b959a');
scene.add(new T.HemisphereLight('#aab6bc', '#22282b', 0.6));
const key = new T.DirectionalLight('#e4ebee', 1.4);
key.position.set(-0.6, 1, 0.7);
scene.add(key);
const camera = new T.PerspectiveCamera(30, 1, 0.01, 20);
const arms = [new Arm(1), new Arm(-1)] as const;
for (const a of arms) scene.add(a.mesh);
function orbit(t: OrbitTile) {
  const model = t.low ? undefined : buildWeapon(t.weapon),
    object = model
      ? model.root
      : new T.Mesh(remoteWeaponGeometry(t.weapon), weaponMaterial());
  scene.add(object);
  for (const a of arms) a.mesh.visible = !!t.hands;
  if (t.hands && model) {
    const { spec } = model,
      on =
        t.hands === 'support'
          ? spec.supportOn
          : t.hands === 'load'
            ? model.parts.magazine
              ? 'magazine'
              : 'shell'
            : spec.rackOn!,
      place = (arm: Arm, pose: HandPose, node: T.Object3D) => {
        node.updateWorldMatrix(true, false);
        pose.position.applyMatrix4(node.matrixWorld);
        pose.quaternion.premultiply(
          node.getWorldQuaternion(new T.Quaternion()),
        );
        arm.pose(pose, new T.Vector3(arm.side > 0 ? 0.08 : -0.32, -0.2, 0.42));
      };
    place(arms[0], solveGrip(spec.right, 1), model.root);
    place(arms[1], solveGrip(spec[t.hands]!, -1), model.parts[on]!);
  }
  const at = new T.Vector3(...(t.target ?? [0, 0, -0.08]));
  camera.position
    .setFromSphericalCoords(t.distance, Math.PI / 2 - t.pitch, t.yaw)
    .add(at);
  camera.lookAt(at);
  renderer.render(scene, camera);
  scene.remove(object);
  return countTriangles(object);
}
function avatar(t: AvatarTile) {
  const remote = new RemoteWeapons(),
    group = new T.Group(),
    body = new T.Mesh(
      new T.CapsuleGeometry(0.35, 1.1, 4, 8),
      new T.MeshStandardMaterial({ color: '#a1b4be' }),
    ),
    height = t.height ?? 1,
    entity = {
      id: 'a',
      slot: t.slot,
      action: t.action ?? 0,
      yaw: t.yaw ?? 0,
      pitch: t.pitch ?? 0,
    } as Entity,
    time = t.time ?? 1;
  body.scale.set(1, height, 1);
  body.position.y = 0.9 * height;
  body.rotation.set(t.lean ?? 0, entity.yaw, t.side ?? 0, 'YXZ');
  group.add(body);
  scene.add(group);
  for (const a of arms) a.mesh.visible = false;
  for (let at = 0; at < time; at += 1 / 60) {
    remote.update(entity, group, 1 / 60);
    if (t.shot !== undefined && Math.abs(at - (time - t.shot)) < 0.008)
      remote.fire('a');
  }
  camera.position.set(-2.6, 1.7, -3);
  camera.lookAt(0, 0.95, -0.2);
  renderer.render(scene, camera);
  scene.remove(group);
  const triangles = countTriangles(group);
  remote.dispose();
  return triangles;
}
const vm = new Viewmodel();
vm.scene.environment = environment;
const cross = new T.Mesh(
  new T.RingGeometry(0.004, 0.0065, 16),
  new T.MeshBasicMaterial({
    color: '#ffffff',
    depthTest: false,
    transparent: true,
  }),
);
cross.renderOrder = 99;
const backdrop = new T.Scene(),
  hud = new T.Scene(),
  flat = new T.PerspectiveCamera(60, 1, 0.01, 10);
hud.add(cross);
cross.position.z = -1;
const outside = new T.PerspectiveCamera(40, 1, 0.01, 10);
outside.position.set(-0.75, 0.1, -0.35);
outside.lookAt(0.02, -0.12, -0.36);
/** Simulate once and draw every requested time into its own tile. */
function strip(t: StripTile, view: (i: number) => void, aspect: number) {
  const slot = WEAPONS.findIndex((w) => w.id === t.weapon),
    run = new ScenarioRun(slot, t.scenario),
    out: number[] = [];
  vm.reset();
  vm.rig.aspect = aspect;
  let next = 0;
  while (next < t.times.length) {
    const step = run.step(),
      now = run.tick * TICK * 1000;
    for (const shot of step.shots) vm.fire(shot.weapon, run.ads, shot.seq, now);
    for (const cue of step.cues) vm.cue(cue, now);
    vm.update({
      dt: TICK,
      now,
      local: run.entity,
      rules: run.rules,
      ads: run.aim(TICK),
      look: run.look,
      dead: false,
    });
    if (run.time < t.times[next]! - 1e-6) continue;
    view(next++);
    renderer.autoClear = true;
    flat.aspect = outside.aspect = aspect;
    flat.updateProjectionMatrix();
    outside.updateProjectionMatrix();
    renderer.render(backdrop, flat);
    renderer.autoClear = false;
    renderer.clearDepth();
    vm.camera.aspect = aspect;
    vm.camera.updateProjectionMatrix();
    renderer.render(vm.scene, t.side ? outside : vm.camera);
    if (!t.side) renderer.render(hud, flat);
    renderer.autoClear = true;
    out.push(vm.triangles());
  }
  return out;
}
const api = {
  ready: true,
  async backdrop(url: string) {
    const texture = await new T.TextureLoader().loadAsync(url);
    texture.colorSpace = T.SRGBColorSpace;
    backdrop.background = texture;
  },
  sheet(tiles: Tile[], columns: number, w: number, h: number) {
    const total = tiles.reduce(
        (n, t) => n + (t.kind === 'strip' ? t.times.length : 1),
        0,
      ),
      rows = Math.ceil(total / columns);
    renderer.setSize(w * columns, h * rows);
    renderer.setScissorTest(true);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    let at = 0;
    const view = (i: number) => {
      const x = (i % columns) * w,
        y = (rows - 1 - Math.floor(i / columns)) * h;
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
    };
    return tiles.map((t) => {
      if (t.kind === 'orbit') {
        view(at++);
        return orbit(t);
      }
      if (t.kind === 'avatar') {
        view(at++);
        return avatar(t);
      }
      const from = at;
      at += t.times.length;
      return strip(t, (i) => view(from + i), w / h)[0];
    });
  },
};
Reflect.set(window, 'viewer', api);
