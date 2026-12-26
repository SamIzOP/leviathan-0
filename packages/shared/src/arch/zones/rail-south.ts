import type { LevelKit } from '../../level-kit';
import { building, wallFrame } from '../registry';
import {
  archedLight,
  blindArch,
  bracket,
  cornice,
  downpipe,
  over,
  pipeRun,
  railing,
  track,
  wagonDoor,
} from './rail-parts';
/** Everything backing onto the southern partition, facing north to the road. */
export function tenementSide(k: LevelKit) {
  carriageShed(k);
  carriageWall(k);
  controlWall(k);
  waterTower(k);
  smithy(k);
  smithyWall(k);
}
/** Low iron carriage shed with a glazed clerestory riding on its back. */
function carriageShed(k: LevelKit) {
  const w = 34,
    d = 8.4,
    eaves = 5.4,
    a = building(k, 'rail', {
      id: 'carriage-shed',
      name: 'CARRIAGE SHED / CLERESTORY',
      x: -162,
      z: -75.8,
      turn: 2,
      w,
      d,
      h: 11.2,
      roof: 'stepped',
    }),
    f = a.face('front', d / 2);
  a.box('shed', 0, 0, 0, w, eaves, d, 'corrugated', { tone: 0.95 });
  a.mass(
    'aisle-roof',
    'shedN',
    0,
    eaves,
    1.9,
    w + 0.8,
    2,
    5.2,
    'corrugatedDark',
  );
  a.box('clerestory', 0, eaves, -2.2, w - 1.2, 4, 4, 'timber', { tone: 1 });
  a.mass('clerestory-roof', 'prismX', 0, eaves + 4, -2.1, w, 1.8, 5, 'slate');
  const c = a.face('front', -0.2);
  for (const [i, u] of c.bays(w - 2, 3.55).entries())
    if (i !== 6)
      c.window(
        u,
        7.6,
        3,
        1.5,
        i === 2 ? 'gridBroken' : i === 7 ? 'louvre' : 'ribbon',
      );
  c.trim(7.1, 7.5, 3.2, 1.8, 0.12, 'rust', { tier: 0 });
  // Bays: two pairs of doors, a stores bay, a stripped bay, an office end.
  f.trim(0, 0, w + 0.06, 0.8, 0.12, 'concreteDark', { tier: 0 });
  for (const u of [-16.6, -11, -5.4, 0.2, 5.8, 11.4, 16.6])
    f.trim(u, 0, 0.5, eaves, 0.28, 'timber', { tier: 0, tone: 0.75 });
  wagonDoor(a, f, -13.8, 0.05, 4.4, 4.3, { tone: 1 });
  wagonDoor(a, f, -8.8, 0.05, 3.2, 4.3, { slide: 2.6, tone: 0.85 });
  f.window(-6.6, 0.05, 1.5, 4.2, 'void', { out: 0.13 });
  f.opening(-3.6, 1.7, 1.9, 2.1, 'grid', { frame: 'timber' });
  f.opening(-1.2, 1.7, 1.9, 2.1, 'gridBroken', { frame: 'timber' });
  f.window(3, 0.8, 4.3, 3.5, 'void');
  for (const [u, y, h, rz] of [
    [1.7, 1.8, 3, 0.05],
    [4.3, 3, 1.8, -0.12],
  ] as const)
    f.trim(u, y, 1.5, h, 0.16, 'rust', { rz });
  over(f, 0.13).opening(8.6, 0.05, 3.6, 3.6, 'shutter', {
    frame: 'steel',
    sill: false,
  });
  f.opening(15, 1.6, 1.6, 2, 'pair', { frame: 'trim' });
  f.window(12.7, 0.05, 1.2, 2.4, 'plankDoor', { out: 0.14 });
  f.trim(12.7, 2.45, 1.7, 0.26, 0.28, 'timber', { tone: 0.7 });
  f.trim(-3, 4.42, 11.2, 0.96, 0.31, 'iron');
  f.text(-3, 4.5, 11, 0.8, 'CARRIAGE & WAGON', { plate: true, out: 0.33 });
  f.trim(0, eaves - 0.12, w + 0.8, 0.24, 0.7, 'iron', { tier: 0 });
  for (const [i, u] of [-12, 0, 11].entries()) {
    a.box('ventilator', u, eaves + 5.2, -2.1, 1.3, 1.5, 1.3, 'iron');
    if (i !== 1) a.trim('cone', u, eaves + 6.7, -2.1, 2.1, 0.7, 2.1, 'iron');
  }
  for (const u of [-10.4, 6.6]) downpipe(a, u, d / 2, 0.3, eaves - 0.2);
  // Gate end: braced frame, a gangway door, one light and a rusted patch.
  const e = a.face('right', w / 2);
  e.trim(0, 0, d + 0.04, 0.8, 0.12, 'concreteDark', { tier: 0 });
  for (const u of [-4, -1.2, 1.7, 4])
    e.trim(u, 0, 0.4, eaves, 0.24, 'timber', { tier: 0, tone: 0.75 });
  e.trim(0, 3.5, d, 0.3, 0.2, 'timber', { tone: 0.75 });
  over(e, 0.13).opening(0.25, 0.05, 1.4, 2.5, 'plankDoor', {
    frame: 'timber',
    sill: false,
  });
  e.opening(-2.6, 1.5, 1.7, 1.7, 'gridBroken', { frame: 'timber' });
  e.trim(2.9, 1, 1.9, 2.3, 0.1, 'rust', { tier: 0 });
  e.text(0.25, 4, 2.4, 0.7, 'SHED B', { plate: true, out: 0.05 });
  e.decal(-2.4, 3.8, 2.4, 1.5, 'rustStreak', { out: 0.04 });
  a.stain(w / 2 + 1.6, 0, 0, 3, 6, 'damp');
  track(a.at(-13.8, 0, d / 2, 3), 0.1, 6, 0);
  a.model('flat-wagon', 'flat-wagon', -13.8, 0.1, d / 2 + 8);
  a.stain(-13.8, 0, d / 2 + 3, 5, 7, 'oilB');
  a.stain(3, 0, d / 2 + 1.6, 6, 3.4, 'damp');
}
function carriageWall(k: LevelKit) {
  const a = wallFrame(k, 'carriage-wall', 'rail', -162, -71.5, 2),
    f = a.face('front', 0);
  for (const u of [-18.4, -6.2, 6.2, 18.4])
    a.box('wall-pier', u, 0, 0.35, 1.5, 27, 0.9, 'brickSoot');
  for (const [i, u] of [-12.3, 0, 12.3].entries()) {
    f.trim(u, 9, 10.8, 15.4, 0.14, i === 1 ? 'corrugated' : 'brick', {
      tier: 0,
      tone: i === 1 ? 0.95 : 0.88,
    });
    if (i === 1) {
      over(f, 0.15).opening(u - 2.4, 14, 3.6, 5, 'grid', { frame: 'steel' });
      over(f, 0.15).opening(u + 2.4, 14, 3.6, 5, 'gridBroken', {
        frame: 'steel',
      });
    } else
      blindArch(
        f,
        u,
        13.4,
        5.6,
        4.6,
        'brickPale',
        i ? 'concreteDark' : 'brickSoot',
        0.4,
      );
    f.decal(u + 1, 9.4, 6, 4, i % 2 ? 'rustStreak' : 'streakA', { out: 0.2 });
  }
  cornice(f, 0, 24.8, 38, 0.9);
  // Crow-stepped crest.
  for (const [w, y, h] of [
    [16, 25.2, 1.7],
    [10.4, 26.9, 1.5],
    [5, 28.4, 1.6],
  ] as const) {
    a.box('crow-step', 0, y, 0.1, w, h, 1.3, 'brick', { tone: 0.86 });
    a.trim('box', 0, y + h, 0.1, w + 0.3, 0.22, 1.6, 'trim', { tier: 0 });
  }
}
/** Shallow relief behind the signal control room, deep only above its roof. */
function controlWall(k: LevelKit) {
  const a = wallFrame(k, 'control-wall', 'rail', -123.5, -71.5, 2),
    f = a.face('front', 0);
  f.trim(0, 0, 35, 9.6, 0.1, 'brick', { tier: 0, tone: 0.82 });
  for (const u of [-16.6, -8, 8, 16.6])
    f.trim(u, 0, 1, 24.6, 0.3, 'concrete', { tier: 0 });
  pipeRun(a, -16.4, 16.4, [11.4, 10.6], 0.05, 0.45);
  for (const u of [-12.3, 12.3]) {
    f.window(u, 4.4, 4.4, 3, u < 0 ? 'bricked' : 'louvre', { out: 0.14 });
    f.trim(u, 7.4, 5, 0.3, 0.3, 'trim');
    f.trim(u, 13, 7.4, 11.4, 0.12, u < 0 ? 'corrugatedDark' : 'corrugated', {
      tier: 0,
    });
    f.window(u, 16, 5.6, 3, 'ribbon', { out: 0.16 });
  }
  // Test-room penthouse corbelled out over the roof below.
  a.box('penthouse', 0, 17.4, 1.1, 14.6, 9, 2.2, 'timber', { tone: 1.05 });
  a.mass(
    'penthouse-roof',
    'shedN',
    0,
    26.4,
    1.2,
    15.4,
    2,
    3.2,
    'corrugatedDark',
  );
  const p = a.face('front', 2.2);
  for (const [i, u] of [-5, -1.7, 1.7, 5].entries())
    p.opening(u, 21.4, 2.5, 2.6, i === 2 ? 'gridBroken' : 'grid', {
      frame: 'timber',
    });
  for (const u of [-6.4, 0, 6.4])
    bracket(a, u, 17.4, 0, 2, 2.6, 0.3, 'timber', 0);
  p.trim(0, 19.6, 14.8, 0.24, 0.16, 'timber', { tone: 0.75 });
  for (const u of [-14, 14])
    a.trim('cylinder', u, 24.6, 0, 1.1, 4 + u * 0.06, 1.1, 'rust', { tier: 0 });
}
/** Panel tank on a battered brick stool with tall recessed arches. */
function waterTower(k: LevelKit) {
  const a = building(k, 'rail', {
      id: 'yard-water-tower',
      name: 'WATER TOWER / PANEL TANK',
      x: -98,
      z: -84,
      turn: 2,
      w: 9.4,
      d: 8.4,
      h: 17.2,
      roof: 'flat',
    }),
    w = 7.4,
    d = 6.6;
  a.box('stool-plinth', 0, 0, 0, w + 0.5, 1.2, d + 0.5, 'concrete');
  a.box('stool', 0, 1.2, 0, w, 10.4, d, 'brick', { tone: 0.92 });
  a.box('stool-cornice', 0, 11.6, 0, w + 0.8, 0.6, d + 0.8, 'trim');
  for (const x of [-3.6, -1.2, 1.2, 3.6])
    a.trim('box', x, 12.2, 0, 0.3, 0.5, d + 1.8, 'steel', { tier: 1 });
  a.box('panel-tank', 0, 12.6, 0, 9.4, 3.8, 8.4, 'plate');
  a.trim('box', 0, 16.4, 0, 9.8, 0.24, 8.8, 'iron', { tier: 0 });
  for (const side of ['front', 'back', 'left', 'right'] as const) {
    const wide = side === 'front' || side === 'back',
      f = a.face(side, wide ? d / 2 : w / 2),
      t = a.face(side, wide ? 4.2 : 4.7),
      len = wide ? 9.4 : 8.4;
    for (const s of [-1, 1]) {
      f.trim(
        s * ((wide ? w : d) / 2 - 0.45),
        1.2,
        0.9,
        10.4,
        0.24,
        'brickSoot',
        { tier: 0 },
      );
      if (wide || s > 0)
        archedLight(
          f,
          wide ? s * 1.6 : 0,
          6.2,
          1.2,
          3.4,
          wide && s < 0 ? 'bricked' : 'sash',
          { frame: 'brickPale' },
        );
    }
    for (let i = 1; i < 6; i++)
      t.trim(-len / 2 + (i * len) / 6, 12.6, 0.12, 3.8, 0.1, 'iron', {
        tier: 2,
      });
    for (const y of [13.8, 15.1])
      t.trim(0, y, len, 0.1, 0.09, 'iron', { tier: 2 });
    t.decal(wide ? -1.6 : 1.2, 12.6, 4, 3.6, 'rustStreak', { out: 0.12 });
    f.decal(0.6, 3, 4, 3.4, 'streakA');
  }
  const f = a.face('front', d / 2);
  f.window(0, 1.2, 1.2, 2.3, 'steelDoor');
  for (const y of [0.3, 0.6, 0.9])
    f.trim(0, y, 0.6, 0.05, 0.42, 'rust', { tier: 2 });
  f.trim(0, 3.5, 1.9, 0.3, 0.26, 'trim');
  a.face('front', 4.2).text(0, 13.7, 7, 1.7, 'KAINOS', { out: 0.13 });
  // Feed main and a leather-bagged water crane arm out towards the road.
  a.pipe(
    [
      [2.9, 1, d / 2 + 0.16],
      [2.9, 12.7, d / 2 + 0.16],
    ],
    0.3,
    'iron',
  );
  a.pipe(
    [
      [-2.6, 4.4, d / 2],
      [-2.6, 4.4, d / 2 + 3],
      [-2.6, 3.2, d / 2 + 3],
    ],
    0.26,
    'iron',
    { joint: 0 },
  );
  railing(a, [-4.6, 16.6, 4.2], [4.6, 16.6, 4.2], 2);
  a.stain(-2, 0, d / 2 + 2.6, 6, 5, 'damp');
}
/** Single-storey smithy: segment-headed openings and three hooded stacks. */
function smithy(k: LevelKit) {
  const w = 25,
    d = 5.6,
    a = building(k, 'rail', {
      id: 'yard-smithy',
      name: 'SMITHY / TRIPLE HEARTH',
      x: -91.6,
      z: -74.4,
      turn: 2,
      w,
      d,
      h: 13.4,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  a.box('smithy', 0, 0, 0, w, 5.2, d, 'brick', { tone: 0.86 });
  f.trim(0, 0, w + 0.06, 0.7, 0.12, 'concreteDark', { tier: 0 });
  a.mass('smithy-roof', 'shedN', 0, 5.2, 0.2, w + 0.7, 2.8, d + 0.9, 'slate');
  f.trim(0, 4.7, w, 0.4, 0.26, 'trim', { tier: 0 });
  for (const [i, x] of [-8.6, -0.6, 8.2].entries()) {
    const h = [7.4, 5.8, 6.8][i]!;
    a.box('hearth-stack', x, 5.6, -0.6, 1.9, h, 1.7, 'brick', { tone: 0.8 });
    a.trim('box', x, 5.6 + h, -0.6, 2.3, 0.4, 2.1, 'trim', { tier: 0 });
    if (i !== 1) a.mass('hood', 'prismX', x, 6 + h, -0.6, 2, 1, 1.8, 'iron');
    f.decal(x, 2.6, 3, 2.1, 'soot');
  }
  for (const [u, tile] of [
    [-10, 'sashBoarded'],
    [-5, 'void'],
    [2.6, 'plankDoor'],
    [6, 'sash'],
    [10.4, 'bricked'],
  ] as const) {
    const door = tile === 'void' || tile === 'plankDoor';
    over(f, door ? 0.13 : 0).opening(
      u,
      door ? 0.05 : 1.5,
      door ? 2.8 : 1.8,
      door ? 3 : 2,
      tile,
      {
        frame: 'brickPale',
        sill: !door,
      },
    );
  }
  f.text(-1.2, 3.5, 3.6, 0.8, 'SMITHY', { plate: true, out: 0.06 });
  a.model('hammer', 'power-hammer', -7.7, 0, d / 2 + 1.4);
  a.model('winch', 'winch', 8.4, 0, d / 2 + 1.2);
  a.stain(-5, 0, d / 2 + 1.6, 6, 3.6, 'oilA');
}
function smithyWall(k: LevelKit) {
  const a = wallFrame(k, 'smithy-wall', 'rail', -83.5, -71.5, 2),
    f = a.face('front', 0);
  for (const u of [-20.4, -10.4, 0, 10.4, 20.4])
    a.box('wall-pier', u, 0, 0.35, 1.3, u === 0 ? 28 : 25.4, 0.8, 'concrete');
  for (const [i, u] of [-15.4, -5.2, 5.2, 15.4].entries()) {
    f.trim(u, 8.8, 8.9, 15.4, 0.12, i % 2 ? 'corrugatedDark' : 'corrugated', {
      tier: 0,
      tone: i === 3 ? 1.1 : 0.95,
    });
    if (i !== 2)
      f.window(u, 12, 7.4, 2.8, i === 1 ? 'gridBroken' : 'ribbon', {
        out: 0.16,
      });
    if (i !== 0)
      f.window(u, 17.6, 4.6, 3.6, i === 2 ? 'grid' : 'louvre', { out: 0.16 });
    if (i % 2 === 0) f.decal(u, 9, 7, 3.4, 'rustStreak', { out: 0.18 });
  }
  f.trim(0, 15.8, 41, 0.5, 0.5, 'iron', { tier: 0 });
  cornice(f, 0, 24.6, 42, 0.8, 'iron');
  // Twin saw-tooth crest, one tooth sheeted over.
  for (const [i, u] of [-14.6, -5.4, 6].entries())
    a.mass(
      'crest-tooth',
      'shedW',
      u,
      25,
      0.2,
      9,
      i === 2 ? 3.6 : 2.6,
      2,
      i === 1 ? 'rust' : 'corrugatedDark',
    );
}
