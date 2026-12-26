import type { Part } from './forge-data';
import { Rig, roller, type Build } from './forge-structures-kit';
import { CARS } from './forge-structures-cars';
import { CONVEYORS } from './forge-structures-conveyors';
import { LIFTING } from './forge-structures-lifting';
import { MACHINES } from './forge-structures-machines';
import { RAIL } from './forge-structures-rail';
import { RUBBLE } from './forge-structures-rubble';
import { RUINS } from './forge-structures-ruins';
import { SCAFFOLDS } from './forge-structures-scaffolds';
import { SPANS } from './forge-structures-spans';
import { TRUCKS } from './forge-structures-trucks';
import { YARD } from './forge-structures-yard';
/** Cranes, conveyors, bridges, scaffolds, rolling stock, wrecks and rubble.
 * New families with their nominal width, height and depth in metres. Variants
 * 0-2 must stay within 6% of it: the world fits every model to this box. */
export const STRUCTURE_FAMILIES = {
  'derrick-crane': [9, 14, 7],
  'inclined-conveyor': [2.4, 5.5, 13],
  footbridge: [3, 5.6, 14],
  'scaffold-tower': [3, 8, 3],
  'hopper-wagon': [3, 3.6, 8],
  'flat-wagon': [3, 1.7, 10],
  'tank-wagon': [3, 3.6, 9],
  'burnt-truck': [2.4, 2.7, 6.2],
  'excavator-wreck': [3, 3.4, 6.5],
  'lathe-machine': [3.2, 1.7, 1.3],
  'power-hammer': [2.2, 3.6, 1.8],
  winch: [2, 1.4, 1.6],
  'rebar-rubble': [3.4, 1.3, 2.8],
  'broken-slab': [3, 1, 2.4],
  'broken-column': [1.6, 2.6, 1.6],
  'collapsed-wall': [5, 2.4, 1.6],
  'rebar-bundle': [0.8, 0.5, 5],
  'girder-stack': [2, 1, 6],
} as const satisfies Record<string, readonly [number, number, number]>;
/** Families compact enough to scatter as loose dressing, by prop category. */
export const STRUCTURE_PLACEMENT: Record<string, string> = {
  'burnt-truck': 'vehicle',
  'excavator-wreck': 'vehicle',
  'flat-wagon': 'container',
  'hopper-wagon': 'container',
  'tank-wagon': 'container',
  'lathe-machine': 'machinery',
  'power-hammer': 'machinery',
  winch: 'machinery',
  'rebar-rubble': 'debris',
  'broken-slab': 'debris',
  'broken-column': 'debris',
  'collapsed-wall': 'debris',
  'rebar-bundle': 'beam',
  'girder-stack': 'beam',
};
/** Every family drawn here: the table above plus older ones it replaces. */
const BUILDERS: Record<string, Build> = {
  ...RAIL,
  ...LIFTING,
  ...CONVEYORS,
  ...SPANS,
  ...CARS,
  ...TRUCKS,
  ...MACHINES,
  ...RUBBLE,
  ...RUINS,
  ...SCAFFOLDS,
  ...YARD,
};
export function structureParts(
  key: string,
  variant: number,
  seed: number,
  lod: number,
): Part[] | undefined {
  const build = BUILDERS[key];
  if (!build) return;
  const m = new Rig(lod),
    v = variant % 3;
  build(m, v, roller(seed + v * 7919 + key.length * 131));
  return m.settle();
}
