import * as T from 'three';
import type { Level, Surface, Vec3 } from '@leviathan/shared';
import { FINISHES } from '../../shared/src/arch/finishes';
import { skinMatrix } from '../../shared/src/arch/matrix';
import {
  MergeBuffer,
  template,
  templateGeometry,
  type Paint,
} from './arch-geometry';
import { FADE_START, layerIndex, type ArchMaterial } from './arch-material';
import { decalUv, windowTile } from './arch-atlas';
import { TextAtlas, loadLettering } from './arch-lettering';
import { grown, lift, openFaces, roundSides, solidTier } from './arch-detail';
import { bakeSite } from './arch-site';
import { ZONE_MATERIALS } from './world-materials';
import { worldPalette } from './theme';
import { Occluders } from './world-occlusion';
type Tier = 0 | 1 | 2;
/** Small enough that a wall or a street corner hides whole cells. */
const CELL = 40;
/** How far each detail tier is drawn. Tier 0 is massing and silhouettes. */
export const TIER_RANGE = {
  LOW: [400, 160, 70],
  MEDIUM: [450, 170, 90],
  HIGH: [450, 250, 110],
} as const;
export type LayerPreset = keyof typeof TIER_RANGE;
/** What each district stands on. Dark and wet everywhere, never the same. */
const GROUND: Record<string, { layer: string; color: string }> = {
  entrance: { layer: 'asphalt.wet', color: '#3f4345' },
  tenements: { layer: 'ground.setts', color: '#454645' },
  rail: { layer: 'ground.cinder', color: '#3d3b39' },
  pumps: { layer: 'ground.wetslab', color: '#4a5251' },
  slag: { layer: 'ground.ash', color: '#423c37' },
  hall: { layer: 'ground.oilslab', color: '#434749' },
  core: { layer: 'ground.wornslab', color: '#4a4743' },
  boundary: { layer: 'asphalt.wet', color: '#3f4345' },
};
/** Finishes that share a picture but not a construction. */
const FINISH_SLOTS: Record<string, string> = {
  slate: 'roof.slates',
  render: 'wall.render',
  trim: 'stone.trim',
};
const finishPaint = (name: string, tone: number): Paint | undefined => {
  const finish = FINISHES[name as keyof typeof FINISHES];
  return (
    finish && {
      rgb: rgb(finish.color, tone),
      layer: layerIndex(FINISH_SLOTS[name] ?? finish.key),
    }
  );
};
const rgb = (hex: string, tone = 1): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [
    (((n >> 16) & 255) / 255) * tone,
    (((n >> 8) & 255) / 255) * tone,
    ((n & 255) / 255) * tone,
  ];
};
/** Stable +-7% brightness per piece, so neighbours never match exactly. */
const vary = (id: string) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++)
    h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return 0.93 + ((h >>> 0) % 1000) / 7143;
};
/** For what never moves: three.js otherwise recomputes every mesh's matrices in
 * each pass, about 1 ms per frame here. */
export function freeze(mesh: T.Object3D) {
  mesh.updateMatrixWorld(true);
  mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
}
/** Distance to the farthest corner of a box. */
export const farthest = ({ min, max }: T.Box3, { x, y, z }: Vec3) =>
  Math.hypot(
    Math.max(max.x - x, x - min.x),
    Math.max(max.y - y, y - min.y),
    Math.max(max.z - z, z - min.z),
  );
const boxMatrix = (p: Vec3, s: Vec3) => [
  s.x,
  0,
  0,
  p.x,
  0,
  s.y,
  0,
  p.y,
  0,
  0,
  s.z,
  p.z,
];
/** All static architecture, merged per 60 m cell and detail tier into one
 * material. Collision proxies stay as hidden instanced primitives so the mesh
 * sweep still audits exactly the shapes the shared level defines. */
