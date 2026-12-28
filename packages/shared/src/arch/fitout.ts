import type { LevelKit } from '../level-kit';
import { boxBounds, v } from '../level-kit';
import { Arch } from './builder';
import { matrixBounds, skinMatrix } from './matrix';
import { putAll, put } from './props';
import {
  bed,
  bench,
  console,
  counter,
  floorMarks,
  notice,
  partition,
  table,
} from './furniture';
/** What each enterable building was for. Local axes: x east, z south, origin at
 * the middle of the floor. The straight way between the two 4 m doors (|x| < 2)
 * and the middle of the floor stay open. */
interface Fitout {
  room: string;
  /** Shown on the board by the door and in docs/environment/DISTRICTS.md. */
  purpose: string;
  build: (a: Arch, hw: number, hd: number) => void;
  /** Broken windows a player can climb through: side wall and position. */
  windows?: readonly (readonly ['east' | 'west', number])[];
}
export const FITOUTS: readonly Fitout[] = [
  {
    room: 'gate-workshop',
    purpose: 'VEHICLE REPAIR',
    build(a, hw, hd) {
      // A van up on blocks with its engine already swung out on the hoist.
      for (const [x, z] of [
        [4.6, -4],
        [6.4, -4],
        [4.6, 0],
        [6.4, 0],
      ] as const)
        a.box('axle-stand', x, 0, z, 0.4, 0.4, 0.4, 'timber');
      put(a, 'van-wreck', 5.5, -2, { y: 0.4, tint: 0.3 });
      for (const x of [3.4, 7.6])
        a.box('hoist-leg', x, 0, 3.6, 0.22, 4.2, 0.22, 'steel');
      a.box('hoist-beam', 5.5, 4.2, 3.6, 4.6, 0.34, 0.3, 'steel');
      a.bar([5.5, 4.2, 3.6], [5.5, 2.62, 3.6], 0.06, 'iron', { tier: 2 });
      put(a, 'generator', 5.5, 3.6, { y: 0.0, scale: 0.8, tint: 0.8 });
      for (const z of [-7.4, -5, -0.6, 1.8]) counter(a, hw - 0.85, z, 0.8, 2.2);
      putAll(a, [
        ['tool-chest', hw - 0.8, -3, 3],
        ['tool-chest', hw - 0.8, -2.2, 3],
        ['drill-press', hw - 0.85, -0.6, 3, 1.01],
        ['toolbox', hw - 0.9, -5.4, 1, 1.01],
        ['toolbox', hw - 0.9, 2.3, 1, 1.01],
        ['can', hw - 0.9, -7.8, 0, 1.01],
        ['welding-cart', 8.6, 4.6, 1],
        ['tool-cart', 3, -0.4, 1],
        ['jerrycan', 7.7, -4.6],
        ['rim', 7.6, 0.8],
        ['tire', -8.6, 11.6],
        ['tire', -8.6, 11.6, 0, 0.35],
        ['tire', -8.6, 11.6, 0, 0.7],
        ['tire', -7.4, 11.8],
        ['tire', -7.4, 11.8, 0, 0.35],
        ['drum', -9, 9.6],
        ['drum', -9, 8.8],
        ['drum', -8.2, 9.2],
        ['locker', -5.6, 12.3, 2],
        ['locker', -4.5, 12.3, 2],
        ['locker', -3.4, 12.3, 2],
        ['site-generator', -8.8, 6.6, 1],
        ['stepladder', 8.7, -9],
      ]);
      bench(a, -4.6, 10.7);
      // Locked parts cage.
      partition(a, 'x', 7, 3.4, hw - 0.3, [[5, 2.4]], 'plate', { h: 3.4 });
      partition(a, 'z', 3.4, 7.1, hd - 0.3, [], 'plate', { h: 3.4 });
      putAll(a, [
        ['shelves', 9.2, 8.6, 1],
        ['shelves', 9.2, 9.8, 1],
        ['shelves', 9.2, 11, 1],
        ['shelves', 6.6, 12.3],
        ['shelves', 5.4, 12.3],
        ['carton', 6.4, 9.6],
        ['tote', 7, 10.6, 1],
        ['steel-case', 4.4, 11.4, 1],
      ]);
      floorMarks(a, [
        [5.5, -2, 6, 6, 'oilA'],
        [5.5, 3.6, 3, 3, 'oilB'],
        [0, 6.4, 4, 1, 'hazard'],
      ]);
      notice(
        a,
        'right',
        -hw + 0.3,
        -10.3,
        1.5,
        'NO VEHICLE LEAVES UNINSPECTED',
        4.4,
      );
    },
  },
  {
    room: 'dispatch-office',
    purpose: 'DISPATCH AND PASSES',
    windows: [['west', 7]],
    build(a, hw, hd) {
      // Public side: counter, queue rails and waiting benches.
      partition(a, 'x', 2.4, -hw + 0.3, hw - 0.3, [[0, 4]], 'timber', {
        dado: 'steel',
        glazed: true,
      });
      counter(a, -5.4, 4.6, 5.4);
      counter(a, 5.4, 4.6, 5.4);
      for (const x of [-8.6, 8.6]) {
        a.box('bench', x, 0, 8.4, 0.4, 0.44, 3, 'timber');
        put(a, 'trash-can', x, 10.6);
      }
      for (const x of [-3.2, 3.2])
        for (const z of [7, 9])
          a.box('queue-post', x, 0, z, 0.1, 1, 0.1, 'iron');
      for (const x of [-3.2, 3.2])
        a.box('queue-rail', x, 0.94, 8, 0.07, 0.07, 2, 'iron');
      // Two clerks' rooms west, the pass and wages room east.
      partition(
        a,
        'z',
        -2.6,
        -hd + 0.3,
        2.3,
        [
          [-9, 2.4],
          [-1.6, 2.4],
        ],
        'render',
        { dado: 'timber' },
      );
      partition(a, 'x', -5.4, -hw + 0.3, -2.7, [], 'render', {
        dado: 'timber',
      });
      partition(a, 'z', 2.6, -hd + 0.3, 2.3, [[-4.6, 3]], 'render', {
        dado: 'timber',
        glazed: true,
      });
      putAll(a, [
        ['desk', -6.6, -2, 0],
        ['stool', -6.6, -3.1],
        ['bookcase', -9.4, -4.2, 1],
        ['bookcase', -9.4, -3, 1],
        ['locker', -4, -4.9, 0],
        ['desk', -6.6, -8.6, 0],
        ['stool', -6.6, -9.8],
        ['shelves', -9.2, -10.6, 1],
        ['shelves', -9.2, -9.2, 1],
        ['trash-can', -8.6, -6.4],
        ['desk', 7, -1.4, 1],
        ['desk', 7, -5.2, 1],
        ['desk', 7, -9, 1],
        ['stool', 8.2, -1.4],
        ['stool', 5.6, -5.6],
        ['stool', 8.2, -9],
        ['locker', 4, -11.2],
        ['locker', 5.1, -11.2],
        ['locker', 6.2, -11.2],
        ['carton', -5.6, 4.6, 0, 1.02],
        ['carton', 6.4, 4.6, 1, 1.02],
        ['rubbish-bag', 8.8, 0.8],
        ['carton', 4, 0.6],
        ['carton', 4.4, 1.2, 1],
      ]);
      floorMarks(a, [
        [0, 7, 3, 6, 'arrow'],
        [6, -4, 5, 5, 'damp'],
        [-6, -8, 4, 4, 'bills'],
        [0, 4.4, 4, 3, 'bills'],
      ]);
      notice(a, 'left', -hw + 0.3, 8, 2.6, 'TRAM 3 / RAIL / WORKS PASSES', 4);
      a.face('front', 2.5).text(-5.4, 3.15, 3.4, 0.4, 'PASSES', {
        plate: true,
      });
      a.face('front', 2.5).text(5.4, 3.15, 3.4, 0.4, 'WAGES', { plate: true });
    },
  },
  {
    room: 'bracken-tenement',
    purpose: 'COMMON LODGING',
    build(a, hw, hd) {
      // A corridor with three rooms off it, and the family flat by the stairs.
      partition(
        a,
        'z',
        2.5,
        -9.2,
        hd - 0.3,
        [
          [-6, 2.4],
          [0.4, 2.6],
          [8.6, 2.4],
        ],
        'render',
        { dado: 'timber' },
      );
      partition(a, 'x', -3, 2.6, hw - 0.3, [], 'render', { dado: 'timber' });
      partition(a, 'x', 4.4, 2.6, hw - 0.3, [[11, 2.4]], 'render', {
        dado: 'timber',
      });
      partition(a, 'x', 5, -hw + 0.3, -2.7, [[-5, 2.6]], 'render', {
        dado: 'timber',
      });
      partition(a, 'z', -2.6, 5.1, hd - 0.3, [], 'render', { dado: 'timber' });
      // Dormitory.
      for (const z of [6.2, 9, 11.8]) bed(a, 12.6, z, 'x');
      for (const x of [5.2, 7.4, 9.6]) bed(a, x, 12.4);
      // Shared kitchen: range, sink run and one long table.
      a.box('range', 12.6, 0, -1.2, 1.4, 0.95, 1.8, 'iron');
      a.box('flue', 13.1, 0.95, -1.2, 0.26, 7, 0.26, 'iron');
      counter(a, 13, 2.2, 0.9, 3, 0.95, 'render');
      table(a, 7.6, 0.6, 3.2, 0.9);
      bench(a, 7.6, -0.6, 2.8);
      bench(a, 7.6, 1.8, 2.8);
      // Barricaded room: the bed frames went against the door.
      bed(a, 4.4, -7.4, 'x');
      table(a, 5.6, -5.8, 0.8, 2);
      putAll(a, [
        ['locker', 3.2, -4.3, 1],
        ['locker', 8.4, -8.2, 0],
        ['tote', 12.6, -7.6],
        ['carton', 11.6, -8.2, 1],
        ['long-crate', 12.8, -4.4, 1],
        ['locker', 3.4, 5, 0],
        ['locker', 4.6, 5, 0],
        ['locker', 5.8, 5, 0],
        ['carton', 11, 11.4],
        ['steel-case', 8.5, 13.2, 1],
        ['can', 7, 0.6, 0, 0.78],
        ['can', 8.4, 0.4, 0, 0.78],
        ['lpg', 11.4, -2.4],
        ['bookcase', 9, -2.7, 0],
        ['trash-can', 10.8, 3.8],
        ['desk', -6, 12.6, 2],
        ['stool', -6, 11.6],
        ['bookcase', -13.4, 11, 1],
        ['locker', -3.2, 8, 1],
        ['stove', -12.8, 6.2],
        ['toolbox', -5.6, 12.7, 0, 0.78],
        ['rubbish-bag', -3.3, 13],
      ]);
      bed(a, -12.6, 13, 'x');
      bed(a, -12.6, 8.8, 'x');
      table(a, -8.6, 8.6, 1.6, 0.9);
      bench(a, -8.6, 9.6, 1.4);
      floorMarks(a, [
        [7.6, 0.6, 5, 4, 'damp'],
        [0, -4, 3, 3, 'bills'],
        [3, -6, 2.4, 2.4, 'crack'],
        [-8, 9, 5, 5, 'damp'],
      ]);
      notice(a, 'right', -hw + 0.3, -9, 2.4, 'QUIET AFTER SECOND SHIFT', 3.6);
    },
  },
  {
    room: 'communal-workshop',
    purpose: 'CANTEEN AND WASHING',
    windows: [['east', 5.2]],
    build(a, hw, hd) {
      // Servery across the north, tables in the middle, wash room south-west.
      partition(
        a,
        'x',
        -5.4,
        -hw + 0.3,
        hw - 0.3,
        [
          [0, 4],
          [-11.4, 2.4],
        ],
        'render',
        { dado: 'steel', h: 3.4 },
      );
      counter(a, -6, -4.6, 6.4, 0.8, 1, 'steelPale');
      counter(a, 6.4, -4.6, 7, 0.8, 1, 'steelPale');
      for (const x of [-8.6, -6.4])
        a.box('boiling-pan', x, 0, -10.6, 1.6, 1.1, 1.3, 'steel');
      a.box('range', 6, 0, -10.8, 3.4, 0.95, 1.2, 'iron');
      a.box('hood', 6, 2.7, -10.9, 3.8, 0.9, 1.4, 'steelPale');
      a.trim('box', 6, 3.6, -11.2, 0.9, 5, 0.8, 'steelPale', { tier: 1 });
      counter(a, 10.8, -8.4, 2.4, 0.9, 0.95, 'timber');
      for (const [x, z] of [
        [-5.4, -1],
        [5.4, -1],
        [9.8, -1],
        [5.4, 3.4],
        [9.8, 3.4],
        [5.4, 7.8],
      ] as const) {
        table(a, x, z, 3, 0.8);
        bench(a, x, z - 0.9, 2.8);
        bench(a, x, z + 0.9, 2.8);
      }
      partition(a, 'z', -3.4, 2.6, hd - 0.3, [[6, 2.6]], 'render', {
        dado: 'plate',
      });
      partition(a, 'x', 2.6, -hw + 0.3, -3.5, [], 'render', { dado: 'plate' });
      for (const x of [-12, -10, -8]) {
        a.mass('copper', 'cylinder', x, 0, 4.2, 1.3, 1.03, 1.3, 'rust');
        a.trim('cylinder', x, 1.03, 4.2, 1.4, 0.08, 1.4, 'timber', { tier: 2 });
      }
      a.box('mangle', -12.6, 0, 8, 1, 1.3, 1.6, 'iron');
      for (const z of [7.4, 9.2]) {
        a.bar([-hw + 0.3, 3.4, z], [-3.5, 3.35, z], 0.03, 'iron', { tier: 2 });
        for (const [i, x] of [-11, -8.8, -6].entries())
          a.trim(
            'box',
            x,
            2.66 + i * 0.05,
            z,
            1.1,
            0.72 - i * 0.05,
            0.03,
            'render',
            { tier: 2, tone: 0.8 + i * 0.1 },
          );
      }
      for (const z of [10.8]) table(a, -8.6, z, 3, 0.9);
      putAll(a, [
        ['tote', -8.8, 10.8, 0, 0.78],
        ['trolley', -4.6, 9.8],
        ['trolley', 11.8, -2.6, 1],
        ['shelves', -2.9, -11.4],
        ['shelves', 3, -11.4],
        ['locker', 12.9, 8, 3],
        ['locker', 12.9, 9.1, 3],
        ['locker', 12.9, 10.2, 3],
        ['trash-can', 2.7, 10.6],
        ['can', 5, -1, 0, 0.78],
        ['can', 10.4, 3.4, 0, 0.78],
        ['can', 5.8, 7.8, 0, 0.78],
        ['carton', 8, -4.6, 0, 1.06],
        ['carton', 9, -9.9],
        ['cement-bag', 12.2, -10.8],
        ['cement-bag', 12.2, -10.8, 1, 0.2],
        ['lpg', 8.4, -11.2],
      ]);
      floorMarks(a, [
        [-8.6, 6.4, 7, 6, 'damp'],
        [6, -9, 6, 4, 'oilB'],
        [-7, 6.4, 1, 1, 'grille'],
      ]);
      a.face('front', -5.3).text(6.4, 2.75, 4, 0.5, 'ONE LADLE PER CARD', {
        plate: true,
      });
    },
  },
  {
    room: 'freight-depot',
    purpose: 'GOODS SORTING',
    windows: [['west', 4.6]],
    build(a, hw, hd) {
      // Three pallet racks east, the clerk's booth north-west, scale by the door.
      for (const x of [5, 8.4, 11.8])
        for (const y of [0.12, 1.6, 3.1]) {
          a.box('rack-shelf', x, y, 0.6, 1.2, 0.1, 9.6, 'timber');
          if (y > 0.2) continue;
          for (const z of [-4.1, 0.6, 5.3])
            for (const s of [-0.55, 0.55])
              a.box('rack-post', x + s, 0, z, 0.1, 4.2, 0.1, 'rust');
        }
      putAll(a, [
        ['long-crate', 5, -3, 0, 0.22],
        ['war-crate', 5, -1.2, 0, 0.22],
        ['crate', 5, 2.4, 0, 0.22],
        ['tote', 5, 3.8, 1, 0.22],
        ['carton', 5, -2.6, 0, 1.7],
        ['carton', 5, -1.9, 1, 1.7],
        ['steel-case', 5, 1.4, 0, 1.7],
        ['tote', 5, 4, 1, 1.7],
        ['crate', 8.4, -3, 0, 0.22],
        ['crate', 8.4, -0.4, 0, 0.22],
        ['drum', 8.4, 2, 0, 0.22],
        ['drum', 8.4, 3, 0, 0.22],
        ['tote', 8.4, -3, 1, 1.7],
        ['steel-case', 8.4, 0.4, 0, 1.7],
        ['crate', 11.8, -2, 0, 0.22],
        ['long-crate', 11.8, 0.8, 0, 0.22],
        ['tote', 11.8, 3.4, 1, 1.7],
        ['forklift', 3, 5.9, 1],
        ['pallet', -3.6, 5.6],
        ['pallet', -3.6, 5.6, 0, 0.15],
        ['pallet', -3.6, 5.6, 0, 0.3],
        ['hand-truck', -2.7, 2.8, 1],
        ['desk', -8.8, -5.6, 2],
        ['stool', -8.8, -4.6],
        ['bookcase', -12.4, -5.2, 1],
        ['locker', -6, -8, 0],
        ['trolley', -5, 1.6, 1],
      ]);
      partition(a, 'x', -2.6, -hw + 0.3, -4.8, [[-6.6, 2.4]], 'corrugated', {
        glazed: true,
        h: 3.4,
      });
      partition(a, 'z', -4.8, -hd + 0.3, -2.5, [], 'corrugated', {
        glazed: true,
        h: 3.4,
      });
      // Platform scale with a crushed crate still on it.
      a.box('scale', -8.6, 0, 1.4, 2.6, 0.16, 2.2, 'plate');
      a.box('scale-column', -10.2, 0, 1.4, 0.4, 1.7, 0.5, 'iron');
      put(a, 'crate', -8.6, 1.4, { y: 0.16 });
      // Sorting belt: from the west dock to the racks.
      put(a, 'conveyor', -8.4, 6.6, {});
      put(a, 'carton', -9.4, 6.6, { y: 1.1 });
      put(a, 'war-crate', -7.4, 6.6, { y: 1.1 });
      floorMarks(a, [
        [6.7, 6.8, 1.6, 1.6, 'arrow'],
        [3, 2, 3, 3, 'oilA'],
        [-8.6, 1.4, 4, 4, 'hazard'],
      ]);
      notice(
        a,
        'left',
        -hw + 0.3,
        -1.4,
        3.3,
        'LINES A TO F / WEIGH FIRST',
        3.6,
      );
    },
  },
  {
    room: 'signal-control',
    purpose: 'SIGNAL FRAME ROOM',
    build(a, hw, hd) {
      // Lever frame along the east windows, relays west, a cot for the night man.
      a.box('lever-frame', 7.4, 0, 0, 1.1, 0.85, 7.4, 'iron');
      for (let i = 0; i < 18; i++) {
        const z = -3.4 + i * 0.4,
          lean = i % 5 === 2 ? 0.35 : -0.12;
        a.box(
          'lever',
          7.4 + lean,
          0.85,
          z,
          0.06,
          1.05,
          0.06,
          i % 4 ? 'steelPale' : 'rust',
        );
      }
      a.box('block-shelf', 11.2, 1.9, 0, 0.5, 0.1, 7, 'timber');
      for (let i = 0; i < 6; i++) {
        a.box(
          'block-instrument',
          11.2,
          2,
          -3 + i * 1.2,
          0.42,
          0.55,
          0.6,
          'timber',
        );
        a.face('left', -10.99).decal(-3 + i * 1.2, 2.1, 0.32, 0.32, 'ring', {
          tier: 2,
          out: 0.02,
        });
      }
      a.bar([11.7, 1.5, -3.4], [11.2, 1.92, -3.4], 0.08, 'iron', { tier: 2 });
      a.bar([11.7, 1.5, 3.4], [11.2, 1.92, 3.4], 0.08, 'iron', { tier: 2 });
      partition(a, 'z', -4.4, -hd + 0.3, hd - 0.3, [[0, 3]], 'timber', {
        glazed: true,
        h: 3.4,
      });
      putAll(a, [
        ['electrical-cabinet', -6.4, -5.2],
        ['electrical-cabinet', -7.8, -5.2],
        ['electrical-cabinet', -9.2, -5.2],
        ['gauge-board', -11.3, -2.2, 1],
        ['gauge-board', -11.3, 0, 1],
        ['desk', 3.8, -4.6, 0],
        ['stool', 3.8, -3.6],
        ['stove', 3.2, 4.8],
        ['locker', 4.6, 5.3, 2],
        ['locker', 5.7, 5.3, 2],
        ['can', 4.2, -4.6, 0, 0.78],
        ['toolbox', -8, 2.4],
        ['cable-tray', -7, 0.6, 1],
        ['stepladder', -5.6, 4.8, 1],
      ]);
      bed(a, -10.4, 4.6, 'x');
      floorMarks(a, [
        [6, 0, 3, 5, 'bills'],
        [-8, -3.6, 3, 2.4, 'scorch'],
      ]);
      // Route diagram for the yard, drawn on the wall over the desk.
      a.box('route-diagram', 9, 2, 0.37 - hd, 5, 1.5, 0.12, 'steelPale');
      const f = a.face('back', 0.31 - hd);
      for (const [y, w, u] of [
        [2.4, 4.4, -9],
        [2.75, 4, -9.1],
        [3.1, 3, -8.6],
      ] as const)
        f.trim(u, y, w, 0.05, 0.15, 'rust', { tier: 2 });
    },
  },
  {
    room: 'vale-pump-house',
    purpose: 'MAIN SUCTION PUMPS',
    windows: [['west', 9.4]],
    build(a, hw) {
      // Three pump sets on plinths feed one header along the west wall.
      for (const z of [-9, -1.6, 5.8]) {
        a.box('plinth', -7.4, 0, z, 6, 0.34, 3.2, 'concreteDark');
        put(a, 'pump-set', -7, z, { y: 0.34, scale: 1.55, tint: 0.35 });
        a.mass('suction', 'cylinderX', -11, 0.5, z, 2.6, 0.7, 0.7, 'steel');
        a.trim('ball', -12.5, 0.46, z, 0.95, 0.95, 0.95, 'rust', { tier: 1 });
        put(a, 'valve', -4, z + 2, { tint: 0.6 });
      }
      a.box('header', -12.7, 0.3, -1.6, 0.9, 0.9, 19.4, 'steel');
      for (const z of [-10, -5.4, 2, 7])
        a.box('saddle', -12.7, 0, z, 1.2, 0.3, 0.5, 'concrete');
      a.pipe(
        [
          [-12.7, 2.7, -10.8],
          [-12.7, 8.5, -10.8],
          [-12.7, 8.5, -14.6],
        ],
        0.5,
        'steel',
        { tier: 1 },
      );
      a.box('riser', -12.7, 1.2, -10.8, 0.52, 1.6, 0.52, 'steel');
      // East: standby boiler, strainers and the attendant's desk.
      put(a, 'pressure-vessel', 9.6, -9.6, { tint: 0.4 });
      put(a, 'heat-exchanger', 6, -9.4, { tint: 0.7 });
      putAll(a, [
        ['valve-station', 11.6, -3.6, 3],
        ['valve-station', 11.6, -1, 3],
        ['gauge-board', 13.3, 2, 3],
        ['gauge-board', 13.3, 4.2, 3],
        ['desk', 10.4, 3.2, 1],
        ['stool', 9.2, 3.2],
        ['pipe-loop', 5.6, 0.8, 1],
        ['toolbox', 5.4, 9.6],
        ['tool-chest', 12.9, 7, 3],
        ['stepladder', 4.6, -5.6],
        ['pipe', 12.9, 11.4],
        ['curved-pipe', 7.2, 13.4],
        ['drum', 4, 13.2],
        ['drum', 4.8, 13.3],
        ['jerrycan', -4.4, -11.6],
        ['locker', -4, -14.2],
        ['locker', -5.1, -14.2],
      ]);
      // Flooded inspection bay behind a kerb, pump parts laid out on a tarp.
      for (const [x, z, w, d] of [
        [8, 7.2, 5, 0.2],
        [8, 11.4, 5, 0.2],
        [5.5, 9.3, 0.2, 4],
        [10.5, 9.3, 0.2, 4],
      ] as const)
        a.box('kerb', x, 0, z, w, 0.22, d, 'concreteDark');
      floorMarks(a, [
        [8, 9.3, 5, 4, 'damp'],
        [-7.4, -5.2, 5, 4, 'oilA'],
        [-7.4, 2, 5, 4, 'damp'],
        [0, -12, 1, 1, 'grille'],
        [0, 12, 1, 1, 'grille'],
      ]);
      notice(a, 'right', -hw + 0.3, -4.2, 3, 'No 2 SET CONDEMNED', 3.4);
    },
  },
  {
    room: 'compressor-house',
    purpose: 'WORKS AIR SUPPLY',
    windows: [['east', 6.6]],
    build(a, hw, hd) {
      // Two pairs of compressors, receivers along the west wall, switchroom east.
      for (const x of [-4.6, 4.8])
        for (const z of [-5.6, 2.2]) {
          a.box('bed', x, 0, z, 4.8, 0.3, 3, 'concreteDark');
          put(a, 'compressor', x, z, {
            y: 0.3,
            scale: 1.3,
            quarter: z > 0 ? 2 : 0,
            tint: 0.4,
          });
        }
      for (const z of [-7.6, -4.4, -1.2, 2])
        put(a, 'vertical-boiler', -11.2, z, { scale: 0.95, tint: 0.5 });
      a.pipe(
        [
          [-11.2, 4.4, -7.6],
          [-11.2, 5.4, -7.6],
          [-11.2, 5.4, 2],
          [-11.2, 4.4, 2],
        ],
        0.3,
        'steelPale',
        { tier: 1 },
      );
      a.pipe(
        [
          [-4.6, 3, -5.6],
          [-4.6, 5.4, -5.6],
          [-11.2, 5.4, -5.6],
        ],
        0.26,
        'steelPale',
        { tier: 2 },
      );
      a.pipe(
        [
          [-4.6, 3, 2.2],
          [-4.6, 5.4, 2.2],
          [-11.2, 5.4, 1.9],
        ],
        0.26,
        'steelPale',
        { tier: 2 },
      );
      partition(a, 'z', 7.8, -hd + 0.3, 3.8, [[0, 2.6]], 'plate', {
        glazed: true,
      });
      partition(a, 'x', 3.8, 7.7, hw - 0.3, [], 'plate');
      putAll(a, [
        ['electrical-cabinet', 12.3, -9.6, 3],
        ['electrical-cabinet', 12.3, -8.2, 3],
        ['electrical-cabinet', 12.3, -6.8, 3],
        ['electrical-cabinet', 12.3, -5.4, 3],
        ['transformer', 10, 2.4],
        ['generator', 10, -10],
        ['desk', 4.6, 8, 0],
        ['stool', 4.6, 9],
        ['locker', 7, 10.3, 2],
        ['locker', 8.1, 10.3, 2],
        ['drum', -11.8, 6],
        ['drum', -11.8, 6.8],
        ['drum', -11, 6.4],
        ['tool-cart', -7, 7.4],
        ['toolbox', -5.6, 7.6],
        ['air-compressor', -9.8, 9, 1],
        ['hand-truck', -3.4, 9.6],
      ]);
      floorMarks(a, [
        [-4.6, 0, 5, 3, 'oilA'],
        [4.8, -2, 5, 3, 'oilB'],
        [10.4, 0, 3, 3, 'scorch'],
      ]);
      notice(a, 'right', -hw + 0.3, -8, 3.2, 'BLEED RECEIVERS EACH SHIFT', 4);
    },
  },
  {
    room: 'ash-control',
    purpose: 'ASH PLANT CONTROL',
    windows: [['west', 3.4]],
    build(a, hw, hd) {
      console(a, 4.6, -1.8, 4, 'back');
      console(a, 4.6, 2, 4, 'front');
      putAll(a, [
        ['gauge-board', 3.4, -5.4],
        ['gauge-board', 5.3, -5.4],
        ['electrical-cabinet', 7.3, 0, 3],
        ['stool', 4, -3],
        ['stool', 5.4, 3.3],
        ['locker', -7.2, -3.4, 1],
        ['locker', -7.2, -2.3, 1],
        ['locker', -7.2, -1.2, 1],
        ['locker', -7.2, -0.1, 1],
        ['bookcase', 3.4, 5.4, 2],
        ['trash-can', 7, 4.8],
        ['can', 3.6, -1.7, 0, 1.24],
        ['cart', -4.6, 4.2, 1],
        ['toolbox', -6.4, 5],
      ]);
      // Dust lock: wash trough and benches behind a screen.
      partition(a, 'z', -2.8, -hd + 0.3, 1.8, [[-0.3, 2.6]], 'concreteDark', {
        dado: 'plate',
      });
      a.box('trough', -5, 0, -5.2, 3.6, 0.85, 0.7, 'steelPale');
      a.pipe(
        [
          [-6.6, 1.5, -5.62],
          [-3.4, 1.5, -5.62],
        ],
        0.08,
        'iron',
        { tier: 2, joint: 0 },
      );
      bench(a, -5.2, -2.6, 1.8);
      floorMarks(a, [
        [-5, -4, 3.4, 2.4, 'damp'],
        [4.6, 0, 4, 3, 'soot'],
        [0, 4, 3, 3, 'soot'],
      ]);
      notice(a, 'back', 0.3 - hd, -5, 2.4, 'WASH BEFORE THE STAIRS', 2.8);
    },
  },
  {
    room: 'north-light-warehouse',
    purpose: 'PATTERN AND MOULD STORE',
    windows: [
      ['west', -18.6],
      ['west', 21],
    ],
    build(a, hw, hd) {
      // North: drawing office. Middle: pattern racks. South: moulding floor.
      partition(a, 'x', -20, -hw + 0.3, hw - 0.3, [[0, 4]], 'timber', {
        glazed: true,
        dado: 'plate',
      });
      partition(a, 'z', 3, -hd + 0.3, -20.1, [[-23, 2.4]], 'timber', {
        glazed: true,
      });
      putAll(a, [
        ['desk', -7, -26.8],
        ['desk', -7, -23.6],
        ['stool', -7, -25.7],
        ['stool', -7, -22.6],
        ['bookcase', -10.4, -28, 1],
        ['bookcase', -10.4, -26.8, 1],
        ['desk', 7.6, -26.6, 1],
        ['stool', 6.4, -26.6],
        ['locker', 10.3, -22, 3],
        ['locker', 10.3, -23.1, 3],
        ['shelves', 5.4, -29.4],
        ['shelves', 6.6, -29.4],
      ]);
      for (const z of [-15, -9, 2.4, 8.4])
        for (const x of [5, 9]) {
          for (const y of [0.1, 1.5, 2.9])
            a.box('pattern-shelf', x, y, z, 1.1, 0.1, 4.6, 'timber');
          for (const s of [-2.2, 2.2])
            a.box('pattern-frame', x, 0, z + s, 1.1, 3.6, 0.12, 'timber');
        }
      putAll(a, [
        ['valve', 5, -16, 0, 0.2],
        ['rim', 5, -14.4, 0, 1.6],
        ['valve', 9, -14.4, 1, 0.2],
        ['tote', 9, -9.8, 1, 0.2],
        ['tire', 5, -9.6, 0, 0.2],
        ['carton', 5, -8, 0, 1.6],
        ['valve', 9, 1.6, 0, 0.2],
        ['carton', 9, 3, 0, 1.6],
        ['tote', 5, 2.2, 1, 0.2],
        ['war-crate', 5, 8.8, 0, 0.2],
        ['steel-case', 9, 8, 0, 1.6],
        ['trolley', 7, -4, 0],
        ['stepladder', 7, 5.4, 0],
        ['hand-truck', 3.2, -3.2, 1],
      ]);
      // Moulding boxes in rows, one lifted and never lowered.
      for (const [i, z] of [15.4, 18.2, 21, 23.8].entries())
        for (const x of [4.6, 7.4]) {
          a.box('drag', x, 0, z, 2, 0.45, 1.6, 'rust');
          if ((i + x) % 3 > 1) a.box('cope', x, 0.45, z, 2, 0.4, 1.6, 'iron');
          else
            a.trim('box', x, 0.45, z, 1.7, 0.06, 1.3, 'concreteDark', {
              tier: 2,
            });
        }
      put(a, 'ladle', -6.6, 24.6, { tint: 0.3 });
      put(a, 'forge', -8.6, 14.6, { quarter: 1, tint: 0.5 });
      put(a, 'press', -8.6, 9.6, { quarter: 1 });
      put(a, 'rubble', -8.4, 19.6, { tint: 0.2 });
      for (const z of [-14, -6, 2]) {
        counter(a, -9.6, z, 1, 3);
        put(a, 'toolbox', -9.6, z + 0.8, { y: 1.01, quarter: 1 });
      }
      putAll(a, [
        ['loft-stair', -8, -18.8],
        ['tool-cart', -7.6, -10, 1],
        ['cart', -4, 16.6],
        ['gas-cylinder', -10.4, 5.4],
        ['gas-cylinder', -10.4, 5.9],
        ['pallet', 8, 28],
        ['crate', 8, 28, 0, 0.15],
        ['pallet', 5.8, 28],
      ]);
      floorMarks(a, [
        [6, 19.6, 6, 11, 'scorch'],
        [-7, 17, 5, 8, 'soot'],
        [0, 13, 4, 1, 'hazard'],
        [-6, -10, 5, 5, 'oilA'],
      ]);
      notice(
        a,
        'left',
        -hw + 0.3,
        -6,
        2.6,
        'PATTERNS OUT BY SIGNATURE ONLY',
        4.4,
      );
    },
  },
  {
    room: 'vesper-control',
    purpose: 'FURNACE CONTROL ROOM',
    windows: [['east', 7]],
    build(a, hw, hd) {
      // West: the operators' desk, two ranks deep, facing the instrument wall.
      console(a, -7, -3.4, 6, 'back');
      console(a, -7, 1.4, 6, 'back');
      for (const x of [-10.6, -8.6, -6.6, -4.6])
        put(a, 'gauge-board', x, -10.2, { tint: 0.4 });
      putAll(a, [
        ['stool', -9, -1.9],
        ['stool', -5.4, -1.7],
        ['stool', -7, 2.8],
        ['can', -8, 1.5, 0, 1.24],
        ['bookcase', -12.4, 4.6, 1],
        ['bookcase', -12.4, 5.8, 1],
      ]);
      // East: switchgear with one burnt-out panel, and the shutdown station.
      for (const [i, z] of [-9, -7.6, -6.2, -4.8, -3.4].entries())
        put(a, 'electrical-cabinet', 7, z, { quarter: 3, tint: i / 5 });
      put(a, 'transformer-bank', 10.6, -8, { quarter: 1, tint: 0.4 });
      a.box('shutdown-pillar', 4, 0, 0.8, 0.9, 1.5, 0.6, 'steel');
      a.trim('box', 4, 1.5, 0.8, 1, 0.1, 0.7, 'rust', { tier: 2 });
      a.box('shutdown-lever', 4.2, 1.6, 0.8, 0.08, 0.7, 0.08, 'rust');
      a.at(4, 0, 0.8)
        .face('left', 0.45)
        .decal(0, 0.8, 0.5, 0.5, 'cross', { tier: 2 });
      // South-east: relay room turned shelter for whoever stayed.
      partition(a, 'z', 4.4, 4, hd - 0.3, [[8.4, 2.4]], 'concrete', {
        dado: 'plate',
      });
      partition(a, 'x', 4, 4.3, hw - 0.3, [], 'concrete', { dado: 'plate' });
      bed(a, 11.4, 4.9, 'x');
      bed(a, 11.4, 9.8, 'x');
      putAll(a, [
        ['site-generator', 8.4, 9.8],
        ['jerrycan', 7.6, 9.9],
        ['carton', 9.6, 5],
        ['tote', 6, 5, 1],
        ['stove', 6.2, 9.8],
        ['locker', -4, 10.3, 2],
        ['locker', -5.1, 10.3, 2],
        ['locker', -6.2, 10.3, 2],
        ['desk', -9.8, 9.6, 2],
        ['stool', -9.8, 8.6],
      ]);
      bench(a, -5.2, 9, 2.6);
      floorMarks(a, [
        [7, -5.6, 4, 5, 'scorch'],
        [-7, -1, 6, 4, 'bills'],
        [4, 0.8, 3, 3, 'hazard'],
      ]);
      a.face('right', 0.3 - hw).text(
        0,
        3,
        5,
        0.6,
        'HOLD BLAST AT 4 / NO EXCEPTIONS',
        { plate: true, out: 0.26 },
      );
    },
  },
];
const SILL = 0.9,
  HEAD = 3.4,
  WIDTH = 2.6;
