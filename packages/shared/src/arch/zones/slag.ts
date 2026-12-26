import type { LevelKit } from '../../level-kit';
import { ashBreaker } from './slag-breaker';
import { bunkerRow, clinkerSilos } from './slag-bunkers';
import { sinterShed } from './slag-sheds';
import { stacks } from './slag-stacks';
import { frontages } from './slag-walls';
import { burntShell, fanHouse, flueTower, junctionHouse } from './slag-works';
import { ashControl, yard } from './slag-yard';
/** 05 / ASH TRANSFER: coal and ash handling under the great stacks. */
export function buildSlag(k: LevelKit): void {
  stacks(k);
  ashBreaker(k);
  sinterShed(k);
  bunkerRow(k);
  clinkerSilos(k);
  junctionHouse(k);
  fanHouse(k);
  flueTower(k);
  burntShell(k);
  frontages(k);
  ashControl(k);
  yard(k);
}
