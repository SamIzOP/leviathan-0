import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '@leviathan/shared';
import { forgeAsset, type Recipe } from '../../shared/src/forge-data';
import { primitive, partMatrix, RECIPES } from './forge';
import { surface } from './surface-shader';
import {
  MergeBuffer,
  fromGeometry,
  template,
  type Template,
} from './arch-geometry';
import { farthest, freeze } from './arch-layer';
import { FADE_START, layerIndex, type ArchMaterial } from './arch-material';
import type { WorldAssets } from './world-assets';
import type { Occluders } from './world-occlusion';
/** One dressing prop: the shared level fixes its footprint; the client picks the look. */
export interface PropPlacement {
  id: string;
  key: string;
  fallback?: string;
  min: Vec3;
  max: Vec3;
  yaw: number;
  zone: string;
  solid: boolean;
  tint: number;
}
interface Prototype {
  /** Imported model, instanced. */
  parts: { geometry: T.BufferGeometry; material: T.Material }[];
  /** Procedural model, merged into the shared architecture material. */
  forge?: ForgePiece[][];
  bounds: T.Box3;
  source: string;
}
interface ForgePiece {
  shape: Template;
  matrix: T.Matrix4;
  size: [number, number, number];
  rgb: [number, number, number];
  layer: number;
}
/** Architecture texture layers for procedural prop recipes. */
const RECIPE_LAYERS: Record<Recipe, string> = {
  steel: 'metal.painted',
  rust: 'metal.rusted',
  galvanized: 'metal.plates',
  iron: 'metal.dark',
  pale: 'metal.painted',
  concrete: 'concrete.stained',
  brick: 'brick.red',
  wood: 'wood.planks',
  rubber: 'plain',
  glass: 'plain',
  tarp: 'plain',
};
interface Bucket {
  key: string;
  zone: string;
  items: PropPlacement[];
}
const CELL = 48;
/** Distance culling per preset; big silhouettes (tanks, containers) stay longer. */
const RANGE = { LOW: 85, MEDIUM: 130, HIGH: 170 } as const;
const LARGE = 1.8;
/** Procedural props cross over to their reduced model (no detail parts, six-sided
 * round stock) around this distance. */
const LOD_RANGE = { LOW: 50, MEDIUM: 70, HIGH: 90 } as const;
const triangles = (g: T.BufferGeometry) =>
  (g.index ? g.index.count : g.attributes.position!.count) / 3;
const count = (m: T.Mesh) => (m instanceof T.InstancedMesh ? m.count : 1);
/** Dressing props: each prototype loads once (imported GLB, else the procedural
 * forge family). Imported models are instanced per 48 m cell; procedural props
 * share the architecture material, so a cell is one draw call however many
 * families it mixes, at two levels of detail. Frustum and distance
 * culling work per cell. Yaw, fitted scale and grey tint vary repeats. Collision
 * stays the shared solid's nominal primitive. */
