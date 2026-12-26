import type { LevelKit } from '../level-kit';
import { buildEntrance } from './zones/entrance';
import { buildTenements } from './zones/tenements';
import { buildRail } from './zones/rail';
import { buildPumps } from './zones/pumps';
import { buildSlag } from './zones/slag';
import { buildHall } from './zones/hall';
import { buildCore } from './zones/core';
export { STATIONS } from './stations';
export { dressInteriors } from './interiors';
/** Each district owns its buildings, wall frontages, hero and landmark. */
export function buildArchitecture(k: LevelKit) {
  const zone = k.zone;
  buildEntrance(k);
  buildTenements(k);
  buildRail(k);
  buildPumps(k);
  buildSlag(k);
  buildHall(k);
  buildCore(k);
  k.zone = zone;
}
