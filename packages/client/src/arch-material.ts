import * as T from 'three';
import type { WorldAssets } from './world-assets';
import { lighting } from './world-lighting';
import { LIGHT_BEGIN, LIGHT_MAPS, sharedUniforms } from './surface-shader';
import { drawWindows } from './arch-atlas';
import { drawDecals } from './arch-decals';
import {
  NoiseField,
  dataTexture,
  packSurface,
  surfaceMaps,
  type PackOptions,
  type SurfaceMaps,
} from './arch-surface';
import {
  FRAGMENT_PARS,
  HAZE,
  KIND,
  NORMAL,
  OCCLUDE,
  OPAQUE,
  OVERLAY,
  VERTEX_MAIN,
  VERTEX_PARS,
} from './arch-shader';
/** Texture-array slices: pictures only. `pack` tunes how each one is graded. */
const SLICES = {
  'concrete.floor': { contrast: 0.95, knee: 1.2 },
  'brick.red': { contrast: 0.85, knee: 2.6 },
  'brick.soot': { contrast: 0.5, knee: 14 },
  'concrete.clean': { contrast: 1.15, knee: 0.6 },
  'concrete.stained': { contrast: 0.8, knee: 1.4 },
  'metal.corrugated': { contrast: 0.9, knee: 0.8 },
  'metal.painted': { contrast: 0.42, knee: 2.4 },
  'metal.plates': { contrast: 0.9, knee: 1 },
  'metal.rusted': { contrast: 0.7, knee: 2 },
  'rock.rubble': { contrast: 1.05, knee: 1 },
  'wood.planks': { contrast: 1, knee: 1 },
  setts: { contrast: 1, knee: 0.8 },
  'window.tall': { contrast: 1, knee: 0 },
  'window.wide': { contrast: 1, knee: 0 },
} as const satisfies Record<string, Pick<PackOptions, 'contrast' | 'knee'>>;
type Slice = keyof typeof SLICES;
const SLICE_KEYS = Object.keys(SLICES) as Slice[];
/** One paintable surface. Several slots may share a slice, so districts get
 * their own ground and roofs their own courses without more texture memory. */