export class PropLayer {
  placements: PropPlacement[] = [];
  meshes: T.Mesh[] = [];
  status: Record<string, string> = {};
  /** Imported texture tier, set before build: LOW caps maps at 512 px (256 px
   * below 1 m) and drops normal maps (props are small at 720p in fog); 0 keeps
   * the shipped maps. */
  textureCap = 0;
  normals = true;
  private prototypes = new Map<string, Prototype>();
  private geometries: T.BufferGeometry[] = [];
  private ownedMaterials: T.Material[] = [];
  private textures = new Set<T.Texture>();
  /** Models that did not load: their other placements go straight to the forge. */
  private failed = new Set<string>();
  constructor(
    private root: T.Group,
    private shared: ArchMaterial | undefined,
    private seed: number,
  ) {}
  add(p: PropPlacement) {
    this.placements.push(p);
  }
  private async assetPrototype(assets: WorldAssets, key: string) {
    const path = assets.manifest.models[key];
    if (!path || !(await assets.exists(path))) return null;
    try {
      const gltf = await assets.loader.loadAsync(path);
      gltf.scene.updateMatrixWorld(true);
      const size = new T.Box3()
        .setFromObject(gltf.scene)
        .getSize(new T.Vector3())
        .length();
      const byMaterial = new Map<T.Material, T.BufferGeometry[]>();
      gltf.scene.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const g = (o.geometry as T.BufferGeometry).clone();
        g.applyMatrix4(o.matrixWorld);
        const material = Array.isArray(o.material)
          ? o.material[0]!
          : o.material;
        byMaterial.set(material, [...(byMaterial.get(material) ?? []), g]);
      });
      const parts: Prototype['parts'] = [];
      for (const [material, list] of byMaterial) {
        const merged =
          list.length > 1
            ? (mergeGeometries(list, false) ?? list[0]!)
            : list[0]!;
        list.forEach((g) => g !== merged && g.dispose());
        if (material instanceof T.MeshStandardMaterial) {
          this.tier(material, size);
          // Blended double-sided glass/wire would draw in two passes whose
          // programs the loading warm-up never compiles (a mid-run hitch).
          if (material.transparent && material.side === T.DoubleSide)
            material.forceSinglePass = true;
          surface(material, {
            kind: 'prop',
            projected: false,
            desaturate: 0.68,
          });
          for (const value of Object.values(material))
            if (value instanceof T.Texture) this.textures.add(value);
        }
        this.ownedMaterials.push(material);
        parts.push({ geometry: merged, material });
      }
      return this.finish(parts, path);
    } catch {
      this.status[key] = 'procedural (load failed)';
      return null;
    }
  }
  /** Imported prop textures, uploaded during loading rather than on first sight. */
  get uploads() {
    return [...this.textures];
  }
  private shrunk = new Map<T.Texture, T.Texture>();
  private tier(material: T.MeshStandardMaterial, size: number) {
    if (!this.normals && material.normalMap) {
      material.normalMap.dispose();
      material.normalMap = null;
    }
    if (!this.textureCap) return;
    // Sub-metre props never cover more than ~100 px at 720p: half the cap.
    const cap = size < 1 ? this.textureCap / 2 : this.textureCap;
    for (const slot of [
      'map',
      'normalMap',
      'roughnessMap',
      'metalnessMap',
      'aoMap',
      'emissiveMap',
      'alphaMap',
    ] as const) {
      const t = material[slot],
        img = t?.image as ImageBitmap | HTMLImageElement | undefined;
      if (!t || !img || Math.max(img.width, img.height) <= cap) continue;
      let small = this.shrunk.get(t);
      if (!small) {
        const k = cap / Math.max(img.width, img.height),
          canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas
          .getContext('2d')!
          .drawImage(img, 0, 0, canvas.width, canvas.height);
        small = new T.CanvasTexture(canvas);
        small.colorSpace = t.colorSpace;
        small.flipY = t.flipY;
        small.wrapS = t.wrapS;
        small.wrapT = t.wrapT;
        small.channel = t.channel;
        this.shrunk.set(t, small);
        t.dispose();
      }
      material[slot] = small;
    }
    material.needsUpdate = true;
  }
  private shapes = new Map<string, Template>();
  /** Both detail levels of a procedural model, as merge-ready pieces. */
  private forgePrototype(key: string, variant: number): Prototype {
    const bounds = new T.Box3(),
      forge = [0, 1].map((lod) =>
        forgeAsset(key, variant, this.seed, lod).parts.map(
          (part): ForgePiece => {
            const id = `${part.shape}/${lod}`;
            let shape = this.shapes.get(id);
            if (!shape)
              this.shapes.set(
                id,
                (shape =
                  part.shape === 'box'
                    ? template('box')
                    : fromGeometry(primitive(part.shape, lod))),
              );
            const { color } = RECIPES[part.recipe],
              c = new T.Color(color).convertLinearToSRGB();
            const matrix = partMatrix(part);
            if (!lod) {
              const p = new T.Vector3();
              for (let i = 0; i < shape.position.length; i += 3)
                bounds.expandByPoint(
                  p.fromArray(shape.position, i).applyMatrix4(matrix),
                );
            }
            return {
              shape,
              matrix,
              size: [part.size.x, part.size.y, part.size.z],
              rgb: [c.r, c.g, c.b],
              layer: layerIndex(RECIPE_LAYERS[part.recipe]),
            };
          },
        ),
      );
    return { parts: [], forge, bounds, source: 'procedural' };
  }
  private finish(parts: Prototype['parts'], source: string): Prototype {
    const bounds = new T.Box3();
    for (const p of parts) {
      p.geometry.computeBoundingBox();
      bounds.union(p.geometry.boundingBox!);
      this.geometries.push(p.geometry);
    }
    return { parts, bounds, source };
  }
  private async prototype(assets: WorldAssets, p: PropPlacement) {
    const procedural = p.key.startsWith('prop.') ? p.key : p.fallback;
    const variant = [...p.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 3;
    const id =
      assets.manifest.models[p.key] && !this.failed.has(p.key)
        ? p.key
        : `${procedural}#${variant}`;
    let proto = this.prototypes.get(id);
    if (proto) return { id, proto };
    if (id === p.key)
      proto = (await this.assetPrototype(assets, p.key)) ?? undefined;
    if (proto) this.status[p.key] = proto.source;
    else {
      this.failed.add(p.key);
      const fallbackId = `${procedural}#${variant}`;
      proto = this.prototypes.get(fallbackId);
      if (!proto) {
        proto = this.forgePrototype(procedural ?? 'prop.crate', variant);
        this.prototypes.set(fallbackId, proto);
      }
      this.status[p.key] ??= 'procedural';
      return { id: fallbackId, proto };
    }
    this.prototypes.set(id, proto);
    return { id, proto };
  }
  /** Fit the prototype's local bounds into the authored footprint after yaw. */
  private matrix(p: PropPlacement, b: T.Box3) {
    const s = b.getSize(new T.Vector3()),
      c = Math.abs(Math.cos(p.yaw)),
      n = Math.abs(Math.sin(p.yaw));
    const rx = c * s.x + n * s.z,
      rz = n * s.x + c * s.z;
    const kx = (p.max.x - p.min.x) / Math.max(rx, 1e-3),
      ky = (p.max.y - p.min.y) / Math.max(s.y, 1e-3),
      kz = (p.max.z - p.min.z) / Math.max(rz, 1e-3);
    const scale = new T.Vector3(c * kx + n * kz, ky, n * kx + c * kz),
      center = b.getCenter(new T.Vector3());
    return new T.Matrix4()
      .makeTranslation(
        (p.min.x + p.max.x) / 2,
        p.min.y,
        (p.min.z + p.max.z) / 2,
      )
      .multiply(new T.Matrix4().makeRotationY(p.yaw))
      .multiply(new T.Matrix4().makeScale(scale.x, scale.y, scale.z))
      .multiply(
        new T.Matrix4().makeTranslation(-center.x, -b.min.y, -center.z),
      );
  }
  async build(assets: WorldAssets, yieldEvery: () => Promise<boolean>) {
    const buckets = new Map<string, Bucket & { protoId: string }>();
    for (const p of this.placements) {
      const { id } = await this.prototype(assets, p);
      const cell = `${Math.floor((p.min.x + p.max.x) / 2 / CELL)},${Math.floor((p.min.z + p.max.z) / 2 / CELL)}`;
      const key = `${id}|${cell}`;
      let b = buckets.get(key);
      if (!b)
        buckets.set(
          key,
          (b = { key: cell, protoId: id, zone: p.zone, items: [] }),
        );
      b.items.push(p);
      if (await yieldEvery()) return;
    }
    const color = new T.Color(),
      merged = new Map<
        string,
        {
          zone: string;
          lod: number;
          large: boolean;
          buffer: MergeBuffer;
          ids: Set<string>;
        }
      >();
    // Seeded grey-scale tint with a faint rust or cold cast, never saturated.
    const tint = (p: PropPlacement) => {
      const g = 0.74 + 0.3 * p.tint,
        w = Math.sin(p.tint * 41.7) * 0.05;
      return color.setRGB(g * (1 + w), g, g * (1 - w * 0.8));
    };
    const full = new T.Matrix4();
    for (const b of buckets.values()) {
      const proto = this.prototypes.get(b.protoId)!,
        large = proto.bounds.getSize(new T.Vector3()).length() > 6;
      const matrices = b.items.map((p) => this.matrix(p, proto.bounds));
      if (proto.forge) {
        b.items.forEach((p, i) => {
          const c = tint(p);
          proto.forge!.forEach((pieces, lod) => {
            const key = `${b.key}|${p.zone}|${large}|${lod}`;
            let group = merged.get(key);
            if (!group)
              merged.set(
                key,
                (group = {
                  zone: p.zone,
                  lod,
                  large,
                  buffer: new MergeBuffer(),
                  ids: new Set(),
                }),
              );
            group.ids.add(p.id);
            for (const piece of pieces) {
              const e = full.multiplyMatrices(
                matrices[i]!,
                piece.matrix,
              ).elements;
              group.buffer.add(
                piece.shape,
                [
                  e[0],
                  e[4],
                  e[8],
                  e[12],
                  e[1],
                  e[5],
                  e[9],
                  e[13],
                  e[2],
                  e[6],
                  e[10],
                  e[14],
                ] as number[],
                piece.size,
                {
                  rgb: [
                    piece.rgb[0] * c.r,
                    piece.rgb[1] * c.g,
                    piece.rgb[2] * c.b,
                  ],
                  layer: piece.layer,
                },
              );
            }
          });
        });
        if (await yieldEvery()) return;
        continue;
      }
      for (const part of proto.parts) {
        const mesh = new T.InstancedMesh(
          part.geometry,
          part.material,
          b.items.length,
        );
        b.items.forEach((p, i) => {
          mesh.setMatrixAt(i, matrices[i]!);
          mesh.setColorAt(i, tint(p));
        });
        mesh.computeBoundingSphere();
        this.place(
          mesh,
          b.zone,
          b.protoId,
          b.items.map((p) => p.id),
          large,
        );
      }
    }
    let extent: T.Box3 | null = null;
    for (const group of merged.values()) {
      const geometry = group.buffer.build();
      // A cell's reduced model follows its full one and switches at its distance.
      if (group.lod) geometry.boundingBox = extent;
      else extent = geometry.boundingBox;
      this.geometries.push(geometry);
      this.place(
        new T.Mesh(geometry, this.shared!.opaque),
        group.zone,
        'procedural',
        [...group.ids],
        group.large,
        group.lod,
      );
      if (await yieldEvery()) return;
    }
  }
  private place(
    mesh: T.Mesh,
    zone: string,
    prop: string,
    sources: string[],
    large: boolean,
    lod?: number,
  ) {
    const box =
      mesh instanceof T.InstancedMesh
        ? (mesh.computeBoundingBox(), mesh.boundingBox)
        : mesh.geometry.boundingBox;
    mesh.userData = { zone, prop, sources, large, lod, box };
    this.root.add(mesh);
    freeze(mesh);
    this.meshes.push(mesh);
  }
  cull(eye: T.Vector3, preset: keyof typeof RANGE, occluders?: Occluders) {
    const range = RANGE[preset],
      swap = LOD_RANGE[preset],
      shared = this.shared;
    shared?.setBand('full', 0, swap);
    shared?.setBand('reduced', swap, range);
    shared?.setBand('large', swap, range * LARGE);
    for (const mesh of this.meshes) {
      const { lod, large, box } = mesh.userData as {
          lod?: number;
          large: boolean;
          box: T.Box3;
        },
        distance = box.distanceToPoint(eye),
        end = lod === 0 ? swap : range * (large ? LARGE : 1),
        // The two detail levels trade places pixel by pixel; imported models
        // have no such band, so a margin keeps them from flickering.
        far = lod === undefined ? 0 : farthest(box, eye);
      mesh.visible =
        distance < end * (lod === undefined && mesh.visible ? 1.06 : 1) &&
        (lod !== 1 || far > swap * FADE_START) &&
        !occluders?.hides(box);
      if (lod === undefined || !mesh.visible) continue;
      mesh.material =
        far > end * FADE_START || (lod === 1 && distance < swap)
          ? shared!.faded[lod ? (large ? 'large' : 'reduced') : 'full']
          : shared!.opaque;
    }
  }
  /** Per-zone dressing statistics for reports and budget checks. */
  stats() {
    const zones: Record<
      string,
      { props: number; types: number; drawCalls: number; triangles: number }
    > = {};
    const types = new Map<string, Set<string>>();
    for (const p of this.placements) {
      const z = (zones[p.zone] ??= {
        props: 0,
        types: 0,
        drawCalls: 0,
        triangles: 0,
      });
      z.props++;
      types.set(p.zone, (types.get(p.zone) ?? new Set()).add(p.key));
    }
    for (const mesh of this.meshes) {
      const z = zones[mesh.userData.zone as string];
      if (!z) continue;
      if (mesh.userData.lod === 1) continue;
      z.drawCalls++;
      z.triangles += triangles(mesh.geometry) * count(mesh);
    }
    for (const [zone, set] of types) zones[zone]!.types = set.size;
    let textureBytes = 0;
    for (const t of this.textures) {
      const img = t.image as { width?: number; height?: number } | undefined;
      textureBytes += (img?.width ?? 0) * (img?.height ?? 0) * 4 * 1.33;
    }
    return {
      zones,
      prototypes: this.prototypes.size,
      meshes: this.meshes.length,
      textureMiB: Math.round((textureBytes / 1048576) * 10) / 10,
      assets: Object.values(this.status).filter((s) => s !== 'procedural')
        .length,
    };
  }
  dispose() {
    for (const mesh of this.meshes) {
      this.root.remove(mesh);
      if (mesh instanceof T.InstancedMesh) mesh.dispose();
    }
    this.geometries.forEach((g) => g.dispose());
    for (const m of this.ownedMaterials) m.dispose();
    this.textures.forEach((t) => t.dispose());
    this.meshes = [];
    this.geometries = [];
    this.ownedMaterials = [];
    this.textures.clear();
    this.prototypes.clear();
    this.shrunk.clear();
  }
}