export class ArchLayer {
  meshes: T.Mesh[] = [];
  proxies: T.InstancedMesh[] = [];
  /** Depth only, drawn first: the costly surface shader then runs once per
   * pixel however many walls stand behind one another. */
  private depth: { mesh: T.Mesh; of: T.Mesh }[] = [];
  private depthMaterial = new T.MeshBasicMaterial({ colorWrite: false });
  private buffers = new Map<
    string,
    { buffer: MergeBuffer; tier: Tier; far: boolean }
  >();
  private overlays = new Map<string, MergeBuffer>();
  private atlas = new TextAtlas();
  private landmarkOwners: Set<string>;
  /** Large opaque masses; whatever stands wholly behind one is not drawn. */
  occluders = new Occluders([]);
  private seen: ReturnType<typeof openFaces>;
  private proxyMaterial = new T.MeshBasicMaterial({ visible: false });
  constructor(
    private root: T.Group,
    readonly material: ArchMaterial,
    private level: Level,
  ) {
    this.landmarkOwners = new Set((level.landmarks ?? []).map((l) => l.id));
    this.seen = openFaces(level);
  }
  private bucket(p: Vec3, tier: Tier, owner?: string) {
    // Landmarks are never distance culled; they carry navigation.
    const far = tier === 0 && !!owner && this.landmarkOwners.has(owner),
      // Never across a district boundary: that is where the tall walls stand.
      zone = this.level.zones.findIndex(
        ({ bounds: b }) =>
          b &&
          p.x >= b.min.x &&
          p.x < b.max.x &&
          p.z >= b.min.z &&
          p.z < b.max.z,
      ),
      key = `${zone},${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)},${tier}${far ? 'L' : ''}`;
    let b = this.buffers.get(key);
    if (!b)
      this.buffers.set(key, (b = { buffer: new MergeBuffer(), tier, far }));
    return b.buffer;
  }
  private overlay(kind: 'decal' | 'text', p: Vec3) {
    const key = `${kind},${Math.floor(p.x / 140)},${Math.floor(p.z / 180)}`;
    let b = this.overlays.get(key);
    if (!b) this.overlays.set(key, (b = new MergeBuffer()));
    return b;
  }
  /** Lay a sign out letter by letter on the quad `m`. */
  private sign(
    text: string,
    plate: boolean,
    m: number[],
    size: Vec3,
    tone: number,
  ) {
    for (const g of this.atlas.layout(text, plate, size.x, size.y)) {
      const at = [0, 4, 8].flatMap((row) => {
        const [x, y, z, t] = m.slice(row, row + 4) as [
          number,
          number,
          number,
          number,
        ];
        return [x * g.w, y * g.h, z, t + x * g.x + y * g.y];
      });
      this.overlay('text', { x: m[3]!, y: m[7]!, z: m[11]! }).add(
        template('quad'),
        at,
        [size.x * g.w, size.y * g.h, 1],
        g.back
          ? {
              rgb: rgb('#ffffff', 0.17 * tone),
              layer: layerIndex('metal.dark'),
            }
          : { rgb: rgb('#ffffff', 0.5 * tone), layer: layerIndex('plain') },
        g.uv,
      );
    }
  }
  /** Surface paint for pieces authored without a named finish. */
  private plainPaint(
    surface: Surface,
    zone: string | undefined,
    color: string | undefined,
    tone: number,
  ): Paint {
    if (surface === 'asphalt') {
      const ground = GROUND[zone ?? 'boundary'] ?? GROUND.boundary!;
      return {
        rgb: rgb(color ?? ground.color, tone),
        layer: layerIndex(ground.layer),
      };
    }
    return {
      rgb: rgb(color ?? worldPalette[surface], tone),
      layer: layerIndex(
        ZONE_MATERIALS[zone ?? 'boundary']?.[surface] ?? 'plain',
      ),
    };
  }
  /** `replaced` owners are drawn elsewhere; only their collision proxies stay. */
  async build(
    pause: () => Promise<boolean>,
    replaced: ReadonlySet<string> = new Set(),
  ) {
    const level = this.level,
      proxies = new Map<string, { id: string; position: Vec3; size: Vec3 }[]>();
    let n = 0;
    await loadLettering();
    this.material.setText(
      this.atlas.draw(
        [...(level.skins ?? []), ...level.decor].map((s) => s.text ?? ''),
      ),
    );
    const site = bakeSite(level, this.material.size);
    this.material.setSite(site.texture, site.rect);
    if (await pause()) return;
    this.occluders = new Occluders(
      (level.solids ?? []).filter(
        (s) =>
          // Only opaque masses hide things; props may be turned.
          s.shape === 'box' &&
          s.surface !== 'glass' &&
          !s.prop &&
          !(s.owner && replaced.has(s.owner)),
      ),
    );
    for (const s of level.solids ?? []) {
      const list = proxies.get(s.shape);
      if (list) list.push(s);
      else proxies.set(s.shape, [s]);
      if (s.prop || (s.owner && replaced.has(s.owner))) continue;
      const tone = (s.tone ?? 1) * vary(s.id),
        finish = s.finish ? finishPaint(s.finish, tone) : undefined;
      for (const piece of /^ground-/.test(s.id)
        ? zonePieces(s, level.zones)
        : [s]) {
        const paint =
            finish ??
            this.plainPaint(
              s.surface,
              piece.zone,
              s.color,
              /^ground-/.test(s.id) ? 1 : tone,
            ),
          { x, y, z } = piece.size,
          drawn =
            s.shape === 'box' && piece === s
              ? grown(piece.size, lift(-1, n))
              : piece.size;
        this.bucket(piece.position, solidTier(s.size), s.owner).add(
          template(
            s.shape === 'box'
              ? this.seen(boxMatrix(piece.position, piece.size), s.id)
              : s.shape,
          ),
          boxMatrix(piece.position, drawn),
          [x, y, z],
          paint,
        );
      }
      if (++n % 400 === 0 && (await pause())) return;
    }
    for (const s of level.skins ?? []) {
      if (replaced.has(s.owner)) continue;
      this.skin(s, n);
      if (++n % 1500 === 0 && (await pause())) return;
    }
    for (const d of level.decor) {
      if (d.prop) continue;
      this.decor(d);
      if (++n % 1500 === 0 && (await pause())) return;
    }
    for (const { buffer, tier, far } of this.buffers.values())
      if (!buffer.empty) this.place(buffer, this.material.opaque, tier, far);
    for (const [key, buffer] of this.overlays)
      this.place(
        buffer,
        key.startsWith('text') ? this.material.text : this.material.decal,
        key.startsWith('text') ? 0 : 1,
        false,
      );
    this.buffers.clear();
    this.overlays.clear();
    for (const [shape, list] of proxies) {
      const mesh = new T.InstancedMesh(
          templateGeometry(shape),
          this.proxyMaterial,
          list.length,
        ),
        m = new T.Matrix4();
      list.forEach((s, i) => {
        m.makeScale(s.size.x, s.size.y, s.size.z).setPosition(
          s.position.x,
          s.position.y,
          s.position.z,
        );
        mesh.setMatrixAt(i, m);
      });
      mesh.visible = false;
      mesh.userData.solidIds = list.map((s) => s.id);
      this.proxies.push(mesh);
      this.root.add(mesh);
      freeze(mesh);
    }
  }
  private skin(s: NonNullable<Level['skins']>[number], index: number) {
    const by = lift(s.tier, index),
      m = skinMatrix(s.shape === 'box' ? { ...s, size: grown(s.size, by) } : s),
      size = [s.size.x, s.size.y, s.size.z];
    if (s.shape === 'quad')
      // Flat pieces move out by as much as the boxes behind them grow.
      for (const row of [0, 4, 8])
        m[row + 3]! += (m[row + 2]! / s.size.z) * (0.006 + by);
    if (s.tile === 'bricked') {
      // Real masonry, so that a bricked-up arch keeps bricks of one size.
      this.bucket(s.position, s.tier, s.owner).add(
        template('quad'),
        m,
        size,
        finishPaint('brickSoot', 0.8 * s.tone)!,
      );
      return;
    }
    if (s.finish === 'window') {
      const { slice, uv } = windowTile(s.tile ?? 'sash');
      this.bucket(s.position, s.tier, s.owner).add(
        template('quad'),
        m,
        size,
        {
          rgb: rgb('#ffffff', 0.9 * s.tone),
          layer: layerIndex(`window.${slice}`),
        },
        uv,
        this.windowMode(s),
      );
      return;
    }
    if (s.finish === 'text') {
      this.sign(s.text ?? '', s.tile === 'plate', m, s.size, s.tone);
      return;
    }
    if (s.finish === 'decal') {
      this.overlay('decal', s.position).add(
        template('quad'),
        m,
        size,
        { rgb: rgb('#ffffff', 0.8 * s.tone), layer: 0 },
        decalUv(s.tile ?? 'damp'),
      );
      return;
    }
    const paint = finishPaint(s.finish, s.tone);
    if (!paint) throw new Error(`Unknown finish ${s.finish} on ${s.owner}`);
    this.bucket(s.position, s.tier, s.owner).add(
      template(
        s.shape === 'box' ? this.seen(skinMatrix(s)) : s.shape,
        roundSides(s.size, s.shape),
      ),
      m,
      size,
      paint,
    );
  }
  /** 0 closed building, 1 inside an enterable room, 2 outside of one. */
  private windowMode({
    owner,
    position: p,
  }: {
    owner: string;
    position: Vec3;
  }) {
    if (owner.endsWith('/interior')) return 1;
    const near = (this.level.rooms ?? []).some(
      ({ bounds: b }) =>
        p.x > b.min.x - 2.7 &&
        p.x < b.max.x + 2.7 &&
        p.z > b.min.z - 2.7 &&
        p.z < b.max.z + 2.7 &&
        p.y < b.max.y,
    );
    return near ? 2 : 0;
  }
  private decor(d: Level['decor'][number]) {
    if (d.text) {
      this.sign(
        d.text,
        true,
        boxMatrix(
          { ...d.position, z: d.position.z + 0.02 },
          { ...d.size, z: 1 },
        ),
        d.size,
        1,
      );
      return;
    }
    const m = skinMatrix({
        ...d,
        owner: '',
        zone: '',
        shape: '',
        finish: '',
        tone: 1,
        turn: 0,
        tier: 1,
        position: d.position,
        size: d.size,
        rotation: d.rotation,
      }),
      tier: Tier = Math.max(d.size.x, d.size.y, d.size.z) >= 4 ? 1 : 2;
    this.bucket(d.position, tier).add(
      template(d.kind === 'cylinder' ? 'cylinder' : 'box', 8),
      m,
      [d.size.x, d.size.y, d.size.z],
      d.surface === 'glass' && /^flood-/.test(d.id)
        ? { rgb: rgb('#4a5557'), layer: layerIndex('water') }
        : this.plainPaint(d.surface, d.zone, d.color, 1),
    );
  }
  private place(
    buffer: MergeBuffer,
    material: T.Material,
    tier: Tier,
    far: boolean,
  ) {
    const fades = tier > 0 && material === this.material.opaque,
      // The loading pass compiles what it finds: start with the fading variant.
      mesh = new T.Mesh(
        buffer.build(),
        fades ? this.material.faded.near : material,
      );
    mesh.userData = { tier, far, fades };
    if (material !== this.material.opaque) mesh.renderOrder = 1;
    // Small parts first, so the walls behind them are not shaded for nothing.
    else if (tier === 2) mesh.renderOrder = -0.5;
    this.root.add(mesh);
    freeze(mesh);
    this.meshes.push(mesh);
    if (material === this.material.opaque && tier < 2) {
      const depth = new T.Mesh(mesh.geometry, this.depthMaterial);
      depth.renderOrder = -1;
      this.root.add(depth);
      freeze(depth);
      this.depth.push({ mesh: depth, of: mesh });
    }
  }
  /** Distance per tier, then the big walls; three.js handles the frustum. */
  cull(
    eye: T.Vector3,
    range: readonly [number, number, number],
    floor?: number,
  ) {
    this.occluders.look(eye, floor);
    this.material.setBand('middle', 0, range[1]);
    this.material.setBand('near', 0, range[2]);
    for (const mesh of this.meshes) {
      const box = mesh.geometry.boundingBox!,
        { far, tier, fades } = mesh.userData as {
          far: boolean;
          tier: Tier;
          fades: boolean;
        };
      mesh.visible =
        (far || box.distanceToPoint(eye) < range[tier]) &&
        !this.occluders.hides(box);
      if (fades && mesh.visible)
        mesh.material =
          farthest(box, eye) > range[tier] * FADE_START
            ? this.material.faded[tier === 1 ? 'middle' : 'near']
            : this.material.opaque;
    }
    for (const { mesh, of } of this.depth)
      mesh.visible = of.visible && of.material === this.material.opaque;
  }
  stats() {
    const tiers = [0, 0, 0];
    for (const m of this.meshes)
      tiers[m.userData.tier as Tier]! += m.geometry.index!.count / 3;
    return {
      meshes: this.meshes.length,
      triangles: tiers,
      textureMiB: Math.round(this.material.textureMiB * 10) / 10,
      imported: this.material.imported.length,
    };
  }
  dispose() {
    for (const m of [...this.meshes, ...this.proxies]) {
      this.root.remove(m);
      m.geometry.dispose();
    }
    this.depth.forEach(({ mesh }) => this.root.remove(mesh));
    this.depth = [];
    this.depthMaterial.dispose();
    this.proxies.forEach((p) => p.dispose());
    this.proxyMaterial.dispose();
    this.material.dispose();
    this.meshes = [];
    this.proxies = [];
  }
}
/** Split a box along every zone boundary that crosses it; each piece takes the
 * zone holding its centre (the box's own zone outside all zone bounds). */