/** Furnish every enterable room and reserve the ground outside its windows. */
export function fitRooms(k: LevelKit) {
  for (const { room: id, build, windows } of FITOUTS) {
    const room = k.level.rooms!.find((r) => r.id === id)!,
      { min, max } = room.bounds,
      a = new Arch(
        k,
        `${id}/fitout`,
        room.zone,
        (min.x + max.x) / 2,
        (min.z + max.z) / 2,
      );
    build(a, (max.x - min.x) / 2, (max.z - min.z) / 2);
    for (const [i, [side, at]] of (windows ?? []).entries()) {
      const s = side === 'east' ? 1 : -1,
        x = s > 0 ? max.x : min.x;
      k.level.routes!.push({
        id: `${id}/window-${i}`,
        zone: room.zone,
        width: WIDTH,
        ceiling: HEAD - SILL,
        kind: 'jump',
        points: [v(x + s * 2.4, 0, a.z + at), v(x - s * 1.6, 0, a.z + at)],
        shortcut: true,
      });
    }
  }
}
/** Cut the passable windows. Runs last, once every facade has been drawn, and
 * takes away only what hangs in the opening itself. */
export function openWindows(k: LevelKit) {
  const level = k.level;
  for (const { room: id, windows } of FITOUTS)
    for (const [side, at] of windows ?? []) {
      const s = side === 'east' ? 1 : -1,
        z =
          (level.rooms!.find((r) => r.id === id)!.bounds.min.z +
            level.rooms!.find((r) => r.id === id)!.bounds.max.z) /
            2 +
          at,
        wallId = `${id}/side-${s}`,
        index = level.solids!.findIndex(
          (q) =>
            q.id.startsWith(wallId) &&
            q.size.y > HEAD &&
            Math.abs(q.position.z - z) < q.size.z / 2 - WIDTH / 2,
        ),
        wall = level.solids![index]!,
        box = level.colliders.find((c) => c.id === wall.id)!,
        { x } = wall.position,
        z0 = box.min.z,
        z1 = box.max.z,
        height = box.max.y;
      // The first piece keeps the wall's name, so whatever refers to it still works.
      const pieces: [string, number, number, number, number][] = [
        [wall.id, z0, z - WIDTH / 2, 0, height],
        [`${wallId}/beyond-${at}`, z + WIDTH / 2, z1, 0, height],
        [`${wallId}/sill-${at}`, z - WIDTH / 2, z + WIDTH / 2, 0, SILL],
        [`${wallId}/head-${at}`, z - WIDTH / 2, z + WIDTH / 2, HEAD, height],
      ];
      level.solids!.splice(index, 1);
      level.colliders.splice(level.colliders.indexOf(box), 1);
      for (const [name, a, b, lo, hi] of pieces) {
        const size = v(wall.size.x, hi - lo, b - a),
          middle = (a + b) / 2;
        level.solids!.push({
          ...wall,
          id: name,
          position: v(x, lo + size.y / 2, middle),
          size,
          colliderIds: [name],
        });
        level.colliders.push({
          ...box,
          ...boxBounds(x, lo, middle, size.x, size.y, size.z),
          id: name,
          visualId: name,
          wallRunnable: box.wallRunnable && size.z > 6 && lo === 0,
          mantleable: hi === SILL,
        });
      }
      level.skins = level.skins!.filter((skin) => {
        if (Math.abs(skin.position.x - x) >= 1.6) return true;
        const b = matrixBounds(skinMatrix(skin));
        return !(
          Math.max(Math.abs(b.min.x - x), Math.abs(b.max.x - x)) < 1.6 &&
          b.max.z > z - WIDTH / 2 + 0.05 &&
          b.min.z < z + WIDTH / 2 - 0.05 &&
          b.max.y > SILL + 0.12 &&
          b.min.y < HEAD - 0.05
        );
      });
      // Splintered frame round the hole, clear of anyone climbing through.
      const frame = new Arch(k, `${id}/window-${at}`, wall.zone, x, z);
      for (const u of [-1, 1])
        frame.trim(
          'box',
          0,
          SILL,
          u * (WIDTH / 2 + 0.05),
          0.68,
          HEAD - SILL,
          0.14,
          'iron',
          { tier: 1 },
        );
      frame.trim('box', 0, HEAD - 0.06, 0, 0.68, 0.14, WIDTH + 0.2, 'iron', {
        tier: 1,
      });
    }
}
