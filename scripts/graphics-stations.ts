import type { Point } from './graphics-common';
const p = (x: number, y: number, z: number): Point => ({ x, y, z });
/** Fixed review cameras. `pairs` are [object, background] rectangles in 0-1
 * image coordinates (x, y, w, h) used for separation contrast. */
export interface Station {
  name: string;
  at: Point;
  to: Point;
  pairs?: [number[], number[]][];
}
export const STATIONS: Station[] = [
  { name: '01-entrance-street', at: p(0, 1.65, 80), to: p(0, 6, 40) },
  { name: '02-entrance-plaza', at: p(0, 1.65, 10), to: p(-60, 4, 10) },
  { name: '03-tenements', at: p(-190, 1.65, 60), to: p(-138, 15, 0) },
  { name: '04-rail-yard', at: p(-190, 1.65, -155), to: p(-130, 14, -140) },
  { name: '05-pump-boiler-works', at: p(40, 1.65, -135), to: p(20, 14, -180) },
  { name: '06-slag-pits', at: p(-35, 1.65, -30), to: p(0, 24, -12) },
  { name: '07-foundry-hall', at: p(185, 1.65, -220), to: p(153, 10, -170) },
  { name: '08-furnace-core', at: p(185, 1.65, 60), to: p(115, 18, 45) },
  { name: '09-interior-workshop', at: p(-34, 1.65, 68), to: p(-28, 1.6, 46) },
  { name: '10-interior-tenement', at: p(-128, 1.65, 17), to: p(-118, 2, -7) },
  { name: '11-interior-hall', at: p(108, 1.65, -138), to: p(108, 5, -190) },
  { name: '12-roof-tenements', at: p(-116, 20, 16), to: p(-150, 12, -40) },
  { name: '13-roof-plaza', at: p(8, 22, 18), to: p(-60, 5, 10) },
  { name: '14-alley', at: p(-197, 1.65, 8), to: p(-197, 2, -38) },
  { name: '15-landmark-stacks', at: p(-35, 1.65, -50), to: p(0, 50, -12) },
  { name: '16-landmark-furnace', at: p(-47, 28, 77), to: p(115, 40, 45) },
  { name: '17-wet-ground', at: p(4, 1.65, 40), to: p(8, 0, 32) },
  { name: '18-close-building', at: p(-20.5, 1.8, 62), to: p(-24, 2.2, 58.5) },
  {
    name: '19-close-machinery',
    at: p(-151, 1.65, -147),
    to: p(-159, 0.8, -165),
  },
  { name: '20-pumps-high', at: p(45, 26, -140), to: p(10, 2, -204) },
];
