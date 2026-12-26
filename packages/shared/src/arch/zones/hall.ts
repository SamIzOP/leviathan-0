import type { LevelKit } from '../../level-kit';
import { Arch } from '../builder';
import { stairFrame } from '../stair-frame';
import { erectingHall } from './hall-erecting';
import { gatePortals } from './hall-gates';
import { oreBridge } from './hall-ore-bridge';
import { producerHouse, rectifierStation } from './hall-plant';
import { northLightWarehouse } from './hall-room';
import { furnaceRange } from './hall-spine';
import { machineShop, patternStore } from './hall-shops';
import { outerWalls } from './hall-walls';
/** NARROW IRON: tall steel skeletons, crane rails and broken north lights. */
export function buildHall(k: LevelKit): void {
  erectingHall(k);
  oreBridge(k);
  patternStore(k);
  machineShop(k);
  producerHouse(k);
  rectifierStation(k);
  furnaceRange(k);
  outerWalls(k);
  gatePortals(k);
  northLightWarehouse(k);
  // The galleries are reached from the far end of every second landing.
  stairFrame(
    new Arch(k, 'hall-gallery-access/frame', 'hall', 153, -205),
    6,
    (landing) => (landing % 2 ? ['end', 'east'] : []),
  );
}
