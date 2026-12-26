import type { LevelKit } from '../../level-kit';
import type { Arch, Turn } from '../builder';
import { wallFrame } from '../registry';
import {
  blindArch,
  corbels,
  cornice,
  course,
  disc,
  downpipe,
  hoop,
  quoins,
  railing,
  spoke,
} from './entrance-kit';
import { attic, block } from './entrance-walls';
/** Second rank of frontages: the walls seen over and between the buildings on
 * the east, south and west sides. */
export function entranceBacks(k: LevelKit): void {
  const wall = (id: string, x: number, z: number, turn: Turn) =>
    wallFrame(k, `ravel-${id}`, 'entrance', x, z, turn);
  coalWall(wall('coal-wall', 58.5, 13.9, 3));
  bondedStores(wall('bonded-stores', 58.5, 41.9, 3));
  powerHouse(wall('power-house', 58.5, 71.8, 3));
  carShedHead(wall('car-shed-head', 42.6, 86, 2));
  substation(wall('substation', 18, 86, 2));
  hoseYard(wall('hose-yard', -20.2, 86, 2));
  curvedGable(wall('curved-gable', -58.5, 33, 1));
}
/** Concrete retaining wall behind the coal hoist, with a conveyor housing. */
function coalWall(a: Arch) {
  const w = 24.8,
    d = 0.6,
    b = block(a, 0, w, 24.2, d, 0.75, 'concrete'),
    f = a.face('front', d);
  course(a, b, 0, 1.5, 0.1, 'concreteDark');
  for (const u of [-10.6, -4.8, 1.8, 10.6]) {
    f.mass('fin', 'box', u, 0, 0.9, 15.4, 1.3, 'concreteDark');
    f.mass('fin-cap', 'shedN', u, 15.4, 0.9, 3.4, 1.3, 'concreteDark');
  }
  for (const y of [5.4, 11, 16.6])
    f.trim(0, y, w, 0.12, 0.05, 'iron', { tone: 0.5 });
  f.decal(-7.6, 4, 4.4, 9, 'streakA');
  f.decal(6.2, 6, 5, 8, 'soot');
  f.decal(-1.6, 11.6, 3, 4, 'spall');
  const top = attic(a, -2.4, 24.2, 18, 3.1, d + 0.5, 0.7, 'corrugated');
  a.mass(
    'housing-roof',
    'shedW',
    -2.4,
    27.3,
    top.z,
    18.6,
    1.4,
    top.d + 0.4,
    'corrugatedDark',
  );
  const h = a.face('front', d + 0.5);
  for (const u of [-9.4, -5.8, -2.2, 3.6])
    h.window(u, 25.2, 2.4, 1.2, 'ribbon');
  h.trim(0.6, 24.6, 2.2, 2.2, 0.08, 'rust', { tier: 0 });
}
/** Yellow-brick bonded store, blackened: seven bays, centre hoist bay under a
 * gable, a zigzag fire escape and a run of steam pipe. */
