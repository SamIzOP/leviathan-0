import type { Surface } from '../level';
/** Named surface finishes. `key` picks the CC0 material set (every finish keeps a
 * procedural fallback through `surface`); `color` tints it. Finishes sharing a
 * key share one GPU material, so colour variety costs no draw calls. */
export interface Finish {
  surface: Surface;
  key: string;
  color: string;
}
export const FINISHES = {
  brick: { surface: 'brick', key: 'brick.red', color: '#806a5e' },
  brickSoot: { surface: 'brick', key: 'brick.soot', color: '#5d5752' },
  brickPale: { surface: 'brick', key: 'brick.red', color: '#94918a' },
  render: { surface: 'concrete', key: 'concrete.clean', color: '#8b8d88' },
  concrete: { surface: 'concrete', key: 'concrete.stained', color: '#777c7a' },
  concreteDark: {
    surface: 'concrete',
    key: 'concrete.stained',
    color: '#50575a',
  },
  trim: { surface: 'concrete', key: 'concrete.clean', color: '#7f807a' },
  steel: { surface: 'metal', key: 'metal.painted', color: '#53616a' },
  steelPale: { surface: 'metal', key: 'metal.painted', color: '#87928f' },
  corrugated: { surface: 'metal', key: 'metal.corrugated', color: '#64717a' },
  corrugatedDark: {
    surface: 'metal',
    key: 'metal.corrugated',
    color: '#434c52',
  },
  plate: { surface: 'metal', key: 'metal.plates', color: '#5e6a70' },
  iron: { surface: 'metal', key: 'metal.dark', color: '#3a4349' },
  slate: { surface: 'metal', key: 'metal.dark', color: '#4c565c' },
  rust: { surface: 'metal', key: 'metal.rusted', color: '#6e5444' },
  timber: { surface: 'wood', key: 'wood.planks', color: '#6a6052' },
} as const satisfies Record<string, Finish>;
export type FinishName = keyof typeof FINISHES;
/** Opaque facade atlas, 4 x 4 tiles, row-major. */
export const WINDOW_TILES = [
  'sash', // tall steel sash, dirty, 4 x 6 panes
  'sashBroken',
  'sashBoarded',
  'grid', // wide industrial multi-pane
  'gridBroken',
  'ribbon', // horizontal strip glazing
  'pair', // domestic pair of sashes
  'pairBoarded',
  'bricked', // bricked-up opening
  'louvre',
  'shutter', // roller shutter
  'plankDoor',
  'steelDoor',
  'void', // black opening, broken edge
  'gridLit', // a few faintly lit panes (use sparingly)
  'skylight', // patent roof glazing
] as const;
export type WindowTile = (typeof WINDOW_TILES)[number];
/** Transparent decal atlas, 4 x 4 tiles, row-major. */
export const DECAL_TILES = [
  'oilA',
  'oilB',
  'damp', // wet patch / shallow puddle edge
  'crack',
  'streakA', // water streaks, strongest at the top edge
  'streakB',
  'rustStreak', // rust run-off, strongest at the top edge
  'soot', // plume, strongest at the bottom edge
  'hazard', // faded diagonal stripes
  'spall', // broken concrete with exposed aggregate and bar
  'arrow',
  'cross', // faded painted X
  'ring', // faded painted circle / tank gauge ring
  'grille', // drain grating
  'scorch', // heat damage
  'bills', // torn paper notices
] as const;
export type DecalTile = (typeof DECAL_TILES)[number];
