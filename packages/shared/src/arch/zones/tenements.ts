import type { LevelKit } from '../../level-kit';
import { buildHouses } from './tenements-buildings';
import { buildPortals } from './tenements-gates';
import { buildBracken } from './tenements-hero';
import { buildRooms } from './tenements-rooms';
import { buildSignal } from './tenements-signal';
import { buildStreets } from './tenements-walls';
import { buildYards } from './tenements-yards';
/** BRACKEN COURTS: the workers' housing, the only district made to live in. */
export function buildTenements(k: LevelKit) {
  buildBracken(k);
  buildSignal(k);
  buildRooms(k);
  buildHouses(k);
  buildPortals(k);
  buildStreets(k);
  buildYards(k);
}