function bondedStores(a: Arch) {
  const w = 30.8,
    d = 0.8,
    b = block(a, 0, w, 25, d, 0.62, 'brickPale'),
    f = a.face('front', d);
  course(a, b, 0, 1.6, 0.14, 'concreteDark');
  for (const y of [6.2, 11.2, 16.2])
    f.trim(0, y, w, 0.35, 0.16, 'trim', { tier: 0, tone: 0.7 });
  const rows = [2.4, 7.6, 12.6, 17.6];
  for (const [i, u] of [-13, -9.2, -5.4, 5.4, 9.2, 13].entries())
    for (const [j, y] of rows.entries()) {
      const n = (i * 5 + j * 3) % 8;
      f.opening(
        u,
        y,
        1.8,
        2.4,
        n === 0
          ? 'bricked'
          : n === 3
            ? 'gridBroken'
            : n === 6
              ? 'sashBoarded'
              : 'grid',
        { frame: 'brickSoot', proud: 0.12, tier: 2 },
      );
      if (j && n % 3 === 0) f.decal(u, y - 1.6, 2, 1.4, 'streakA');
    }
  for (const u of [-15, -7.3, 7.3, 15])
    f.trim(u, 1.6, 0.8, 22.6, 0.3, 'brickPale', { tier: 0, tone: 0.65 });
  // Hoist bay: iron doors over one another and a jib at the head.
  f.mass('hoist-bay', 'box', 0, 0, 5, 25, 0.8, 'brickPale', { tone: 0.67 });
  const c = a.face('front', d + 0.8);
  c.window(0, 0.1, 2.8, 3.4, 'steelDoor', { out: 0.06 });
  c.trim(0, 3.5, 3.6, 0.5, 0.3, 'trim');
  for (const [j, y] of [6.8, 11.8, 16.8].entries()) {
    c.window(0, y, 2, 2.7, j === 1 ? 'void' : 'steelDoor');
    c.trim(0, y - 0.25, 2.8, 0.25, 0.5, 'iron', { tier: 0 });
    c.trim(0, y + 2.7, 2.6, 0.35, 0.18, 'trim', { tone: 0.8 });
    c.decal(0, y - 2, 2.4, 1.8, 'rustStreak');
  }
  a.bar([0, 21, d + 0.7], [0, 21.6, d + 3], 0.22, 'iron', { tier: 0 });
  a.bar([0, 19.6, d + 0.8], [0, 21.5, d + 2.6], 0.14, 'iron', { tier: 0 });
  a.bar([0, 21.5, d + 2.9], [0, 17.4, d + 2.9], 0.05, 'iron');
  c.text(0, 22.6, 4.6, 1.15, 'BONDED', { tone: 1.3 });
  const top = attic(a, 0, 25, w, 1, d, 0.58, 'brickPale');
  cornice(a, top, 24.4, 0.55, 'trim', 0.75);
  a.box('gable', 0, 26, 0.4, 5.6, 1.4, 2.6, 'brickPale', { tone: 0.67 });
  a.mass('gable-head', 'prismZ', 0, 27.4, 0.4, 6.2, 2.6, 2.8, 'slate');
  hoop(a.face('front', 1.72), 0, 27.1, 0.6, 0.16, 'trim', { tier: 2 });
  fireEscape(a.at(9.2, 0, d));
  downpipe(f, -11.1, 0, 23.4);
}
/** Fire escape: three decks and two flights, the lowest long gone. */
function fireEscape(a: Arch) {
  for (const [i, y] of [6.4, 11.4, 16.4].entries()) {
    a.trim('box', 0, y, 0.75, 6.4, 0.14, 1.4, 'iron', { tier: 0 });
    railing(a, [-3.2, y + 0.14, 1.42], [3.2, y + 0.14, 1.42]);
    for (const x of [-3, 0, 3])
      a.bar([x, y, 1.35], [x, y - 1.2, 0], 0.1, 'iron');
    if (i === 2) continue;
    const s = i % 2 ? 1 : -1;
    for (const z of [0.5, 1.2])
      a.bar([s * -2.9, y + 0.1, z], [s * 2.6, y + 5, z], 0.2, 'iron', {
        tier: 0,
      });
    for (let j = 1; j < 14; j++)
      a.trim(
        'box',
        s * (-2.9 + (5.5 * j) / 14),
        y + (4.9 * j) / 14,
        0.85,
        0.3,
        0.05,
        0.75,
        'iron',
        {
          tier: 2,
        },
      );
  }
}
/** Tramway power house: great blind arches and a round stack. */
function powerHouse(a: Arch) {
  const w = 27.6,
    d = 0.7,
    b = block(a, 0, w, 25, d, 0.72),
    f = a.face('front', d);
  course(a, b, 0, 1.4, 0.14, 'concreteDark');
  for (const [i, u] of [-9.2, 0, 9.2].entries()) {
    blindArch(f, u, 1.4, 6, 14, {
      tone: 0.45,
      frame: 'brickPale',
      frameTone: 0.7,
    });
    const g = a.face('front', d + 0.05);
    g.window(u, 9.2, 4.6, 5.4, i === 1 ? 'gridBroken' : 'grid');
    for (const e of [-0.8, 0.8]) g.trim(u + e, 9.2, 0.16, 5.4, 0.12, 'steel');
    g.trim(u, 8.9, 5, 0.3, 0.3, 'trim', { tier: 0 });
    g.decal(u, 4, 4.6, 5, i % 2 ? 'rustStreak' : 'streakA');
  }
  const g = a.face('front', d + 0.05);
  g.window(-9.2, 0.1, 3.4, 4, 'steelDoor', { out: 0.11 });
  g.trim(-9.2, 4.1, 4.2, 0.45, 0.28, 'trim');
  f.trim(0, 20.6, w, 0.4, 0.3, 'trim', { tier: 0, tone: 0.8 });
  corbels(f, 0, 22.6, w, 1.38, 0.5, 1, 'trim');
  const top = attic(a, 0, 25, w, 1.4, d + 0.4, 0.62);
  course(a, top, 24.8, 0.3, 0.12, 'trim', { tone: 0.8 });
  course(a, top, 26.3, 0.3, 0.2, 'trim');
  // Round stack on a square base, taller than anything beside it.
  const x = -4.6,
    z = 2.3;
  a.box('stack-base', x, 0, z, 3.6, 7.2, 3.4, 'brick', { tone: 0.7 });
  course(a, { x, z, w: 3.6, d: 3.4 }, 0, 1.5, 0.12, 'concreteDark');
  course(a, { x, z, w: 3.6, d: 3.4 }, 7, 0.45, 0.18, 'trim');
  a.mass('stack', 'cylinder', x, 7.2, z, 2.9, 14, 2.9, 'brickSoot');
  a.trim('frustum:0.78', x, 21.2, z, 2.9, 15.4, 2.9, 'brickSoot', { tier: 0 });
  for (const [y, r] of [
    [14, 3.1],
    [21, 3.2],
    [28, 2.9],
  ] as const)
    a.trim('cylinder', x, y, z, r, 0.4, r, 'rust', { tier: 0 });
  a.trim('cylinder', x, 35, z, 2.7, 0.6, 2.7, 'trim', { tier: 0, tone: 0.8 });
  a.trim('cylinder', x, 35.6, z, 3.1, 0.7, 3.1, 'brickSoot', { tier: 0 });
  downpipe(f, 4.6, 0, 20.4);
}
/** Rendered head wall above the tram depot with the company's painted name. */
function carShedHead(a: Arch) {
  const w = 30.6,
    d = 0.5,
    b = block(a, 0, w, 26, d, 0.62, 'render'),
    f = a.face('front', d);
  course(a, b, 0, 1.2, 0.1, 'concreteDark');
  f.trim(0, 13.4, w, 0.4, 0.25, 'trim', { tier: 0, tone: 0.75 });
  f.trim(0, 22.8, w, 0.4, 0.25, 'trim', { tier: 0, tone: 0.75 });
  f.trim(0, 16.8, 26, 4.6, 0.05, 'iron', { tier: 0, tone: 0.7 });
  f.text(0, 17.2, 25, 3.9, 'RAVEL IRON & STEEL', { out: 0.1, tone: 1.1 });
  f.decal(-7, 15.4, 8, 7, 'streakA', { out: 0.12 });
  f.decal(6, 15, 9, 7.6, 'streakA', { out: 0.12 });
  // Above the string course: the depot vaults stand in front of the rest.
  f.decal(11.7, 13.85, 2.8, 2.9, 'spall');
  // Piers stop below the painted panel and pick up again above it.
  for (const [u, y, h] of [
    [-15, 1.2, 24.6],
    [15, 1.2, 24.6],
    [-5, 1.2, 12.3],
    [5, 1.2, 12.3],
    [-5, 23, 2.8],
    [5, 23, 2.8],
  ] as const)
    f.trim(u, y, 0.7, h, 0.3, 'concrete', { tier: 0, tone: 0.75 });
  const top = attic(a, 0, 26, w, 0.9, d + 0.3, 0.75, 'concreteDark');
  course(a, top, 26.8, 0.3, 0.2, 'trim', { tone: 0.8 });
  // Row of extract cowls, one missing its hood.
  for (const [i, u] of [-11, -4.4, 2.2, 8.8].entries()) {
    a.box('cowl-base', u, 26.9, -0.8, 2, 1.1, 2, 'corrugatedDark');
    a.trim('cylinder', u, 28, -0.8, 1.3, 1.5, 1.3, 'rust', { tier: 0 });
    if (i !== 2)
      a.trim('cone', u, 29.6, -0.8, 2.1, 0.9, 2.1, 'iron', { tier: 0 });
    for (const e of i === 2 ? [] : [-0.5, 0.5])
      a.bar([u + e, 29.3, -0.8], [u + e, 29.9, -0.8], 0.09, 'iron');
  }
}
/** Tramway substation beside the ruined bay: tall slits and insulators. */
function substation(a: Arch) {
  const w = 17.8,
    d = 1.6,
    b = block(a, 0, w, 26, d, 0.66),
    f = a.face('front', d);
  course(a, b, 0, 1.5, 0.15, 'concreteDark');
  course(a, b, 1.5, 0.3, 0.08, 'trim', { tone: 0.75 });
  for (const [i, u] of [-6.4, -3.7, 1.3, 4, 6.7].entries()) {
    blindArch(f, u, 5, 1.6, 10.4, { tone: 0.4, frame: 'trim', proud: 0.24 });
    const g = a.face('front', d + 0.05);
    g.window(
      u,
      5.6,
      1.2,
      4.2,
      i === 1 ? 'sashBroken' : i === 4 ? 'bricked' : 'sash',
    );
    g.window(u, 11, 1.2, 3.8, i === 2 ? 'louvre' : 'sash');
    g.trim(u, 9.9, 1.5, 1, 0.14, 'iron');
    if (u > 0) f.decal(u, 3, 1.8, 1.9, 'streakA');
  }
  // Beside the ruined tram bay, whose rubble fills the front west of u = 0.
  const door = 1.7;
  f.window(door, 0.1, 1.9, 3.1, 'steelDoor', { out: 0.17 });
  for (const e of [-1, 1]) f.trim(door + e * 1.15, 0, 0.4, 3.2, 0.33, 'trim');
  f.trim(door, 3.2, 3.2, 0.5, 0.5, 'trim');
  f.decal(door, 0.3, 1.2, 1.2, 'hazard', { out: 0.2 });
  for (const e of [-1, 1]) quoins(f, (e * w) / 2, 1.9, 21, e > 0 ? -1 : 1);
  f.trim(0, 18.4, w, 0.35, 0.25, 'trim', { tier: 0, tone: 0.85 });
  // Wall bushings with their drop leads.
  for (const u of [-4.8, -2.4, 0]) {
    a.bar([u, 20.2, d], [u, 20.7, d + 1.1], 0.24, 'steelPale', {
      tier: 0,
      round: true,
    });
    a.bar([u, 20.7, d + 1.1], [u + 1.2, 14, d + 0.1], 0.05, 'iron');
  }
  disc(f, 5.2, 20.8, 1, 0.16, 'trim', { tier: 1 });
  disc(f, 5.2, 20.8, 0.8, 0.2, 'iron', { tone: 0.4 });
  a.model('bank', 'transformer-bank', 5, 0, d + 1.8);
  const top = attic(a, 0, 26, w, 1.2, d, 0.6);
  cornice(a, top, 25.4, 0.6, 'trim', 0.85);
  a.box('centre', 0, 27.2, 0, 7, 1.7, 3.2, 'brick', { tone: 0.72 });
  course(a, { x: 0, z: 0, w: 7, d: 3.2 }, 28.8, 0.3, 0.18, 'trim');
}
/** Behind the engine house: sooted brick under a long barrel roof. */
function hoseYard(a: Arch) {
  const w = 22.8,
    d = 0.5,
    b = block(a, 0, w, 26, d, 0.72, 'brickSoot'),
    f = a.face('front', d);
  course(a, b, 0, 1.2, 0.1, 'concreteDark');
  for (const [i, u] of [-6.6, -2.4, 1.8, 6, 10.2].entries()) {
    if (i !== 3) {
      disc(f, u, 18.6, 1.05, 0.06, 'iron', { tone: 0.38 });
      spoke(f, u, 18.6, 0, 0, 0.1, 2, 0.12, 'trim');
      spoke(f, u, 18.6, Math.PI / 2, 0, 0.1, 2, 0.12, 'trim');
    }
    hoop(f, u, 18.6, 1.28, 0.2, 'trim', { tone: 0.85 });
    f.decal(u, 14.8, 2.2, 2.8, 'streakA');
  }
  // Slot beside the seal gate: back door, boarded stair lights, damp.
  a.face('front', d + 0.1).opening(-9.3, 0.15, 1.3, 2.4, 'steelDoor', {
    proud: 0.2,
    sill: false,
  });
  f.trim(-9.3, 2.85, 2.2, 0.16, 0.34, 'trim');
  f.opening(-9.3, 5, 1.3, 2.6, 'sashBoarded', { arched: true });
  f.opening(-9.3, 10.2, 1.3, 2.4, 'sashBroken');
  f.decal(-9.3, 3.1, 2, 1.8, 'streakA');
  f.decal(-9.2, 7.6, 2.2, 2.4, 'rustStreak');
  downpipe(f, -7.9, 0, 14.2);
  f.trim(0, 14.4, w, 0.4, 0.25, 'trim', { tier: 0, tone: 0.75 });
  f.trim(0, 21.6, w, 0.4, 0.25, 'trim', { tier: 0, tone: 0.75 });
  course(a, b, 25.6, 0.45, 0.3, 'trim', { tone: 0.8 });
  a.mass('barrel', 'vaultX', 1.6, 26, -1.2, 18, 3, 3.6, 'corrugatedDark');
  for (const x of [-4.6, 1.6, 7.8])
    a.trim('vaultX', x, 26, -1.2, 0.3, 3.12, 3.76, 'rust', { tier: 0 });
}
/** West wall behind the water tower and the time office, ended by a curved
 * Dutch gable that answers the crow steps in front. */
