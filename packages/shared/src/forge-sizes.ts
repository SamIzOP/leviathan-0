import type { Vec3 } from './types';
import { forgeAsset } from './forge-data';
import { PLANT_FAMILIES } from './forge-plant';
import { STRUCTURE_FAMILIES } from './forge-structures';
/** Real-world sizes for forge families whose recipe is unit-scaled. */
const FORGE_SIZE: Record<string, Vec3> = {
  barrel: { x: 0.6, y: 0.9, z: 0.6 },
  drum: { x: 0.58, y: 0.88, z: 0.58 },
  crate: { x: 1.1, y: 0.9, z: 1.1 },
  pallet: { x: 1.2, y: 0.15, z: 1.0 },
  pipe: { x: 0.6, y: 0.6, z: 4 },
  'curved-pipe': { x: 2.4, y: 2.4, z: 0.6 },
  manifold: { x: 1.8, y: 1.4, z: 0.8 },
  valve: { x: 0.6, y: 0.9, z: 0.6 },
  tank: { x: 2.2, y: 2.6, z: 2.2 },
  vat: { x: 3, y: 2.4, z: 3 },
  boiler: { x: 5.6, y: 9, z: 5.2 },
  'cooling-tower': { x: 14, y: 24, z: 14 },
  silo: { x: 5.4, y: 14, z: 5.4 },
  'gas-cylinder': { x: 0.32, y: 1.5, z: 0.32 },
  'electrical-cabinet': { x: 1.2, y: 1.9, z: 0.6 },
  transformer: { x: 2, y: 2.2, z: 1.6 },
  substation: { x: 3.2, y: 2.6, z: 2.4 },
  'chain-link-fence': { x: 4, y: 2.2, z: 0.2 },
  railing: { x: 3, y: 1.1, z: 0.12 },
  floodlight: { x: 0.8, y: 5.5, z: 0.8 },
  'lamp-post': { x: 0.4, y: 6, z: 0.4 },
  cart: { x: 1.4, y: 1, z: 0.8 },
  press: { x: 2.4, y: 3, z: 2 },
  generator: { x: 2.2, y: 1.6, z: 1.2 },
  workstation: { x: 2, y: 1.2, z: 0.9 },
  conveyor: { x: 5, y: 1.1, z: 1.2 },
  forklift: { x: 1.3, y: 2.2, z: 2.6 },
  'jersey-barrier': { x: 3, y: 0.8, z: 0.6 },
  barrier: { x: 2, y: 1, z: 0.4 },
  'concrete-block': { x: 1.6, y: 0.8, z: 0.8 },
  bollard: { x: 0.3, y: 1, z: 0.3 },
  dumpster: { x: 2, y: 1.4, z: 1.2 },
  'wheelie-bin': { x: 0.6, y: 1.05, z: 0.7 },
  tire: { x: 0.9, y: 0.35, z: 0.9 },
  ladder: { x: 0.5, y: 3.6, z: 0.15 },
  vent: { x: 1, y: 1.2, z: 1 },
  duct: { x: 0.8, y: 0.8, z: 3.5 },
  'power-pole': { x: 0.5, y: 6.5, z: 0.5 },
  locker: { x: 1, y: 2, z: 0.6 },
  sign: { x: 1.6, y: 2.2, z: 0.12 },
  'cable-tray': { x: 3, y: 0.3, z: 0.5 },
  debris: { x: 1.4, y: 0.35, z: 1 },
  rubble: { x: 2.4, y: 0.9, z: 2 },
  truss: { x: 5, y: 0.6, z: 0.6 },
  'sedan-wreck': { x: 1.9, y: 1.4, z: 4.5 },
  'van-wreck': { x: 2.1, y: 2.3, z: 5.2 },
  'small-truck-wreck': { x: 2.3, y: 2.6, z: 6 },
  'open-container': { x: 2.44, y: 2.6, z: 6.1 },
  'broken-container': { x: 2.44, y: 2.6, z: 6.1 },
  tarpaulin: { x: 1.8, y: 0.9, z: 1.4 },
};
/** Nominal footprint of a forge family in metres. Models are fitted to it. */
export function forgeFootprint(family: string): Vec3 {
  const authored =
    (PLANT_FAMILIES as Record<string, readonly number[]>)[family] ??
    (STRUCTURE_FAMILIES as Record<string, readonly number[]>)[family];
  if (authored) return { x: authored[0]!, y: authored[1]!, z: authored[2]! };
  if (FORGE_SIZE[family]) return FORGE_SIZE[family];
  const boxes = forgeAsset(family, 0).colliders,
    span = (axis: keyof Vec3) =>
      Math.max(...boxes.map((b) => b.max[axis])) -
      Math.min(...boxes.map((b) => b.min[axis]));
  return { x: span('x'), y: span('y'), z: span('z') };
}
