import type { LevelKit } from '../../level-kit';
import { building, wallFrame } from '../registry';
import type { Arch } from '../builder';
import type { FinishName } from '../finishes';
import {
  archedLight,
  blindArch,
  bracket,
  cornice,
  downpipe,
  over,
  piers,
  pipeRun,
  railing,
  track,
  wagonDoor,
} from './rail-parts';
/** Everything backing onto the eastern partition, south to north. */
export function eastRange(k: LevelKit) {
  cementSilos(k);
  conveyor(k);
  silosWall(k);
  retainingWall(k);
  branchOffices(k);
}
const DECK = 5.6;
/** Four unequal cylinders over a drive-through undercroft: the hoppers empty
 * into wagons below, a corrugated headhouse rides on the tallest pair. */
function cementSilos(k: LevelKit) {
  const w = 35,
    d = 9.4,
    a = building(k, 'rail', {
      id: 'cement-silos',
      name: 'CEMENT SILOS / UNEQUAL BATTERY',
      x: -71.6,
      z: -96,
      turn: 3,
      w,
      d,
      h: 24,
      roof: 'stepped',
    });
  // Undercroft: concrete columns and deck. Two rows leave a wagon road between.
  for (const x of [-17, -12.4, -6.2, -1.6, 4.4, 8.6, 13, 17])
    for (const z of [-3.9, 3.9]) {
      a.box('column', x, 0, z, 1, DECK - 0.9, 1, 'concrete', { tone: 0.92 });
      a.trim('box', x, 0, z, 1.24, 0.5, 1.24, 'concreteDark');
      a.trim('box', x, DECK - 1.5, z, 1.5, 0.6, 1.4, 'concrete');
    }
  a.box('ring-beam', 0, DECK - 0.9, 0, w, 0.9, d, 'concrete');
  const f = a.face('front', d / 2),
    silos: [number, number, number, FinishName, 'house' | 'cone' | 'dome'][] = [
      [-12.4, 8.8, 13.6, 'concrete', 'house'],
      [-3.4, 8, 13.6, 'render', 'house'],
      [4.9, 7.4, 10.2, 'concrete', 'cone'],
      [12.6, 6.6, 7.4, 'plate', 'dome'],
    ];
  for (const [i, [x, dia, h, finish, crown]] of silos.entries()) {
    a.mass('silo', 'cylinder', x, DECK, 0, dia, h, dia, finish);
    // Finer shell over the twelve-sided solid, with formwork or strake bands.
    a.trim('cylinder', x, DECK, 0, dia + 0.12, h, dia + 0.12, finish, {
      tier: 0,
      tone: 0.92 + (i % 2) * 0.1,
    });
    for (let y = DECK + 0.1; y < DECK + h; y += finish === 'plate' ? 1.8 : 3.3)
      a.trim(
        'cylinder',
        x,
        y,
        0,
        dia + 0.36,
        0.2,
        dia + 0.36,
        finish === 'plate' ? 'iron' : 'trim',
      );
    a.trim(
      'frustum:0.36',
      x,
      2.9,
      0,
      dia * 0.78,
      DECK - 3.7,
      dia * 0.78,
      'iron',
      { rx: Math.PI },
    );
    a.trim('cylinder', x, 2.7, 0, 0.8, 0.5, 0.8, 'rust');
    if (crown === 'cone') {
      a.trim('cone', x, DECK + h, 0, dia + 0.6, 2, dia + 0.6, 'slate', {
        tier: 0,
      });
      a.trim('cylinder', x, DECK + h + 1.4, 0, 0.8, 1.5, 0.8, 'iron', {
        tier: 0,
      });
    } else if (crown === 'dome') {
      a.trim('dome', x, DECK + h, 0, dia, 1.6, dia, 'plate', { tier: 0 });
      railing(a, [x - 2, DECK + h + 1, 1.6], [x + 2, DECK + h + 1, 1.6], 2, 2);
    }
    const at = dia / 2 + 0.1;
    // Three strips follow the drum; one wide sheet would stand off its flanks.
    for (const t of [-1, 0, 1]) {
      const turn = (t * 3) / dia;
      a.quad(
        x + Math.sin(turn) * at,
        DECK + h - 3.4,
        Math.cos(turn) * at,
        1.5,
        6,
        turn,
        'decal',
        {},
        { tile: (i + t) % 2 ? 'streakA' : 'streakB' },
      );
    }
    if (i < 3) a.face('front', at).text(x, 9.9, 1.9, 1.7, `${i + 1}`);
  }
  // The steel silo is fed over the top by a swan-necked pipe.
  a.pipe(
    [
      [7.2, DECK + 0.3, 3.9],
      [7.2, 17.4, 3.4],
      [12.6, 17.4, 0],
      [12.6, DECK + 8.6, 0],
    ],
    0.42,
    'rust',
    { tier: 0, joint: 4 },
  );
  headhouse(a);
  // Drive-through road with one wagon left loading.
  track(a, -20, 20, 0);
  a.model('hopper-wagon', 'hopper-wagon', -11.6, 0.1, 0, { quarter: 1 });
  a.box('bag-stack', 10.8, 0, 0.6, 3.4, 1.3, 2.6, 'render', { tone: 0.8 });
  a.box('bag-stack', 11.2, 1.3, 0.8, 1.9, 0.6, 1.8, 'render', { tone: 0.7 });
  a.model('compressor', 'compressor', 3, 0, -2.4);
  // Ladder up a tall silo to the headhouse, starting out of reach.
  for (const s of [-0.3, 0.3])
    a.bar([-0.8 + s, 5.8, 3.4], [-0.8 + s, 19.2, 3.4], 0.08, 'iron');
  for (let y = 6; y < 19; y += 0.9)
    a.trim('box', -0.8, y, 3.4, 0.6, 0.06, 0.06, 'iron', { tier: 2 });
  f.trim(0, DECK - 0.9, w, 0.16, 0.14, 'trim');
  f.text(1.6, DECK - 0.82, 9.6, 0.76, 'KAINOS CEMENT', {
    plate: true,
    out: 0.06,
  });
  for (const u of [-14, -5, 8.5, 15]) f.decal(u, DECK - 0.74, 3, 0.7, 'spall');
  a.stain(-11, 0, 3.4, 9, 6, 'damp');
  a.stain(5, 0, 1, 7, 6, 'streakB', { spin: 1 });
}
function headhouse(a: Arch) {
  const x = -7.9,
    y = DECK + 13.6,
    w = 19,
    d = 6.4;
  a.box('headhouse-floor', x, y, 0, w + 0.6, 0.4, d + 0.6, 'steel');
  a.box('headhouse', x, y + 0.4, 0, w, 2.7, d, 'corrugated');
  a.mass(
    'headhouse-roof',
    'prismX',
    x,
    y + 3.1,
    0,
    w + 0.8,
    1.7,
    d + 1,
    'corrugatedDark',
  );
  a.box('lift-tower', x - 6, y + 0.4, 0, 3.4, 4.4, 3.4, 'rust');
  for (const side of ['front', 'back'] as const) {
    const f = a.face(side, d / 2),
      s = side === 'front' ? 1 : -1;
    for (const [i, u] of [-7.4, -3.6, 0.6, 4.2, 7.6].entries())
      // The transfer house covers the first one at the back.
      if (i !== 1 && (i || s > 0))
        f.window(
          s * (x + u),
          y + 1.2,
          2.8,
          1.4,
          i === 3 ? 'gridBroken' : 'ribbon',
        );
    f.trim(s * (x - 3.6), y + 0.6, 3, 2.1, 0.1, 'rust', { tier: 0 });
  }
}
/** Raking belt gallery from the headhouse down the partition, broken short. */
function conveyor(k: LevelKit) {
  const a = wallFrame(k, 'silo-conveyor', 'rail', -64.9, -113, 3),
    y0 = 20.6,
    slope = 0.26,
    run = 33,
    at = (t: number) => y0 - t * slope;
  // Transfer house: carries the belt from the headhouse to the gallery.
  a.trim('box', 1.2, 19.3, 1.1, 2.8, 2.9, 5, 'corrugated', {
    tier: 0,
    tone: 0.8,
  });
  a.trim('box', 1.2, 22.2, 1.1, 3.2, 0.16, 5.2, 'corrugatedDark', { tier: 0 });
  // Local x runs south, so the gallery heads off along -x.
  a.trim(
    'box',
    -run / 2,
    at(run / 2) - 1.3,
    0,
    Math.hypot(run, run * slope),
    2.6,
    2.8,
    'corrugated',
    { tier: 0, rz: Math.atan(slope), tone: 0.9 },
  );
  a.trim(
    'box',
    -run / 2 + 2,
    at(run / 2 - 2) + 1.25,
    0,
    Math.hypot(run - 5, (run - 5) * slope),
    0.16,
    3.4,
    'corrugatedDark',
    { tier: 0, rz: Math.atan(slope) },
  );
  for (const [t, off] of [
    [5, 0],
    [11, 0.2],
    [17, 0],
    [25, 0.1],
  ] as const)
    a.trim('box', -t, at(t) - 0.4 + off, 1.42, 2.6, 1.1, 0.12, 'iron', {
      rz: Math.atan(slope),
      tone: 0.55,
    });
  // Torn end: belt stringers and a hanging sheet.
  for (const z of [-1.1, 1.1])
    for (const up of [-1.1, 1.1])
      a.bar(
        [-run + 1.5, at(run - 1.5) + up, z],
        [-run - 3.4 - up, at(run + 3.4) + up, z],
        0.16,
        'rust',
        { tier: 0 },
      );
  a.trim('box', -run - 1.5, at(run) - 2.6, 0.9, 2.2, 0.1, 1.6, 'rust', {
    tier: 0,
    rz: 1.1,
  });
  a.bar(
    [-run - 2.2, at(run) - 1.9, 1.1],
    [-run - 2.3, at(run) - 5.8, 1.15],
    0.12,
    'iron',
  );
  // Trestle legs against the partition, clear of the wall-run lane.
  for (const t of [8, 19, 30]) {
    for (const z of [-1.2, 1.2]) {
      a.box('trestle-leg', -t, 0, z, 0.5, at(t) - 1.4, 0.5, 'steel');
      a.trim('box', -t, 0, z, 0.8, 0.5, 0.8, 'concrete');
    }
    a.trim('box', -t, at(t) - 1.75, 0, 0.6, 0.45, 3.2, 'steel', { tier: 0 });
    for (let y = 3.2; y < at(t) - 5; y += 4.4)
      a.bar([-t, y, -1.2], [-t, y + 4.2, 1.2], 0.2, 'steel');
  }
}
/** Backdrop to the silos and the corner of the yard. */
function silosWall(k: LevelKit) {
  const a = wallFrame(k, 'silos-wall', 'rail', -61.5, -94, 3),
    f = a.face('front', 0);
  for (const u of [-23, -11.6, -0.4, 11, 21.6])
    a.box('wall-pier', u, 0, 0.45, 1.4, 25.6, 0.9, 'concrete', { tone: 0.92 });
  for (const [i, u] of [-17.3, -6, 5.3, 16.3].entries()) {
    f.trim(u, 1, 9.8, 9, 0.16, i % 2 ? 'corrugated' : 'brick', {
      tier: 0,
      tone: 0.8,
    });
    f.trim(u, 10.6, 9.8, 13.4, 0.1, i % 2 ? 'brick' : 'corrugatedDark', {
      tier: 0,
      tone: 0.8,
    });
    if (i !== 1)
      f.window(u, 12.6, 7.6, 3, i === 2 ? 'gridBroken' : 'ribbon', {
        out: 0.14,
      });
    f.window(
      u + (i % 2 ? 2 : -2),
      17.6,
      3.4,
      4.4,
      i === 3 ? 'bricked' : 'louvre',
      { out: 0.14 },
    );
  }
  f.trim(0, 10, 45, 0.6, 0.5, 'trim', { tier: 0 });
  cornice(f, 0, 25.2, 46, 0.9);
  a.box('kiln-head', 14, 25, 0.2, 12, 4.4, 2, 'corrugated', { tone: 0.9 });
  a.mass(
    'kiln-head-roof',
    'shedE',
    14,
    29.4,
    0.2,
    12.8,
    1.6,
    2.8,
    'corrugatedDark',
  );
  a.box('dust-duct', -20, 25, 0.3, 3, 3, 1.8, 'plate');
  a.trim('cylinder', -20, 28, 0.3, 1.3, 3.2, 1.3, 'rust', { tier: 0 });
  a.trim('cone', -20, 31.2, 0.3, 2, 0.7, 2, 'iron', { tier: 0 });
}
/** Behind the wall-run line: a buttressed retaining wall with services. */
function retainingWall(k: LevelKit) {
  const a = wallFrame(k, 'retaining-wall', 'rail', -61.5, -143, 3),
    f = a.face('front', 0),
    us = [-24.6, -16.6, -8.4, 0, 8.2, 16.4, 24.4];
  for (const [i, u] of us.entries()) {
    a.box('buttress', u, 0, 0.7, 1.3, 9.6 + (i % 3) * 1.8, 1.4, 'concrete', {
      tone: 0.95,
    });
    a.mass(
      'buttress-head',
      'shedN',
      u,
      9.6 + (i % 3) * 1.8,
      0.7,
      1.3,
      2.2,
      1.4,
      'concrete',
    );
    if (i === us.length - 1) continue;
    const mid = (u + us[i + 1]!) / 2;
    f.trim(mid, 0, 6.8, 8.4, 0.12, i % 3 === 1 ? 'brickSoot' : 'concreteDark', {
      tier: 0,
      tone: 1.1,
    });
    if (i === 1 || i === 4) {
      f.shape('archRing', mid, 3.6, 5.2, 2.6, 0.4, 'brickPale');
      f.window(mid, 0.05, 4.2, 3.6, 'bricked', { out: 0.16 });
      f.shape('archFill', mid, 3.6, 4.2, 2.1, 0.2, 'brickSoot', { tone: 0.6 });
    } else
      f.decal(mid, 2, 5.4, 6, i % 2 ? 'streakA' : 'streakB', { out: 0.16 });
    f.decal(mid + 1.4, 0.4, 2.2, 2.2, i % 2 ? 'spall' : 'crack', { out: 0.17 });
  }
  f.trim(0, 14.6, 52, 0.8, 0.7, 'concrete', { tier: 0 });
  pipeRun(a, -24, 24, [16.8, 15.9], 0, 0.5);
  // Upper storey: iron cladding with a run of louvres, then an uneven crest.
  f.trim(-13.4, 18.2, 24, 6.2, 0.14, 'corrugated', { tier: 0, tone: 0.9 });
  f.trim(13.2, 18.2, 24.6, 6.2, 0.14, 'brick', { tier: 0, tone: 0.75 });
  for (const u of [-21, -14.6, -8])
    f.window(u, 19.6, 5, 2.8, u === -14.6 ? 'gridBroken' : 'louvre', {
      out: 0.18,
    });
  for (const u of [5, 12, 21])
    archedLight(over(f, 0.15), u, 19, 2.2, 2.6, u > 20 ? 'bricked' : 'sash', {
      frame: 'brickPale',
      proud: 0.2,
    });
  a.box('crest', 15, 24.4, 0.2, 21, 3.2, 1.4, 'brick', { tone: 0.72 });
  f.trim(15, 27.6, 21.6, 0.4, 1, 'trim', { tier: 0 });
  for (const u of [-20.4, -12]) {
    a.box('vent-tower', u, 24.6, 0.3, 4, 3.4, 2, 'corrugatedDark');
    a.mass('vent-cap', 'prismZ', u, 28, 0.3, 4.8, 1.5, 2.8, 'slate');
    a.face('front', 1.3).window(u, 25.1, 3, 2.2, 'louvre');
  }
}
/** Two-storey branch offices between the hero shed's yard and gate 03. */
function branchOffices(k: LevelKit) {
  const w = 24,
    d = 5.4,
    a = building(k, 'rail', {
      id: 'branch-offices',
      name: 'BRANCH OFFICES / HIPPED BRICK RANGE',
      x: -64.2,
      z: -200.5,
      turn: 3,
      w,
      d,
      h: 13.4,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  a.box('plinth', 0, 0, 0, w + 0.3, 1.1, d + 0.25, 'concrete');
  a.box('body', 0, 1.1, 0, w, 8.3, d, 'brick', { tone: 0.82 });
  a.trim('box', 0, 5.2, 0.1, w + 0.2, 0.4, d + 0.2, 'trim', { tier: 0 });
  a.trim('box', 0, 9.3, 0.2, w + 0.9, 0.5, d + 0.9, 'trim', { tier: 0 });
  // Hipped: a steep skirt all round, then a low ridge.
  a.mass('roof', 'taper', 0, 9.8, 0, w + 0.8, 2.6, d + 0.8, 'slate');
  a.mass('ridge', 'prismX', 0, 12.4, 0, w * 0.6, 1, d * 0.6, 'slate');
  // A taller entrance bay off centre, with a stone doorcase.
  a.box('entrance-bay', -4.4, 0, d / 2 + 0.3, 5, 11.2, 0.9, 'brick', {
    tone: 0.7,
  });
  a.mass(
    'entrance-gable',
    'prismZ',
    -4.4,
    11.2,
    d / 2 - 0.4,
    5.5,
    2.2,
    2.6,
    'trim',
  );
  const e = a.face('front', d / 2 + 0.75);
  e.window(-4.4, 0.05, 1.7, 2.9, 'plankDoor');
  for (const s of [-1, 1]) e.trim(-4.4 + s * 1.15, 0, 0.5, 3, 0.3, 'trim');
  e.trim(-4.4, 3, 3.4, 0.5, 0.35, 'trim');
  archedLight(e, -4.4, 6, 1.8, 2.4, 'sashBroken', { frame: 'trim' });
  e.shape('cylinderZ', -4.4, 9.3, 1.5, 1.5, 0.2, 'trim');
  e.decal(-4.4, 9.3, 1.4, 1.4, 'ring', { out: 0.24 });
  for (const [u, low, high] of [
    [-10.4, 'pairBoarded', 'sash'],
    [0.4, 'pair', 'sash'],
    [4, 'bricked', 'sashBroken'],
    [7.4, 'pair', 'sash'],
    [10.4, 'steelDoor', 'bricked'],
  ] as const) {
    if (low === 'steelDoor')
      over(f, 0.14).opening(u, 0.1, 1.5, 2.6, low, { sill: false });
    else f.opening(u, 1.9, 1.7, 2.2, low);
    f.opening(u, 6.1, 1.5, 2.3, high);
    f.decal(u, 4.2, 2.2, 1.4, 'streakA');
  }
  for (const [x, h] of [
    [-10.6, 4.6],
    [7.8, 3.8],
  ] as const) {
    a.box('chimney', x, 10.4, -0.4, 1.8, h, 1, 'brick', { tone: 0.65 });
    a.trim('box', x, 10.4 + h, -0.4, 2.1, 0.3, 1.3, 'trim', { tier: 0 });
    for (const s of [-0.5, 0.5])
      a.trim('cylinder', x + s, 10.7 + h, -0.4, 0.42, 0.9, 0.42, 'rust');
  }
  downpipe(a, 11.6, d / 2, 0.3, 9.2);
  downpipe(a, -7.4, d / 2, 0.3, 9.2);
  // The partition above: blind arcade, a hoist bay and a stepped crest.
  const wall = wallFrame(k, 'branch-wall', 'rail', -61.5, -199, 3),
    g = wall.face('front', 0);
  piers(g, [-14.8, -5, 5, 14.6], 12.5, 24.4, 1.2, 0.6, 'brickSoot', {
    cap: 'trim',
  });
  for (const [i, u] of [-9.9, 0, 9.8].entries()) {
    g.trim(u, 11.6, 8.8, 12.8, 0.12, i === 1 ? 'corrugatedDark' : 'brick', {
      tier: 0,
      tone: i === 1 ? 1.05 : 0.76,
    });
    if (i === 1)
      over(g, 0.13).opening(u, 15.4, 4.6, 5.4, 'gridBroken', {
        frame: 'steel',
      });
    else blindArch(g, u, 14.6, 4, 4.6, 'brickPale', 'concreteDark', 0.4);
  }
  cornice(g, 0, 24.7, 31, 0.9);
  wall.box('attic', 0, 25.2, 0.1, 13, 3.1, 1.6, 'brick', { tone: 0.72 });
  wall.mass('attic-gable', 'prismZ', 0, 28.3, 0.1, 13.6, 2.2, 1.8, 'slate');
  // Loose-goods dock where the shed roads stop.
  const dock = wallFrame(k, 'branch-dock', 'rail', -61.5, -176, 3),
    q = dock.face('front', 1.6);
  dock.box('dock-wall', 0, 0, 0.8, 12, 9, 1.6, 'corrugated', { tone: 0.9 });
  dock.mass('dock-roof', 'shedN', 0, 9, 1.1, 12.8, 1.8, 2.8, 'corrugatedDark');
  wagonDoor(dock, q, 1.6, 0.05, 4.2, 4.8, { slide: -2, tone: 0.9 });
  q.opening(-3.7, 2, 2.6, 2.2, 'gridBroken', { frame: 'steel' });
  q.trim(-4.4, 5.6, 2.8, 2.4, 0.1, 'rust', { tier: 0 });
  q.trim(1.6, 5.4, 5.8, 0.14, 2, 'corrugatedDark', { tier: 0 });
  for (const u of [-0.8, 4])
    bracket(dock, u, 5.35, 1.6, 1.8, 1.1, 0.12, 'iron');
  const up = dock.face('front', 0);
  up.trim(0, 11, 12, 13.4, 0.14, 'brick', { tier: 0, tone: 0.78 });
  over(up, 0.15).opening(0, 13.6, 5, 3.6, 'grid', { frame: 'trim' });
  over(up, 0.15).opening(-0.2, 19.4, 3, 2.8, 'louvre', { frame: 'trim' });
  cornice(up, 0, 24.7, 12.4, 0.8);
}
