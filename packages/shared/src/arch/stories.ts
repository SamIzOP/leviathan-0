import type { Level } from '../level';
import { v, type LevelKit } from '../level-kit';
import { free, nearRoute, onGround } from '../foundry-space';
import { Arch, type Turn } from './builder';
import type { FinishName } from './finishes';
import { bench, table } from './furniture';
import { put, putAll, type Row } from './props';
/** What people and machines left behind. Every scene is authored; only its
 * exact spot is found, as the nearest clear ground to where it belongs. */
interface Story {
  id: string;
  zone: string;
  /** Preferred centre, and the clear ground the scene needs (local x, z). */
  at: readonly [number, number];
  size: readonly [number, number];
  turn?: Turn;
  /** What a player can work out from it. */
  tells: string;
  rows?: readonly Row[];
  build?(a: Arch): void;
}
/** A works hauler that has stopped for good: legs splayed, lens dead. */
function hauler(a: Arch, x: number, z: number, finish: FinishName = 'iron') {
  a.box('hauler', x, 0.22, z, 1.2, 0.62, 2.1, finish);
  a.box('hauler-cowl', x, 0.84, z - 0.25, 0.86, 0.3, 1.25, 'rust');
  a.box('hauler-head', x, 0.1, z + 1.32, 0.62, 0.46, 0.56, 'steelPale');
  for (const s of [-1, 1])
    for (const t of [-0.75, 0.6]) {
      a.box('hauler-thigh', x + s * 1.05, 0.52, z + t, 0.9, 0.2, 0.2, 'steel');
      a.box('hauler-shin', x + s * 1.6, 0, z + t, 0.2, 0.86, 0.2, 'steel');
      a.box(
        'hauler-foot',
        x + s * 1.66,
        0,
        z + t + 0.12,
        0.36,
        0.14,
        0.6,
        'iron',
      );
      a.trim('cylinderX', x + s * 0.66, 0.42, z + t, 0.2, 0.42, 0.42, 'iron', {
        tier: 2,
      });
      a.trim('cylinderZ', x + s * 1.6, 0.5, z + t, 0.34, 0.34, 0.28, 'rust', {
        tier: 2,
      });
    }
  const face = a.at(x, 0, z).face('front', 1.6),
    side = a.at(x, 0, z).face('left', 0.6);
  face.shape('ring', 0, 0.2, 0.3, 0.3, 0.12, 'iron', { tier: 2 });
  for (const s of [-1, 1])
    a.bar(
      [x + s * 0.24, 0.42, z + 1.55],
      [x + s * 0.12, 0.04, z + 1.85],
      0.07,
      'steelPale',
      { tier: 2 },
    );
  for (const u of [-0.75, -0.55, -0.35])
    side.trim(u, 0.32, 0.09, 0.4, 0.05, 'iron', { tier: 2 });
  a.at(x, 0, z - 0.25)
    .face('left', 0.43)
    .text(0, 0.87, 0.8, 0.24, 'H-07', { out: 0.03 });
  a.stain(x + 0.4, 0, z + 1.9, 2, 1.6, 'oilB', { tier: 2 });
}
/** Four parallel gouges raked across a sheet of plate. */
function clawed(
  a: Arch,
  x: number,
  z: number,
  w: number,
  h: number,
  finish: FinishName = 'corrugatedDark',
) {
  a.box('clawed-sheet', x, 0, z, w, h, 0.16, finish);
  for (const s of [-1, 1])
    a.box(
      'sheet-stay',
      x + s * (w / 2 - 0.2),
      0,
      z - 0.5,
      0.12,
      0.9,
      0.84,
      'iron',
    );
  const lean = Math.min(0.9, w * 0.3);
  for (let i = 0; i < 4; i++) {
    const u = x - w * 0.18 + i * 0.22;
    a.bar(
      [u + lean, Math.min(h - 0.15, 2.2) - i * 0.09, z + 0.085],
      [u, 0.55 + i * 0.06, z + 0.085],
      0.045,
      'steelPale',
      { tier: 2 },
    );
  }
}
/** Hand-painted board on two short legs. */
function board(a: Arch, x: number, z: number, text: string, w = 2.4) {
  a.box('board', x, 0, z, w, 1.75, 0.12, 'timber');
  a.at(x, 0, z)
    .face('front', 0.06)
    .text(0, 1.1, w - 0.3, 0.42, text);
}
const burnt = (a: Arch, x: number, z: number, w: number, d: number) =>
  a.stain(x, 0, z, w, d, 'scorch');
