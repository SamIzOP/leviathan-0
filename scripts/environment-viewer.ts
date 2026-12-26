/** Browser half of scripts/arch-shot.ts: the real world renderer without the
 * game server, menus or player, plus a forge line-up mode. */
import * as T from 'three';
import { WorldView } from '../packages/client/src/world';
import { graphics, type Preset } from '../packages/client/src/graphics';
import { ArchMaterial } from '../packages/client/src/arch-material';
import { PropLayer } from '../packages/client/src/prop-layer';
import {
  WorldAssets,
  emptyManifest,
} from '../packages/client/src/world-assets';
import { getLevel } from '../packages/shared/src/level';
import { FORGE_CATALOG } from '../packages/shared/src/forge-data';
import { forgeFootprint } from '../packages/shared/src/forge-sizes';
const query = new URLSearchParams(location.search),
  preset = (query.get('preset') ?? 'MEDIUM') as Preset,
  canvas = document.querySelector('canvas')!,
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  }),
  camera = new T.PerspectiveCamera(
    Number(query.get('fov') ?? 75),
    innerWidth / innerHeight,
    0.1,
    400,
  ),
  scene = new T.Scene();
renderer.setSize(innerWidth, innerHeight);
graphics.quality = preset;
const api = {
  ready: false,
  error: '',
  /** Render one camera; returns the frame's cost. */
  shot: (_p: number[]) =>
    ({ drawCalls: 0, triangles: 0 }) as Record<string, number>,
  stats: () => ({}) as unknown,
  /** Median milliseconds to submit and finish one frame of this camera. */
  time: (_p: number[], _frames: number) => 0,
  /** Brightness (0-255) of the frame in blocks of BLOCK x BLOCK pixels, top row
   * first, base64. No rain, smoke or grain, so two frames can be compared. */
  blocks: (_p: number[]) => '',
};
const BLOCK = 4;
Reflect.set(window, 'viewer', api);
async function world() {
  // `omit` leaves one landmark out, to measure what it adds to a view.
  const omit = query.get('omit');
  if (omit) {
    const level = getLevel('foundry-row'),
      keep = (s: { id?: string; owner?: string }) =>
        s.owner !== omit && !s.id?.startsWith(omit + '/');
    level.solids = level.solids!.filter(keep);
    level.skins = level.skins!.filter(keep);
  }
  const view = new WorldView(renderer, scene, 'foundry-row');
  await view.prepare(() => {});
  view.smoke = query.get('smoke') !== '0';
  view.mode = 'review';
  api.stats = () => view.stats();
  const gl = renderer.getContext(),
    pixel = new Uint8Array(4);
  api.time = (p, frames) => {
    api.shot(p);
    const samples: number[] = [];
    for (let i = 0; i < frames; i++) {
      const start = performance.now();
      view.render(camera);
      // Reading a pixel back waits until the GPU has drawn the frame.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      samples.push(performance.now() - start);
    }
    return samples.sort((a, b) => a - b)[Math.floor(frames / 2)]!;
  };
  api.blocks = (p) => {
    graphics.grain = 0;
    view.weather.group.visible = false;
    api.shot(p);
    const { drawingBufferWidth: w, drawingBufferHeight: h } = gl,
      data = new Uint8Array(w * h * 4),
      across = Math.floor(w / BLOCK),
      down = Math.floor(h / BLOCK);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
    let out = '';
    for (let by = 0; by < down; by++)
      for (let bx = 0; bx < across; bx++) {
        let sum = 0;
        for (let y = 0; y < BLOCK; y++)
          for (let x = 0; x < BLOCK; x++) {
            const row = h - 1 - (by * BLOCK + y),
              i = (row * w + bx * BLOCK + x) * 4;
            sum += data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11;
          }
        out += String.fromCharCode(Math.round(sum / BLOCK ** 2));
      }
    return btoa(out);
  };
  api.shot = (p) => {
    camera.position.set(p[0]!, p[1]!, p[2]!);
    camera.lookAt(p[3]!, p[4]!, p[5]!);
    camera.updateMatrixWorld();
    const tint = view.level.zones.find(
      (z) =>
        z.bounds &&
        p[0]! >= z.bounds.min.x &&
        p[0]! <= z.bounds.max.x &&
        p[2]! >= z.bounds.min.z &&
        p[2]! <= z.bounds.max.z,
    )?.fogTint;
    if (tint) (scene.fog as T.FogExp2).color.set(tint);
    view.render(camera);
    view.render(camera);
    return { drawCalls: view.drawCalls, triangles: view.triangles };
  };
}
/** Every requested family in a row, all three variants deep, on a grey floor. */
async function forge(keys: string[]) {
  scene.background = new T.Color('#8d9aa1');
  scene.add(new T.HemisphereLight('#b8c4cb', '#3a4043', 2.6));
  const sun = new T.DirectionalLight('#d7dfe3', 1.5);
  sun.position.set(-20, 40, 30);
  scene.add(sun);
  const root = new T.Group(),
    haze = { heightFog: 0, horizon: '#8b989e' },
    material = new ArchMaterial(1024, 71017, haze),
    assets = new WorldAssets(renderer);
  await assets.init();
  await material.load(assets, false);
  assets.manifest = { ...emptyManifest };
  const layer = new PropLayer(root, material, 71017, haze),
    lod = Number(query.get('lod') ?? 0);
  let x = 0,
    depth = 0,
    height = 0;
  for (const name of keys) {
    const key = name.replace('prop.', '');
    if (!(FORGE_CATALOG as readonly string[]).includes(key))
      throw new Error('Unknown family ' + key);
    let z = 0,
      width = 0;
    for (const variant of [0, 1, 2]) {
      // The box the level fits this family into, so models show at true scale.
      const s = forgeFootprint(key);
      // The id's character sum picks the variant inside PropLayer.
      let id = `${key}-${variant}`;
      while ([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 3 !== variant)
        id += '%'; // code 37: each one moves the sum on by 1 (mod 3)
      layer.add({
        id,
        key: `prop.${key}`,
        min: { x, y: 0, z: -z - s.z },
        max: { x: x + s.x, y: s.y, z: -z },
        yaw: 0,
        zone: 'gallery',
        solid: true,
        tint: 0.6,
      });
      z += s.z + Math.max(0.6, s.z * 0.3);
      width = Math.max(width, s.x);
      height = Math.max(height, s.y);
    }
    depth = Math.max(depth, z);
    x += width + Math.max(0.5, width * 0.18);
  }
  await layer.build(assets, async () => false);
  for (const m of layer.meshes) m.visible = m.userData.lod === lod;
  const floor = new T.Mesh(
    new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#5b6265', roughness: 0.95 }),
  );
  scene.add(root, floor);
  api.shot = () => {
    const span = Math.max(x, height * 1.7, depth);
    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.position.set(
      x * 0.5 + span * 0.32,
      height * 0.75 + span * 0.38,
      span * 1.12,
    );
    camera.lookAt(x * 0.5, height * 0.38, -depth * 0.35);
    renderer.info.reset();
    renderer.render(scene, camera);
    return {
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    };
  };
}
const keys = query.get('forge');
(keys ? forge(keys.split(',')) : world())
  .then(() => (api.ready = true))
  .catch((e: Error) => (api.error = e.stack ?? String(e)));
