import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { getLevel, inside, type Level, type Vec3 } from '@leviathan/shared';
import { PRESETS, graphics, type Preset } from './graphics';
import {
  WorldMaterials,
  averageAlbedo,
  packMaps,
  type SurfaceMaps,
} from './world-materials';
import { surface } from './surface-shader';
import {
  applyWeather,
  lighting,
  noiseTexture,
  SUN_DIRECTION,
} from './world-lighting';
import { WorldSky } from './world-sky';
import { WorldBake } from './world-bake';
import { WorldWindows, type WindowMode } from './world-windows';
import { WorldLamps } from './world-lamps';
import { groundDecals } from './world-decals';
import { WorldWeather } from './world-weather';
import { WorldPost } from './world-post';
import { WorldAssets, gradeOvercast } from './world-assets';
import { GpuTimer } from './gpu-timer';
import { worldPalette } from './theme';
import { forgeAsset, type Primitive } from '../../shared/src/forge-data';
import { primitive, partMatrix, RECIPES } from './forge';
import { facadeDetails } from './building-visuals';
import { streetDetails } from './street-details';
import type { InputReader } from './input';
import { AutoQuality } from './auto-quality';
import { PropLayer } from './prop-layer';
import { ArchLayer, TIER_RANGE } from './arch-layer';
import { ArchMaterial } from './arch-material';
import { landmarkView } from '../../shared/src/arch/landmark-view';
const QUALITY = { LOW: 0, MEDIUM: 1, HIGH: 2 } as const;
/** Metres each architecture tier reaches in the puddle mirror. */
const MIRROR_RANGE = [170, 45, 0] as const;
/** Small dressing: drawn by the player's camera, skipped by the mirror. */
const DETAIL_LAYER = 1;
/** Haze radiance from an authored district tint: its hue, a daylight level. */
/** Makes everything outside `except` drawable, with at least one instance or
 * point each; returns what puts it back. */