const STORIES: readonly Story[] = [
  // Ravel Gate: the last evacuation, and the day the gate stopped opening.
  {
    id: 'last-queue',
    zone: 'entrance',
    at: [12, 34],
    size: [9, 5],
    tells: 'Families queued with their luggage; the queue broke and ran.',
    rows: [
      ['barrier', -3.2, -1.6],
      ['barrier', -1, -1.6],
      ['barrier', 1.2, -1.6],
      ['barrier', 3.4, -0.9, 1],
      ['war-crate', -3.6, 0.2],
      ['tote', -2.2, 0.3],
      ['carton', -1.2, 0.2],
      ['carton', -1.2, 0.2, 1, 0.31],
      ['rubbish-bag', 0, 0.5],
      ['cart', 1.4, 0.9, 1],
      ['tote', 0.1, 1.7, 1],
      ['long-crate', 2.7, 1.9],
    ],
  },
  {
    id: 'pass-checkpoint',
    zone: 'entrance',
    at: [-14, 60],
    size: [9, 5.4],
    tells: 'A guard post overrun from inside the works.',
    rows: [
      ['jersey-barrier', -2.4, 1.8],
      ['jersey-barrier', 2.6, 1.6, 0],
      ['desk', -2.6, -0.6],
      ['stool', -2.8, -1.7],
      ['floodlight', 3.4, -1.6],
      ['steel-case', -0.6, -1.4],
    ],
    build(a) {
      clawed(a, 1.2, -1.4, 2.6, 2.3);
      a.stain(0.2, 0, 0.8, 2.6, 2, 'scorch', { tier: 2 });
    },
  },
  {
    id: 'tram-shelter-camp',
    zone: 'entrance',
    at: [24, 68],
    size: [8, 5],
    tells: 'Someone waited weeks for a tram, burning the timetable boards.',
    rows: [
      ['stove', 0, 0.4],
      ['can', 0.8, 0.9],
      ['can', -0.7, 1.1],
      ['stool', 1.4, -0.2, 1],
      ['pallet', -2.6, 0.6],
      ['tarpaulin', -2.6, -1.4],
      ['jerrycan', 2.4, 0.8],
      ['war-crate', 2.8, -1.3],
    ],
    build(a) {
      bench(a, 0, -1.6, 2.4, 0.5);
      a.stain(0, 0, 0.4, 2.2, 2.2, 'soot', { tier: 2 });
    },
  },
  {
    id: 'gate-ram',
    zone: 'entrance',
    at: [-9, 24],
    size: [10, 6],
    tells: 'A lorry was driven at the gate barricade and burned there.',
    rows: [
      ['burnt-truck', -1.6, 0, 1],
      ['concrete-block', 2.6, -1.2, 1],
      ['concrete-block', 2.6, 0.7, 1],
      ['jersey-barrier', 3.9, 0, 1],
      ['tire', 0.6, 2.2],
      ['debris', 2.2, 2.3],
    ],
    build: (a) => burnt(a, -1.2, 0.2, 6, 5),
  },
  {
    id: 'stopped-hauler',
    zone: 'entrance',
    at: [18, 22],
    size: [7, 5],
    tells: 'The first machine through the gate; its crew cut its cables.',
    rows: [
      ['toolbox', 2.3, 1.6],
      ['welding-cart', 2.7, 0.2],
      ['barrier', -2.4, -1.9],
    ],
    build(a) {
      hauler(a, -0.4, 0);
      a.stain(-0.4, 0, 0, 4.6, 4.2, 'ring', { tier: 2 });
    },
  },
  // Bracken Tenements: ordinary life, interrupted.
  {
    id: 'wash-day',
    zone: 'tenements',
    at: [-150, 43],
    size: [9, 5],
    tells: 'Washing still on the line from the last ordinary Monday.',
    rows: [
      ['tote', -1.4, 1],
      ['tote', 0.2, 1.2, 1],
      ['trash-can', 3.2, 1.4],
    ],
    build(a) {
      for (const x of [-3.6, 3.6])
        a.box('line-post', x, 0, -0.6, 0.14, 2.6, 0.14, 'timber');
      a.trim('box', 0, 2.52, -0.6, 7.2, 0.04, 0.04, 'iron', { tier: 1 });
      for (const [x, w, drop, f] of [
        [-2.6, 1.2, 1.2, 'render'],
        [-1.1, 0.9, 0.8, 'steelPale'],
        [0.4, 1.4, 1.3, 'render'],
        [2.2, 1, 0.9, 'timber'],
      ] as const)
        a.box('washing', x, 2.5 - drop, -0.6, w, drop, 0.06, f);
    },
  },
  {
    id: 'street-table',
    zone: 'tenements',
    at: [-145, -17],
    size: [7, 6],
    tells: 'A street supper abandoned between courses.',
    rows: [
      ['stool', -1.6, 1.1],
      ['stool', 0.2, 1.2, 2],
      ['stool', 1.7, 1.1, 1],
      ['stool', -0.6, -1.2],
      ['stool', 1.2, -1.3, 1],
      ['can', -1, 0.1, 0, 0.76],
      ['can', 0.7, -0.1, 0, 0.76],
      ['carton', 1.3, 0.05, 1, 0.76],
    ],
    build: (a) => table(a, 0, 0, 3.6, 0.9),
  },
  {
    id: 'moving-out',
    zone: 'tenements',
    at: [-95, 8],
    size: [10, 6],
    tells: 'A van half loaded; the furniture never made it aboard.',
    rows: [
      ['van-wreck', -1.8, 0, 1],
      ['bookcase', 2, -1.7],
      ['desk', 2.6, 0.2, 1],
      ['long-crate', 1.6, 1.7, 1],
      ['carton', 3.8, 1.1],
      ['carton', 3.8, 1.8, 1],
      ['rubbish-bag', 3.7, -1.6],
    ],
  },
  {
    id: 'children-chalk',
    zone: 'tenements',
    at: [-175, -40],
    size: [7, 6],
    tells:
      'A pavement game chalked round a dud machine they were told to avoid.',
    rows: [
      ['tyre', -2.2, 1.6],
      ['tyre', -2.2, 1.6, 1, 0.61],
      ['road-barrier', 2.4, -2],
      ['road-barrier', 0.4, -2],
    ],
    build(a) {
      hauler(a, 1.2, 0, 'rust');
      a.stain(-1.9, 0, -0.4, 1.4, 1.4, 'ring', { tier: 2 });
      a.stain(-1.9, 0, 0.9, 0.9, 0.9, 'cross', { tier: 2 });
    },
  },
  {
    id: 'stair-barricade',
    zone: 'tenements',
    at: [-180, -10],
    size: [9, 5],
    tells: 'Residents stacked their furniture against something with claws.',
    rows: [
      ['desk', -2.4, -0.3],
      ['locker', -0.7, -0.4],
      ['bookcase', 0.6, -0.3],
      ['pallet', 2.1, 0.2],
      ['dumpster', 2.4, -1.3],
      ['war-crate', -2.2, 1],
      ['steel-case', 0.4, 1.1],
    ],
    build: (a) => clawed(a, -0.4, -1.6, 3.4, 2.4, 'timber'),
  },
  // Kainos Rail Yard: freight halted mid-shift.
  {
    id: 'spilled-load',
    zone: 'rail',
    at: [-100, -138],
    size: [10, 6],
    tells: 'A sling parted; the load was left where it fell.',
    rows: [
      ['long-crate', -3.4, 1.1, 1],
      ['war-crate', -1.8, 1.3],
      ['pallet', -0.2, 1.2],
      ['carton', 1, 0.9],
      ['carton', 1.5, 1.7, 1],
      ['debris', 3, 1.3],
      ['chain', 4.4, 0.4],
    ],
    build(a) {
      put(a, 'broken-container', 0, -1.5, { quarter: 1, tint: 0.3 });
    },
  },
  {
    id: 'track-gang',
    zone: 'rail',
    at: [-170, -228],
    size: [9, 5],
    tells: 'A track gang downed tools with two rails still to lay.',
    rows: [
      ['rebar-bundle', -1.4, -1.4, 1],
      ['rebar-bundle', -1.4, -0.4, 1],
      ['tool-chest', 2.4, -1.2],
      ['toolbox', 2.4, 0.2, 1],
      ['welding-cart', 3.4, 0.9, 1],
      ['winch', -2.4, 1.3],
      ['stool', 1.2, 1.4],
    ],
    build: (a) => board(a, 0.6, -2.1, 'ROAD CLOSED 6-9', 2.2),
  },
  {
    id: 'ambushed-forklift',
    zone: 'rail',
    at: [-190, -140],
    size: [8, 6],
    tells: 'A forklift driver tried to pin a machine against the crates.',
    rows: [
      ['forklift', -2.2, 0, 1],
      ['crate', 3, -1.2],
      ['crate', 3, 0],
      ['crate', 3, 1.2],
      ['crate', 3, -0.6, 0, 0.91],
      ['drum', -2.4, 2.2],
    ],
    build(a) {
      hauler(a.at(0.9, 0, 0, 1), 0, -0.4);
      a.stain(-1, 0, 2, 2.4, 1.6, 'oilA', { tier: 2 });
    },
  },
  {
    id: 'customs-search',
    zone: 'rail',
    at: [-165, -88],
    size: [8, 5],
    tells: 'Crates opened in haste: they were looking for spare parts.',
    rows: [
      ['open-container', 0, -1.1, 1],
      ['steel-case', -2.6, 1.3],
      ['steel-case', -1.4, 1.5, 1],
      ['long-crate', 0, 1.5],
      ['war-crate', 1.4, 1.2, 1],
      ['debris', 2.8, 1.3],
    ],
  },
  {
    id: 'signalman-post',
    zone: 'rail',
    at: [-76, -150],
    size: [6, 5],
    tells: 'A lookout kept watch here with a stove, a lamp and one chair.',
    rows: [
      ['stove', 1.2, 0.2],
      ['stool', 0, 0.4, 1],
      ['site-generator', -1.8, -0.9],
      ['jerrycan', -1.8, 0.2],
      ['jerrycan', -1.4, 0.7, 1],
      ['war-crate', 1.6, -1.4],
      ['lamp-post', -0.4, -1.6],
    ],
    build: (a) => a.stain(1.2, 0, 0.2, 1.8, 1.8, 'soot', { tier: 2 }),
  },
  // Vale Pump Works: the flood was fought and lost.
  {
    id: 'sandbag-line',
    zone: 'pumps',
    at: [-14, -148],
    size: [9, 5],
    tells: 'Sandbags against rising water, two courses short.',
    rows: [
      ...[-3, -2.2, -1.4, -0.6, 0.2, 1, 1.8].flatMap((x): Row[] => [
        ['cement-bag', x, -0.9, 1],
        ['cement-bag', x + 0.1, -0.9, 1, 0.19],
      ]),
      ['pump-set', -1.8, 1, 0],
      ['jerrycan', 0.2, 1],
      ['site-generator', 1.8, 1.1],
      ['pipe', 3.8, 0, 0],
    ],
    build: (a) => a.stain(0, 0, -1.8, 6, 2.4, 'damp', { tier: 2 }),
  },
  {
    id: 'cut-main',
    zone: 'pumps',
    at: [16, -210],
    size: [9, 5],
    tells: 'Fitters cut the main on purpose, to drown what was in the duct.',
    rows: [
      ['flanged-pipe', -2.4, -1, 1],
      ['pipe', 2.6, -1, 1],
      ['welding-cart', 0.6, 0.4],
      ['toolbox', 1.6, 0.8],
      ['valve', -0.4, 1.3],
      ['tool-cart', 2.9, 1.2],
      ['barrier', -2.8, 1.4],
    ],
    build: (a) => a.stain(0.4, 0, -0.9, 3.2, 2.6, 'rustStreak', { tier: 2 }),
  },
  {
    id: 'drowned-hauler',
    zone: 'pumps',
    at: [-50, -196],
    size: [7, 6],
    tells: 'The water did reach one of them.',
    rows: [
      ['pipe', 2.6, 0, 0],
      ['drum', -2.7, 1.6],
      ['drum', -2.8, 0.8],
    ],
    build(a) {
      hauler(a, 0, 0, 'steel');
      a.stain(0, 0, 0, 6, 5, 'damp');
    },
  },
  {
    id: 'dosing-spill',
    zone: 'pumps',
    at: [-40, -120],
    size: [8, 5],
    tells: 'Chemical drums dragged into a line and shot full of holes.',
    rows: [
      ['drum', -2.8, -0.4],
      ['drum', -2, -0.3],
      ['drum', -1.2, -0.5],
      ['drum', -0.4, -0.3],
      ['barrel', 0.6, 0.8],
      ['lpg', 1.8, -0.8],
      ['pallet', 2.6, 0.8],
      ['tarpaulin', -1.6, 1.2],
    ],
    build(a) {
      a.stain(-1.2, 0, 0.5, 4, 2.4, 'oilB', { tier: 2 });
      board(a, 1.4, -1.9, 'DO NOT TOUCH', 2);
    },
  },
  {
    id: 'inspector-camp',
    zone: 'pumps',
    at: [20, -125],
    size: [8, 5],
    tells: 'An engineer stayed behind to keep one pump alive.',
    rows: [
      ['desk', -2.2, -1.2],
      ['stool', -2.2, 0],
      ['gauge-board', 0.4, -1.4],
      ['site-generator', 2.4, -1.1],
      ['tool-chest', 2.6, 0.4, 1],
      ['pallet', -1.6, 1.4],
      ['carton', 0.6, 1.2],
      ['can', -2.7, -1.2, 0, 0.8],
    ],
  },
  // Slag Row: everything here burned at least once.
  {
    id: 'burned-convoy',
    zone: 'slag',
    at: [50, -98],
    size: [10.4, 4],
    tells: 'Two vehicles nose to tail, burned from the rear forward.',
    rows: [
      ['pickup-wreck', -2.6, 0, 1],
      ['hatchback-wreck', 2.4, -0.3, 3],
      ['tire', 0.1, 1.4],
      ['tire', 4.6, 1.3],
      ['debris', -1.6, 1.6],
    ],
    build: (a) => burnt(a, 0, 0, 9, 4),
  },
  {
    id: 'ash-dig',
    zone: 'slag',
    at: [-40, -98],
    size: [8, 5],
    tells: 'Someone sifted the ash for scrap, and kept the good pieces.',
    rows: [
      ['rubble', -2.6, -0.8],
      ['rebar-rubble', 1.8, -0.8],
      ['cart', -0.6, 1.2],
      ['tote', 0.8, 1.4],
      ['rim', 1.7, 1.4],
      ['can', 2.4, 1.6],
      ['hand-truck', -2.4, 1.4, 1],
    ],
  },
  {
    id: 'slag-trap',
    zone: 'slag',
    at: [44, -66],
    size: [8, 6],
    tells: 'A pot was tipped to trap a machine. It worked.',
    rows: [
      ['slag-pot', -2.2, -0.6],
      ['concrete-block', 2.9, 1.5],
      ['chain', -0.4, -2.2],
    ],
    build(a) {
      hauler(a, 1.4, -0.5, 'rust');
      burnt(a, 1, -0.2, 5, 4.4);
      a.stain(1.2, 0, 2, 2.6, 1.6, 'crack', { tier: 2 });
    },
  },
  {
    id: 'stoker-shrine',
    zone: 'slag',
    at: [-53, -20],
    size: [6, 5],
    tells: 'Helmets-off corner for the stokers who did not come up.',
    rows: [
      ['broken-column', 2, -1.4],
      ['can', -0.9, 0],
      ['can', -0.4, 0.2],
      ['can', 0.3, 0.1],
      ['can', 0.9, 0.2],
      ['war-crate', -1.8, 0.4, 1],
      ['stool', 1.9, 0.6],
    ],
    build(a) {
      board(a, -0.4, -1.6, 'NIGHT SHIFT 14', 2.2);
      a.stain(0, 0, 0.2, 2.2, 1.4, 'soot', { tier: 2 });
    },
  },
  {
    id: 'raked-shutter',
    zone: 'slag',
    at: [42, -32],
    size: [8, 5],
    tells: 'A shutter torn out of its frame from the inside.',
    rows: [
      ['broken-slab', 2.4, 0.9],
      ['debris', -2.8, 1.2],
      ['barrier', -0.6, 1.7],
    ],
    build(a) {
      clawed(a, 0, -1, 4.2, 2.6, 'corrugated');
      a.stain(0, 0, 0.4, 3.4, 2.2, 'scorch', { tier: 2 });
    },
  },
  // Narrow Iron: production stopped by the production line.
  {
    id: 'unfinished-hauler',
    zone: 'hall',
    at: [138, -100],
    size: [8, 5],
    tells: 'They were built here. This one never got its legs.',
    rows: [
      ['workstation', 2.6, -1],
      ['tool-cart', 2.6, 0.8],
      ['welding-cart', -2.6, 1.2],
      ['steel-case', 0, 1.7],
    ],
    build(a) {
      a.box('jig', -0.6, 0, -0.3, 2.8, 0.7, 1.9, 'iron');
      a.box('hull', -0.6, 0.7, -0.3, 1.9, 0.7, 1.2, 'steelPale');
      a.at(-0.6, 0, -0.3)
        .face('front', 0.6)
        .shape('ring', 0, 0.9, 0.34, 0.34, 0.1, 'iron', { tier: 2 });
    },
  },
  {
    id: 'sit-in',
    zone: 'hall',
    at: [76, -160],
    size: [8, 5],
    tells: 'The strikers slept beside the line for eleven nights.',
    rows: [
      ['pallet', -2.6, -1],
      ['pallet', -1.2, -1],
      ['pallet', 0.2, -1],
      ['stove', 1.9, -0.6],
      ['can', 2.6, -0.2],
      ['tote', -2.4, 1],
      ['stool', 0.8, 1.1],
    ],
    build(a) {
      board(a, 0, 1.9, 'HANDS NOT MACHINES', 3.2);
      a.stain(1.9, 0, -0.6, 1.8, 1.8, 'soot', { tier: 2 });
    },
  },
  {
    id: 'crushed-crane-cab',
    zone: 'hall',
    at: [74, -120],
    size: [8, 5],
    tells: 'A crane was used as a hammer, once.',
    rows: [
      ['broken-slab', -2.2, 0.3],
      ['girder-stack', 0.6, -2, 1],
      ['debris', 0.4, 0.8],
      ['chain', -0.2, 1.8],
    ],
    build(a) {
      a.box('cab', 2.6, 0, 1, 1.8, 0.8, 1.6, 'plate');
      a.stain(-1.4, 0, 2.1, 3, 1.4, 'crack', { tier: 2 });
    },
  },
  {
    id: 'pattern-rescue',
    zone: 'hall',
    at: [120, -228],
    size: [7, 5],
    tells: 'Pattern makers tried to save the drawings, not the machines.',
    rows: [
      ['trolley', -1.8, -0.8],
      ['carton', -0.4, -0.9],
      ['carton', -0.4, -0.9, 0, 0.31],
      ['carton', 0.4, -0.7, 1],
      ['long-crate', 1.9, -0.9],
      ['stepladder', 2.2, 1],
      ['rubbish-bag', -1.4, 1.2],
    ],
  },
  {
    id: 'press-breach',
    zone: 'hall',
    at: [176, -76],
    size: [7, 5],
    tells: 'Something went through this guard screen without slowing down.',
    rows: [
      ['drum', 2.4, 0.8],
      ['drum', 2.5, 1.6],
      ['debris', -1.6, 1.2],
    ],
    build: (a) => clawed(a, 0, -1, 3.6, 2.5, 'plate'),
  },
  // Vesper Core: the last stand at the furnace.
  {
    id: 'last-line',
    zone: 'core',
    at: [98, 58],
    size: [10, 6],
    tells: 'Blocks, cable drums and lamps facing the furnace, not the gate.',
    rows: [
      ['jersey-barrier', -3, -1],
      ['jersey-barrier', 0.2, -1.2],
      ['jersey-barrier', 3.3, -0.9],
      ['war-crate', -2.6, 0.4],
      ['war-crate', 0, 0.3],
      ['steel-case', 1.4, 0.4],
      ['floodlight', 4, 1.4],
      ['site-generator', 2.6, 1.7],
      ['drum', -4, 0.8],
    ],
  },
  {
    id: 'three-haulers',
    zone: 'core',
    at: [180, -40],
    size: [12, 6],
    tells: 'Three machines stopped in formation when the furnace went out.',
    rows: [['bollard', 5.4, 2.2]],
    build(a) {
      hauler(a, -4, 0);
      hauler(a, 0.2, -0.4, 'rust');
      hauler(a, 4.2, 0.2, 'steel');
    },
  },
  {
    id: 'blast-door-scars',
    zone: 'core',
    at: [172, 34],
    size: [8, 5],
    tells: 'They tried the blast door from this side.',
    rows: [
      ['concrete-block', -2.8, 0.8, 1],
      ['debris', 1.8, 1.2],
      ['gas-cylinder', 3, -0.4],
    ],
    build(a) {
      clawed(a, 0, -1.1, 4.4, 2.6, 'steelPale');
      burnt(a, 0, 0.8, 4, 3);
    },
  },
  {
    id: 'control-evacuation',
    zone: 'core',
    at: [84, -40],
    size: [7, 5],
    tells: 'Records carried out of Vesper Control and burned in drums.',
    rows: [
      ['stove', -1.8, 0],
      ['stove', -0.8, 0.5],
      ['desk', 1.6, -1.2],
      ['carton', 1.2, 0.8],
      ['carton', 2, 1, 1],
      ['tote', -1.4, 1.7],
    ],
    build: (a) => a.stain(-1.3, 0, 0.3, 3.2, 2.6, 'soot', { tier: 2 }),
  },
  {
    id: 'tap-crew',
    zone: 'core',
    at: [196, 0],
    size: [7, 5],
    tells: 'The tapping crew left their bars laid out ready for a cast.',
    rows: [
      ['rebar-bundle', -0.4, -1.3, 1],
      ['rack', -2.6, 0.9],
      ['ladle', 1.6, 0.9],
      ['stool', -1, 1.2],
    ],
  },
];
/** Clear ground for w x d metres centred on (x, z), outside every route. */
export function clear(
  level: Level,
  x: number,
  z: number,
  w: number,
  d: number,
) {
  const nx = Math.ceil(w / 1.6),
    nz = Math.ceil(d / 1.6);
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const px = x - w / 2 + (w * i) / nx,
        pz = z - d / 2 + (d * j) / nz;
      if (
        !onGround(level, px, pz) ||
        !free(px, pz, 0.8, level) ||
        nearRoute(level.criticalPath ?? [], px, pz, 4.6) ||
        level.routes!.some((r) =>
          nearRoute(r.points, px, pz, r.width / 2 + 0.7),
        )
      )
        return false;
    }
  return true;
}
export function buildStories(k: LevelKit) {
  const { level } = k,
    zone = k.zone,
    keep = [
      ...level.gates.map((g) => [g.position, 9] as const),
      ...level.rooms!.map(
        ({ bounds: { min, max } }) =>
          [
            v((min.x + max.x) / 2, 0, (min.z + max.z) / 2),
            Math.max(max.x - min.x, max.z - min.z) / 2 + 3,
          ] as const,
      ),
    ];
  level.stories = [];
  for (const s of STORIES) {
    const bounds = level.zones.find((q) => q.id === s.zone)!.bounds!,
      turns = [s.turn ?? 0, ((s.turn ?? 0) + 1) % 4] as Turn[];
    let found:
      { x: number; z: number; turn: Turn; w: number; d: number } | undefined;
    // Square rings outward from where the scene belongs, either way round.
    search: for (let ring = 0; ring <= 40; ring++)
      for (let i = -ring; i <= ring; i++)
        for (const [dx, dz] of [
          [i, -ring],
          [i, ring],
          [-ring, i],
          [ring, i],
        ] as const)
          for (const turn of turns) {
            const x = s.at[0] + dx * 1.5,
              z = s.at[1] + dz * 1.5,
              [w, d] = turn % 2 ? [s.size[1], s.size[0]] : s.size;
            if (
              x - w / 2 < bounds.min.x + 1 ||
              x + w / 2 > bounds.max.x - 1 ||
              z - d / 2 < bounds.min.z + 1 ||
              z + d / 2 > bounds.max.z - 1 ||
              keep.some(([p, r]) => Math.hypot(p.x - x, p.z - z) < r) ||
              !clear(level, x, z, w, d)
            )
              continue;
            found = { x, z, turn, w, d };
            break search;
          }
    if (!found) throw new Error(`No clear ground for story ${s.id}`);
    k.zone = s.zone;
    const a = new Arch(
      k,
      `story/${s.id}`,
      s.zone,
      found.x,
      found.z,
      found.turn,
    );
    if (s.rows) putAll(a, s.rows);
    s.build?.(a);
    level.stories.push({
      id: s.id,
      zone: s.zone,
      position: v(found.x, 0, found.z),
      size: v(found.w, 0, found.d),
      tells: s.tells,
    });
  }
  k.zone = zone;
}
