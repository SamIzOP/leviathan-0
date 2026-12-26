import type { LevelKit } from '../../level-kit';
import { building, wallFrame } from '../registry';
import type { Arch } from '../builder';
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
  type P3,
  wagonDoor,
} from './rail-parts';
/** Everything backing onto the northern perimeter, west to east. */
export function northRange(k: LevelKit) {
  signalCabin(k);
  cabinWall(k);
  hayloft(k);
  depotTower(k);
  bondedStore(k);
  ashChute(k);
}
/** Tall blind brick base under an oversailing glazed box: it has to be read
 * down the whole length of the western road. */
function signalCabin(k: LevelKit) {
  const base = 10.4,
    w = 7.4,
    d = 6,
    cw = 11.4,
    cd = 8.6,
    a = building(k, 'rail', {
      id: 'north-signal-cabin',
      name: 'SIGNAL CABIN / OVERSAILING BOX',
      x: -190,
      z: -236.6,
      w: cw,
      d: cd,
      h: 19.4,
      roof: 'pitched',
    });
  a.mass('batter', 'taper', 0, 0, 0, w + 5.6, 3.6, d + 4.6, 'concreteDark');
  a.box('base', 0, 0, 0, w, base, d, 'brick', { tone: 0.8 });
  const f = a.face('front', d / 2);
  for (const side of ['front', 'left', 'right'] as const) {
    const wide = side === 'front',
      g = a.face(side, wide ? d / 2 : w / 2),
      half = wide ? w / 2 : d / 2;
    for (const s of [-1, 1])
      g.trim(s * (half - 0.45), 3.4, 0.9, base - 3.4, 0.2, 'brickSoot', {
        tier: 0,
      });
    g.trim(0, 6.9, half * 2, 0.34, 0.26, 'trim');
    for (const u of wide ? [-1.7, 1.7] : [0]) {
      archedLight(g, u, 7.6, 1.1, 1.5, side === 'left' ? 'bricked' : 'sash', {
        frame: 'trim',
      });
      g.decal(u, 4.2, 1.8, 2.6, 'streakA');
    }
  }
  // Rodding comes out through a low slot towards the tracks.
  f.opening(0, 4.2, 1.5, 2, 'louvre', { frame: 'trim' });
  // Cabin: sill boarding, continuous glazing, corner posts, deep eaves.
  a.box('cabin-floor', 0, base, 0, cw, 0.5, cd, 'timber', { tone: 0.6 });
  a.box('cabin-sill', 0, base + 0.5, 0, cw - 0.4, 1.3, cd - 0.4, 'timber', {
    tone: 0.85,
  });
  a.box('cabin-core', 0, base + 1.8, 0, cw - 0.8, 2.2, cd - 0.8, 'iron', {
    tone: 0.6,
  });
  a.box('cabin-head', 0, base + 4, 0, cw - 0.4, 0.5, cd - 0.4, 'timber', {
    tone: 0.7,
  });
  a.trim('box', 0, base + 4.4, 0, cw + 1.6, 0.26, cd + 1.6, 'timber', {
    tier: 0,
    tone: 0.6,
  });
  a.mass(
    'cabin-roof',
    'pyramid',
    0,
    base + 4.66,
    0,
    cw + 1.9,
    3.2,
    cd + 1.9,
    'slate',
  );
  a.trim('cylinder', 0, base + 7.7, 0, 0.7, 1, 0.7, 'iron', { tier: 0 });
  a.trim('cylinder', 3.2, base + 5, -2.2, 0.4, 3.6, 0.4, 'rust', { tier: 0 });
  a.trim('cone', 3.2, base + 8.6, -2.2, 0.8, 0.5, 0.8, 'iron');
  for (const side of ['front', 'back', 'left', 'right'] as const) {
    const wide = side === 'front' || side === 'back',
      len = wide ? cw - 0.8 : cd - 0.8,
      g = a.face(side, wide ? cd / 2 - 0.4 : cw / 2 - 0.4),
      n = wide ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + ((i + 0.5) * len) / n;
      g.window(
        u,
        base + 1.9,
        len / n - 0.2,
        2,
        (i + (wide ? 0 : 1)) % 3 === 1 ? 'gridBroken' : 'grid',
        { tone: 1.1 },
      );
      g.trim(u - len / n / 2, base + 1.8, 0.2, 2.2, 0.16, 'timber', {
        tier: 0,
        tone: 0.7,
      });
    }
    for (const v of [0.75, 1.15, 1.55])
      g.trim(0, base + v, len + 0.44, 0.07, 0.25, 'timber', {
        tier: 2,
        tone: 0.6,
      });
  }
  for (const s of [-1, 1])
    for (const x of [-3, 0, 3])
      bracket(
        s > 0 ? a : a.at(0, 0, 0, 2),
        x,
        base - 0.05,
        d / 2,
        1.25,
        1.5,
        0.24,
        'timber',
        0,
      );
  a.face('front', cd / 2 - 0.2).text(0, base + 0.62, 7.6, 1, 'KAINOS NORTH', {
    plate: true,
    out: 0.1,
  });
  // Outside stair: the lower flight has gone, the rest hangs from the brick.
  const x = w / 2 + 0.75,
    top: P3 = [x, base + 0.4, 2],
    foot: P3 = [x, 4.6, -2.6];
  for (const off of [-0.55, 0.55])
    a.bar([x + off, foot[1], foot[2]], [x + off, top[1], top[2]], 0.18, 'iron');
  for (let i = 1; i < 18; i++) {
    const t = i / 18;
    a.trim(
      'box',
      x,
      foot[1] + (top[1] - foot[1]) * t,
      foot[2] + (top[2] - foot[2]) * t,
      1.1,
      0.06,
      0.28,
      'timber',
      { tier: 2, tone: 0.8 },
    );
  }
  railing(a, [x + 0.55, foot[1], foot[2]], [x + 0.55, top[1], top[2]], 1);
  a.trim('box', x, foot[1] - 0.12, foot[2] - 0.7, 1.4, 0.14, 1.6, 'timber', {
    tone: 0.7,
  });
  a.bar(
    [w / 2, foot[1] - 1.4, foot[2] - 0.7],
    [x + 0.5, foot[1] - 0.1, foot[2] - 0.7],
    0.14,
    'iron',
  );
  semaphore(a.at(8.6, 0, 3.4));
  a.stain(-1, 0, 6.4, 6, 4, 'oilA');
}
/** Bracket signal: three arms on two dolls, one arm dropped. */
function semaphore(s: Arch) {
  s.box('signal-post', 0, 0, 0, 0.5, 11, 0.5, 'timber', { tone: 0.8 });
  s.trim('box', 0, 0, 0, 0.8, 0.9, 0.8, 'concrete');
  s.trim('box', 0.9, 8.4, 0, 3.4, 0.24, 0.5, 'steel', { tier: 0 });
  s.bar([0, 6.6, 0], [2.2, 8.4, 0], 0.16, 'steel');
  s.trim('box', 2.4, 8.6, 0, 0.26, 4.4, 0.26, 'timber', { tier: 0, tone: 0.8 });
  for (const [x, y, rz] of [
    [-0.95, 9.9, 0],
    [1.5, 11.8, 0.55],
    [1.5, 10.2, 0],
  ] as const) {
    s.trim('box', x, y, 0.3, 1.8, 0.42, 0.08, 'steelPale', { tier: 0, rz });
    s.trim('box', x + 0.9, y - 0.1, 0.3, 0.3, 0.6, 0.12, 'iron');
  }
  for (const x of [0, 2.4])
    s.trim('cone', x, x ? 13 : 11, 0, 0.6, 0.8, 0.6, 'iron', { tier: 0 });
  railing(s, [-0.7, 8.6, 0.3], [2.6, 8.6, 0.3], 2, 1.6);
}
function cabinWall(k: LevelKit) {
  const a = wallFrame(k, 'cabin-wall', 'rail', -192, -246, 0),
    f = a.face('front', 0);
  for (const u of [-8.6, 0.4, 9.4])
    a.box('wall-pier', u, 0, 0.4, 1.4, 24.4, 0.8, 'brickSoot');
  for (const [i, u] of [-4.1, 4.9].entries()) {
    f.trim(u, 0, 7.6, 24.6, 0.14, 'brick', { tier: 0, tone: i ? 0.82 : 0.7 });
    blindArch(
      f,
      u,
      9.4,
      4.4,
      7.4,
      'brickPale',
      i ? 'concreteDark' : 'brickSoot',
      0.44,
    );
    f.decal(u, 2, 6, 6, 'damp', { out: 0.2 });
  }
  cornice(f, 0, 24.6, 21, 0.9);
  a.box('attic', -2.6, 25.1, 0, 14, 2.4, 1.6, 'brick', { tone: 0.72 });
  pipeRun(a, -12, 12, [7.4], 0.14, 0.7);
}
/** Narrow brick bay with an ash hoist, between the stables and the depot. */
function ashChute(k: LevelKit) {
  const a = wallFrame(k, 'ash-hoist', 'rail', -140, -246, 0),
    f = a.face('front', 0);
  f.trim(0, 0, 6.2, 25, 0.14, 'brick', { tier: 0, tone: 0.84 });
  a.box('hoist-shaft', -0.5, 0, 0.6, 3, 27.2, 1.2, 'corrugatedDark');
  a.mass('hoist-cap', 'shedN', -0.5, 27.2, 0.6, 3.6, 1.2, 2, 'rust');
  const g = a.face('front', 1.2);
  g.opening(-0.5, 0.05, 1.9, 2.6, 'steelDoor', { frame: 'steel', sill: false });
  for (const y of [9.4, 16.4])
    g.opening(-0.5, y, 1.7, 2.4, y > 10 ? 'louvre' : 'plankDoor', {
      frame: 'steel',
    });
  for (const y of [6.6, 13.6, 20.6])
    g.trim(-0.5, y, 3.2, 0.3, 0.16, 'iron', { tier: 0 });
  g.decal(-0.5, 3, 2.8, 3.4, 'soot');
  f.window(2.2, 10.4, 1.2, 3, 'bricked', { out: 0.17 });
  downpipe(a, 2.3, 0.14, 2.8, 9.8);
  const n = wallFrame(k, 'north-pipes', 'rail', -180, -246, 0);
  n.box('pipe-pier', 0, 0, 0.35, 2.4, 25.6, 0.7, 'concrete', { tone: 0.9 });
  for (const u of [-0.6, 0.5])
    n.trim('cylinder', u, 0, 0.75, 0.5, 21 + u * 4, 0.5, 'rust', { tier: 0 });
  a.stain(-0.5, 0, 2.6, 4, 3.4, 'soot');
}
/** Limewashed stable range: a timber hayloft over a low blind arcade. */
function hayloft(k: LevelKit) {
  const w = 35,
    d = 4.8,
    a = building(k, 'rail', {
      id: 'dray-stables',
      name: 'DRAY STABLES / HAYLOFT ARCADE',
      x: -160.2,
      z: -243.6,
      w,
      d,
      h: 14.8,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  a.box('stable-wall', 0, 0, 0, w - 0.1, 9.6, d, 'render', { tone: 0.72 });
  f.trim(0, 0, w + 0.1, 0.8, 0.12, 'concreteDark', { tier: 0 });
  for (const [i, u] of [-14.6, -9.6, -4.8, 5, 9.8, 14.6].entries()) {
    const bricked = i === 1 || i === 4;
    f.window(
      u,
      0.05,
      3,
      2.7,
      bricked ? 'bricked' : i === 2 ? 'void' : 'plankDoor',
      { out: 0.14 },
    );
    f.shape('archFill', u, 2.75, 3, 1.5, 0.14, bricked ? 'brickSoot' : 'iron', {
      tone: 0.55,
    });
    f.shape('archRing', u, 2.75, 3.66, 1.83, 0.24, 'brickPale');
    f.decal(u, 0.1, 3.6, 1.6, 'damp', { out: 0.16 });
  }
  a.box('loft', -9.6, 5.2, 0.5, w - 19.2, 4.4, d + 1, 'timber', { tone: 0.8 });
  a.box('loft', 11.2, 5.2, 0.5, w - 22.4, 4.4, d + 1, 'timber', { tone: 0.95 });
  a.mass('loft-roof', 'shedN', -9.4, 9.6, 0.5, w - 18.6, 3, d + 1.9, 'slate');
  a.mass(
    'loft-roof',
    'shedN',
    11.4,
    9.6,
    0.5,
    w - 21.8,
    2.6,
    d + 1.9,
    'corrugatedDark',
  );
  const l = a.face('front', d / 2 + 1);
  for (const [i, u] of [-15.4, -11.6, -7.8, -4, 7.4, 11.2, 15].entries())
    l.window(
      u,
      6.2,
      2.5,
      2,
      i === 3 ? 'pairBoarded' : i === 5 ? 'void' : 'louvre',
    );
  for (const u of [-17.2, -13.5, -9.7, -5.9, -2.1, 5.3, 9.3, 13.1, 17])
    l.trim(u, 5.2, 0.28, 4.2, 0.16, 'timber', { tone: 0.55 });
  // Carriage arch in a taller gabled bay, off centre.
  a.box('gate-bay', 0.9, 0, 0.6, 6.4, 11.4, d + 1.2, 'render', {
    tone: 0.64,
  });
  a.mass('gate-gable', 'prismZ', 0.9, 11.4, 0.5, 7.2, 3.2, d + 1.8, 'slate');
  const g = a.face('front', d / 2 + 1.2);
  wagonDoor(a, g, 0.9, 0.05, 3.8, 4.2, { tone: 0.9 });
  g.shape('archRing', 0.9, 4.4, 5, 2.3, 0.3, 'trim');
  g.opening(0.9, 7.4, 2, 2.6, 'plankDoor', { frame: 'timber' });
  a.trim('box', 0.9, 10.6, d / 2 + 2, 0.24, 0.3, 2.4, 'iron', { tier: 0 });
  g.trim(0.9, 5.84, 5.2, 1.02, 0.31, 'iron');
  g.text(0.9, 5.9, 5, 0.9, 'DRAY YARD', { plate: true, out: 0.33 });
  // Perimeter behind: corrugated bays between masts, lifted in the middle.
  const wall = wallFrame(k, 'stables-wall', 'rail', -160, -246, 0),
    h = wall.face('front', 0);
  for (const u of [-18.4, -9.2, 0, 9.2, 18.4])
    wall.box('mast', u, 0, 0.3, 0.9, u === 0 ? 29.6 : 26, 0.6, 'steel');
  for (const [i, u] of [-13.8, -4.6, 4.6, 13.8].entries()) {
    h.trim(
      u,
      11,
      8.2,
      13.6,
      0.12,
      i === 2 ? 'corrugatedDark' : i === 0 ? 'brick' : 'corrugated',
      { tier: 0, tone: i ? 0.9 : 0.75 },
    );
    if (i % 3)
      h.window(u, 14, 7.4, 2.6, i === 1 ? 'gridBroken' : 'ribbon', {
        out: 0.16,
      });
    h.window(u, 19.4, 5.6, 2.6, i === 2 ? 'grid' : 'louvre', { out: 0.16 });
  }
  h.trim(0, 18.2, 37, 0.4, 0.5, 'iron', { tier: 0 });
  wall.box('monitor', 0, 25, 0.1, 18, 4, 1.4, 'corrugated');
  wall.mass('monitor-roof', 'prismX', 0, 29, 0.1, 18.8, 1.6, 2.2, 'slate');
  for (const u of [-5.8, 0, 5.8])
    wall.face('front', 0.8).window(u, 26, 4.6, 2, u ? 'ribbon' : 'gridBroken');
}
/** Hoist tower rising behind the freight depot room. */
function depotTower(k: LevelKit) {
  const a = wallFrame(k, 'depot-tower', 'rail', -125, -246, 0),
    f = a.face('front', 1);
  // Starts above the depot's back door, which opens on to the wall's foot.
  a.box('tower-back', -2, 5, 0.5, 16, 20.6, 1, 'corrugatedDark');
  a.box('tower', -2, 19.4, 1.2, 9, 10.6, 2.4, 'corrugated');
  a.mass('tower-roof', 'prismZ', -2, 30, 1.2, 9.8, 2.8, 3.4, 'corrugatedDark');
  const g = a.face('front', 2.4);
  g.opening(-3.6, 25, 2.2, 2.6, 'gridBroken', { frame: 'steel' });
  g.opening(-0.2, 25, 2.2, 2.6, 'grid', { frame: 'steel' });
  g.text(-2, 21.4, 7.8, 2, 'DEPOT A', { out: 0.06 });
  for (const u of [-5.8, 1.8]) bracket(a, u, 19.4, 1, 1.4, 2, 0.26, 'steel', 0);
  for (const u of [-9.8, 5.8, 12.4])
    f.trim(u, 13, 0.7, 11, 0.3, 'steel', { tier: 0 });
  const w = a.face('front', 0);
  w.trim(9.8, 12.5, 7, 12, 0.12, 'brick', { tier: 0, tone: 0.76 });
  archedLight(over(w, 0.13), 9.8, 16, 2.4, 3.6, 'sashBroken', {
    frame: 'brickPale',
  });
  cornice(w, 9.8, 24.7, 7.6, 0.8);
}
/** Three gabled warehouses of different height sharing one timber quay. */
function bondedStore(k: LevelKit) {
  const d = 11.4,
    a = building(k, 'rail', {
      id: 'bonded-store',
      name: 'BONDED STORE / TRIPLE GABLE',
      x: -86.5,
      z: -240.2,
      w: 43,
      d,
      h: 23.8,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  const units: [
    number,
    number,
    number,
    number,
    'brick' | 'brickPale' | 'timber',
    number,
  ][] = [
    [-14.4, 14.2, 17.6, 5.2, 'brick', 0.84],
    [1.2, 17, 12.4, 5, 'timber', 0.95],
    [15.6, 11.8, 16.4, 4.4, 'brick', 0.72],
  ];
  for (const [i, [x, w, eaves, rise, finish, tone]] of units.entries()) {
    a.box('store', x, 0, 0, w, eaves, d, finish, { tone });
    a.mass('store-gable', 'prismZ', x, eaves, 0, w, rise, d - 0.1, finish, {
      tone: tone * 0.95,
    });
    const run = Math.hypot(w / 2, rise),
      pitch = Math.atan2(rise, w / 2);
    for (const s of [-1, 1])
      a.trim(
        'box',
        x + (s * w) / 4,
        eaves + rise / 2,
        0.3,
        run + 0.5,
        0.24,
        d + 0.8,
        i === 1 ? 'corrugatedDark' : 'slate',
        { tier: 0, rz: -s * pitch },
      );
    f.trim(x, 0, w + 0.06, 1.1, 0.12, 'concrete', { tier: 0 });
  }
  // West store: loading slaps stacked under a lucam.
  lucam(a, -14.4, 16.4, d / 2);
  for (const y of [1.2, 5.4, 9.6]) {
    f.opening(-14.4, y, 2.2, 3, y > 9 ? 'void' : 'plankDoor', {
      frame: 'timber',
      sill: false,
    });
    f.trim(-14.4, y - 0.16, 3.4, 0.2, 0.6, 'timber', { tone: 0.6 });
    for (const s of [-1, 1])
      f.opening(
        -14.4 + s * 4.4,
        y + 0.9,
        1.3,
        1.7,
        (y > 5 && s > 0) || y > 9 ? 'sashBoarded' : 'sash',
        { frame: 'brickPale' },
      );
  }
  for (const u of [-20.8, -8])
    f.trim(u, 1.1, 1, 16.4, 0.24, 'brickSoot', { tier: 0 });
  f.text(-18.1, 13, 4, 1.1, 'KAINOS');
  f.text(-10.7, 13, 4, 1.1, 'BONDED');
  // Middle store: boarded front, wide doors, a strip of lights under the eaves.
  for (let i = 0; i <= 6; i++)
    f.trim(1.2 - 8.4 + i * 2.8, 1.1, 0.3, 11.3, 0.18, 'timber', {
      tier: 0,
      tone: 0.6,
    });
  wagonDoor(a, f, -1.6, 1.2, 4.6, 4.2, { slide: 2.4 });
  wagonDoor(a, f, 5.4, 1.2, 4.4, 4.2, { tone: 0.75 });
  for (const [i, u] of [-5.8, -3, 2.6, 5.4, 8.2].entries())
    f.window(
      u,
      7.6,
      2.3,
      1.7,
      i === 1 ? 'gridBroken' : i === 3 ? 'louvre' : 'grid',
    );
  f.opening(1.2, 11.6, 2.6, 2.6, 'louvre', { frame: 'timber' });
  f.trim(1.2, 6.6, 17, 0.3, 0.26, 'timber', { tone: 0.55 });
  // East store: tall and narrow with a stair slit and bricked lights.
  for (const [y, tile] of [
    [2.2, 'bricked'],
    [6.4, 'sash'],
    [10.8, 'sashBroken'],
  ] as const) {
    archedLight(f, 13, y, 1.7, 2.1, tile, { frame: 'brickPale' });
    if (y > 5)
      archedLight(f, 18.2, y, 1.7, 2.1, y > 10 ? 'sash' : 'bricked', {
        frame: 'brickPale',
      });
  }
  f.window(18.2, 0.1, 1.6, 2.7, 'steelDoor', { out: 0.14 });
  f.trim(18.2, 2.8, 2.3, 0.34, 0.3, 'trim');
  f.shape('cylinderZ', 15.6, 15.5, 2.3, 2.3, 0.2, 'trim');
  f.shape('cylinderZ', 15.6, 15.7, 1.9, 1.9, 0.24, 'iron', { tone: 0.6 });
  for (const u of [-7, 9.7]) downpipe(a, u, d / 2, 1.2, 12);
  // Shared quay: brick base, timber deck, steps, a siding in front of it.
  a.box('quay', -5.5, 0, d / 2 + 1.3, 30, 0.95, 2.6, 'brickSoot', {
    tone: 0.9,
  });
  a.box('quay-deck', -5.5, 0.95, d / 2 + 1.35, 30.4, 0.2, 2.8, 'timber', {
    tone: 0.9,
  });
  a.box('quay-step', 10, 0, d / 2 + 1.2, 0.7, 0.6, 1.8, 'concrete');
  a.box('crates', -11, 1.15, d / 2 + 1, 1.7, 1.1, 1.3, 'timber');
  a.box('crates', -9.2, 1.15, d / 2 + 0.9, 1.1, 0.8, 1.1, 'timber', {
    tone: 0.8,
  });
  for (const [i, u] of [-17.4, -9.6, -1.8, 6].entries()) {
    if (i !== 2)
      a.trim(
        'box',
        u + 1,
        6,
        d / 2 + 1.7,
        7.7,
        0.14,
        3.4,
        i % 2 ? 'corrugated' : 'rust',
        { tier: 0, rx: 0.12 },
      );
    bracket(a, u + 1, 5.9, d / 2, 2.9, 1.3, 0.14, 'iron');
  }
  track(a, -20, 21, d / 2 + 5);
  a.model('tank-wagon', 'tank-wagon', -13.6, 0.1, d / 2 + 5, { quarter: 1 });
  a.stain(-13, 0, d / 2 + 5, 11, 5, 'oilB');
  a.stain(15.5, 0, d / 2 + 2, 8, 4, 'damp');
  storeWall(k);
}
/** Timber hoist housing cantilevered from a gable. */
function lucam(a: Arch, x: number, y: number, z: number) {
  a.box('lucam', x, y, z + 1.2, 3, 3.3, 2.5, 'timber', { tone: 0.8 });
  a.mass('lucam-roof', 'prismZ', x, y + 3.3, z + 1.1, 3.8, 1.6, 3.4, 'slate');
  for (const s of [-1.2, 1.2])
    bracket(a, x + s, y, z, 2.2, 2, 0.24, 'timber', 0);
  a.face('front', z + 2.45).window(x, y + 0.7, 1.6, 1.8, 'void');
  a.bar([x, y + 0.1, z + 1.7], [x, 3.4, z + 1.7], 0.07, 'iron');
  a.trim('box', x, 2.7, z + 1.7, 0.4, 0.7, 0.3, 'rust');
}
function storeWall(k: LevelKit) {
  const a = wallFrame(k, 'store-wall', 'rail', -86, -246, 0),
    f = a.face('front', 0);
  for (const u of [-24, -12.6, 0, 12.6, 23])
    a.box('wall-pier', u, 0, 0.3, 1.2, 26.4, 0.7, 'brickSoot');
  f.trim(0, 11, 47, 14, 0.12, 'corrugated', { tier: 0, tone: 0.85 });
  // The first light is narrow and set west, clear of the store's gable.
  for (const [i, u] of [-20.6, -6.3, 6.3, 17.8].entries())
    f.window(
      u,
      19.6,
      i ? 9 : 5.4,
      3,
      i === 1 ? 'gridBroken' : i === 3 ? 'louvre' : 'ribbon',
      { out: 0.16 },
    );
  a.box('crest', 6.3, 25.4, 0, 11.4, 2.8, 1.4, 'corrugatedDark');
  a.mass('crest-roof', 'prismX', 6.3, 28.2, 0, 12, 1.5, 2.2, 'slate');
  cornice(f, -12, 25, 24, 0.7, 'iron');
}