interface Slot {
  key: string;
  slice: Slice;
  /** Metres one picture spans. */
  tile: number;
  rough: number;
  kind?: keyof typeof KIND;
  metal?: number;
  /** Damp, streaks and salt on walls; amount of standing water on ground. */
  porous?: number;
  /** What shows where the surface has failed, and over what share of it. */
  under?: [Slice, number];
  /** Pour lift, sheet, plate, slab or slate size in metres. */
  unit?: [number, number];
  /** Joint strength on walls; how worn the working lanes are on ground. */
  joint?: number;
  /** Brightness spread between units on walls; oiliness on ground. */
  spread?: number;
}
/** The first keys are the material keys of FINISHES and ZONE_MATERIALS. */
export const SLOTS: readonly Slot[] = [
  {
    key: 'asphalt.wet',
    slice: 'concrete.floor',
    kind: 'asphalt',
    tile: 2.2,
    rough: 0.72,
    porous: 0.52,
    under: ['setts', 0.2],
    unit: [9, 7],
    joint: 1,
    spread: 0.4,
  },
  {
    key: 'brick.red',
    slice: 'brick.red',
    // Both bricks show 16 courses per tile, so that coursing runs across piers.
    tile: 1.7,
    rough: 0.95,
    porous: 1,
    unit: [9, 4],
    spread: 0.14,
  },
  {
    key: 'brick.soot',
    slice: 'brick.soot',
    tile: 1.7,
    rough: 0.95,
    porous: 1,
    unit: [7.8, 5.2],
    spread: 0.16,
  },
  {
    key: 'concrete.clean',
    slice: 'concrete.clean',
    tile: 2.5,
    rough: 0.92,
    porous: 0.8,
    under: ['rock.rubble', 0.05],
    unit: [3.75, 2.5],
    joint: 0.35,
    spread: 0.2,
  },
  {
    key: 'concrete.floor',
    slice: 'concrete.floor',
    tile: 2.5,
    rough: 0.88,
    porous: 0.9,
    under: ['rock.rubble', 0.07],
    unit: [5, 2.5],
    joint: 0.45,
    spread: 0.26,
  },
  {
    key: 'concrete.stained',
    slice: 'concrete.stained',
    tile: 2.5,
    rough: 0.95,
    porous: 1,
    under: ['rock.rubble', 0.09],
    unit: [3.75, 1.25],
    joint: 0.5,
    spread: 0.24,
  },
  {
    key: 'metal.corrugated',
    slice: 'metal.corrugated',
    tile: 2,
    rough: 0.72,
    metal: 0.3,
    unit: [1, 3],
    joint: 0.55,
    spread: 0.34,
  },
  {
    key: 'metal.dark',
    slice: 'concrete.floor',
    tile: 1.7,
    rough: 0.7,
    metal: 0.3,
    unit: [40, 40],
    spread: 0.1,
  },
  {
    key: 'metal.painted',
    slice: 'metal.painted',
    tile: 2,
    rough: 0.74,
    metal: 0.2,
    unit: [3, 2],
    joint: 0.4,
    spread: 0.16,
  },
  {
    key: 'metal.plates',
    slice: 'metal.plates',
    tile: 2,
    rough: 0.7,
    metal: 0.32,
    unit: [2, 2],
    joint: 0.2,
    spread: 0.22,
  },
  {
    key: 'metal.rusted',
    slice: 'metal.rusted',
    tile: 2,
    rough: 0.9,
    metal: 0.14,
    unit: [2, 3],
    joint: 0.4,
    spread: 0.24,
  },
  {
    key: 'rock.rubble',
    slice: 'rock.rubble',
    tile: 3,
    rough: 0.95,
    porous: 0.6,
    unit: [40, 40],
  },
  {
    key: 'wood.planks',
    slice: 'wood.planks',
    tile: 1.6,
    rough: 0.9,
    porous: 0.5,
    unit: [3.2, 0.2],
    joint: 0.35,
    spread: 0.3,
  },
  {
    key: 'plain',
    slice: 'concrete.floor',
    tile: 1.5,
    rough: 0.9,
    metal: 0.05,
    unit: [40, 40],
  },
  {
    key: 'window.tall',
    slice: 'window.tall',
    kind: 'window',
    tile: 1,
    rough: 0.4,
  },
  {
    key: 'window.wide',
    slice: 'window.wide',
    kind: 'window',
    tile: 1,
    rough: 0.4,
  },
  // Finish refinements, chosen in arch-layer.ts.
  {
    key: 'roof.slates',
    slice: 'concrete.floor',
    kind: 'slates',
    tile: 1.6,
    rough: 0.62,
    porous: 0.35,
    unit: [0.36, 0.26],
    joint: 0.62,
    spread: 0.5,
  },
  {
    key: 'wall.render',
    slice: 'concrete.clean',
    tile: 2.5,
    rough: 0.94,
    porous: 1,
    under: ['brick.red', 0.16],
    unit: [40, 40],
  },
  {
    key: 'stone.trim',
    slice: 'concrete.floor',
    tile: 2,
    rough: 0.92,
    porous: 0.7,
    unit: [1.2, 40],
    joint: 0.45,
    spread: 0.16,
  },
  // Ground, one mix per district.
  {
    key: 'ground.setts',
    slice: 'setts',
    kind: 'setts',
    tile: 2.1,
    rough: 0.7,
    porous: 0.48,
    under: ['concrete.floor', 0.24],
    unit: [11, 8],
    joint: 0.8,
    spread: 0.2,
  },
  {
    key: 'ground.cinder',
    slice: 'rock.rubble',
    kind: 'asphalt',
    tile: 2.6,
    rough: 0.9,
    porous: 0.46,
    under: ['setts', 0.12],
    unit: [40, 40],
    joint: 0.9,
    spread: 0.7,
  },
  {
    key: 'ground.wetslab',
    slice: 'concrete.floor',
    kind: 'slabs',
    tile: 2.5,
    rough: 0.7,
    porous: 0.66,
    unit: [6, 4.5],
    joint: 0.7,
    spread: 0.1,
  },
  {
    key: 'ground.ash',
    slice: 'rock.rubble',
    kind: 'ash',
    tile: 3,
    rough: 0.96,
    porous: 0.38,
    unit: [40, 40],
    joint: 0.8,
    spread: 0.3,
  },
  {
    key: 'ground.oilslab',
    slice: 'concrete.floor',
    kind: 'slabs',
    tile: 2.5,
    rough: 0.66,
    porous: 0.46,
    unit: [5, 5],
    joint: 1,
    spread: 1,
  },
  {
    key: 'ground.wornslab',
    slice: 'concrete.stained',
    kind: 'slabs',
    tile: 3.4,
    rough: 0.8,
    porous: 0.46,
    unit: [7.5, 5],
    joint: 0.9,
    spread: 0.6,
  },
  {
    key: 'water',
    slice: 'concrete.floor',
    kind: 'water',
    tile: 3,
    rough: 0.1,
    porous: 1,
    unit: [40, 40],
  },
];
if (SLOTS.length > 32) throw new Error('Paint slots are packed into 5 bits');
const INDEX = new Map(SLOTS.map((l, i) => [l.key, i]));
export const layerIndex = (key: string) =>
  INDEX.get(key) ?? INDEX.get('plain')!;
