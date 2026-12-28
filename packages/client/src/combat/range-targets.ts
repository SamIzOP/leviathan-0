import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MOTION, STATUS, hitVolumes, type Entity } from '@leviathan/shared';
const COLORS = {
  head: '#c9b458',
  torso: '#b8b9b2',
  arms: '#8c959a',
  legs: '#6f7a80',
} as const;
interface Dressed {
  group: THREE.Group;
  plates: THREE.Mesh;
  fall: number;
  low: boolean;
}
const paint = (g: THREE.BufferGeometry, color: string) => {
  const c = new THREE.Color(color),
    count = g.getAttribute('position').count,
    data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) data.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return g;
};
/** Steel plates built from the very volumes the server tests, one colour per region, on
 * a hinged base: the plates fold down when the target is out and swing back up. */
function plates(low: boolean) {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of hitVolumes({
    position: { x: 0, y: 0, z: 0 },
    yaw: 0,
    motion: low ? MOTION.crouch : 0,
  })) {
    const w = s.max.x - s.min.x,
      h = s.max.y - s.min.y;
    parts.push(
      paint(
        new THREE.BoxGeometry(w - 0.02, h - 0.02, s.max.z - s.min.z).translate(
          (s.min.x + s.max.x) / 2,
          (s.min.y + s.max.y) / 2,
          (s.min.z + s.max.z) / 2,
        ),
        COLORS[s.zone as keyof typeof COLORS] ?? COLORS.torso,
      ),
    );
  }
  return mergeGeometries(parts);
}
export class RangeTargets {
  private dressed = new Map<string, Dressed>();
  private stand = plates(false);
  private low = plates(true);
  private base = mergeGeometries([
    paint(
      new THREE.BoxGeometry(0.9, 0.06, 0.7).translate(0, 0.03, 0),
      '#4a4f50',
    ),
    paint(
      new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.08, 0.24),
      '#8a6a3a',
    ),
  ]);
  private material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
    metalness: 0.35,
  });
  get count() {
    return this.dressed.size;
  }
  dress(e: Entity, avatar: THREE.Group) {
    const low = !!((e.motion ?? 0) & MOTION.crouch);
    let d = this.dressed.get(e.id);
    if (!d || d.group.parent !== avatar) {
      d?.group.removeFromParent();
      const group = new THREE.Group(),
        mesh = new THREE.Mesh(low ? this.low : this.stand, this.material);
      group.add(mesh, new THREE.Mesh(this.base, this.material));
      avatar.add(group);
      // The capsule and its name tag make way for the plates.
      for (const o of avatar.children) if (o !== group) o.visible = false;
      d = { group, plates: mesh, fall: 0, low };
      this.dressed.set(e.id, d);
    }
    if (d.low !== low) {
      d.low = low;
      d.plates.geometry = low ? this.low : this.stand;
    }
    const down = (e.status ?? 0) & STATUS.dead ? 1 : 0;
    d.fall += (down - d.fall) * 0.25;
    d.group.rotation.y = e.yaw;
    d.plates.rotation.x = d.fall * 1.45;
  }
  dispose() {
    for (const d of this.dressed.values()) d.group.removeFromParent();
    this.dressed.clear();
    for (const g of [this.stand, this.low, this.base]) g.dispose();
    this.material.dispose();
  }
}
