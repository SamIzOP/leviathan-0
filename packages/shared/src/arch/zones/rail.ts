import type { LevelKit } from '../../level-kit';
import { Arch } from '../builder';
import { southRange } from './rail-drops';
import { freightGantry } from './rail-gantry';
import { northRange } from './rail-north';
import { track } from './rail-parts';
import { gatesAndRooms } from './rail-rooms';
import { goodsShed } from './rail-shed';
import { eastRange } from './rail-silos';
import { tenementSide } from './rail-south';
import { spineWalls } from './rail-spine';
import { westRange } from './rail-works';
/** 03 KAINOS FREIGHT: a goods yard of long sheds under a goliath crane. */
export function buildRail(k: LevelKit) {
  freightGantry(k);
  goodsShed(k);
  southRange(k);
  westRange(k);
  eastRange(k);
  northRange(k);
  tenementSide(k);
  spineWalls(k);
  gatesAndRooms(k);
  yardRoads(k);
}
/** Rails set flush in the setts join the buildings across the open ground. */
function yardRoads(k: LevelKit) {
  const a = new Arch(k, 'yard-roads', 'rail', 0, 0);
  // Engine house to the control room; works to the shed; drops siding.
  track(a, -194.6, -138, -94.8, { flush: true });
  track(a, -195, -183.6, -174.5, { flush: true });
  track(a, -195, -160, -156, { flush: true });
  track(a, -198, -96, -112.4, { flush: true });
  for (const [x, z, w, d, spin] of [
    [-150, -96, 9, 6, 0.3],
    [-176, -111.6, 11, 5, 0.1],
    [-128, -112, 8, 4, 0.2],
    [-172, -165, 7, 6, 1],
    [-104, -164, 6, 7, 0],
    [-84, -176, 8, 5, 0.4],
  ] as const)
    a.stain(x, 0, z, w, d, 'oilB', { spin });
  for (const [x, z] of [
    [-183.2, -92],
    [-112, -161],
    [-140, -226],
    [-79, -120],
  ] as const)
    a.stain(x, 0, z, 1.3, 1.3, 'grille');
}
