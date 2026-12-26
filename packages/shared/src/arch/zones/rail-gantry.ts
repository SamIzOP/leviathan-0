import type { LevelKit } from '../../level-kit';
import { landmark } from '../registry';
import type { Arch } from '../builder';
import { bufferStop, lattice, railing, type P3 } from './rail-parts';
/** Levels of the goliath crane, metres above the yard. */
const SILL = 5,
  CHORD = 43.5,
  TOP = 50,
  APEX = 61.4,
  // Girder centre line and the reach of the leg feet either side of it.
  MID = 0.7,
  SOUTH = 8.6,
  NORTH = -7.2,
  TRUSS = 3.2,
  WEST = -36,
  EAST = [22.4, 30.4] as const;
/** 62 m travelling goliath crane: a pinned west leg, a wide braced east tower,
 * a double lattice girder and a cantilever boom on a stayed king post. */
export function freightGantry(k: LevelKit) {
  const c = landmark(k, 'freight-gantry', 'rail', -130, -140, 62, {
    prop: 'prop.gantry-crane',
    w: 109,
    d: 22,
    dx: 7.5,
  });
  leg(c, [WEST]);
  leg(c, [...EAST]);
  girder(c);
  kingPost(c);
  machinery(c);
  trolley(c);
}
/** Point on a raking leg at height y: feet spread, heads under the trusses. */
function on(x: number, side: 1 | -1, y: number): P3 {
  const t = Math.max(0, (y - SILL) / (CHORD - SILL)),
    foot = side > 0 ? SOUTH : NORTH;
  return [x, y, foot + (MID + side * TRUSS - foot) * t];
}
function leg(c: Arch, lines: number[]) {
  for (const x of lines) {
    // Rail on a concrete strip, stopped off before the roadway.
    c.trim('box', x, 0, MID, 1.7, 0.1, 21.6, 'concrete', { tier: 1 });
    c.trim('box', x, 0.08, MID, 0.16, 0.18, 21.6, 'steelPale', { tier: 1 });
    for (const [z, face] of [
      [-9.7, 1],
      [11.1, -1],
    ] as const)
      bufferStop(c.at(x, 0, z, 1), 0, 0, face === 1 ? -1 : 1);
    for (const z of [SOUTH, NORTH]) {
      c.box('bogie', x, 0.35, z, 1.4, 1.35, 4.6, 'steel', { tone: 0.8 });
      c.box('equaliser', x, 1.7, z, 1.2, 3.6, 2.4, 'steel');
      c.trim('box', x, 1.5, z, 1.62, 0.5, 3.2, 'iron', { tier: 1 });
      for (const dz of [-1.6, 0, 1.6])
        c.trim('cylinderX', x, 0.22, z + dz, 1.66, 1, 1, 'iron', { tier: 1 });
    }
    // Portal sill ties the two feet high above the yard.
    c.box('sill', x, SILL, MID, 1.3, 1.7, SOUTH - NORTH + 1.4, 'steel');
    c.trim('box', x, SILL + 1.7, MID, 1.7, 0.16, 16, 'iron', { tier: 1 });
    for (const side of [1, -1] as const)
      c.bar(
        on(x, side, SILL),
        on(x, side, CHORD + 0.3),
        lines.length > 1 ? 1.25 : 1.5,
        'steel',
        { tier: 0 },
      );
    const levels = [6.4, 16, 25, 33.5, CHORD];
    levels.forEach((y, i) => {
      if (i) c.bar(on(x, 1, y), on(x, -1, y), 0.75, 'steel', { tier: 0 });
      const next = levels[i + 1];
      if (next === undefined) return;
      c.bar(on(x, 1, y), on(x, -1, next), 0.42, 'steel', { tier: 0 });
      c.bar(on(x, -1, y), on(x, 1, next), 0.42, 'steel', { tier: 0 });
      for (const side of [1, -1] as const) {
        const p = on(x, side, next);
        c.trim('box', x, p[1] - 0.9, p[2], 1.62, 1.8, 1.8, 'iron', {
          tier: 1,
        });
      }
    });
  }
  // Bearing casting under the girder.
  const mid = lines.reduce((n, x) => n + x, 0) / lines.length;
  c.box(
    'headstock',
    mid,
    CHORD - 1.5,
    MID,
    lines.length > 1 ? 10.4 : 3,
    1.5,
    8.4,
    'steel',
  );
  if (lines.length < 2) return;
  const [x0, x1] = lines as [number, number];
  for (const side of [1, -1] as const) {
    const levels = [6.4, 16, 25, 33.5, CHORD - 1];
    levels.forEach((y, i) => {
      const p = on(x0, side, y),
        q = on(x1, side, y),
        next = levels[i + 1];
      c.bar(p, q, 0.6, 'steel', { tier: 0 });
      if (next === undefined) return;
      const s = i % 2 ? 1 : 0;
      c.bar(
        on(s ? x0 : x1, side, y),
        on(s ? x1 : x0, side, next),
        0.36,
        'steel',
        { tier: 0 },
      );
    });
  }
  // Access stair zigzags up the outside of the north face from the sill.
  const flights = 7,
    rise = (CHORD - 7) / flights;
  for (let i = 0; i < flights; i++) {
    const y = 6.8 + i * rise,
      z0 = on(x0, -1, y)[2] - 1,
      z1 = on(x0, -1, y + rise)[2] - 1,
      [a, b] = i % 2 ? [x1 - 1, x0 + 1] : [x0 + 1, x1 - 1];
    for (const off of [0, -0.9])
      c.bar([a, y, z0 + off], [b, y + rise, z1 + off], 0.2, 'iron', {
        tier: 1,
      });
    railing(c, [a, y, z0 - 0.9], [b, y + rise, z1 - 0.9], 2);
    c.trim('box', b, y + rise - 0.06, z1 - 0.1, 1.8, 0.12, 2.6, 'iron', {
      tier: 1,
    });
  }
}
function girder(c: Arch) {
  const x0 = -46,
    x1 = 34,
    tip = 62;
  for (const s of [-1, 1]) {
    const z = MID + s * TRUSS;
    c.box('bottom-chord', 8, CHORD, z, tip - x0, 0.95, 0.9, 'steel');
    c.box('top-chord', (x0 + x1) / 2, TOP - 1.2, z, x1 - x0, 1.2, 0.9, 'steel');
    lattice(
      c,
      [x0 + 0.3, CHORD + 0.5, z],
      [x1, CHORD + 0.5, z],
      5.6,
      5.6,
      16,
      0.5,
      'steel',
    );
    // The boom tapers to its tip past the east tower.
    c.bar([x1 - 0.3, TOP - 0.5, z], [tip, CHORD + 1.4, z], 0.8, 'steel', {
      tier: 0,
    });
    lattice(
      c,
      [x1, CHORD + 0.5, z],
      [tip, CHORD + 0.5, z],
      5.6,
      0.9,
      7,
      0.36,
      'steel',
    );
  }
  for (let x = x0 + 0.3; x <= tip; x += 9.8) {
    c.bar(
      [x, CHORD + 0.5, MID - TRUSS],
      [x, CHORD + 0.5, MID + TRUSS],
      0.4,
      'steel',
      { tier: 0 },
    );
    if (x <= x1)
      c.bar(
        [x, TOP - 0.5, MID - TRUSS],
        [x + 4.9, TOP - 0.5, MID + TRUSS],
        0.32,
        'steel',
        { tier: 0 },
      );
  }
  c.box('boom-head', tip - 0.4, CHORD - 0.6, MID, 1.6, 2.2, 7.6, 'iron');
  c.box('tail', x0 - 0.3, CHORD - 0.2, MID, 1.2, 6.8, 7.4, 'plate', {
    tone: 0.8,
  });
  // Inspection walkways both sides, the north one short and broken off.
  c.box('walkway', 8, CHORD + 0.9, MID + TRUSS + 1.05, 106, 0.14, 1.15, 'iron');
  railing(
    c,
    [x0 + 1, CHORD + 1.04, MID + TRUSS + 1.55],
    [tip - 1, CHORD + 1.04, MID + TRUSS + 1.55],
    0,
    5.2,
  );
  c.box(
    'walkway',
    -14,
    CHORD + 0.9,
    MID - TRUSS - 1.05,
    62,
    0.14,
    1.15,
    'iron',
  );
  railing(
    c,
    [x0 + 1, CHORD + 1.04, MID - TRUSS - 1.55],
    [16, CHORD + 1.04, MID - TRUSS - 1.55],
    1,
    3.6,
  );
  for (const [side, u] of [
    ['front', 4],
    ['back', -4],
  ] as const) {
    const plane = side === 'front' ? MID + TRUSS + 0.22 : TRUSS - MID + 0.22,
      f = c.face(side, plane);
    f.trim(u, CHORD + 1.6, 27, 3.4, 0.12, 'corrugatedDark', { tier: 0 });
    f.text(u, CHORD + 1.85, 25, 2.9, 'KAINOS FREIGHT', { out: 0.2 });
    f.decal(u - 9, CHORD + 1.6, 4, 3.2, 'rustStreak', { out: 0.24 });
  }
}
/** Mast over the east tower with stays to the boom and back to the girder. */
function kingPost(c: Arch) {
  const x = (EAST[0] + EAST[1]) / 2;
  for (const s of [-1, 1]) {
    for (const dx of [-2.6, 2.6])
      c.bar(
        [x + dx, TOP - 0.2, MID + s * TRUSS],
        [x + dx * 0.15, APEX, MID + s * 0.5],
        0.62,
        'steel',
        { tier: 0 },
      );
    for (const [to, y] of [
      [61.4, CHORD + 1.7],
      [47, 47.6],
      [2, TOP],
      [-24, TOP],
    ] as const)
      c.bar(
        [x, APEX - 0.5, MID + s * 0.5],
        [to, y, MID + s * TRUSS],
        0.24,
        'iron',
        { tier: 0 },
      );
  }
  for (const [y, w] of [
    [53.6, 5],
    [57.2, 3],
  ] as const) {
    c.box('mast-tie', x, y, MID, w, 0.5, w * 0.9, 'steel');
  }
  c.box('mast-head', x, APEX - 0.9, MID, 1.9, 1.3, 2.2, 'iron');
  c.trim('cylinder', x, APEX + 0.3, MID, 0.3, 1.1, 0.3, 'iron', { tier: 0 });
}
function machinery(c: Arch) {
  const x = -29.5;
  c.box('machinery-floor', x, TOP, MID, 13.4, 0.35, 8.8, 'iron');
  c.box('machinery-house', x, TOP + 0.35, MID, 11, 4.2, 6.6, 'corrugated');
  c.mass(
    'machinery-roof',
    'prismX',
    x,
    TOP + 4.55,
    MID,
    11.8,
    2.3,
    7.6,
    'corrugatedDark',
  );
  c.box('machinery-lantern', x + 1.5, TOP + 6.4, MID, 4, 1.2, 1.6, 'iron');
  c.trim('cylinder', x - 4, TOP + 4.6, MID + 1.6, 0.7, 4.4, 0.7, 'rust', {
    tier: 0,
  });
  for (const side of ['front', 'back'] as const) {
    const f = c.face(side, side === 'front' ? MID + 3.3 : 3.3 - MID),
      s = side === 'front' ? 1 : -1;
    f.opening(s * (x - 3), TOP + 1.7, 2.6, 1.7, 'gridBroken', {
      frame: 'iron',
    });
    f.opening(s * (x + 1), TOP + 1.7, 2.6, 1.7, 'grid', { frame: 'iron' });
    f.opening(s * (x + 4), TOP + 0.45, 1.2, 2.3, 'steelDoor', {
      frame: 'iron',
      sill: false,
    });
    f.decal(s * (x - 3), TOP + 0.3, 3, 1.5, 'rustStreak');
  }
  railing(
    c,
    [x - 6.6, TOP + 0.35, MID + 4.3],
    [x + 6.6, TOP + 0.35, MID + 4.3],
    1,
  );
  // Driver's cab slung below the south truss.
  const cab = c.at(13, 0, MID + TRUSS);
  cab.box('cab', 0, CHORD - 3.6, 0, 3.8, 3.3, 3.2, 'steelPale', { tone: 0.8 });
  cab.box('cab-hanger', 0, CHORD - 0.35, 0, 2.6, 0.4, 2, 'iron');
  cab.trim('box', 0, CHORD - 0.36, 0, 4.2, 0.16, 3.6, 'iron', { tier: 0 });
  for (const side of ['front', 'left', 'right', 'back'] as const) {
    const f = cab.face(side, side === 'left' || side === 'right' ? 1.9 : 1.6);
    f.opening(
      0,
      CHORD - 2.5,
      2.5,
      1.5,
      side === 'left' ? 'gridBroken' : 'ribbon',
      { frame: 'iron', proud: 0.08 },
    );
  }
}
/** Crab on the top chords, falls and a clamshell grab parked high over the yard. */
function trolley(c: Arch) {
  const x = -13,
    hook = 25;
  c.box('crab', x, TOP, MID, 6.4, 1.1, 8, 'iron');
  c.box('crab-house', x + 1.4, TOP + 1.1, MID, 2.8, 1.8, 3.4, 'rust');
  c.trim('cylinderZ', x - 1.4, TOP + 0.8, MID, 1.8, 1.8, 5, 'iron', {
    tier: 0,
  });
  for (const dx of [-0.9, 0.9])
    for (const dz of [-0.6, 0.6])
      c.bar(
        [x + dx * 1.6, TOP + 0.2, MID + dz * 1.8],
        [x + dx, hook + 1.4, MID + dz],
        0.12,
        'iron',
        { tier: 0 },
      );
  c.box('hook-block', x, hook, MID, 2.6, 1.7, 1.7, 'rust');
  c.trim('cylinderZ', x, hook + 0.6, MID, 1.7, 1.7, 1.2, 'iron', { tier: 1 });
  c.trim('box', x, hook - 1.2, MID, 0.5, 1.4, 0.5, 'iron', { tier: 0 });
  for (const s of [-1, 1]) {
    c.bar(
      [x + s * 0.3, hook - 0.9, MID],
      [x + s * 2.1, hook - 3, MID],
      0.32,
      'iron',
      { tier: 0 },
    );
    c.bar(
      [x + s * 0.2, hook - 1, MID],
      [x + s * 0.4, hook - 3, MID],
      0.24,
      'iron',
      { tier: 0 },
    );
    // Half-round jaws hang belly down.
    c.trim('archFill', x + s * 1.12, hook - 5.2, MID, 2.2, 2.2, 3, 'rust', {
      tier: 0,
      rz: Math.PI,
    });
    c.trim('box', x + s * 1.12, hook - 3.15, MID, 2.3, 0.3, 3.2, 'iron', {
      tier: 0,
    });
  }
}