/** Share of a range at which its fade begins. */
export const FADE_START = 0.85;
const FADE_BANDS = ['middle', 'near', 'full', 'reduced', 'large'] as const;
/** Architecture tiers 1 and 2, full and reduced props, and large reduced ones. */
export type FadeBand = (typeof FADE_BANDS)[number];
export class ArchMaterial {
  opaque: T.MeshStandardMaterial;
  /** The same surface for cells inside a fade band: see FADE in arch-shader.ts. */
  faded: Record<FadeBand, T.MeshStandardMaterial>;
  decal: T.MeshStandardMaterial;
  text: T.MeshStandardMaterial;
  array: T.DataArrayTexture;
  readonly field: NoiseField;
  /** Slices served by real CC0 maps (the rest are procedural). */
  imported: string[] = [];
  private data: Uint8Array<ArrayBuffer>;
  private uniforms: Record<string, T.IUniform>;
  private owned: T.Texture[] = [];
  private bands = Object.fromEntries(
    FADE_BANDS.map((band) => [band, { value: new T.Vector4() }]),
  ) as Record<FadeBand, { value: T.Vector4 }>;
  constructor(
    readonly size: number,
    readonly seed: number,
  ) {
    this.field = new NoiseField(seed);
    // Neutral mid grey, flat relief, until load() fills the slices.
    this.data = new Uint8Array(size * size * 4 * SLICE_KEYS.length).fill(128);
    this.array = new T.DataArrayTexture(
      this.data,
      size,
      size,
      SLICE_KEYS.length,
    );
    this.array.format = T.RGBAFormat;
    this.array.wrapS = this.array.wrapT = T.RepeatWrapping;
    this.array.magFilter = T.LinearFilter;
    this.array.minFilter = T.LinearMipmapLinearFilter;
    this.array.generateMipmaps = true;
    this.array.anisotropy = size > 512 ? 8 : 2;
    const decals = drawDecals(size > 512 ? 1024 : 512, seed, this.field);
    decals.anisotropy = size > 512 ? 4 : 1;
    const noise = this.field.texture(),
      // Open ground far from everything, until setSite() has a level.
      open = dataTexture(
        new Uint8Array([0, 0, 255, 0]),
        1,
        1,
        T.RGBAFormat,
        false,
        false,
      );
    this.owned.push(noise, decals, open);
    const slice = (key: Slice) => SLICE_KEYS.indexOf(key),
      slots = (f: (s: Slot) => [number, number, number, number]) => ({
        value: SLOTS.map((s) => new T.Vector4(...f(s))),
      });
    this.uniforms = {
      archMap: { value: this.array },
      archNoise: { value: noise },
      archSite: { value: open },
      siteRect: { value: new T.Vector4(0, 0, 1, 1) },
      archA: slots((s) => [
        slice(s.slice),
        slice(s.under?.[0] ?? s.slice),
        1 / s.tile,
        s.rough,
      ]),
      archB: slots((s) => [
        s.metal ?? 0,
        s.porous ?? 0,
        ...(s.unit ?? ([1, 1] as const)),
      ]),
      archC: slots((s) => [
        s.under?.[1] ?? 0,
        s.joint ?? 0,
        s.spread ?? 0,
        KIND[s.kind ?? 'wall'],
      ]),
      archDetail: { value: 1 },
      archWet: { value: 1 },
      // Finishes were authored against a brighter light than the shared sky.
      archGain: { value: 1.35 },
      archKeep: { value: 0.85 },
    };
    this.opaque = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
    this.patch(this.opaque, OPAQUE);
    this.faded = Object.fromEntries(
      FADE_BANDS.map((band) => {
        const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
        this.patch(m, OPAQUE, 0, this.bands[band]);
        return [band, m];
      }),
    ) as Record<FadeBand, T.MeshStandardMaterial>;
    const overlay = {
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    };
    this.decal = new T.MeshStandardMaterial({ ...overlay, map: decals });
    this.patch(this.decal, OVERLAY);
    this.text = new T.MeshStandardMaterial(overlay);
    this.patch(this.text, OVERLAY, 1);
  }
  setText(t: T.Texture) {
    t.anisotropy = 4;
    this.owned.push(t);
    this.text.map = t;
    this.text.needsUpdate = true;
  }
  /** Baked surroundings of the level (arch-site.ts). */
  setSite(texture: T.Texture, rect: T.Vector4) {
    this.owned.push(texture);
    this.uniforms.archSite!.value = texture;
    this.uniforms.siteRect!.value = rect;
  }
  /** Extra noise reads are skipped on LOW; no recompile when presets change. */
  setDetail(on: boolean) {
    this.uniforms.archDetail!.value = on ? 1 : 0;
  }
  /** Drawn from `from` (0: always) up to `to` metres away. */
  setBand(band: FadeBand, from: number, to: number) {
    this.bands[band].value.set(
      from ? from * FADE_START : -2,
      from || -1,
      to * FADE_START,
      to,
    );
  }
  setWet(on: boolean) {
    this.uniforms.archWet!.value = on ? 1 : 0;
  }
  get textures(): T.Texture[] {
    return [this.array, ...this.owned];
  }
  /** Everything this material samples, mipmaps included. */
  get textureMiB() {
    return this.textures.reduce((sum, t) => {
      const {
        width,
        height,
        depth = 1,
      } = t.image as {
        width: number;
        height: number;
        depth?: number;
      };
      return (
        sum +
        (width *
          height *
          depth *
          (t.format === T.RedFormat ? 1 : 4) *
          (t.generateMipmaps ? 4 / 3 : 1)) /
          1048576
      );
    }, 0);
  }
  /** Fill every slice: CC0 maps named in the asset manifest, else drawn ones. */
  async load(assets: WorldAssets, low: boolean) {
    const sets = assets.manifest.materials ?? {},
      images = async (maps?: {
        albedo?: string;
        normal?: string;
        ao?: string;
      }) => {
        const [albedo, normal, ao] = await Promise.all([
          assets.image(maps?.albedo),
          assets.image(maps?.normal),
          assets.image(maps?.ao),
        ]);
        return albedo && { albedo, normal, ao };
      };
    await Promise.all(
      SLICE_KEYS.map(async (key, i) => {
        const set = sets[key],
          maps =
            (await images(low ? (set?.low ?? set?.maps) : set?.maps)) ??
            // The player's own set for the whole surface class (ASSETS.md).
            (await images(assets.manifest.textures[key.split('.')[0]!]));
        if (maps) {
          this.write(i, maps);
          this.imported.push(key);
        } else this.write(i, this.draw(key));
      }),
    );
    this.array.needsUpdate = true;
  }
  private draw(key: Slice): SurfaceMaps {
    if (key === 'window.tall' || key === 'window.wide')
      return drawWindows(
        key === 'window.tall' ? 'tall' : 'wide',
        this.size,
        this.seed,
        this.field,
      );
    // Noise-based stand-ins are soft anyway: 512 px is enough for all but setts.
    return surfaceMaps(key, key === 'setts' ? this.size : 512, this.field);
  }
  private write(slice: number, maps: SurfaceMaps) {
    const key = SLICE_KEYS[slice]!,
      absolute = key.startsWith('window');
    packSurface(this.data, slice * this.size ** 2 * 4, this.size, maps, {
      ...SLICES[key],
      saturation: absolute ? 1.5 : key === 'metal.painted' ? 0.5 : 0.85,
      relief: absolute ? 1.6 : 2.2,
      absolute,
    });
  }
  private patch(
    material: T.MeshStandardMaterial,
    surface: string,
    text = 0,
    fade?: T.IUniform,
  ) {
    const own: Record<string, T.IUniform> = {
      archText: { value: text },
      ...(fade && { archFade: fade }),
    };
    material.onBeforeCompile = (s) => {
      for (const k of sharedUniforms) s.uniforms[k] = lighting[k];
      Object.assign(s.uniforms, this.uniforms, own);
      s.vertexShader =
        VERTEX_PARS +
        s.vertexShader.replace('#include <project_vertex>', VERTEX_MAIN);
      s.fragmentShader = (
        (fade ? '#define ARCH_FADE\n' : '') + s.fragmentShader
      )
        .replace(
          '#include <envmap_physical_pars_fragment>',
          `#include <envmap_physical_pars_fragment>\n${FRAGMENT_PARS(SLOTS.length)}`,
        )
        .replace('#include <map_fragment>', surface)
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=archRoughness;',
        )
        .replace(
          '#include <metalnessmap_fragment>',
          'float metalnessFactor=archMetalness;',
        )
        .replace('#include <normal_fragment_maps>', NORMAL)
        .replace('#include <lights_fragment_begin>', LIGHT_BEGIN)
        .replace('#include <lights_fragment_maps>', LIGHT_MAPS)
        .replace('#include <aomap_fragment>', OCCLUDE)
        .replace('#include <fog_fragment>', HAZE);
    };
    material.customProgramCacheKey = () =>
      `arch-${surface === OPAQUE ? 'opaque' : 'overlay'}${fade ? '-fade' : ''}`;
  }
  dispose() {
    for (const t of this.textures) t.dispose();
    for (const m of [
      this.opaque,
      ...Object.values(this.faded),
      this.decal,
      this.text,
    ])
      m.dispose();
  }
}
