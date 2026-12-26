import type { LevelKit } from '../../level-kit';
import { buildFurnace } from './core-furnace';
import { buildCastHouse } from './core-casthouse';
import { buildVessels } from './core-vessels';
import { buildHouses } from './core-houses';
import { buildControl } from './core-control';
import { buildEastWalls } from './core-walls-east';
import { buildWestWalls } from './core-walls-west';
/** VESPER CORE: the blast furnace plant at the end of the line. */
export function buildCore(k: LevelKit) {
  buildFurnace(k);
  buildCastHouse(k);
  buildVessels(k);
  buildHouses(k);
  buildControl(k);
  buildEastWalls(k);
  buildWestWalls(k);
}
