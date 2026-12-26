import type { LevelKit } from '../../level-kit';
import { building, wallFrame } from '../registry';
import type { Arch, Facade } from '../builder';
import {
  archedLight,
  blindArch,
  bracket,
  cornice,
  downpipe,
  over,
  piers,
  pipeRun,
  track,
  wagonDoor,
} from './rail-parts';
/** Everything backing onto the western perimeter, south to north. */
export function westRange(k: LevelKit) {
  engineHouse(k);
  engineWall(k);
  wagonWorks(k);
  worksWall(k);
  seasoningShed(k);
  seasoningWall(k);
}
/** Two unequal brick gables over four engine roads, a tank between them. */
function engineHouse(k: LevelKit) {
  const d = 8.6,
    a = building(k, 'rail', {
      id: 'engine-house',
      name: 'ENGINE HOUSE / PAIRED GABLES',
      x: -201.7,
      z: -100,
      turn: 1,
      w: 33,
      d,
      h: 17.4,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  for (const [x, w, eaves, rise, finish] of [
    [-8.6, 15.4, 8.2, 5.2, 'slate'],
    [9, 14.6, 7.4, 4.4, 'corrugatedDark'],
  ] as const) {
    a.box('body', x, 0, 0, w, eaves, d, 'brick', { tone: 0.87 });
    f.trim(x, 0, w + 0.1, 1, 0.1, 'concreteDark', { tier: 0 });
    a.mass('gable', 'prismZ', x, eaves, 0, w, rise, d - 0.1, 'brick', {
      tone: 0.82,
    });
    // Roof slopes laid over the gable, oversailing the wall.
    const run = Math.hypot(w / 2, rise),
      pitch = Math.atan2(rise, w / 2);
    for (const s of [-1, 1])
      a.trim(
        'box',
        x + (s * w) / 4,
        eaves + rise / 2 - 0.02,
        0.35,
        run + 0.7,
        0.22,
        d + 0.9,
        finish,
        { tier: 0, rz: -s * pitch },
      );
    // Smoke trough along the ridge.
    a.box('smoke-vent', x, eaves + rise - 0.5, -0.4, 2, 1.5, d - 2.2, 'iron');
    a.mass(
      'smoke-cap',
      'prismZ',
      x,
      eaves + rise + 1,
      -0.4,
      3,
      1,
      d - 1.6,
      'corrugatedDark',
    );
    f.shape('archRing', x, eaves + 0.7, 3.2, 1.6, 0.2, 'trim');
    f.shape('archFill', x, eaves + 0.7, 2.7, 1.35, 0.08, 'iron', { tone: 0.5 });
    f.decal(x, eaves + 1.8, 3, rise - 2.7, 'soot');
  }
  // Four roads: open, half boarded, shut, bricked.
  const roads: [number, 'void' | 'half' | 'shut' | 'bricked'][] = [
    [-12.3, 'shut'],
    [-5.2, 'void'],
    [5.6, 'half'],
    [12.3, 'bricked'],
  ];
  for (const [u, kind] of roads) {
    const w = 4.4,
      h = 4.3;
    if (kind === 'half') f.window(u + 1, 0.04, 2.4, h, 'void', { out: 0.12 });
    else if (kind !== 'shut') f.window(u, 0.04, w, h, kind, { out: 0.12 });
    f.shape(
      'archFill',
      u,
      h,
      w,
      w / 2,
      0.05,
      kind === 'bricked' ? 'brickSoot' : 'iron',
      { tier: 1, tone: 0.45 },
    );
    f.shape('archRing', u, h, w / 0.82, w / 1.64, 0.34, 'brickPale', {
      tier: 1,
    });
    for (const s of [-1, 1]) {
      f.trim(u + s * 2.45, 0, 0.5, h, 0.32, 'brickPale', { tier: 0 });
      f.trim(u + s * 2.45, 0, 0.56, 1.2, 0.35, 'iron');
    }
    if (kind === 'shut') wagonDoor(a, f, u, 0.05, 4.3, 4.6, { tone: 0.75 });
    if (kind === 'half')
      wagonDoor(a, f, u - 1.1, 0.05, 2.1, 4.6, { tone: 0.65 });
    if (kind !== 'bricked') {
      const road = a.at(u, 0, d / 2, 3);
      track(road, 0.1, 2.6, 0);
    }
    f.decal(u, h + 2.3, 3.4, 2.1, 'soot');
  }
  // Tank house between the gables.
  a.box('tank-house', 0.4, 0, 0.3, 3.2, 12.4, d + 0.4, 'brick', { tone: 0.7 });
  const g = a.face('front', d / 2 + 0.5);
  g.window(0.4, 0.04, 1.2, 2.5, 'steelDoor');
  g.trim(0.4, 2.55, 1.9, 0.34, 0.3, 'trim');
  archedLight(g, 0.4, 5.2, 1.1, 2.8, 'sashBroken', { frame: 'trim' });
  g.text(0.4, 9.9, 2.8, 1.5, 'E.H.2', { out: 0.05 });
  a.trim('box', 0.4, 12.1, 0.3, 4.2, 0.5, d + 1.2, 'steel', { tier: 0 });
  a.box('water-tank', 0.4, 12.5, 0.3, 5.4, 3, d, 'plate');
  for (const u of [-1.7, -0.3, 1.1, 2.5])
    a.trim('box', u, 12.5, d / 2 + 0.34, 0.14, 3, 0.14, 'iron');
  a.trim('box', 0.4, 15.4, 0.3, 5.7, 0.2, d + 0.3, 'iron', { tier: 0 });
  a.face('front', d / 2 + 0.3).decal(-0.6, 12.4, 3.4, 2.6, 'rustStreak');
  // Swan-neck water crane fed from the tank.
  a.pipe(
    [
      [3.4, 7, d / 2 + 0.3],
      [3.4, 12.6, d / 2 + 0.3],
    ],
    0.3,
    'iron',
  );
  a.stain(-5.2, 0, d / 2 + 2, 5, 4, 'oilB');
  a.stain(5.6, 0, d / 2 + 1.6, 5, 3.4, 'oilA');
  // Lamp room against the gate tower.
  a.box('lamp-room', -20.6, 0, -1.2, 6.6, 4, 6.2, 'timber', { tone: 0.96 });
  a.mass('lamp-roof', 'prismX', -20.6, 4, -1.2, 7.3, 2.2, 7, 'slate');
  a.trim('cylinder', -22.4, 4.6, -2.4, 0.4, 3, 0.4, 'rust', { tier: 0 });
  const l = a.face('front', 1.9);
  l.opening(-19.2, 1.3, 2, 1.6, 'pair', { frame: 'trim' });
  l.window(-22.2, 0.04, 1.1, 2.3, 'plankDoor');
  l.trim(-22.2, 2.34, 1.5, 0.24, 0.26, 'timber', { tone: 0.64 });
  l.text(-20.4, 3.24, 3.4, 0.7, 'LAMPS', { plate: true });
}
/** Perimeter above the engine house: smoke-blackened arches and a stack. */
function engineWall(k: LevelKit) {
  const a = wallFrame(k, 'engine-wall', 'rail', -206, -98, 1),
    f = a.face('front', 0);
  for (const u of [-23.2, -12.4, -0.6, 10.6, 21.4])
    a.box('wall-pier', u, 0, 0.35, 1.5, 24.6, 0.9, 'brickSoot');
  piers(
    f,
    [-23.2, -12.4, -0.6, 10.6, 21.4],
    23.8,
    24.6,
    1.6,
    0.9,
    'brickSoot',
    {
      cap: 'trim',
    },
  );
  for (const [i, u] of [-18.4, -6.5, 5, 16.6].entries()) {
    f.trim(u, 9, 10.2, 15.6, 0.16, 'brick', {
      tier: 0,
      tone: i % 2 ? 0.58 : 0.7,
    });
    if (i === 2)
      over(f, 0.17).opening(u, 17, 5.4, 3, 'louvre', { frame: 'steel' });
    else
      blindArch(
        f,
        u,
        15.4,
        5,
        3.6,
        'brickPale',
        i ? 'brickSoot' : 'concreteDark',
        0.4,
      );
    if (i < 3) f.decal(u, 14.6, 8, 6, 'soot', { out: 0.22 });
  }
  cornice(f, 0, 24.8, 50, 0.9);
  a.box('attic', -6.6, 25.2, -0.2, 21, 2.7, 1.6, 'brick', { tone: 0.77 });
  f.trim(-6.6, 27.9, 21.6, 0.36, 0.9, 'trim', { tier: 0 });
  // Shaft shared by the boilers, square below, round above.
  a.box('stack-base', 16.4, 9, 1, 3.4, 13, 2.4, 'brick', { tone: 0.77 });
  a.face('front', 2.2).decal(16.4, 15.8, 3.2, 6, 'soot');
  a.trim('box', 16.4, 22, 1, 3.8, 0.6, 2.8, 'trim', { tier: 0 });
  a.trim('frustum:0.8', 16.4, 22.4, 0.8, 2.3, 11, 2.3, 'brick', {
    tier: 0,
    tone: 0.7,
  });
  a.trim('cylinder', 16.4, 32.9, 0.8, 2.3, 0.7, 2.3, 'iron', { tier: 0 });
}
const TOOTH = 9.2;
/** A tall gabled traverser bay, then four north-light bays; the last but one
 * has dropped on its columns. */
function wagonWorks(k: LevelKit) {
  const w = TOOTH * 5,
    d = 9.2,
    eaves = 8.6,
    tall = 17.6,
    a = building(k, 'rail', {
      id: 'wagon-works',
      name: 'WAGON WORKS / TRAVERSER TOWER',
      x: -201.4,
      z: -156,
      turn: 1,
      w,
      d,
      h: 23.2,
      roof: 'sawtooth',
      damage: 0.7,
    }),
    f = a.face('front', d / 2),
    at = (i: number) => (i - 2) * TOOTH;
  for (let i = 0; i < 5; i++) {
    const x = at(i),
      sag = i === 3,
      iron = i === 1 || sag;
    a.box(
      'bay',
      x,
      0,
      0,
      TOOTH,
      i ? (sag ? eaves - 0.9 : eaves) : tall,
      d,
      iron ? 'corrugated' : i ? 'brickSoot' : 'brick',
      { tone: iron ? 0.85 : 0.66 },
    );
    if (sag) continue;
    if (!i) {
      traverserBay(a, f, x, tall, d);
      continue;
    }
    a.mass(
      'north-light',
      'shedE',
      x,
      eaves,
      0,
      TOOTH - 0.1,
      4.6,
      d + 0.5,
      i % 2 ? 'corrugatedDark' : 'corrugated',
    );
    // Glazed vertical face with bars, looking north.
    const g = a.face('right', x + TOOTH / 2 - 0.05);
    for (const u of [-2.4, 2.4])
      g.window(
        u,
        eaves + 0.5,
        4.4,
        3.6,
        u < 0 && i === 2 ? 'gridBroken' : 'skylight',
      );
    g.trim(0, eaves + 4.3, d + 0.7, 0.3, 0.24, 'iron', {
      tier: 0,
    });
    f.trim(x + 0.4, eaves - 0.3, TOOTH - 0.8, 0.4, 0.34, 'trim', { tier: 0 });
  }
  for (let i = 0; i <= 5; i++) {
    const x = at(i) - TOOTH / 2;
    a.box(
      'frame',
      x,
      0,
      d / 2 + 0.2,
      0.9,
      i === 3 || i === 4 ? eaves - 0.5 : eaves + 0.5,
      0.5,
      'brickSoot',
    );
    f.trim(x, 0, 1.1, 1.2, 0.66, 'concrete');
    if (i % 2 && i < 5) downpipe(a, x + 0.75, d / 2, 0.3, eaves - 0.4);
  }
  sagging(a, at(3), eaves - 0.9, d);
  // South to north: tall lights, iron cladding, open road, wreck, shed road.
  for (const s of [-1, 1])
    archedLight(
      f,
      at(0) + s * 2.1,
      1.6,
      2.6,
      4.6,
      s < 0 ? 'sash' : 'sashBroken',
      {
        frame: 'brickPale',
      },
    );
  f.opening(at(1) - 1.9, 3.4, 3.6, 2.6, 'grid', { frame: 'steel' });
  f.opening(at(1) + 2.3, 0.05, 2.6, 3.4, 'shutter', {
    frame: 'steel',
    sill: false,
  });
  f.trim(at(1) + 1.6, 4.6, 4.6, 2.2, 0.12, 'rust', { tier: 0 });
  f.window(at(2), 0.04, 5, 5.6, 'void');
  for (const s of [-1, 1])
    f.trim(at(2) + s * 2.7, 0, 0.5, 5.8, 0.32, 'steel', { tier: 0 });
  f.trim(at(2), 5.7, 6.4, 0.7, 0.4, 'steel', { tier: 0 });
  wagonDoor(a, f, at(2) + 2.6, 0.05, 2.7, 5.5, { slide: -3, tone: 0.7 });
  wagonDoor(a, f, at(4) - 0.1, 0.05, 4.8, 5.2, { tone: 0.8 });
  f.trim(at(4) - 0.1, 5.8, 6, 0.6, 0.4, 'steel', { tier: 0 });
  f.opening(at(4) + 3.5, 2, 1.1, 2.2, 'sash', { frame: 'brickPale' });
  f.text(at(2), 6.7, 7.4, 1.2, 'WAGON WORKS', { plate: true, out: 0.1 });
  for (const i of [0, 2, 4])
    f.decal(at(i) - 1, 5.6, 5, 2.6, i ? 'streakA' : 'rustStreak');
  // Roads out to the yard; the north one meets the shed's.
  for (const u of [at(2), at(4) + 0.1]) track(a.at(u, 0, d / 2, 3), 0.1, 2, 0);
  a.stain(at(2), 0, d / 2 + 1.6, 6, 3, 'oilB');
  a.stain(at(3), 0, d / 2 + 1.4, 7, 3, 'damp');
}
/** Hoist bay for lifting bodies off their wheels: twice the height of the shop,
 * under a steep pyramid roof, with the jib still out over the door. */
function traverserBay(a: Arch, f: Facade, x: number, top: number, d: number) {
  a.mass(
    'traverser-roof',
    'pyramid',
    x,
    top,
    0,
    TOOTH + 0.7,
    5.6,
    d + 0.7,
    'slate',
  );
  archedLight(f, x, 9.6, 3.6, 5.6, 'gridBroken', {
    frame: 'brickPale',
    tier: 2,
  });
  for (const s of [-1, 1])
    f.trim(x + s * (TOOTH / 2 - 0.5), 8.6, 0.9, top - 8.6, 0.3, 'brickSoot', {
      tier: 0,
    });
  f.trim(x, top - 0.5, TOOTH + 0.3, 0.5, 0.4, 'trim', { tier: 0 });
  a.bar(
    [x, top - 0.9, d / 2 - 0.4],
    [x, top - 0.9, d / 2 + 2.6],
    0.34,
    'iron',
    { tier: 0 },
  );
  a.bar([x, top - 1, d / 2 + 2.4], [x, top - 4.4, d / 2 + 2.4], 0.07, 'iron');
  a.trim('box', x, top - 5, d / 2 + 2.4, 0.4, 0.6, 0.4, 'rust');
  f.decal(x + 2.6, 9, 2.6, 6, 'rustStreak');
}
/** The dropped bay: sheets slid down, rafters standing where the ridge was. */
function sagging(a: Arch, x: number, y: number, d: number) {
  a.mass(
    'sagging-light',
    'shedE',
    x - 0.6,
    y,
    -0.3,
    TOOTH - 1.6,
    2.1,
    d - 0.8,
    'rust',
  );
  for (const z of [-3.8, -1.3, 1.2, 3.7]) {
    a.bar(
      [x - 4.4, y + 0.6, z],
      [x + 4.2, y + (z > 2 ? 3.6 : 5), z],
      0.2,
      'timber',
      { tier: 0, tone: 0.77 },
    );
    a.bar(
      [x + 4.2, y + 0.3, z],
      [x + 4.2, y + (z > 2 ? 3.6 : 5), z],
      0.2,
      'timber',
      { tier: 0, tone: 0.77 },
    );
  }
  a.bar([x + 4.2, y + 5, -3.9], [x + 4.2, y + 3.6, 3.9], 0.24, 'timber', {
    tier: 0,
    tone: 0.77,
  });
  a.trim('box', x + 1, y + 2.1, 2.4, 5.2, 0.12, 3, 'corrugatedDark', {
    tier: 0,
    rz: 0.2,
    rx: 0.12,
  });
  a.trim('box', x - 2.2, y + 1.3, 3.6, 4, 0.12, 3.2, 'corrugatedDark', {
    tier: 0,
    rz: 0.35,
    rx: 0.3,
  });
  // Raking shores and a temporary boarded front.
  const f = a.face('front', d / 2);
  for (const u of [-2.6, 0, 2.6]) {
    f.trim(x + u, 0, 0.36, 6.4, 0.3, 'timber', { tier: 0, tone: 0.77 });
    f.trim(x + u, 3, 2.5, 0.3, 0.22, 'timber', { tone: 0.64 });
  }
  f.opening(x - 1.3, 3.5, 2.1, 2, 'sashBoarded', { frame: 'timber' });
  f.window(x + 1.3, 0.05, 2.1, 2.6, 'plankDoor');
  f.decal(x + 1.6, 3.6, 3, 3.4, 'crack');
  f.decal(x - 2.4, 0.1, 3, 2.6, 'streakA');
}
/** Perimeter over the works: iron cladding between braced masts and a name. */
function worksWall(k: LevelKit) {
  const a = wallFrame(k, 'works-wall', 'rail', -206, -155, 1),
    f = a.face('front', 0);
  for (const u of [-25, -17.4, 17.6, 25])
    a.box('mast', u, 0, 0.3, 1.3, 25.4, 0.8, 'steel');
  f.trim(0, 12.6, 34, 11.8, 0.2, 'corrugated', { tier: 0, tone: 0.8 });
  f.trim(-21.7, 9, 7.4, 16.6, 0.16, 'brick', { tier: 0, tone: 0.79 });
  f.trim(21.8, 9, 7.2, 16.6, 0.16, 'brick', { tier: 0, tone: 0.72 });
  f.text(0, 18.6, 31, 3.1, 'KAINOS WAGON Co.', { out: 0.26 });
  for (const u of [-10.7, -5.6, 8.6, 13.8])
    over(f, 0.22).opening(
      u,
      14.6,
      3.8,
      2.4,
      u === 8.6 ? 'gridBroken' : 'ribbon',
      {
        frame: 'steel',
        proud: 0.2,
      },
    );
  over(f, 0.22).opening(0, 14.2, 4.6, 3, 'louvre', {
    frame: 'steel',
    proud: 0.2,
  });
  for (const u of [-21.7, 21.8])
    blindArch(f, u, 14.8, 3.6, 4.4, 'brickPale', 'concreteDark', 0.36);
  cornice(f, 0, 24.6, 53, 0.8, 'iron');
  // Ventilator range gives the works its own skyline.
  a.box('clerestory', 0, 25, 0.3, 30, 2, 1.8, 'corrugatedDark');
  a.mass('clerestory-roof', 'prismX', 0, 27, 0.3, 30.8, 1.4, 2.8, 'slate');
  const c = a.face('front', 1.2);
  for (const [i, u] of c.bays(29, 4.9).entries())
    c.window(
      u,
      25.3,
      4.2,
      1.5,
      i === 4 ? 'gridBroken' : i % 3 ? 'ribbon' : 'louvre',
    );
  a.box('hoist-tower', 21.8, 21, 0.9, 5.4, 8.4, 2.6, 'timber', { tone: 0.9 });
  a.mass('hoist-roof', 'pyramid', 21.8, 29.4, 0.9, 6.4, 2.4, 3.8, 'slate');
  const h = a.face('front', 2.2);
  h.opening(21.8, 24.6, 2.2, 2.6, 'sashBoarded', { frame: 'timber' });
  for (const u of [19.8, 23.8])
    bracket(a, u, 21, 0.1, 2, 2.2, 0.24, 'timber', 0);
  pipeRun(a, -16.6, 16.8, [10.8], 0, 0.6);
  f.decal(-6, 12.6, 9, 4, 'rustStreak', { out: 0.26 });
}
/** Long louvred timber shed on staddles for seasoning wagon planks. */
function seasoningShed(k: LevelKit) {
  const w = 40,
    d = 6,
    a = building(k, 'rail', {
      id: 'seasoning-shed',
      name: 'TIMBER SEASONING SHED / LOUVRED',
      x: -203,
      z: -206,
      turn: 1,
      w,
      d,
      h: 13.6,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  a.box('staddle', 0, 0, 0, w + 0.4, 1, d + 0.3, 'concreteDark');
  a.box('shed-low', -8, 1, 0, 24, 6.2, d, 'timber', { tone: 0.92 });
  a.box('shed-high', 12, 1, 0, 16, 9.4, d, 'timber', { tone: 0.79 });
  a.mass('low-roof', 'shedN', -8, 7.2, 0.3, 24.6, 3, d + 1.2, 'corrugatedDark');
  a.mass('high-roof', 'prismZ', 12, 10.4, 0.2, 17, 3.2, d + 0.9, 'slate');
  // Louvre bays in the low shed: one propped open, one lost.
  for (const [i, u] of [-17.6, -12.8, -8, -3.2, 1.6].entries()) {
    if (i === 3)
      f.trim(u, 1.9, 3.7, 4.2, 0.12, 'timber', { tone: 0.8, tier: 0 });
    else f.window(u, 1.9, 3.9, 4.3, i === 2 ? 'void' : 'louvre', { tone: 1.1 });
  }
  for (const u of [-19.8, -15.2, -10.4, -5.6, -0.8, 3.8]) {
    f.trim(u, 1, 0.42, 6.2, 0.26, 'timber', { tier: 0, tone: 0.64 });
    a.bar([u, 5.2, d / 2 + 0.1], [u, 7.1, d / 2 + 0.9], 0.18, 'timber', {
      tone: 0.64,
    });
  }
  f.trim(-8, 6.4, 24, 0.3, 0.3, 'timber', { tier: 0, tone: 0.64 });
  // Tall end: stacked loading doors under a hoist, small lights beside.
  for (const y of [1.1, 5.9]) {
    f.window(12, y, 3, 3.4, y > 5 ? 'plankDoor' : 'void');
    f.trim(12, y + 3.4, 3.9, 0.3, 0.32, 'timber', { tone: 0.64 });
    for (const s of [-1, 1])
      f.trim(12 + s * 1.7, y, 0.3, 3.4, 0.24, 'timber', { tone: 0.64 });
  }
  f.trim(11.05, 1.1, 1.1, 3.3, 0.18, 'timber', { tone: 0.8 });
  for (const u of [6.6, 17.4]) {
    f.opening(u, 6.6, 2.2, 1.8, u < 8 ? 'pair' : 'pairBoarded', {
      frame: 'timber',
    });
    f.opening(u, 2.2, 2.6, 2.6, 'louvre', { frame: 'timber' });
  }
  for (const u of [4.4, 9.2, 14.8, 19.8])
    f.trim(u, 1, 0.4, 9.4, 0.24, 'timber', { tier: 0, tone: 0.61 });
  a.trim('box', 12, 11.4, d / 2 + 1.1, 0.3, 0.36, 2.8, 'iron', { tier: 0 });
  a.bar([12, 11.4, d / 2 + 2.2], [12, 7.4, d / 2 + 2.2], 0.07, 'iron');
  // Stock stacked against the staddles.
  a.model('stock', 'girder-stack', -15, 0, d / 2 + 1.5, { quarter: 1 });
  a.box('planks', 3.4, 0, d / 2 + 1.3, 6, 1.1, 1.5, 'timber', { tone: 0.9 });
  a.trim('box', 3.2, 1.08, d / 2 + 1.25, 5.4, 0.2, 1.2, 'timber', {
    tone: 0.96,
    ry: 0.04,
  });
  a.stain(-6, 0, d / 2 + 1.6, 9, 3.4, 'damp');
}
/** Perimeter over the seasoning shed: concrete frame, one bay reglazed. */
function seasoningWall(k: LevelKit) {
  const a = wallFrame(k, 'seasoning-wall', 'rail', -206, -214, 1),
    f = a.face('front', 0);
  for (const u of [-31, -20.6, -10.2, 0.2, 10.6, 21, 30.6])
    a.box('frame', u, 0, 0.4, 1.2, u > 20 ? 29 : 26.6, 0.8, 'concrete');
  for (const y of [12.6, 18.8, 25])
    f.trim(0, y, 63, 0.7, 0.55, 'concrete', { tier: 0 });
  const bays = [-25.8, -15.4, -5, 5.4, 15.8, 25.8];
  for (const [i, u] of bays.entries()) {
    if (i === 1 || i === 4)
      f.window(u, 13.6, 8.6, 4.8, i === 1 ? 'gridBroken' : 'grid', {
        out: 0.05,
      });
    else
      f.trim(u, 13.3, 9.2, 5.5, 0.14, i === 3 ? 'corrugatedDark' : 'brick', {
        tier: 0,
        tone: i === 3 ? 1 : 0.6,
      });
    if (i === 2 || i === 5)
      f.window(u, 19.8, 8.4, 4.6, 'louvre', { out: 0.05 });
    else
      f.trim(u, 19.5, 9.2, 5.5, 0.14, i % 2 ? 'brick' : 'corrugated', {
        tier: 0,
        tone: i % 2 ? 0.55 : 0.85,
      });
    if (i % 2)
      f.decal(u, 18.4, 8, 6, 'streakA', { out: i === 5 ? 0.07 : 0.16 });
    f.decal(u + 3, 12.62, 2.6, 0.66, 'spall', { out: 0.58 });
  }
  a.box('ore-bin', 25.8, 25.7, 0.4, 9.6, 3.4, 2.4, 'corrugated');
  a.mass(
    'ore-bin-roof',
    'shedW',
    25.8,
    29.1,
    0.4,
    10.2,
    1.8,
    3,
    'corrugatedDark',
  );
  f.trim(-15.4, 25.7, 21, 1.6, 0.5, 'concrete', { tier: 0 });
  // The tall end of the shed interrupts the pipes.
  pipeRun(a, -30, -3.9, [10.6, 9.7], 0.5, 0.45);
  pipeRun(a, 11.9, 30, [10.6, 9.7], 0.5, 0.45);
}
