import type { LevelKit } from '../../level-kit';
import { buildEngineHouse } from './pumps-engine';
import { buildGasholder } from './pumps-gasholder';
import { buildGround } from './pumps-ground';
import { buildCondenserBank, buildFilterHouse } from './pumps-plant';
import {
  buildCompressorHouse,
  buildGates,
  buildPumpHouse,
} from './pumps-rooms';
import {
  buildCoolingTowers,
  buildDigesters,
  buildValveHouse,
} from './pumps-towers';
import { buildWalls } from './pumps-walls';
/** 04 / VALE CONDENSERS: water and gas works. Pale, damp and round: drums,
 * domes, arches, shells and fat mains. */
export function buildPumps(k: LevelKit): void {
  buildGasholder(k);
  buildEngineHouse(k);
  buildCoolingTowers(k);
  buildFilterHouse(k);
  buildValveHouse(k);
  buildCondenserBank(k);
  buildDigesters(k);
  buildPumpHouse(k);
  buildCompressorHouse(k);
  buildGates(k);
  buildWalls(k);
  buildGround(k);
}
