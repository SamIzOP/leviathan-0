import type { Facade } from '../arch/builder';
import type { FinishName, WindowTile } from '../arch/finishes';
import type { Problem, Tile } from './solver';
import { integerRandom, subSeed } from './solver';
/** Module library for service blocks. One module fills one structural bay of
 * one storey. Sockets: 'wall' joins masonry; 'drain', 'riser', 'escape' and
 * 'conduit' carry a run from storey to storey, so no pipe or ladder can start or
 * stop in mid-air; 'deck' joins the halves of a walkway. */
export interface FacadeModule extends Tile {
  name: string;
  /** Metres: bay width, storey height, projection from the wall. */
  size: readonly [number, number, number];
  row: 'ground' | 'upper' | 'roof';
  /** Must rest on masonry below; everything here does except roof pieces. */
  support: 'foundation' | 'bay below' | 'bracket' | 'wall head';
  districts: readonly string[] | 'all';
  finishes: readonly FinishName[] | 'all';
  /** Lowest damage (0-1) of a block that may show this module. */
  damage: number;
  collision: 'solid' | 'decor';
  /** Detail tiers the module draws in. */
  lod: readonly (0 | 1 | 2)[];
  /** Kept free in front of the wall, metres. */
  clearance: number;
  /** Players may not climb it unless a module says so; none does. */
  traversal: 'none' | 'door';
  footprint: readonly [number, number];
  build: (f: Facade, u: number, y: number, c: Context) => void;
}
export interface Context {
  /** Bay width and storey height. */
  w: number;
  h: number;
  finish: FinishName;
  trim: FinishName;
  windows: { whole: WindowTile; broken: WindowTile; shut: WindowTile };
  pick: (n: number) => number;
}
const wall = { left: 'wall', right: 'wall', up: 'wall', down: 'wall' },
  sides = { left: true, right: true };
type Draft = Partial<FacadeModule> &
  Pick<FacadeModule, 'id' | 'name' | 'row' | 'weight' | 'build'>;
const make = (d: Draft): FacadeModule => ({
  size: [3.4, 3.6, 0.2],
  support: d.row === 'ground' ? 'foundation' : 'bay below',
  districts: 'all',
  finishes: 'all',
  damage: 0,
  collision: 'decor',
  lod: [0, 1],
  clearance: 0,
  traversal: 'none',
  footprint: [3.4, 0.2],
  ...d,
  sockets: { ...wall, ...d.sockets },
  edges: {
    ...sides,
    ...(d.row === 'ground' ? { down: true } : {}),
    ...(d.row === 'roof' ? { up: true } : {}),
    ...d.edges,
  },
});
const pane = (tile: 'whole' | 'broken' | 'shut', wide = 0.62) =>
    ((f, u, y, c) =>
      f.opening(u, y + 0.9, c.w * wide, c.h - 1.6, c.windows[tile], {
        frame: c.trim,
      })) satisfies FacadeModule['build'],
  run = (u: number, f: Facade, y: number, c: Context, finish: FinishName) =>
    f.shape('cylinder', u, y, 0.16, c.h, 0.16, finish, { tier: 1 });