function zonePieces(
  s: { position: Vec3; size: Vec3; zone: string },
  zones: Level['zones'],
) {
  const cuts = (axis: 'x' | 'z') => {
    const lo = s.position[axis] - s.size[axis] / 2,
      hi = s.position[axis] + s.size[axis] / 2;
    return [
      ...new Set([
        lo,
        hi,
        ...zones
          .flatMap((z) =>
            z.bounds ? [z.bounds.min[axis], z.bounds.max[axis]] : [],
          )
          .filter((v) => v > lo && v < hi),
      ]),
    ].sort((a, b) => a - b);
  };
  const xs = cuts('x'),
    zs = cuts('z'),
    pieces: { zone: string; position: Vec3; size: Vec3 }[] = [];
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const x = (xs[i - 1]! + xs[i]!) / 2,
        z = (zs[j - 1]! + zs[j]!) / 2;
      pieces.push({
        zone:
          zones.find(
            (zn) =>
              zn.bounds &&
              x >= zn.bounds.min.x &&
              x <= zn.bounds.max.x &&
              z >= zn.bounds.min.z &&
              z <= zn.bounds.max.z,
          )?.id ?? s.zone,
        position: { x, y: s.position.y, z },
        size: { x: xs[i]! - xs[i - 1]!, y: s.size.y, z: zs[j]! - zs[j - 1]! },
      });
    }
  return pieces;
}
