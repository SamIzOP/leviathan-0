import type { LevelKit } from '../../level-kit';
import { building, wallFrame } from '../registry';
import {
  archedLight,
  blindArch,
  bracket,
  cornice,
  over,
  pipeRun,
  railing,
  wagonDoor,
} from './rail-parts';
/** The faces of the two dividing walls that no other building covers. */
export function spineWalls(k: LevelKit) {
  gantryWall(k);
  winchHouse(k);
  yardNose(k);
  crossDock(k);
  throatWall(k);
  pitNose(k);
  shedReturn(k);
  bankFaces(k);
  lowRoad(k);
}
/** North face of the first divider: a steel-framed iron wall serving the crane,
 * with an inspection walkway at half height. Low relief stays clear of the
 * crane's bogies and the jumping blocks. */
function gantryWall(k: LevelKit) {
  const a = wallFrame(k, 'gantry-wall', 'rail', -149, -128, 2),
    f = a.face('front', 0),
    frames = [55, 43.6, 32, 22.6, 8.6, -4, -14, -24, -35, -45.4, -55.6];
  for (const [i, u] of frames.entries()) {
    a.box('frame', u, 0, 0.22, 0.9, i % 3 === 1 ? 24.6 : 22.6, 0.5, 'steel');
    f.trim(u, 0, 1.3, 0.9, 0.66, 'concrete');
  }
  frames.slice(1).forEach((u, i) => {
    const v = frames[i]!,
      mid = (u + v) / 2,
      w = v - u - 0.9,
      iron = i % 4 !== 2;
    f.trim(mid, 0, w, 2.6, 0.12, 'concreteDark', { tier: 0, tone: 1.1 });
    f.trim(
      mid,
      2.6,
      w,
      11.6,
      0.1,
      iron ? (i % 2 ? 'corrugated' : 'corrugatedDark') : 'brick',
      { tier: 0, tone: iron ? 1 : 0.88 },
    );
    if (iron && i !== 5)
      f.window(mid, 8.2, w - 1.2, 2.4, i % 3 === 1 ? 'gridBroken' : 'ribbon', {
        out: 0.14,
      });
    else blindArch(f, mid, 4.4, 4, 4.4, 'brickPale', 'brickSoot', 0.34);
    f.window(
      mid,
      16.6,
      w * 0.62,
      3,
      i % 3 === 0 ? 'louvre' : i % 3 === 1 ? 'grid' : 'gridBroken',
      { out: 0.06 },
    );
    if (i % 2) f.trim(mid + w * 0.2, 4, 2.8, 3.4, 0.16, 'rust', { tier: 0 });
    // The winch house stands in front of the sixth bay.
    if (i !== 5)
      f.decal(
        mid - 1,
        4.6,
        Math.min(w, 7),
        3.6,
        i % 2 ? 'rustStreak' : 'streakA',
        { out: 0.18 },
      );
  });
  f.trim(0, 14.2, 111, 0.6, 0.55, 'steel', { tier: 0 });
  f.trim(0, 21.4, 112, 0.6, 0.6, 'iron', { tier: 0 });
  // Doors at ground level: stores, a shutter and a notice for the crane road.
  over(f, 0.13).opening(49.4, 0.05, 1.4, 2.5, 'steelDoor', {
    frame: 'trim',
    sill: false,
  });
  over(f, 0.13).opening(37.6, 0.05, 4.2, 4.2, 'shutter', {
    frame: 'steel',
    sill: false,
  });
  over(f, 0.13).opening(-29.4, 0.05, 1.4, 2.5, 'plankDoor', {
    frame: 'trim',
    sill: false,
  });
  over(f, 0.13).opening(-19, 0.05, 3.8, 3.8, 'shutter', {
    frame: 'steel',
    sill: false,
  });
  f.text(27.4, 2.9, 7.6, 1.1, 'CRANE ROAD', { plate: true, out: 0.14 });
  f.decal(-50.4, 0.2, 5, 2, 'hazard', { out: 0.16 });
  f.decal(17, 0.2, 5, 2, 'hazard', { out: 0.16 });
  // Inspection walkway on brackets, missing its western third.
  a.box('crane-walk', -20.5, 14.8, 0.9, 58, 0.16, 1.1, 'iron');
  railing(a, [-49.4, 14.96, 1.4], [8.4, 14.96, 1.4], 1, 4.2);
  for (const u of frames.slice(4))
    bracket(a, u + 0.1, 14.7, 0.4, 1, 1.4, 0.16, 'steel');
  pipeRun(a, 10, 54, [13.2, 12.4], 0.1, 0.42);
  // Roof monitors step the skyline between the crane's legs.
  for (const [u, w, h] of [
    [47, 13, 2.8],
    [27.4, 8, 4.4],
    [-30, 15, 3.2],
  ] as const) {
    a.box('monitor', u, 21.9, 0.1, w, h, 1.6, 'corrugated');
    a.mass(
      'monitor-roof',
      'prismX',
      u,
      21.9 + h,
      0.1,
      w + 0.8,
      1.4,
      2.6,
      'corrugatedDark',
    );
    const m = a.face('front', 0.9);
    for (const v of m.bays(w - 1, 4))
      m.window(u + v, 22.4, 3.2, h - 1, h > 4 ? 'louvre' : 'ribbon');
  }
}
/** Barrel-roofed winch house for the crane's haulage ropes. */
function winchHouse(k: LevelKit) {
  const w = 12,
    d = 4.6,
    a = building(k, 'rail', {
      id: 'winch-house',
      name: 'WINCH HOUSE / IRON BARREL',
      x: -144,
      z: -130.4,
      turn: 2,
      w,
      d,
      h: 10.6,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  a.box('winch-base', 0, 0, 0, w, 1.4, d, 'concrete');
  a.box('winch-body', 0, 1.4, 0, w - 0.2, 5.8, d - 0.1, 'brick', {
    tone: 0.92,
  });
  a.mass(
    'winch-roof',
    'vaultX',
    0,
    7.2,
    0.1,
    w + 0.8,
    2.9,
    d + 0.9,
    'corrugated',
  );
  a.box('winch-vent', 2.4, 9.6, 0, 2.4, 1.2, 1.4, 'iron');
  f.trim(0, 6.8, w + 0.5, 0.4, 0.3, 'trim', { tier: 0 });
  wagonDoor(a, f, -2.8, 0.05, 3.8, 4.4, { slide: -1.6 });
  archedLight(f, 1.6, 2.3, 1.8, 1.8, 'sash', { frame: 'brickPale' });
  archedLight(f, 4.4, 2.3, 1.8, 1.8, 'sashBoarded', { frame: 'brickPale' });
  f.text(2.9, 5.65, 5.4, 0.85, 'No.1 WINCH', { plate: true, out: 0.06 });
  a.model('winch', 'winch', 4.2, 0, d / 2 + 1.2);
  a.stain(-2.6, 0, d / 2 + 1.6, 5, 3.4, 'oilB');
}
/** East end of the first divider: a tapering corner tower at the turn. */
function yardNose(k: LevelKit) {
  const a = wallFrame(k, 'yard-nose', 'rail', -92, -125, 1),
    f = a.face('front', 1.3);
  a.box('nose-plinth', 0, 0, 0.6, 7.6, 2.2, 1.7, 'concrete');
  a.box('nose', 0, 2.2, 0.3, 7.2, 21, 2, 'brick', { tone: 0.92 });
  a.box('nose-head', 0, 23.2, -1.4, 7.8, 0.6, 5.6, 'trim');
  a.box('nose-lantern', 0, 23.8, -1.4, 6.4, 3.2, 4.4, 'timber', { tone: 1.05 });
  a.mass('nose-cap', 'pyramid', 0, 27, -1.4, 7.8, 3, 5.8, 'slate');
  for (const s of [-1, 1])
    f.trim(s * 3.13, 2.2, 1, 21, 0.24, 'brickSoot', { tier: 0 });
  f.trim(0, 13.4, 7.4, 0.4, 0.3, 'trim', { tier: 0 });
  f.text(0, 8.3, 3, 4.2, '3', { out: 0.06 });
  f.text(0, 6.6, 5, 1.2, 'NORTH YARD', { plate: true, out: 0.06 });
  archedLight(f, 0, 15.4, 2, 3.6, 'sashBroken', { frame: 'trim' });
  const l = a.face('front', 0.8);
  for (const u of [-1.6, 1.6])
    l.window(u, 24.5, 2.4, 1.9, u < 0 ? 'grid' : 'gridBroken');
  f.decal(-1.6, 2.4, 3, 4, 'crack');
  f.decal(1.4, 10.6, 3.4, 3, 'streakA');
  bracket(a, -2.2, 11.6, 1.3, 1.6, 1, 0.1, 'iron');
  a.trim('box', -2.2, 11, 2.7, 0.7, 0.5, 0.5, 'iron');
}
/** North face of the second divider, over the stacked containers: a timber
 * cross-dock gallery, iron cladding, then a gabled brick transfer house. */
function crossDock(k: LevelKit) {
  const a = wallFrame(k, 'cross-dock', 'rail', -120, -188, 2),
    f = a.face('front', 0);
  for (const u of [57, 45.4, 34, 22.4, 11, -0.4, -12, -23.6])
    f.trim(u, 0, 1, 22, 0.3, 'steel', { tier: 0 });
  for (const [i, u] of [51.2, 39.7, 28.2, 16.7, 5.3, -6.2, -17.8].entries()) {
    f.trim(u, 0.2, 10.2, 10, 0.08, i % 3 === 1 ? 'brick' : 'corrugatedDark', {
      tier: 0,
      tone: i % 3 === 1 ? 0.88 : 1.1,
    });
    f.trim(u, 17.6, 10.2, 4.2, 0.1, i % 2 ? 'corrugated' : 'rust', {
      tier: 0,
      tone: i % 2 ? 1 : 0.9,
    });
    if (i > 2)
      f.window(
        u,
        12.4,
        8.4,
        3.2,
        i === 4 ? 'gridBroken' : i === 6 ? 'louvre' : 'grid',
        { out: 0.06 },
      );
    if (i % 2) f.decal(u, 1, 7, 7, 'streakA', { out: 0.12 });
  }
  f.trim(16.6, 10.6, 81, 0.5, 0.5, 'iron', { tier: 0 });
  // Gallery high over the boxes, out of reach of anyone standing on them.
  a.box('gallery', 39.6, 12.2, 1.6, 34, 4.4, 3.2, 'timber', { tone: 1 });
  a.trim('box', 39.6, 12, 1.65, 34.4, 0.3, 3.5, 'timber', {
    tier: 0,
    tone: 0.7,
  });
  a.mass(
    'gallery-roof',
    'shedN',
    39.6,
    16.6,
    1.7,
    35,
    2.2,
    4.2,
    'corrugatedDark',
  );
  const g = a.face('front', 3.2);
  for (const [i, u] of [25, 29, 33, 41.6, 45.6, 53.4].entries())
    g.opening(
      u,
      13.6,
      i === 5 ? 2 : 2.9,
      1.8,
      i === 1 ? 'sashBoarded' : i === 4 ? 'gridBroken' : 'grid',
      { frame: 'timber' },
    );
  for (const u of [37.3, 49.6]) {
    g.window(u, 12.4, 2.2, 3.4, u < 40 ? 'plankDoor' : 'void');
    a.trim('box', u, 16.2, 4.2, 0.24, 0.3, 2.2, 'iron', { tier: 0 });
    a.bar([u, 16.2, 5], [u, 10.4, 5], 0.07, 'iron');
    a.trim('box', u, 9.8, 5, 0.45, 0.6, 0.35, 'rust');
  }
  for (const u of [23.4, 31, 39.6, 48, 56])
    bracket(a, u, 12, 0, 2.9, 3, 0.28, 'timber', 0);
  g.text(43.6, 12.3, 7, 0.95, 'CROSS DOCK', { plate: true, out: 0.06 });
  // Transfer house: brick bays under a broad gable.
  const x = -41;
  a.box('transfer-front', x, 0, 0.35, 34, 23.6, 0.7, 'brick', { tone: 0.9 });
  a.mass('transfer-gable', 'prismZ', x + 6, 23.6, 0.2, 19, 5.4, 1.6, 'brick', {
    tone: 0.86,
  });
  const t = a.face('front', 0.7);
  for (const u of [-57, -47.6, -38.2, -28.8, -25])
    t.trim(u, 0, 1.2, 23.4, 0.3, 'brickSoot', { tier: 0 });
  for (const [i, u] of [-52.3, -42.9, -33.5].entries()) {
    archedLight(t, u, 11, 4.2, 5.6, i === 1 ? 'gridBroken' : 'grid', {
      frame: 'brickPale',
      proud: 0.3,
    });
    if (i === 0) wagonDoor(a, t, u, 0.05, 4.4, 5, { slide: 2 });
    else if (i === 1)
      blindArch(t, u, 1.4, 4, 3.6, 'brickPale', 'concreteDark', 0.3);
    else t.opening(u, 0.05, 4, 4.4, 'shutter', { frame: 'trim', sill: false });
    t.decal(u, 6.2, 6, 2.15, i % 2 ? 'streakA' : 'rustStreak');
  }
  t.trim(x, 8.4, 34, 0.5, 0.36, 'trim', { tier: 0 });
  cornice(t, x, 23, 34.4, 0.7);
  a.face('front', 1).opening(x + 6, 24.6, 2.6, 2, 'louvre', { frame: 'trim' });
  t.trim(-42.9, 9.1, 21.6, 1.8, 0.34, 'corrugatedDark', { tier: 0 });
  t.text(-42.9, 9.3, 21, 1.4, 'TRANSFER HOUSE', { out: 0.38 });
}
/** South face beside the hero, where its roads run out into the yard. */
function throatWall(k: LevelKit) {
  const a = wallFrame(k, 'throat-wall', 'rail', -79, -182, 0),
    f = a.face('front', 0);
  for (const u of [-15.4, -5.2, 5, 15.2])
    a.box('wall-pier', u, 0, 0.3, 1.2, 23.4, 0.7, 'brickSoot');
  for (const [i, u] of [-10.3, -0.1, 10.1].entries()) {
    f.trim(u, 0, 9, 1.4, 0.12, 'concreteDark', { tier: 0, tone: 1.1 });
    f.trim(u, 1.4, 9, 20.4, 0.08, i === 1 ? 'corrugated' : 'brick', {
      tier: 0,
      tone: i === 1 ? 1 : 0.92,
    });
    if (i === 1) {
      over(f, 0.13).opening(u, 9, 6.4, 3.4, 'gridBroken', { frame: 'steel' });
      over(f, 0.13).opening(u, 15, 6.4, 3, 'louvre', { frame: 'steel' });
      over(f, 0.13).opening(u, 0.05, 4.2, 4.4, 'shutter', {
        frame: 'steel',
        sill: false,
      });
    } else {
      blindArch(f, u, 3, 5, 5.4, 'brickPale', 'brickSoot', 0.34);
      archedLight(over(f, 0.1), u, 14, 2.6, 3.4, i ? 'bricked' : 'sash', {
        frame: 'brickPale',
      });
    }
    f.decal(u, 9.4, 6, 4, 'streakA', { out: 0.12 });
  }
  cornice(f, 0, 21.8, 32, 0.8);
  a.box('throat-crest', 5, 22.3, 0, 10.6, 3.2, 1.4, 'corrugatedDark');
  a.mass('throat-crest-roof', 'prismX', 5, 25.5, 0, 11.4, 1.4, 2.2, 'slate');
  pipeRun(a, -15, 15, [12.9], 0.05, 0.4);
}
/** West end of the second divider, standing over the sunken road. */
function pitNose(k: LevelKit) {
  const a = wallFrame(k, 'pit-nose', 'rail', -178, -185, 3),
    f = a.face('front', 0.8);
  a.box('pit-nose-base', 0, 0, 0.3, 6.8, 6.4, 1.4, 'concrete', { tone: 0.85 });
  a.box('pit-nose-face', 0, 6.4, 0.2, 6.6, 16.8, 1.2, 'brick', { tone: 0.88 });
  f.trim(0, 6.2, 7, 0.4, 0.36, 'trim', { tier: 0 });
  f.trim(0, 14.4, 6.6, 0.4, 0.3, 'trim', { tier: 0 });
  a.box('pit-nose-head', 0, 23.2, -1, 7.2, 0.7, 4, 'trim');
  a.mass('pit-nose-cap', 'prismZ', 0, 23.9, -1, 6.6, 2.4, 3.6, 'slate');
  for (const u of [-2.6, 2.6])
    f.trim(u, 6.4, 0.9, 16.8, 0.26, 'brickSoot', { tier: 0 });
  f.text(0, 9.2, 2.8, 4, '2', { out: 0.06 });
  f.text(0, 7.4, 4.2, 1.1, 'LOW ROAD', { plate: true, out: 0.06 });
  f.opening(0, 15.4, 2.2, 3.4, 'louvre', { frame: 'trim' });
  f.decal(-0.6, 1, 3.4, 4, 'spall', { out: 0.22 });
  f.decal(0.6, 11.4, 3.6, 3.6, 'rustStreak');
}
/** Return of the second divider beside the shed's western end. */
function shedReturn(k: LevelKit) {
  const f = wallFrame(k, 'shed-return', 'rail', -174.9, -182, 0).face(
    'front',
    0,
  );
  f.trim(0, 0, 6, 6.4, 0.12, 'concreteDark', { tier: 0, tone: 1.1 });
  f.trim(0, 6.4, 6, 15.4, 0.1, 'brick', { tier: 0, tone: 0.88 });
  for (const y of [6.2, 14.4, 21.6])
    f.trim(0, y, 6.1, 0.4, 0.3, 'trim', { tier: 0 });
  over(f, 0.11).opening(-0.4, 16, 1.8, 3.4, 'louvre', { frame: 'trim' });
  blindArch(f, -0.4, 8, 2.4, 3.4, 'brickPale', 'brickSoot', 0.3);
  f.decal(0.4, 1.4, 4, 4.4, 'streakA', { out: 0.14 });
}
/** The loading ramp's bare sides become a brick retaining bank. Flush relief
 * only: the top is a route, so nothing may add a step beside it. */
function bankFaces(k: LevelKit) {
  const n = wallFrame(k, 'bank-face', 'rail', -130, -208, 2),
    f = n.face('front', 0);
  f.trim(0, 0, 45.8, 0.6, 0.2, 'concrete', { tier: 0 });
  f.trim(0, 0.6, 45.8, 2.9, 0.08, 'brick', { tier: 0, tone: 0.86 });
  f.trim(0, 3.5, 45.8, 0.42, 0.24, 'trim', { tier: 0 });
  for (const [i, u] of f.bays(44, 5.5).entries()) {
    f.trim(u - 2.75, 0.6, 0.8, 2.9, 0.26, 'brickSoot');
    if (i === 2 || i === 6) {
      over(f, 0.09).opening(
        u,
        0.6,
        2.4,
        2.2,
        i === 2 ? 'plankDoor' : 'bricked',
        {
          frame: 'timber',
          sill: false,
        },
      );
    } else {
      f.shape('archFill', u, 1.7, 3, 1.5, 0.11, 'brickSoot', {
        tone: 0.8,
        tier: 2,
      });
      f.trim(u, 0.6, 3, 1.1, 0.11, 'brickSoot', { tone: 0.8 });
      f.shape('archRing', u, 1.7, 3.6, 1.75, 0.2, 'brickPale', { tier: 2 });
    }
    if (i % 3 === 0) f.decal(u, 0.3, 4, 3, 'damp', { out: 0.21 });
  }
  const e = wallFrame(k, 'bank-end', 'rail', -107, -204, 1).face('front', 0);
  e.trim(0, 0, 7.7, 3.5, 0.08, 'brick', { tier: 0, tone: 0.86 });
  e.trim(0, 3.5, 8, 0.42, 0.2, 'trim', { tier: 0 });
  for (const u of [-3.5, 3.5]) e.trim(u, 0, 0.8, 3.5, 0.22, 'brickSoot');
  e.decal(0, 0.7, 5, 2, 'hazard', { out: 0.12 });
}
/** Trestle that carries the stacked boxes where they hang over the low road. */
function lowRoad(k: LevelKit) {
  const a = wallFrame(k, 'box-trestle', 'rail', -170, -191.4, 0);
  for (const x of [-5.2, 0, 5.2]) {
    for (const z of [-2.2, 2.2])
      a.box('trestle-post', x, -3, z, 0.8, 2.6, 0.8, 'timber');
    a.box('trestle-cap', x, -0.4, 0, 0.6, 0.4, 5.6, 'timber');
  }
}
