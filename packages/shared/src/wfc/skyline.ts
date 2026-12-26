import type { Arch } from '../arch/builder';
import type { Problem, Tile } from './solver';
/** Massing library for the unreachable works beyond the walls. Each column is a
 * building: a base, a middle and a crown whose sockets keep the load path. */
interface Mass extends Tile {
  row: 0 | 1 | 2;
  /** Draws from `y` up and returns the height it added. */
  build: (a: Arch, y: number, w: number, s: number, n: number) => number;
}
const open = { left: true, right: true },
  join = { left: 'gap', right: 'gap' };
const mass = (
  id: string,
  row: 0 | 1 | 2,
  weight: number,
  down: string,
  up: string,
  build: Mass['build'],
  avoid: string[] = [id],
): Mass => ({
  id,
  row,
  weight,
  sockets: { ...join, down, up },
  edges: { ...open, down: row === 0, up: row === 2 },
  avoid,
  build,
});
const T0 = { tier: 0 } as const;
const MASSES: readonly Mass[] = [
  mass(
    'works',
    0,
    2,
    '',
    'wide',
    (a, y, w, s, n) => {
      const h = (27 + (n % 3) * 3) * s;
      a.trim('box', 0, y, 0, w * 0.94, h, 16, 'concreteDark', T0);
      return h;
    },
    [],
  ),
  mass('sheds', 0, 5, '', 'none', (a, y, w, s) => {
    const h = 29 * s;
    a.trim('box', 0, y, 0, w, h, 18, 'corrugatedDark', T0);
    for (const i of [-1, 0, 1])
      a.trim('shedE', (i * w) / 3, y + h, 0, w / 3, 5 * s, 18, 'slate', T0);
    return h;
  }),
  mass('tank-farm', 0, 4, '', 'none', (a, y, w, s, n) => {
    for (const i of [-1, 1]) {
      const h = (31 + ((n + i) % 2) * 5) * s;
      a.trim('cylinder', (i * w) / 4, y, 0, w * 0.42, h, w * 0.42, 'steel', T0);
      a.trim(
        'dome',
        (i * w) / 4,
        y + h,
        0,
        w * 0.42,
        3 * s,
        w * 0.42,
        'slate',
        T0,
      );
    }
    return 0;
  }),
  mass('frame', 0, 5, '', 'slim', (a, y, w, s) => {
    const h = 30 * s;
    a.trim('box', 0, y, 0, w * 0.4, h, 12, 'iron', T0);
    a.trim('box', -w * 0.3, y, 0, w * 0.4, h * 0.94, 14, 'brickSoot', T0);
    return h;
  }),
  mass('block', 1, 3, 'wide', 'wide', (a, y, w, s, n) => {
    const h = (9 + (n % 2) * 4) * s;
    a.trim('box', w * 0.1, y, 0, w * 0.6, h, 13, 'brickSoot', T0);
    return h;
  }),
  mass('tower', 1, 2, 'wide', 'slim', (a, y, w, s, n) => {
    const h = (16 + (n % 3) * 4) * s;
    a.trim('box', -w * 0.15, y, 0, w * 0.32, h, 10, 'concreteDark', T0);
    return h;
  }),
  mass('headgear', 1, 1, 'slim', 'slim', (a, y, w, s) => {
    const h = 14 * s;
    for (const i of [-1, 1]) {
      a.bar([i * 5, y, 0], [i * 1.6, y + h, 0], 1.1, 'iron', T0);
      a.bar([i * 5, y, 0], [-i * 2.8, y + h * 0.62, 0], 0.7, 'iron', T0);
    }
    a.trim('box', 0, y + h - 1, 0, 5, 2, 5, 'iron', T0);
    return h;
  }),
  mass('low', 1, 4, 'wide', 'none', () => 0, []),
  mass('empty', 1, 1, 'none', 'none', () => 0, []),
  mass('stub', 1, 2, 'slim', 'none', () => 0, []),
  mass('gable', 2, 3, 'wide', '', (a, y, w, s) => {
    a.trim('prismZ', w * 0.1, y, 0, w * 0.6, 5 * s, 13, 'slate', T0);
    return 0;
  }),
  mass(
    'stacks',
    2,
    2,
    'wide',
    '',
    (a, y, w, s, n) => {
      for (const i of [0, 1])
        a.trim(
          'frustum:0.7',
          w * (0.24 * i),
          y,
          0,
          3.4,
          (22 - i * 7 + (n % 2) * 5) * s,
          3.4,
          'brickSoot',
          T0,
        );
      return 0;
    },
    ['stacks', 'cap'],
  ),
  mass(
    'cap',
    2,
    2,
    'slim',
    '',
    (a, y, w, s, n) => {
      a.trim(
        n % 2 ? 'pyramid' : 'dome',
        n % 2 ? 0 : -w * 0.15,
        y,
        0,
        w * 0.34,
        5 * s,
        10,
        'slate',
        T0,
      );
      return 0;
    },
    ['stacks', 'cap'],
  ),
  mass('bare', 2, 1, 'none', '', () => 0, []),
];
export const SKYLINE = new Map(MASSES.map((m) => [m.id, m]));
export const skylineProblem = (
  id: string,
  seed: number,
  cols: number,
): Problem => ({
  id,
  seed,
  cols,
  rows: 3,
  tiles: MASSES,
  allow: (t, _, row) => (t as Mass).row === row,
  fallback: ['works', 'low', 'bare'].map((t) => Array<string>(cols).fill(t)),
});