function showHidden(scene: T.Scene, except: T.Object3D) {
  const undo: (() => void)[] = [];
  for (const top of scene.children)
    if (top !== except)
      top.traverse((o) => {
        const { visible, frustumCulled } = o;
        undo.push(() => Object.assign(o, { visible, frustumCulled }));
        o.visible = true;
        o.frustumCulled = false;
        if (o instanceof T.InstancedMesh && !o.count) {
          o.count = 1;
          undo.push(() => (o.count = 0));
        }
        const g = (o as T.Mesh).geometry as T.BufferGeometry | undefined;
        if (g && !g.drawRange.count) {
          g.setDrawRange(g.drawRange.start, 1);
          undo.push(() => g.setDrawRange(g.drawRange.start, 0));
        }
      });
  return () => undo.forEach((f) => f());
}
function hazeColor(hex: string) {
  const c = new T.Color(hex),
    l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return c
    .multiplyScalar(1 / l)
    .lerp(new T.Color(1, 1, 1), 0.45)
    .multiplyScalar(0.86);
}
export class WorldView {
  gpu: GpuTimer;
  root = new T.Group();
  level: Level;
  materials: WorldMaterials;
  weather: WorldWeather;
  post = new WorldPost();
  assets: WorldAssets;
  geometries: T.BufferGeometry[] = [];
  extraMaterials: T.Material[] = [];
  reflection: Reflector;
  sky = new WorldSky();
  bake: WorldBake;
  windows = new WorldWindows();
  lamps: WorldLamps;
  private override?: T.Texture;
  private noise: T.DataTexture;
  private relitRain: number;
  private fogTarget = new T.Color();
  private zoneTier?: 'low' | 'full';
  private zoneTextures: T.Texture[] = [];
  private zoneLoad: Promise<void> = Promise.resolve();
  mode = 'player';
  speed = 12;
  rain: number;
  fog: number;
  smoke = true;
  puddles = true;
  spawns = false;
  spawnGroup = new T.Group();
  preset: Preset;
  ready = false;
  disposed = false;
  started = performance.now();
  frames: number[] = [];
  calls: number[] = [];
  triangles = 0;
  drawCalls = 0;
  gpuMs: number | null = null;
  perfFrames: { ms: number; calls: number; triangles: number }[] = [];
  perfStarted = 0;
  perfReport: unknown;
  benchmark: number[] = [];
  slowSince = 0;
  autoChanges = 0;
  private autoQuality = new AutoQuality();
  /** Dev-only reflection strength; PUDDLE REFLECTION off overrides it. */
  reflectionScale = 1;
  private relitAt = 0;
  private last = performance.now();
  private lastStat = 0;
  private meshes: T.Object3D[] = [];
  private details: T.InstancedMesh[] = [];
  props: PropLayer;
  /** Merged architecture of the shared layout levels. */
  arch?: ArchLayer;
  private warmed = false;
  /** Renders the puddles' mirror image. */
  private mirror: (camera: T.PerspectiveCamera) => void;
  private propInstances = new Map<
    string,
    { mesh: T.InstancedMesh; index: number }[]
  >();
  private propWheels = new Map<string, T.Object3D[]>();
  constructor(
    public renderer: T.WebGLRenderer,
    public scene: T.Scene,
    id: string,
    seed?: number,
  ) {
    this.gpu = new GpuTimer(renderer.getContext() as WebGL2RenderingContext);
    this.level = { ...getLevel(id), seed: seed ?? getLevel(id).seed };
    this.preset = graphics.quality === 'AUTO' ? 'MEDIUM' : graphics.quality;
    this.rain = this.level.weather.rain;
    this.fog = this.level.atmosphere.fog;
    const a = this.level.atmosphere,
      p = PRESETS[this.preset];
    // Exposure, tone mapping and sRGB encoding happen once, in WorldPost.
    renderer.toneMapping = T.NoToneMapping;
    renderer.info.autoReset = false;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * p.scale);
    this.noise = noiseTexture(this.level.seed);
    lighting.uNoise.value = this.noise;
    lighting.uQuality.value = QUALITY[this.preset];
    applyWeather(this.level, this.rain, this.fog);
    this.relitRain = this.rain;
    lighting.uFogColor.value.copy(hazeColor(a.horizon));
    this.fogTarget.copy(lighting.uFogColor.value);
    // Combat effects and avatars use the stock fog, matched to the same haze.
    scene.fog = new T.FogExp2(0, this.fog);
    scene.background = null;
    this.materials = new WorldMaterials(this.level.seed);
    this.assets = new WorldAssets(renderer);
    if (this.level.layoutVersion)
      this.arch = new ArchLayer(
        this.root,
        new ArchMaterial(this.preset === 'LOW' ? 512 : 1024, this.level.seed),
        this.level,
      );
    this.props = new PropLayer(this.root, this.arch?.material, this.level.seed);
    // One veiled sun; the filtered sky supplies all diffuse and bounce light.
    const light = new T.DirectionalLight('#ffffff', 1);
    light.color = lighting.uSunColor.value;
    light.position.copy(SUN_DIRECTION).multiplyScalar(100);
    this.root.add(light, this.sky.mesh);
    this.bake = new WorldBake(this.level);
    scene.environment = this.sky.relight(renderer, p.environment);
    const tint = new T.Color(a.tint),
      peak = Math.max(tint.r, tint.g, tint.b);
    this.post.tint.setRGB(1, 1, 1).lerp(tint.multiplyScalar(1 / peak), 0.16);
    this.post.look.exposure = a.exposure * 1.05;
    this.lamps = new WorldLamps(this.level);
    this.root.add(this.lamps.points);
    this.weather = this.createWeather();
    this.root.add(this.weather.group);
    // HIGH only: one half-resolution mirror for standing water at street level.
    const waterGeo = new T.PlaneGeometry(150, 150);
    this.geometries.push(waterGeo);
    this.reflection = new Reflector(waterGeo, {
      textureWidth: 128,
      textureHeight: 128,
      clipBias: 0.003,
      multisample: 0,
    });
    // Packed like the main image; the mirror never needs alpha.
    Object.assign(this.reflection.getRenderTarget().texture, {
      format: T.RGBFormat,
      type: T.UnsignedInt101111Type,
    });
    const reflective = this.reflection.material as T.ShaderMaterial;
    reflective.transparent = true;
    reflective.depthWrite = false;
    for (const k of [
      'uNoise',
      'uVis',
      'uVisMin',
      'uVisInv',
      'uWet',
      'uReflect',
    ] as const)
      reflective.uniforms[k] = lighting[k];
    // Lowered yards are holes in the street, not water at street level.
    const pits = (this.level.solids ?? [])
      .filter((s) => /^sunken-/.test(s.id))
      .map(
        ({ position: q, size: d }) =>
          new T.Vector4(
            q.x - d.x / 2,
            q.z - d.z / 2,
            q.x + d.x / 2,
            q.z + d.z / 2,
          ),
      );
    reflective.uniforms.pits = {
      value: [0, 1, 2].map((i) => pits[i] ?? new T.Vector4()),
    };
    reflective.vertexShader =
      'varying vec3 vP;\n' +
      reflective.vertexShader.replace(
        'void main() {',
        'void main() { vP=(modelMatrix*vec4(position,1.)).xyz;',
      );
    // The same puddle field as the ground layers in surface-shader.ts.
    reflective.fragmentShader = `uniform sampler2D tDiffuse,uNoise;uniform highp sampler3D uVis;uniform vec3 uVisMin,uVisInv;uniform float uWet,uReflect;uniform vec4 pits[3];varying vec4 vUv;varying vec3 vP;
      void main(){vec2 w=vP.xz;vec4 nA=texture2D(uNoise,w*.041+.13),nB=texture2D(uNoise,w*.29+nA.rg*.06);
        float open=clamp(texture(uVis,((vP+vec3(0.,1.25,0.)-uVisMin)*uVisInv).xzy).z*1.15,0.,1.);
        for(int i=0;i<3;i++)if(vP.x>pits[i].x&&vP.x<pits[i].z&&vP.z>pits[i].y&&vP.z<pits[i].w)discard;
        float low=nA.r*.62+nB.r*.24+.07;float water=smoothstep(.43,.375,low)*open*smoothstep(.25,.6,uWet);
        if(water<.02)discard;
        vec3 v=normalize(cameraPosition-vP);float f=.03+.97*pow(1.-max(v.y,0.),5.);
        vec2 o=(texture2D(uNoise,w*.35).rg-.5)*.035;
        vec3 c=texture2D(tDiffuse,vUv.xy/vUv.w+o).rgb;
        float d=length(cameraPosition-vP);
        gl_FragColor=vec4(c*uReflect,water*clamp(f*1.5+.06,0.,.92)*(1.-smoothstep(40.,72.,d)));}`;
    this.reflection.rotation.x = -Math.PI / 2;
    this.reflection.position.y = 0.012;
    this.reflection.renderOrder = 1;
    // The mirror image is blurred by ripples: shade it with the LOW branches.
    const draw = this.reflection.onBeforeRender,
      below = new T.Vector3();
    // Drawn ahead of the main image: nested inside it, three.js gives the mirror
    // its own light state and rebuilds every material's program key twice a frame.
    this.mirror = (camera) => {
      const quality = lighting.uQuality.value;
      lighting.uQuality.value = 0;
      camera.updateMatrixWorld();
      this.reflection.updateMatrixWorld();
      if (this.arch && this.warmed) {
        // What the mirror sees from below the street, without the small parts
        // its ripples hide.
        below.copy(camera.position).setY(-camera.position.y);
        this.arch.cull(below, MIRROR_RANGE, 0);
        this.props.cull(below, 'LOW', this.arch.occluders);
      }
      draw.call(
        this.reflection,
        renderer,
        scene,
        camera,
        waterGeo,
        reflective,
        this.root,
      );
      lighting.uQuality.value = quality;
    };
    this.reflection.onBeforeRender = () => {};
    this.root.add(this.reflection);
    this.reflection.visible = false;
    this.root.add(this.spawnGroup);
    scene.add(this.root);
    this.resize();
  }
  private createWeather() {
    const p = PRESETS[this.preset];
    const weather = new WorldWeather(this.level, p.rain, p.smoke, {
      texture: this.bake.cover.depthTexture,
      matrix: this.bake.coverMatrix,
    });
    this.root.add(weather.group);
    return weather;
  }
  /** Street dressing and standing water belong to the street levels only. */
  get hasStreet() {
    return this.level.buildings.length > 0;
  }
  /** Shared layout levels: merged architecture plus dressing props. */
  private async buildLayout() {
    const pause = async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      return this.disposed;
    };
    for (const [list, solid] of [
      [this.level.solids ?? [], true],
      [this.level.decor, false],
    ] as const)
      for (const s of list) {
        if (!s.prop) continue;
        const { position: p, size } = s;
        this.props.add({
          id: s.id,
          key: s.prop,
          fallback: s.fallback,
          min: v3(p.x - size.x / 2, p.y - size.y / 2, p.z - size.z / 2),
          max: v3(p.x + size.x / 2, p.y + size.y / 2, p.z + size.z / 2),
          yaw: ('yaw' in s && s.yaw) || ('rotation' in s && s.rotation?.y) || 0,
          zone: s.zone ?? 'boundary',
          solid,
          tint: s.tint ?? 0.5,
        });
      }
    await this.arch!.build(pause, await this.landmarkOverrides());
    if (!this.disposed) this.buildMarkers();
  }
  /** Landmarks drawn from a manifest GLB instead of architecture pieces. */
  private async landmarkOverrides() {
    const replaced = await Promise.all(
      (this.level.landmarks ?? []).map(
        async ({ id, position, height, model }) => {
          if (!model) return;
          const { prop, x, w, d } = model,
            object = await this.assets.model(prop, {
              min: v3(x - w / 2, 0, position.z - d / 2),
              max: v3(x + w / 2, height, position.z + d / 2),
            });
          if (!object || this.disposed) return;
          this.root.add(object);
          return id;
        },
      ),
    );
    return new Set(replaced.filter((id) => id !== undefined));
  }
  async build() {
    if (this.level.layoutVersion) return this.buildLayout();
    if (this.hasStreet) {
      const street = streetDetails(this.level);
      this.root.add(...street.objects);
      this.geometries.push(...street.geometries);
      this.extraMaterials.push(...street.materials);
      this.materials.textures.push(street.texture);
    }
    const buckets = new Map<
      string,
      {
        kind: string;
        detail: boolean;
        material: T.Material;
        items: {
          position: Vec3;
          size: Vec3;
          source: string;
          rotation?: T.Quaternion;
        }[];
      }
    >();
    let source = '';
    let detail = false;
    const add = (
      kind: string,
      material: T.Material,
      position: Vec3,
      size: Vec3,
      rotation?: T.Quaternion,
    ) => {
      const key = `${kind}-${detail}-${material.uuid}-${Math.floor(position.x / 80)}-${Math.floor(position.z / 80)}`;
      let b = buckets.get(key);
      if (!b) {
        b = { kind, detail, material, items: [] };
        buckets.set(key, b);
      }
      b.items.push({ position, size, source, rotation });
    };
    const forge = (
      key: string,
      position: Vec3,
      size: Vec3,
      id: string,
      rotation?: Vec3,
    ) => {
      const variant = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 3;
      const asset = forgeAsset(key, variant, this.level.seed, 0);
      const bounds = new T.Box3();
      for (const part of asset.parts)
        bounds.union(
          new T.Box3(
            new T.Vector3(-0.5, -0.5, -0.5),
            new T.Vector3(0.5, 0.5, 0.5),
          ).applyMatrix4(partMatrix(part)),
        );
      const extent = bounds.getSize(new T.Vector3()),
        center = bounds.getCenter(new T.Vector3());
      const scale = new T.Vector3(
        size.x / extent.x,
        size.y / extent.y,
        size.z / extent.z,
      );
      const fit = new T.Matrix4()
        .makeTranslation(position.x, position.y, position.z)
        .multiply(
          new T.Matrix4().makeRotationFromEuler(
            new T.Euler(rotation?.x ?? 0, rotation?.y ?? 0, rotation?.z ?? 0),
          ),
        )
        .multiply(new T.Matrix4().makeScale(scale.x, scale.y, scale.z))
        .multiply(
          new T.Matrix4().makeTranslation(-center.x, -center.y, -center.z),
        );
      for (const part of asset.parts) {
        const matrix = fit.clone().multiply(partMatrix(part));
        const p = new T.Vector3(),
          q = new T.Quaternion(),
          s = new T.Vector3();
        matrix.decompose(p, q, s);
        const recipe = RECIPES[part.recipe];
        detail = !!part.detail;
        add(
          part.shape,
          this.materials.get(recipe.surface, recipe.color),
          p,
          s,
          q,
        );
      }
      detail = false;
    };
    const shadow = new T.MeshBasicMaterial({
      color: '#151c20',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    this.extraMaterials.push(shadow);
    for (const b of this.level.colliders) {
      if (b.clip || b.visualId) continue;
      source = b.prop ? b.id : '';
      const size = {
          x: b.max.x - b.min.x,
          y: b.max.y - b.min.y,
          z: b.max.z - b.min.z,
        },
        position = {
          x: (b.max.x + b.min.x) / 2,
          y: (b.max.y + b.min.y) / 2,
          z: (b.max.z + b.min.z) / 2,
        };
      const building = this.level.buildings.find((a) => a.id === b.id);
      const material = this.materials.get(
        building
          ? building.archetype % 5 === 2
            ? 'concrete'
            : building.archetype % 5 === 4
              ? 'metal'
              : 'brick'
          : b.surface,
        building
          ? building.side < 0
            ? ['#68635b', '#7b7b73', '#626b6e'][building.archetype % 3]
            : ['#41494a', '#555955', '#3d494e'][building.archetype % 3]
          : b.prop === 'prop.van'
            ? worldPalette.van
            : b.prop === 'prop.car'
              ? '#303b42'
              : b.id.startsWith('row-1')
                ? '#303a40'
                : b.id === 'pit-bottom'
                  ? '#293236'
                  : undefined,
      );
      if (b.prop) forge(b.prop, position, size, b.id);
      else add('box', material, position, size);
      if (b.min.y === 0 && b.max.y > 2)
        add(
          'box',
          shadow,
          { ...position, y: 0.025 },
          { ...size, x: size.x + 0.3, y: 0.01, z: size.z + 0.3 },
        );
    }
    const oil = new T.MeshStandardMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      water = new T.MeshStandardMaterial();
    surface(oil, { kind: 'oil' });
    surface(water, { kind: 'water' });
    const tube = new T.MeshBasicMaterial({
        color: new T.Color(2.1, 2.4, 2.2),
        fog: false,
      }),
      sodium = new T.MeshBasicMaterial({
        color: new T.Color(3.2, 1.9, 0.8),
        fog: false,
      });
    this.extraMaterials.push(oil, water, tube, sodium);
    /** Interior mapping only where the wall hides nothing a player can enter. */
    const windowMode = (d: Level['decor'][number]): WindowMode => {
      if (d.id.endsWith('/glass')) return 'plain';
      const near = (margin: number) =>
        this.level.interiors.some(
          (b) =>
            d.position.x > b.min.x - margin &&
            d.position.x < b.max.x + margin &&
            d.position.z > b.min.z - margin &&
            d.position.z < b.max.z + margin &&
            d.position.y < b.max.y + margin,
        );
      if (near(-0.1)) return 'daylit';
      if (near(1.6)) return 'frosted';
      return d.surface === 'metal' || d.zone === 'hall' ? 'sash' : 'room';
    };
    source = '';
    for (const s of this.level.solids ?? []) {
      source = s.id;
      detail = false;
      add(s.shape, this.materials.get(s.surface, s.color), s.position, s.size);
    }
    // Whole bands of cladding become factory glazing, chosen per wall and row.
    const glazed = (d: Level['decor'][number]) => {
      const m = /^(.*)\/skin-(-?\d+)-.*-([\d.]+)$/.exec(d.id);
      if (!m || d.surface !== 'metal') return false;
      let h = 7;
      for (const c of `${m[1]}${m[2]}${m[3]}`)
        h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
      return h % 100 < 46;
    };
    let decorationsBuilt = 0;
    for (const d of [...this.level.decor, ...facadeDetails(this.level)]) {
      if (++decorationsBuilt % 256 === 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        if (this.disposed) return;
      }
      source = d.prop ? d.id : '';
      if (d.text) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 128;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#28353b';
        ctx.fillRect(0, 0, 512, 128);
        ctx.fillStyle = '#a9b3ad';
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.text, 256, 70, 490);
        const texture = new T.CanvasTexture(canvas);
        this.materials.textures.push(texture);
        texture.colorSpace = T.SRGBColorSpace;
        const mat = new T.MeshStandardMaterial({
          map: texture,
          roughness: 0.7,
          side: T.DoubleSide,
        });
        surface(mat, { kind: 'prop', projected: false });
        this.extraMaterials.push(mat);
        const geo = new T.PlaneGeometry(d.size.x, d.size.y);
        this.geometries.push(geo);
        const sign = new T.Mesh(geo, mat);
        sign.position.set(d.position.x, d.position.y, d.position.z);
        this.root.add(sign);
        continue;
      }
      if (d.prop) {
        forge(d.prop, d.position, d.size, d.id, d.rotation);
        continue;
      }
      detail =
        d.kind !== 'window' &&
        d.kind !== 'lamp' &&
        Math.max(d.size.x, d.size.y, d.size.z) < 4;
      const pane = d.kind === 'window' || glazed(d);
      if (pane) {
        detail = false;
        const mode = windowMode(d);
        add('box', this.windows.get(mode), d.position, d.size);
        if (mode === 'frosted' && d.kind === 'window') {
          // The same pane seen from inside the enterable building.
          const axis = d.size.x < d.size.z ? 'x' : 'z',
            room = this.level.interiors.find(
              (b) =>
                d.position.x > b.min.x - 1.6 &&
                d.position.x < b.max.x + 1.6 &&
                d.position.z > b.min.z - 1.6 &&
                d.position.z < b.max.z + 1.6,
            )!,
            mid = (room.min[axis] + room.max[axis]) / 2,
            position = { ...d.position };
          position[axis] -= Math.sign(position[axis] - mid) * 0.63;
          if (/window-/.test(d.id))
            add('box', this.windows.get('daylit'), position, d.size);
        }
        continue;
      }
      if (d.kind === 'haze') {
        const mat = new T.MeshBasicMaterial({
          color: this.level.atmosphere.horizon,
          transparent: true,
          opacity: 0.045,
          depthWrite: false,
          side: T.DoubleSide,
        });
        this.extraMaterials.push(mat);
        add('box', mat, d.position, d.size);
      } else
        add(
          d.kind === 'cylinder' ? 'cylinder' : 'box',
          d.kind === 'lamp'
            ? /ceiling/.test(d.id)
              ? tube
              : sodium
            : d.id.endsWith('/oil')
              ? oil
              : d.id.startsWith('flood-')
                ? water
                : /\/skin-/.test(d.id)
                  ? this.materials.getZoned(d.surface, d.zone, d.color)
                  : this.materials.get(d.surface, d.color),
          d.position,
          d.size,
          d.rotation
            ? new T.Quaternion().setFromEuler(
                new T.Euler(d.rotation.x, d.rotation.y, d.rotation.z),
              )
            : undefined,
        );
    }
    let built = 0;
    const solidIds = new Set((this.level.solids ?? []).map((s) => s.id));
    for (const b of buckets.values()) {
      const geo = primitive(b.kind as Primitive);
      this.geometries.push(geo);
      const mesh = new T.InstancedMesh(geo, b.material, b.items.length),
        m = new T.Matrix4(),
        q = new T.Quaternion();
      for (const [i, item] of b.items.entries()) {
        m.compose(
          new T.Vector3(item.position.x, item.position.y, item.position.z),
          item.rotation ?? q,
          new T.Vector3(item.size.x, item.size.y, item.size.z),
        );
        mesh.setMatrixAt(i, m);
        if (item.source)
          this.propInstances.set(item.source, [
            ...(this.propInstances.get(item.source) ?? []),
            { mesh, index: i },
          ]);
      }
      mesh.computeBoundingSphere();
      mesh.userData.solidIds = b.items.map((item) =>
        solidIds.has(item.source) ? item.source : null,
      );
      mesh.userData.sources = b.items.map((item) => item.source);
      this.root.add(mesh);
      if (b.detail) {
        this.details.push(mesh);
        mesh.layers.set(DETAIL_LAYER);
      }
      this.meshes.push(mesh);
      if (++built % 32 === 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        if (this.disposed) return;
      }
    }
    this.buildMarkers();
  }
  /** The developer spawn/route/encounter overlay. */
  private buildMarkers() {
    const markerColors: Record<string, string> = {
      player: '#a5d4aa',
      enemySpawn: '#db947b',
      cover: '#79c9c7',
      ammo: '#a7afff',
      salvage: '#c9b793',
      oil: '#a396c8',
      burn: '#e2a86e',
      exit: '#a4d681',
      checkpoint: '#d5ce88',
      path: '#d9d386',
    };
    const markerMaterials = new Map(
      Object.entries(markerColors).map(([kind, color]) => {
        const mat = new T.MeshBasicMaterial({
          color,
          wireframe: true,
          depthTest: false,
        });
        this.extraMaterials.push(mat);
        return [kind, mat];
      }),
    );
    const markers = [
      ...this.level.spawns
        .filter((s) => s.type === 'player')
        .map((s, i) => ({ ...s, kind: 'player', id: `player-${i}` })),
      ...(this.level.markers ?? []),
      ...(this.level.coverPoints ?? []).map((m) => ({ ...m, kind: 'cover' })),
      ...(this.level.criticalPath ?? []).map((position, i) => ({
        position,
        kind: 'path',
        id: `waypoint-${i}`,
      })),
    ];
    for (const spawn of markers) {
      const geo = new T.ConeGeometry(0.3, 1, 4);
      this.geometries.push(geo);
      const mesh = new T.Mesh(geo, markerMaterials.get(spawn.kind));
      mesh.name = spawn.id;
      mesh.position.set(
        spawn.position.x,
        spawn.position.y + 1,
        spawn.position.z,
      );
      mesh.rotation.x = Math.PI / 2;
      this.spawnGroup.add(mesh);
    }
    if (this.level.criticalPath) {
      const geo = new T.BufferGeometry().setFromPoints(
        this.level.criticalPath.map((p) => new T.Vector3(p.x, p.y + 0.1, p.z)),
      );
      const mat = new T.LineBasicMaterial({
        color: markerColors.path,
        depthTest: false,
      });
      this.geometries.push(geo);
      this.extraMaterials.push(mat);
      this.spawnGroup.add(new T.Line(geo, mat));
    }
    for (const encounter of this.level.encounters ?? []) {
      const b = encounter.bounds,
        helper = new T.Box3Helper(
          new T.Box3(
            new T.Vector3(b.min.x, 0, b.min.z),
            new T.Vector3(b.max.x, 4, b.max.z),
          ),
          0xadc6d1,
        );
      helper.name = encounter.id;
      this.geometries.push(helper.geometry);
      this.extraMaterials.push(
        ...(Array.isArray(helper.material)
          ? helper.material
          : [helper.material]),
      );
      this.spawnGroup.add(helper);
    }
  }
  async prepare(progress: (value: number) => void) {
    await this.assets.init();
    if (this.disposed) return;
    await this.build();
    if (this.disposed) return;
    progress(0.2);
    // Real surface maps go into the shared array before the first frame.
    await this.arch?.material.load(this.assets, this.preset === 'LOW');
    if (this.disposed) return;
    progress(0.35);
    const sky = await this.assets.sky();
    if (sky && !this.disposed) {
      // A supplied HDR replaces the visible sky and its lighting together.
      gradeOvercast(sky);
      this.override = sky;
      this.scene.environment = this.sky.relight(
        this.renderer,
        PRESETS[this.preset].environment,
        sky,
      );
      this.scene.background = sky;
      this.sky.mesh.visible = false;
    }
    const entries = Object.entries(this.assets.manifest.textures);
    let count = 0;
    for (const [key, set] of entries) {
      // Hand-supplied base sets for surfaces without a district material.
      const maps = await this.loadMaps(set, 2);
      if (this.disposed) return;
      if (maps)
        for (const m of this.materials.materials.values())
          if (m.userData.worldSurface === key && !m.userData.materialKey)
            this.materials.assign(m, maps);
      progress(0.35 + (0.2 * ++count) / Math.max(1, entries.length));
    }
    progress(0.6);
    let yielded = 0;
    this.props.textureCap = this.preset === 'LOW' ? 512 : 0;
    this.props.normals = this.preset !== 'LOW';
    await this.props.build(this.assets, async () => {
      if (++yielded % 64 === 0)
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      return this.disposed;
    });
    if (this.disposed) return;
    await this.applyZoneMaterials();
    if (this.disposed) return;
    progress(0.75);
    const decals = groundDecals(this.props.placements.filter((p) => p.solid));
    this.geometries.push(decals.geometry);
    this.extraMaterials.push(decals.material as T.Material);
    this.root.add(decals);
    for (const mesh of this.props.meshes)
      if (!mesh.userData.large) mesh.layers.set(DETAIL_LAYER);
    if (!(await this.bakeOcclusion())) return;
    // Upload CC0 prop and zone maps now: distance-culled props would otherwise
    // upload theirs mid-run, the first time they come into range.
    for (const t of [
      ...this.props.uploads,
      ...(this.level.layoutVersion ? [] : this.assets.textures),
      ...(this.arch?.material.textures ?? []),
    ])
      this.renderer.initTexture(t);
    progress(0.9);
    // Replacement meshes have the exact authored collider footprint. Hide their
    // procedural instance only after a replacement has successfully loaded.
    for (const key of this.level.layoutVersion
      ? []
      : Object.keys(this.assets.manifest.models)) {
      const path = this.assets.manifest.models[key];
      if (!path) continue;
      const placements = [
        ...this.level.colliders.filter((b) => b.prop === key),
        ...this.level.decor
          .filter((d) => d.prop === key)
          .map((d) => ({
            id: d.id,
            surface: d.surface,
            wallRunnable: false,
            mantleable: false,
            climbable: false,
            platform: false,
            min: {
              x: d.position.x - d.size.x / 2,
              y: d.position.y - d.size.y / 2,
              z: d.position.z - d.size.z / 2,
            },
            max: {
              x: d.position.x + d.size.x / 2,
              y: d.position.y + d.size.y / 2,
              z: d.position.z + d.size.z / 2,
            },
          })),
      ];
      for (const box of placements) {
        const object = await this.assets.model(key, box);
        if (object && !this.disposed) {
          this.root.add(object);
          for (const { mesh, index } of this.propInstances.get(box.id) ?? []) {
            mesh.setMatrixAt(index, new T.Matrix4().makeScale(0, 0, 0));
            mesh.instanceMatrix.needsUpdate = true;
          }
          for (const wheel of this.propWheels.get(box.id) ?? [])
            wheel.visible = false;
        }
      }
    }
    // The preset may have changed while loading; a no-op when it did not.
    await this.applyZoneMaterials();
    if (!this.disposed) {
      progress(1);
      this.ready = true;
    }
  }
  private get casters() {
    const solid = (o: T.Object3D) =>
      ![(o as T.Mesh).material].flat().some((m) => m!.transparent);
    return [
      ...this.meshes.filter(
        (m) => !this.details.includes(m as T.InstancedMesh) && solid(m),
      ),
      ...this.props.meshes.filter((m) => solid(m) && !m.userData.lod),
      ...(this.arch?.meshes ?? []).filter(
        (m) => solid(m) && m.userData.tier < 2,
      ),
    ];
  }
  /** Sun shadows and sky visibility, once, behind the loading screen. */
  private async bakeOcclusion() {
    const casters = this.casters;
    this.root.updateMatrixWorld(true);
    this.bake.sun(
      this.renderer,
      this.root,
      casters,
      PRESETS[this.preset].shadow,
    );
    return this.bake.sky(this.renderer, this.root, casters, async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      return this.disposed;
    });
  }
  private async loadMaps(
    set: Partial<Record<'albedo' | 'normal' | 'roughness' | 'ao', string>>,
    tile: number,
    track?: T.Texture[],
  ): Promise<SurfaceMaps | null> {
    const [albedo, normal, roughness, ao] = await Promise.all([
      set.albedo ? this.assets.texture(set.albedo) : null,
      this.assets.image(set.normal),
      this.assets.image(set.roughness),
      this.assets.image(set.ao),
    ]);
    if (!albedo || this.disposed) return null;
    albedo.colorSpace = T.SRGBColorSpace;
    albedo.anisotropy = 4;
    const image = albedo.image as HTMLImageElement,
      // Compressed (KTX2) albedo cannot be read back; assume a mid grey.
      readable = image instanceof HTMLImageElement,
      pack = packMaps({
        normal,
        roughness,
        ao,
        size: Math.min(1024, normal?.width ?? roughness?.width ?? 4),
      });
    for (const i of [normal, roughness, ao]) i?.close();
    this.assets.textures.push(pack);
    track?.push(albedo, pack);
    return {
      albedo,
      pack,
      average: readable ? averageAlbedo(image) : 0.2,
      tile,
    };
  }
  /** CC0 surface sets per zone (LOW loads the 512 px copies). Crossing between
   * LOW and the other presets reloads them and releases the previous tier. */
  private async applyZoneMaterials() {
    const tier = this.preset === 'LOW' ? 'low' : 'full';
    if (tier === this.zoneTier) return;
    this.zoneTier = tier;
    const sets = this.assets.manifest.materials ?? {},
      loaded = new Map<string, Promise<SurfaceMaps | null>>(),
      textures: T.Texture[] = [];
    const load = (key: string) => {
      const set = sets[key];
      if (!set) return Promise.resolve(null);
      let maps = loaded.get(key);
      if (!maps)
        loaded.set(
          key,
          (maps = this.loadMaps(
            tier === 'low' ? (set.low ?? set.maps) : set.maps,
            set.tile ?? 2,
            textures,
          )),
        );
      return maps;
    };
    for (const m of this.materials.materials.values()) {
      const key = m.userData.materialKey as string | undefined,
        kind = m.userData.worldSurface as string;
      if (!key) continue;
      const maps = await load(key);
      const under =
        kind === 'asphalt' || kind === 'concrete'
          ? await load(
              key === 'rock.rubble' || kind === 'concrete'
                ? 'concrete.stained'
                : 'rock.rubble',
            )
          : null;
      if (this.disposed) return;
      if (maps) this.materials.assign(m, maps);
      if (under) this.materials.assignUnder(m, under);
    }
    const old = this.zoneTextures;
    this.zoneTextures = textures;
    for (const t of old) t.dispose();
    this.assets.textures = this.assets.textures.filter((t) => !old.includes(t));
    for (const t of textures) this.renderer.initTexture(t);
  }
  resize() {
    const size = this.renderer.getDrawingBufferSize(new T.Vector2());
    this.post.resize(size.x, size.y);
    this.post.configure(PRESETS[this.preset]);
    this.reflection
      ?.getRenderTarget()
      .setSize(
        Math.max(128, Math.floor(size.x / 2)),
        Math.max(128, Math.floor(size.y / 2)),
      );
  }
  /** How much of each landmark this camera position can actually see. */
  landmarkVisibility(camera: T.PerspectiveCamera, id?: string) {
    return (this.level.landmarks ?? [])
      .filter((lm) => !id || lm.id === id)
      .map((lm) => landmarkView(this.level, lm.id, camera.position));
  }
  cameraView(name: string, camera: T.PerspectiveCamera) {
    this.mode = name;
    camera.fov = name === 'composition' ? 84 : 75;
    camera.updateProjectionMatrix();
    const shot = this.level.cameras[name];
    if (shot) {
      camera.position.set(shot.position.x, shot.position.y, shot.position.z);
      camera.lookAt(shot.target.x, shot.target.y, shot.target.z);
    }
    if (name === 'perf') {
      this.perfStarted = performance.now();
      this.perfFrames = [];
      this.perfReport = undefined;
    }
  }
  control(input: InputReader, camera: T.PerspectiveCamera, elapsed: number) {
    if (this.mode !== 'free' || !input.active) return;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(input.pitch, input.yaw, 0);
    const velocity = new T.Vector3(
      Number(input.keys.has('KeyD')) - Number(input.keys.has('KeyA')),
      Number(input.keys.has('Space')) - Number(input.keys.has('ControlLeft')),
      Number(input.keys.has('KeyS')) - Number(input.keys.has('KeyW')),
    );
    velocity
      .normalize()
      .multiplyScalar((this.speed * elapsed) / 1000)
      .applyEuler(camera.rotation);
    camera.position.add(velocity);
  }
  render(
    camera: T.PerspectiveCamera,
    now = performance.now(),
    moveMode = 'GROUND',
  ) {
    const ms = now - this.last;
    this.last = now;
    const time = (now - this.started) / 1000;
    if (this.mode === 'perf') {
      const path = this.level.layoutVersion
          ? ['composition', ...this.level.zones.map((z) => `${z.id}-player`)]
          : [
              'composition',
              'van',
              'containers',
              'stacks',
              'hall',
              'puddle',
              'spawn',
            ],
        t =
          // rAF timestamps can precede perfStarted on the first frame.
          Math.min(0.99999, Math.max(0, (now - this.perfStarted) / 60000)) *
          (path.length - 1),
        i = Math.floor(t),
        a = this.level.cameras[path[i]!]!,
        b = this.level.cameras[path[i + 1]!]!,
        alpha = t - i;
      camera.position.set(
        T.MathUtils.lerp(a.position.x, b.position.x, alpha),
        T.MathUtils.lerp(a.position.y, b.position.y, alpha),
        T.MathUtils.lerp(a.position.z, b.position.z, alpha),
      );
      camera.lookAt(
        T.MathUtils.lerp(a.target.x, b.target.x, alpha),
        T.MathUtils.lerp(a.target.y, b.target.y, alpha),
        T.MathUtils.lerp(a.target.z, b.target.z, alpha),
      );
    }
    const dt = Math.min(0.1, Math.max(0, ms / 1000));
    lighting.uTime.value = time;
    camera.layers.enable(DETAIL_LAYER);
    this.sky.mesh.position.copy(camera.position);
    if (this.level.layoutVersion) {
      const zone = this.level.zones.find(
        (z) =>
          z.bounds &&
          camera.position.x >= z.bounds.min.x &&
          camera.position.x <= z.bounds.max.x &&
          camera.position.z >= z.bounds.min.z &&
          camera.position.z <= z.bounds.max.z,
      );
      if (zone?.fogTint) this.fogTarget.copy(hazeColor(zone.fogTint));
      lighting.uFogColor.value.lerp(this.fogTarget, 1 - Math.exp(-dt / 0.9));
    }
    this.arch?.material.setDetail(this.preset !== 'LOW');
    this.arch?.material.setWet(this.puddles);
    for (const mesh of this.details)
      mesh.visible =
        !mesh.boundingSphere ||
        camera.position.distanceTo(mesh.boundingSphere.center) <
          (this.preset === 'LOW' ? 55 : 90) + mesh.boundingSphere.radius;
    applyWeather(this.level, this.rain, this.fog);
    if (
      Math.abs(this.rain - this.relitRain) > 0.08 &&
      now - this.relitAt > 400 &&
      !this.override
    ) {
      this.relitRain = this.rain;
      this.relitAt = now;
      this.scene.environment = this.sky.relight(
        this.renderer,
        PRESETS[this.preset].environment,
      );
    }
    const fog = this.scene.fog as T.FogExp2;
    fog.color.copy(lighting.uFogColor.value);
    fog.density = lighting.uFog.value.x * 1.25;
    this.spawnGroup.visible = this.spawns;
    this.reflection.visible =
      this.preset === 'HIGH' &&
      this.puddles &&
      this.hasStreet &&
      camera.position.y > 0.05 &&
      camera.position.y < 9;
    this.reflection.position.x = camera.position.x;
    this.reflection.position.z = camera.position.z;
    lighting.uReflect.value = this.puddles ? this.reflectionScale : 0.05;
    this.weather.update(time, camera, this.rain, this.smoke);
    this.lamps.update(now, dt, camera, this.post.target.height);
    this.renderer.info.reset();
    this.gpu.begin();
    if (this.reflection.visible) this.mirror(camera);
    // The loading warm-up frame draws every prop and hidden effect, so each
    // one's program compiles behind the loading screen, not on first sight.
    const hide = this.warmed ? undefined : showHidden(this.scene, this.root);
    if (this.level.layoutVersion && this.warmed) {
      this.arch!.cull(camera.position, TIER_RANGE[this.preset]);
      this.props.cull(camera.position, this.preset, this.arch!.occluders);
    }
    this.warmed = true;
    this.post.render(
      this.renderer,
      this.scene,
      camera,
      dt,
      this.level.interiors.some((b) => inside(camera.position, b)),
    );
    hide?.();
    this.gpu.end();
    this.gpuMs = this.gpu.ms;
    this.drawCalls = this.renderer.info.render.calls;
    this.triangles = this.renderer.info.render.triangles;
    if (this.ready) {
      this.frames.push(ms);
      if (this.frames.length > 180) this.frames.shift();
      this.calls.push(this.drawCalls);
      if (this.calls.length > 180) this.calls.shift();
      if (graphics.quality === 'AUTO' && this.mode !== 'perf') {
        const avg = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
        if (
          this.preset !== 'LOW' &&
          this.autoQuality.sample(now, avg, moveMode)
        ) {
          this.changePreset(this.preset === 'HIGH' ? 'MEDIUM' : 'LOW');
        }
      }
      if (this.mode === 'perf' && !this.perfReport) {
        this.perfFrames.push({
          ms,
          calls: this.drawCalls,
          triangles: this.triangles,
        });
        if (now - this.perfStarted >= 60000) {
          const samples = this.perfFrames;
          this.perfReport = {
            preset: this.preset,
            durationMs: now - this.perfStarted,
            frames: samples.length,
            averageMs: samples.reduce((s, f) => s + f.ms, 0) / samples.length,
            worstMs: Math.max(...samples.map((f) => f.ms)),
            drawCalls: Math.max(...samples.map((f) => f.calls)),
            triangles: Math.max(...samples.map((f) => f.triangles)),
            gpuMs: this.gpuMs,
          };
          console.log('LEVIATHAN_PERF', JSON.stringify(this.perfReport));
          void fetch('/__world-perf', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(this.perfReport),
          }).catch(() => {});
        }
      }
    }
    if (now - this.lastStat > 500) {
      this.lastStat = now;
      const readout = document.querySelector<HTMLElement>('#world-stats');
      // Gathering these takes several milliseconds: only for an open panel.
      if (readout?.offsetParent)
        readout.textContent = JSON.stringify(this.stats(), null, 2);
    }
  }
  changePreset(preset: Preset) {
    if (this.preset === preset) return;
    this.preset = preset;
    this.autoChanges++;
    const p = PRESETS[preset];
    // Materials branch on this uniform; only HIGH's larger environment has
    // programs of its own.
    lighting.uQuality.value = QUALITY[preset];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * p.scale);
    this.renderer.setSize(innerWidth, innerHeight);
    this.resize();
    this.scene.environment = this.sky.relight(
      this.renderer,
      p.environment,
      this.override,
    );
    this.bake.sun(this.renderer, this.root, this.casters, p.shadow);
    this.root.remove(this.weather.group);
    this.weather.dispose();
    this.weather = this.createWeather();
    if (this.ready)
      this.zoneLoad = this.zoneLoad.then(() =>
        this.disposed ? undefined : this.applyZoneMaterials(),
      );
  }
  /** Decoded texture memory per zone: the shared architecture array plus that
   * zone's imported props. A texture shared by two zones counts in both. */
  private zoneTextureMiB() {
    const zones = new Map<string, Set<T.Texture>>();
    for (const mesh of this.props.meshes) {
      const zone = mesh.userData.zone as string,
        set = zones.get(zone) ?? zones.set(zone, new Set()).get(zone)!;
      for (const material of [mesh.material].flat())
        for (const value of Object.values(material))
          if (value instanceof T.Texture) set.add(value);
    }
    const shared = this.arch?.material.textureMiB ?? 0;
    return Object.fromEntries(
      [...zones].map(([zone, set]) => [
        zone,
        Math.round(
          (shared +
            [...set].reduce((sum, t) => {
              const img = t.image as { width?: number; height?: number } | null;
              return sum + (img?.width ?? 0) * (img?.height ?? 0) * 4 * 1.33;
            }, 0) /
              1048576) *
            10,
        ) / 10,
      ]),
    );
  }
  stats() {
    return {
      props: this.props.stats(),
      architecture: this.arch?.stats(),
      zoneTextureMiB: this.zoneTextureMiB(),
      preset: this.preset,
      internalResolution: this.post.resolution,
      programs: this.renderer.info.programs?.length ?? 0,
      activeLamps: this.lamps.active,
      bakeMs: this.bake.bakeMs,
      drawCalls: this.drawCalls,
      triangles: this.triangles,
      textureMiB:
        Math.round(
          (this.materials.textures.reduce(
            (sum, t) =>
              sum + (t.image?.width ?? 0) * (t.image?.height ?? 0) * 4 * 1.33,
            0,
          ) /
            1048576) *
            10,
        ) / 10,
      gpuMs: this.gpuMs,
      frameMs: this.frames.length
        ? this.frames.reduce((a, b) => a + b) / this.frames.length
        : 0,
      particles: PRESETS[this.preset].rain + PRESETS[this.preset].smoke + 78,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      mode: this.mode,
      ready: this.ready,
      loadedAt: this.started,
      level: this.level.id,
      assets: this.assets.status,
    };
  }
  dispose() {
    this.disposed = true;
    this.gpu.dispose();
    this.scene.remove(this.root);
    this.scene.environment = null;
    this.scene.background = null;
    this.scene.fog = null;
    this.assets.dispose();
    this.weather.dispose();
    this.post.dispose();
    this.reflection.dispose();
    this.sky.dispose();
    this.bake.dispose();
    this.windows.dispose();
    this.lamps.dispose();
    this.noise.dispose();
    lighting.uNoise.value = null;
    this.props.dispose();
    this.arch?.dispose();
    this.materials.dispose();
    // Geometry disposal does not free per-instance matrices.
    this.root.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
    });
    this.geometries.forEach((g) => g.dispose());
    this.extraMaterials.forEach((m) => m.dispose());
    this.root.clear();
    this.renderer.renderLists.dispose();
  }
}
const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
