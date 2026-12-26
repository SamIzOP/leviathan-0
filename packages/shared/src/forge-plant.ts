import type { Part } from './forge-data';
import {
  largeBoiler,
  lancashireBoiler,
  verticalBoiler,
} from './forge-plant-boilers';
import { coolingCell, coolingTower } from './forge-plant-cooling';
import { condenser, heatExchanger } from './forge-plant-exchangers';
import { Plant } from './forge-plant-fittings';
import {
  compressor,
  generator,
  pumpSet,
  transformerBank,
} from './forge-plant-machines';
import {
  curvedPipe,
  flangedPipe,
  manifold,
  pipe,
  pipeLoop,
  valve,
  valveStation,
} from './forge-plant-pipes';
import { gaugeBoard, pipeRack } from './forge-plant-racks';
import { dustCyclone, gasCylinder, silo } from './forge-plant-silos';
import {
  pressureVessel,
  smallTank,
  storageTank,
  vat,
} from './forge-plant-tanks';
/** Process plant: tanks, boilers, cooling, pipework, valves and gauges.
 * New families with their nominal width, height and depth in metres. Variants
 * 0-2 must stay within 6% of it: the world fits every model to this box. */
export const PLANT_FAMILIES = {
  'storage-tank': [6, 7, 6],
  'pressure-vessel': [2.6, 2.8, 6],
  'lancashire-boiler': [3.2, 3.4, 7.5],
  'vertical-boiler': [2.2, 4.6, 2.2],
  'cooling-cell': [6, 7, 6],
  condenser: [2.4, 2.4, 5],
  'pipe-rack': [3, 4.6, 6],
  'pipe-loop': [3, 2.6, 1.2],
  'flanged-pipe': [0.9, 0.9, 5],
  'valve-station': [2.4, 1.7, 1.1],
  'gauge-board': [1.8, 2, 0.5],
  'pump-set': [2.6, 1.5, 1.2],
  'heat-exchanger': [1.6, 2, 4.5],
  compressor: [3, 2.2, 1.8],
  'dust-cyclone': [2.4, 6, 2.4],
  'transformer-bank': [4, 3.4, 2.6],
} as const satisfies Record<string, readonly [number, number, number]>;
/** Families compact enough to scatter as loose dressing, by prop category. */
export const PLANT_PLACEMENT: Record<string, string> = {
  'pressure-vessel': 'tank',
  'vertical-boiler': 'tank',
  condenser: 'tank',
  'pipe-loop': 'pipe',
  'flanged-pipe': 'pipe',
  'valve-station': 'pipe',
  'gauge-board': 'electrical',
  'pump-set': 'machinery',
  'heat-exchanger': 'machinery',
  compressor: 'machinery',
  'transformer-bank': 'electrical',
};
type Model = (m: Plant) => void;
/** Every authored model: the families above plus older ones replaced here. */
const MODELS: Record<string, Model> = {
  'storage-tank': storageTank,
  'pressure-vessel': pressureVessel,
  'lancashire-boiler': lancashireBoiler,
  'vertical-boiler': verticalBoiler,
  'cooling-cell': coolingCell,
  condenser,
  'pipe-rack': pipeRack,
  'pipe-loop': pipeLoop,
  'flanged-pipe': flangedPipe,
  'valve-station': valveStation,
  'gauge-board': gaugeBoard,
  'pump-set': pumpSet,
  'heat-exchanger': heatExchanger,
  compressor,
  'dust-cyclone': dustCyclone,
  'transformer-bank': transformerBank,
  tank: smallTank,
  vat,
  boiler: largeBoiler,
  'cooling-tower': coolingTower,
  'curved-pipe': curvedPipe,
  valve,
  manifold,
  pipe,
  silo,
  generator,
  'gas-cylinder': gasCylinder,
};
export function plantParts(
  key: string,
  variant: number,
  seed: number,
  lod: number,
): Part[] | undefined {
  if (!Object.hasOwn(MODELS, key)) return;
  const m = new Plant(lod, variant, seed);
  MODELS[key]!(m);
  return m.parts;
}