export const FACADE_MODULES: readonly FacadeModule[] = [
  make({
    id: 'foundation',
    name: 'Blind foundation bay',
    row: 'ground',
    weight: 3,
    build: (f, u, y, c) => {
      f.trim(u, y, c.w - 0.5, 0.9, 0.12, 'concreteDark');
      f.decal(u, y + 0.9, 2, 2, 'damp');
    },
  }),
  make({
    id: 'entrance',
    name: 'Works entrance',
    row: 'ground',
    weight: 4,
    clearance: 1.6,
    traversal: 'door',
    avoid: ['entrance', 'loading'],
    build: (f, u, y, c) => {
      f.opening(u, y, 1.5, 2.5, 'steelDoor', { frame: c.trim, sill: false });
      f.trim(u, y + 2.85, 2.3, 0.16, 0.34, 'iron');
      f.decal(u + 1.2, y + 1.2, 0.44, 0.6, 'bills');
    },
  }),
  make({
    id: 'loading',
    name: 'Loading bay',
    row: 'ground',
    weight: 3,
    clearance: 2.4,
    traversal: 'door',
    avoid: ['entrance', 'loading'],
    districts: ['entrance', 'rail', 'slag', 'hall', 'core'],
    build: (f, u, y) => {
      f.opening(u, y, 2.6, 2.9, 'shutter', { frame: 'iron', sill: false });
      f.trim(u, y, 2.6, 0.24, 0.3, 'timber');
      f.decal(u, y + 0.24, 2.6, 0.6, 'hazard', { out: 0.05 });
    },
  }),
  make({
    id: 'shop-window',
    name: 'Ground-floor window',
    row: 'ground',
    weight: 4,
    build: pane('whole'),
  }),
  make({
    id: 'shop-boarded',
    name: 'Boarded ground-floor window',
    row: 'ground',
    weight: 3,
    build: pane('shut'),
  }),
  make({
    id: 'buttress',
    name: 'Braced buttress',
    row: 'ground',
    weight: 2,
    collision: 'solid',
    footprint: [0.8, 0.6],
    avoid: ['buttress'],
    build: (f, u, y, c) =>
      void f.mass('buttress', 'box', u, y, 0.8, c.h + 0.4, 0.6, c.finish),
  }),
  make({
    id: 'drain-foot',
    name: 'Downpipe shoe and gully',
    row: 'ground',
    weight: 2,
    sockets: { ...wall, up: 'drain' },
    build: (f, u, y, c) => {
      run(u, f, y, c, 'iron');
      f.decal(u, y, 1.2, c.h, 'streakA');
      f.trim(u, y, 0.7, 0.12, 0.34, 'concreteDark');
    },
  }),
  make({
    id: 'riser-foot',
    name: 'Steam riser and stop valve',
    row: 'ground',
    weight: 2,
    collision: 'solid',
    sockets: { ...wall, up: 'riser' },
    districts: ['pumps', 'slag', 'hall', 'core', 'entrance'],
    footprint: [0.9, 0.5],
    build: (f, u, y, c) => {
      f.mass('plinth', 'box', u, y, 0.9, 0.3, 0.5, 'concreteDark');
      f.shape('cylinder', u, y, 0.34, c.h, 0.34, 'rust', { tier: 0 });
      f.shape('cylinder', u, y + 1.2, 0.56, 0.14, 0.34, 'iron', { tier: 2 });
    },
  }),
  make({
    id: 'escape-foot',
    name: 'Fire escape drop ladder',
    row: 'ground',
    weight: 2,
    sockets: { ...wall, up: 'escape' },
    districts: ['tenements', 'entrance', 'rail', 'hall'],
    build: (f, u, y, c) => {
      f.window(u, y + 0.9, c.w * 0.5, c.h - 1.7, c.windows.shut);
      for (const s of [-0.25, 0.25])
        f.trim(u + s, y + 2.7, 0.06, c.h - 2.7, 0.3, 'iron', { tier: 1 });
    },
  }),
  make({
    id: 'junction-foot',
    name: 'Junction cabinet',
    row: 'ground',
    weight: 2,
    collision: 'solid',
    sockets: { ...wall, up: 'conduit' },
    footprint: [1.1, 0.35],
    build: (f, u, y, c) => {
      f.mass('cabinet', 'box', u, y, 1.1, 1.9, 0.34, 'steel');
      f.decal(u, y + 0.9, 0.5, 0.5, 'cross', { out: 0.37 });
      f.trim(u, y + 1.9, 0.12, c.h - 1.9, 0.12, 'iron', { tier: 1 });
    },
  }),
  make({
    id: 'panel',
    name: 'Blind panel',
    row: 'upper',
    weight: 2,
    build: (f, u, y, c) => {
      f.trim(u, y + 0.5, c.w - 1, c.h - 1, 0.07, c.finish);
      f.decal(u, y + 0.6, 2, 2.1, 'streakB', { out: 0.1 });
    },
  }),
  make({
    id: 'window',
    name: 'Steel sash',
    row: 'upper',
    weight: 6,
    build: pane('whole'),
  }),
  make({
    id: 'window-broken',
    name: 'Broken sash',
    row: 'upper',
    weight: 4,
    damage: 0.2,
    build: pane('broken'),
  }),
  make({
    id: 'window-shut',
    name: 'Boarded sash',
    row: 'upper',
    weight: 2,
    build: pane('shut'),
  }),
  make({
    id: 'balcony',
    name: 'Bracketed balcony',
    row: 'upper',
    weight: 2,
    support: 'bracket',
    size: [3.4, 3.6, 1],
    districts: ['tenements', 'entrance'],
    avoid: ['balcony', 'escape'],
    // Nothing may hang over a doorway.
    needs: {
      down: [
        'shop-window',
        'shop-boarded',
        'foundation',
        'panel',
        'window',
        'window-broken',
        'window-shut',
      ],
    },
    build: (f, u, y, c) => {
      f.window(u, y + 0.25, 1.5, 2.4, c.windows.whole);
      f.trim(u, y + 0.1, 2.6, 0.14, 0.95, 'concreteDark', { tier: 0 });
      for (const s of [-1.1, 1.1])
        f.trim(u + s, y - 0.4, 0.14, 0.5, 0.7, 'iron');
      f.trim(u, y + 1.1, 2.6, 0.07, 0.95, 'iron');
      for (const s of [-1.27, -0.6, 0, 0.6, 1.27])
        f.trim(u + s, y + 0.24, 0.05, 0.9, 0.95, 'iron', { tier: 2 });
    },
  }),
  make({
    id: 'drain',
    name: 'Downpipe',
    row: 'upper',
    weight: 2,
    sockets: { ...wall, up: 'drain', down: 'drain' },
    build: (f, u, y, c) => {
      run(u, f, y, c, 'iron');
      f.window(u + 0.95, y + 1.2, 0.9, 1.4, c.windows.broken);
    },
  }),
  make({
    id: 'riser',
    name: 'Steam riser',
    row: 'upper',
    weight: 2,
    sockets: { ...wall, up: 'riser', down: 'riser' },
    build: (f, u, y, c) => {
      f.shape('cylinder', u, y, 0.34, c.h, 0.34, 'rust', { tier: 0 });
      f.trim(u, y + c.h / 2, 0.7, 0.16, 0.36, 'iron');
    },
  }),
  make({
    id: 'riser-in',
    name: 'Riser entering the wall',
    row: 'upper',
    weight: 1,
    sockets: { ...wall, down: 'riser' },
    build: (f, u, y) => {
      f.shape('cylinder', u, y, 0.34, 1.5, 0.34, 'rust', { tier: 0 });
      f.trim(u, y + 1.4, 0.9, 0.9, 0.38, 'iron');
    },
  }),
  make({
    id: 'escape',
    name: 'Fire escape landing',
    row: 'upper',
    weight: 2,
    support: 'bracket',
    size: [3.4, 3.6, 1.1],
    sockets: { ...wall, up: 'escape', down: 'escape' },
    build: (f, u, y, c) => {
      f.window(u, y + 0.25, 1.4, 2.4, c.windows.broken);
      f.trim(u, y + 0.1, c.w - 0.3, 0.1, 1.1, 'iron', { tier: 0 });
      for (const s of [-1.4, 1.4]) {
        f.trim(u + s, y - 0.5, 0.12, 0.6, 0.9, 'iron');
        f.trim(u + s, y + 0.2, 0.06, 1, 1.1, 'iron');
      }
      f.trim(u, y + 1.15, c.w - 0.3, 0.06, 1.1, 'iron');
      for (const s of [0.75, 1.15])
        f.trim(u + s, y + 0.2, 0.06, c.h - 0.1, 0.5, 'iron', { tier: 1 });
    },
  }),
  make({
    id: 'conduit',
    name: 'Cable conduit',
    row: 'upper',
    weight: 1,
    sockets: { ...wall, up: 'conduit', down: 'conduit' },
    build: (f, u, y, c) => {
      f.trim(u, y, 0.12, c.h, 0.12, 'iron', { tier: 1 });
      f.window(u - 1, y + 1.2, 0.9, 1.4, c.windows.shut);
    },
  }),
  make({
    id: 'conduit-end',
    name: 'Bulkhead lamp and conduit end',
    row: 'upper',
    weight: 2,
    sockets: { ...wall, down: 'conduit' },
    build: (f, u, y) => {
      f.trim(u, y, 0.12, 1.4, 0.12, 'iron', { tier: 1 });
      f.trim(u, y + 1.4, 0.5, 0.35, 0.34, 'steelPale');
    },
  }),
  make({
    id: 'spalled',
    name: 'Shell-shocked bay',
    row: 'upper',
    weight: 3,
    damage: 0.4,
    avoid: ['spalled', 'balcony'],
    build: (f, u, y, c) => {
      f.window(u, y + 0.7, c.w * 0.7, c.h - 1.2, 'void');
      f.decal(u, y + 0.1, c.w, c.h - 0.2, 'spall', { out: 0.05 });
    },
  }),
  make({
    id: 'parapet',
    name: 'Coped parapet',
    row: 'roof',
    weight: 6,
    support: 'wall head',
    build: (f, u, y, c) => {
      f.trim(u, y, c.w, 0.5, 0.18, c.trim, { tier: 0 });
    },
  }),
  make({
    id: 'parapet-stepped',
    name: 'Raised parapet',
    row: 'roof',
    weight: 2,
    support: 'wall head',
    avoid: ['parapet-stepped'],
    collision: 'solid',
    build: (f, u, y, c) => {
      f.trim(u, y, c.w, 0.5, 0.18, c.trim, { tier: 0 });
      f.arch
        .at(...inward(f, u, 0.4), 0)
        .box('gable', 0, y, 0, ...plan(f, c.w * 0.8, 1.5, 0.6), c.finish);
    },
  }),
  make({
    id: 'vent',
    name: 'Roof cowl',
    row: 'roof',
    weight: 2,
    support: 'wall head',
    avoid: ['vent'],
    build: (f, u, y, c) => {
      f.trim(u, y, c.w, 0.5, 0.18, c.trim, { tier: 0 });
      const [x, , z] = inward(f, u, 1.4);
      f.arch.trim('cylinder', x, y, z, 0.7, 1.5, 0.7, 'steelPale', { tier: 0 });
      f.arch.trim('cone', x, y + 1.5, z, 1.2, 0.5, 1.2, 'iron');
    },
  }),
  make({
    id: 'chimney',
    name: 'Chimney stack',
    row: 'roof',
    weight: 1,
    support: 'wall head',
    collision: 'solid',
    avoid: ['chimney', 'vent'],
    build: (f, u, y, c) => {
      f.trim(u, y, c.w, 0.5, 0.18, c.trim, { tier: 0 });
      const [x, , z] = inward(f, u, 1);
      f.arch.box('chimney', x, y, z, 1.1, 4.2, 1.1, 'brickSoot');
      f.arch.trim('box', x, y + 4, z, 1.4, 0.3, 1.4, c.trim, { tier: 1 });
    },
  }),
  make({
    id: 'hopper',
    name: 'Rainwater hopper',
    row: 'roof',
    weight: 3,
    support: 'wall head',
    sockets: { ...wall, down: 'drain' },
    build: (f, u, y, c) => {
      f.trim(u, y, c.w, 0.5, 0.18, c.trim, { tier: 0 });
      f.trim(u, y - 0.35, 0.5, 0.45, 0.36, 'iron');
    },
  }),
  make({
    id: 'riser-head',
    name: 'Riser exhaust head',
    row: 'roof',
    weight: 2,
    support: 'wall head',
    sockets: { ...wall, down: 'riser' },
    build: (f, u, y, c) => {
      f.trim(u, y, c.w, 0.5, 0.18, c.trim, { tier: 0 });
      f.shape('cylinder', u, y, 0.34, 1.8, 0.34, 'rust', { tier: 0 });
      f.shape('cone', u, y + 1.8, 0.7, 0.35, 0.7, 'iron');
    },
  }),
  make({
    id: 'escape-head',
    name: 'Fire escape roof ladder',
    row: 'roof',
    weight: 2,
    support: 'wall head',
    sockets: { ...wall, down: 'escape' },
    build: (f, u, y, c) => {
      f.trim(u, y, c.w, 0.5, 0.18, c.trim, { tier: 0 });
      for (const s of [0.75, 1.15])
        f.trim(u + s, y - 0.2, 0.06, 1.5, 0.5, 'iron', { tier: 1 });
    },
  }),
];
/** Local point `depth` metres behind the wall face at `u`. */
function inward(f: Facade, u: number, depth: number): [number, number, number] {
  const n = f.plane - depth;
  switch (f.side) {
    case 'front':
      return [u, 0, n];
    case 'back':
      return [-u, 0, -n];
    case 'right':
      return [n, 0, -u];
    case 'left':
      return [-n, 0, u];
  }
}
const plan = (
  f: Facade,
  w: number,
  h: number,
  d: number,
): [number, number, number] =>
  f.side === 'left' || f.side === 'right' ? [d, h, w] : [w, h, d];
