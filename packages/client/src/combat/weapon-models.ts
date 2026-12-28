import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Sculptor } from './weapon-geometry';
import {
  PART_NAMES,
  toScene,
  type PartName,
  type WeaponSpec,
} from './weapon-parts';
import { KESTREL } from './weapon-kestrel';
import { RIVETER } from './weapon-riveter';
import { BREAKER } from './weapon-breaker';
import { LONGLINE, SLAG } from './weapon-heavy';
import { weaponMaterial } from './weapon-material';
/** Every weapon by id. An unknown id falls back to the first; it never throws. */
export const WEAPON_SPECS: Record<string, WeaponSpec> = {
  kestrel: KESTREL,
  riveter: RIVETER,
  breaker: BREAKER,
  longline: LONGLINE,
  slag: SLAG,
};
export const weaponSpec = (id: string) => WEAPON_SPECS[id] ?? KESTREL;
export interface WeaponModel {
  spec: WeaponSpec;
  root: THREE.Group;
  parts: Partial<Record<PartName, THREE.Group>>;
  /** Rest position of each moving part. */
  home: Partial<Record<PartName, THREE.Vector3>>;
  muzzle: THREE.Object3D;
  eject: THREE.Object3D;
}
/** First-person model: one mesh per separately animated part. */
export function buildWeapon(
  id: string,
  material: THREE.Material = weaponMaterial(),
): WeaponModel {
  const spec = weaponSpec(id),
    root = new THREE.Group();
  root.name = `weapon-${spec.id}`;
  const model: WeaponModel = {
    spec,
    root,
    parts: {},
    home: {},
    muzzle: new THREE.Object3D(),
    eject: new THREE.Object3D(),
  };
  for (const name of PART_NAMES) {
    const part = spec.parts[name];
    if (!part) continue;
    const s = new Sculptor();
    part.make(s);
    const node = new THREE.Group(),
      mesh = new THREE.Mesh(s.build(), material);
    node.name = name;
    mesh.name = `${name}-mesh`;
    mesh.frustumCulled = false;
    node.add(mesh);
    toScene(part.pivot ?? [0, 0, 0], node.position);
    if (part.rot) node.rotation.set(part.rot[0], part.rot[1], part.rot[2]);
    root.add(node);
    model.parts[name] = node;
    model.home[name] = node.position.clone();
  }
  model.muzzle.name = 'muzzle';
  model.eject.name = 'eject';
  toScene(spec.muzzle, model.muzzle.position);
  toScene(spec.eject, model.eject.position);
  root.add(model.muzzle, model.eject);
  return model;
}
/** Optional GLB: a node named like a part replaces that part's meshes and keeps its
 * animation, in the part's own space. Parts missing from the file stay procedural. */
export function overrideParts(model: WeaponModel, file: THREE.Object3D) {
  let replaced = 0;
  for (const name of PART_NAMES) {
    const part = model.parts[name],
      source = file.getObjectByName(name);
    if (!part || !source) continue;
    part.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    part.clear();
    // The part supplies the pivot, so the node's own transform is not used.
    const copy = source.clone();
    copy.position.set(0, 0, 0);
    copy.quaternion.identity();
    copy.name = `${name}-file`;
    copy.traverse((o) => {
      o.frustumCulled = false;
      if (o instanceof THREE.Mesh)
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          (m as THREE.Material).toneMapped = false;
    });
    part.add(copy);
    replaced++;
  }
  return replaced;
}
/** Everything but the loose shell in one low-detail geometry. */
export function remoteWeaponGeometry(id: string) {
  const spec = weaponSpec(id),
    list: THREE.BufferGeometry[] = [];
  for (const name of PART_NAMES) {
    const part = spec.parts[name];
    if (!part || name === 'shell') continue;
    const s = new Sculptor(true);
    part.make(s);
    const g = s.build(),
      m = new THREE.Matrix4();
    if (part.rot)
      m.makeRotationFromEuler(
        new THREE.Euler(part.rot[0], part.rot[1], part.rot[2]),
      );
    m.setPosition(toScene(part.pivot ?? [0, 0, 0]));
    g.applyMatrix4(m);
    list.push(g);
  }
  const merged = mergeGeometries(list, false)!;
  for (const g of list) g.dispose();
  return merged;
}
export function countTriangles(o: THREE.Object3D) {
  let n = 0;
  o.traverse((m) => {
    if (m instanceof THREE.Mesh)
      n += (m.geometry.index ?? m.geometry.getAttribute('position')).count / 3;
  });
  return n;
}