function curvedGable(a: Arch) {
  const w = 26.6,
    d = 0.6,
    b = block(a, 0, w, 25, d, 0.72, 'brickSoot'),
    f = a.face('front', d);
  course(a, b, 0, 1.4, 0.12, 'concreteDark');
  for (const u of [-12.6, -4, 4.4, 12.6])
    f.trim(u, 1.4, 1, 22.8, 0.34, 'brick', { tier: 0, tone: 0.7 });
  // Lime-washed party wall, so the crow steps in front read against it.
  f.trim(-8.3, 1.4, 7.6, 16.8, 0.08, 'render', { tier: 0, tone: 0.85 });
  f.trim(0.2, 1.4, 7.4, 16.8, 0.08, 'render', { tier: 0, tone: 0.8 });
  // Bay behind the tower legs: three tall blind lights over a coal door.
  for (const [i, u] of [6.4, 8.6, 10.8].entries()) {
    blindArch(f, u, 7, 1.4, 8, { tone: 0.42, frame: 'trim', proud: 0.2 });
    if (i !== 1)
      a.face('front', d + 0.05).window(u, 7.6, 1.1, 6.6, 'sashBroken');
    f.decal(u, 4.6, 1.8, 2.3, 'streakA');
  }
  f.window(8.6, 0.1, 2.8, 3, 'shutter', { out: 0.15 });
  f.trim(8.6, 3.1, 3.6, 0.45, 0.3, 'trim');
  f.trim(0, 18.2, w, 0.4, 0.3, 'trim', { tier: 0, tone: 0.8 });
  for (const u of [-10.4, -6.4, 6.4, 10.4])
    f.opening(u, 19.6, 1.6, 2.4, u === -6.4 ? 'bricked' : 'louvre', {
      arched: true,
    });
  f.opening(0.2, 19.6, 3.2, 2.8, 'gridBroken', { proud: 0.24 });
  f.decal(2, 9, 3, 4, 'crack', { out: 0.12 });
  f.decal(1, 13, 5, 5, 'streakA', { out: 0.12 });
  f.decal(-9, 13.4, 5, 4.6, 'streakA', { out: 0.12 });
  const top = attic(a, 0, 25, w, 0.9, d, 0.62, 'brickSoot');
  cornice(a, top, 24.6, 0.5, 'trim', 0.8);
  a.mass('gable', 'vaultZ', 0.2, 25.9, -0.6, 10, 4, 2.4, 'brick', {
    tone: 0.72,
  });
  const g = a.face('front', 0.6);
  g.shape('archRing', 0.2, 25.9, 10.8, 4.4, 0.3, 'trim', { tier: 0 });
  disc(g, 0.2, 27.6, 1, 0.24, 'trim', { tone: 0.9 });
  disc(g, 0.2, 27.6, 0.75, 0.28, 'iron', { tone: 0.4 });
  for (const u of [-9.4, 9.8]) {
    a.box('ball-post', u, 25.9, -0.4, 1.4, 1.2, 1.4, 'trim', { tone: 0.8 });
    a.trim('ball', u, 27.1, -0.4, 1.1, 1.1, 1.1, 'trim', { tier: 0 });
  }
}
