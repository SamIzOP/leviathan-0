import type { LevelKit } from '../../level-kit';
import { entranceBacks } from './entrance-backs';
import { boilerHouse } from './entrance-boiler';
import { tramDepot } from './entrance-depot';
import { gatehouse } from './entrance-gatehouse';
import { engineHouse, timeOffice, weighbridgeLodge } from './entrance-offices';
import { dispatchOffice, gateStair, gateWorkshop } from './entrance-rooms';
import { entranceWalls } from './entrance-walls';
import { waterTower } from './entrance-watertower';
/** RAVEL GATE: the works entrance. Soot-black red brick, pale stone dressings. */
export function buildEntrance(k: LevelKit): void {
  gatehouse(k);
  waterTower(k);
  boilerHouse(k);
  timeOffice(k);
  weighbridgeLodge(k);
  tramDepot(k);
  engineHouse(k);
  gateWorkshop(k);
  gateStair(k);
  dispatchOffice(k);
  entranceWalls(k);
  entranceBacks(k);
}