export interface FacadeSpec {
  id: string;
  seed: number;
  zone: string;
  bays: number;
  /** Storeys including the parapet row. */
  rows: number;
  damage: number;
  finish: FinishName;
}
/** One facade as a constraint problem. Its fallback is always valid: a door,
 * plain windows and a parapet. */
export function facadeProblem(s: FacadeSpec): Problem {
  const usable = FACADE_MODULES.filter(
      (m) =>
        (m.districts === 'all' || m.districts.includes(s.zone)) &&
        (m.finishes === 'all' || m.finishes.includes(s.finish)) &&
        m.damage <= s.damage,
    ),
    // Every block can be entered: one ground bay is fixed as a doorway.
    door = integerRandom(subSeed(s.seed, 'door')).below(s.bays),
    row = (m: FacadeModule) =>
      m.row === 'ground' ? 0 : m.row === 'roof' ? s.rows - 1 : 1;
  return {
    id: s.id,
    seed: s.seed,
    cols: s.bays,
    rows: s.rows,
    tiles: usable,
    allow: (t, col, r) => {
      const m = t as FacadeModule;
      if (m.row === 'upper' ? r === 0 || r === s.rows - 1 : r !== row(m))
        return false;
      return r !== 0 || col !== door || m.traversal === 'door';
    },
    fallback: Array.from({ length: s.rows }, (_, r) =>
      Array.from({ length: s.bays }, (_, col) =>
        r === 0
          ? col === door
            ? 'entrance'
            : 'shop-window'
          : r === s.rows - 1
            ? 'parapet'
            : 'window',
      ),
    ),
  };
}
const MODULE = new Map(FACADE_MODULES.map((m) => [m.id, m]));
/** Draw a solved arrangement on one wall face of `arch`. */
export function emitFacade(
  f: Facade,
  cells: string[][],
  c: Omit<Context, 'pick'>,
  seed: number,
) {
  const random = integerRandom(subSeed(seed, 'detail'));
  cells.forEach((line, row) =>
    line.forEach((id, col) =>
      MODULE.get(id)!.build(f, (col - (line.length - 1) / 2) * c.w, row * c.h, {
        ...c,
        pick: random.below,
      }),
    ),
  );
}
