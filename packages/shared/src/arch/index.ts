import type { LevelKit } from '../level-kit';
import { buildEntrance } from './zones/entrance';
import { buildTenements } from './zones/tenements';
import { buildRail } from './zones/rail';
import { buildPumps } from './zones/pumps';
import { buildSlag } from './zones/slag';
import { buildHall } from './zones/hall';
import { buildCore } from './zones/core';
import { fitRooms } from './fitout';
import { buildPit } from './pit';
import { buildNetworks } from './networks';
import { buildStories } from './stories';
import { buildTraversal } from './traversal';
import { buildBlocks, buildSkyline } from './blocks';
export { STATIONS } from './stations';
export { dressInteriors } from './interiors';
export { openWindows } from './fitout';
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
  buildBlocks(k);
  fitRooms(k);
  buildPit(k);
  buildTraversal(k);
  buildStories(k);
  buildNetworks(k);
  buildSkyline(k);
  k.zone = zone;
}
