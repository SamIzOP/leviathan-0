import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { building } from '../registry';
import {
  blindArch,
  canopy,
  corbels,
  course,
  disc,
  downpipe,
  hoop,
  plaque,
  quoins,
  rake,
  spoke,
  type Block,
} from './entrance-kit';
/** TIME OFFICE against the west wall: a tall crow-stepped gable and a low
 * turnstile hall under a smaller one. Front faces east. */
export function timeOffice(k: LevelKit): void {
  const t = building(k, 'entrance', {
    id: 'ravel-time-office',
    name: 'TIME OFFICE / FLEMISH GABLES',
    x: -54,
    z: 38,
    turn: 1,
    w: 16,
    d: 9,
    h: 18,
    roof: 'stepped',
  });
  office(t.at(-2.9, 0, 0));
  turnstiles(t.at(5.1, 0, 0));
}
/** Crow steps in front of a pitched roof; returns the top. */
function crowSteps(
  a: Arch,
  z: number,
  y: number,
  widths: number[],
  rise: number,
  tone: number,
): number {
  widths.forEach((w, i) => {
    a.box('step', 0, y + i * rise, z, w, rise, 0.8, 'brick', { tone });
    course(
      a,
      { x: 0, z, w, d: 0.8 },
      y + (i + 1) * rise - 0.12,
      0.26,
      0.14,
      'trim',
      { tone: 0.9 },
    );
  });
  return y + widths.length * rise;
}
function office(t: Arch) {
  const w = 10.2,
    d = 9,
    eaves = 10.6,
    b: Block = { x: 0, z: 0, w, d },
    f = t.face('front', d / 2);
  t.box('body', 0, 0, 0, w, eaves, d, 'brick', { tone: 0.77 });
  course(t, b, 0, 1.1, 0.14, 'concreteDark');
  t.mass('roof', 'prismZ', 0, eaves, -0.5, w + 0.5, 5.4, d - 0.8, 'slate');
  const top = crowSteps(
    t,
    d / 2 - 0.4,
    eaves,
    [10.2, 7.8, 5.6, 3.4],
    1.45,
    0.62,
  );
  t.trim('prismZ', 0, top, d / 2 - 0.4, 2, 1.1, 1, 'trim', { tier: 0 });
  t.trim('ball', 0, top + 1, d / 2 - 0.4, 0.5, 0.5, 0.5, 'trim', { tier: 0 });
  // Stone cross windows: a pair, a blind light and the stair window.
  const cross = (
    u: number,
    y: number,
    h: number,
    tile: 'sash' | 'sashBroken',
  ) => {
    f.opening(u, y, 1.9, h, tile, { proud: 0.24 });
    f.trim(u, y, 0.16, h, 0.16, 'trim');
    f.trim(u, y + h * 0.58, 1.9, 0.16, 0.16, 'trim');
  };
  cross(-3.2, 1.9, 2.7, 'sash');
  f.opening(3.4, 1.9, 1.5, 2.7, 'bricked', { proud: 0.24 });
  f.window(0.2, 0.2, 1.8, 2.7, 'plankDoor', { out: 0.17 });
  for (const e of [-1, 1])
    f.trim(0.2 + e * 1.08, 0.1, 0.34, 2.8, 0.34, 'trim', { tone: 0.85 });
  f.trim(0.2, 2.9, 2.8, 0.5, 0.42, 'trim');
  rake(t, [-1.4, 3.5], [0.2, 4.2], d / 2 + 0.2, 0.26, 0.5, 'trim', { tier: 1 });
  rake(t, [1.8, 3.5], [0.2, 4.2], d / 2 + 0.2, 0.26, 0.5, 'trim', { tier: 1 });
  f.trim(0, 5.1, w, 0.35, 0.22, 'trim', { tier: 0, tone: 0.85 });
  // Paymaster's oriel on stone brackets, its lead roof stained.
  f.mass('oriel', 'box', -2.2, 6.2, 3.8, 3, 1, 'trim', { tone: 0.72 });
  f.trim(-2.2, 5.95, 3.9, 0.26, 1.05, 'trim', { tier: 0, tone: 0.9 });
  for (const e of [-1.5, 0, 1.5]) {
    f.trim(-2.2 + e, 5.5, 0.26, 0.46, 0.8, 'trim', { tone: 0.75 });
    f.trim(-2.2 + e, 5.05, 0.26, 0.46, 0.42, 'trim', { tone: 0.65 });
  }
  const o = t.face('front', d / 2 + 1);
  for (const [i, e] of [-1.2, 0, 1.2].entries())
    o.window(-2.2 + e, 6.7, 1.02, 2.1, i === 2 ? 'sashBroken' : 'sash', {
      out: 0.03,
    });
  t.trim('shedN', -2.2, 9.2, d / 2 + 0.55, 4.2, 0.9, 1.25, 'slate', {
    tier: 0,
  });
  o.decal(-2.2, 5.95, 3.4, 0.75, 'streakA', { out: 0.06 });
  cross(2.9, 6.4, 2.6, 'sashBroken');
  // Gable: triple attic light, date stone and tie plates.
  for (const [i, e] of [-1.5, 0, 1.5].entries())
    f.opening(
      e,
      12.25,
      0.95,
      i === 1 ? 1.8 : 1.5,
      i === 1 ? 'louvre' : 'pair',
      {
        proud: 0.2,
      },
    );
  disc(f, 0, 15.3, 0.7, 0.16, 'trim', { tone: 0.9 });
  disc(f, 0, 15.3, 0.5, 0.2, 'slate', { tone: 0.6 });
  for (const e of [-1, 1]) {
    spoke(f, e * 3.4, 10.1, Math.PI / 4, 0, 0.14, 1, 0.12, 'rust', { tier: 1 });
    spoke(f, e * 3.4, 10.1, -Math.PI / 4, 0, 0.14, 1, 0.12, 'rust', {
      tier: 1,
    });
  }
  quoins(f, -5.1, 1.2, 10.4, 1);
  quoins(f, 5.1, 5.6, 10.4, -1);
  downpipe(f, 4.55, 5.6, 9.8);
  f.decal(3, 3.6, 3.2, 2.8, 'streakA');
  f.decal(-3.2, 0.3, 2.4, 1.6, 'streakA');
  f.decal(2.2, 9, 1.8, 3.6, 'crack');
  // South flank and its chimney breast, seen past the workshop.
  const s = t.face('left', w / 2);
  s.opening(1.2, 2, 1.5, 2.5, 'sashBoarded');
  s.opening(1.2, 6.4, 1.5, 2.5, 'sash');
  s.mass('breast', 'box', -1.8, 0, 2, 15.6, 0.8, 'brickSoot');
  course(t, { x: -w / 2 - 0.4, z: -1.8, w: 0.8, d: 2 }, 15.6, 0.4, 0.2, 'trim');
  for (const z of [-2.3, -1.3])
    t.trim('frustum:0.8', -w / 2 - 0.4, 16, z, 0.6, 1.1, 0.6, 'rust', {
      tier: 0,
    });
}
function turnstiles(t: Arch) {
  const w = 5.8,
    d = 9,
    h = 5.9,
    f = t.face('front', d / 2);
  t.box('hall', 0, 0, 0, w, h, d, 'brick', { tone: 0.84 });
  t.mass('hall-roof', 'prismZ', 0, h, -0.5, w + 0.5, 2.6, d - 0.8, 'slate', {
    tone: 0.9,
  });
  crowSteps(t, d / 2 - 0.4, h, [5.8, 4, 2.2], 1.05, 0.64);
  // Three turnstile lanes between cast-iron piers, shut with drop bars.
  for (const [i, u] of [-1.75, 0, 1.75].entries()) {
    f.window(u, 0.15, 1.3, 2.7, i === 1 ? 'shutter' : 'void', { out: 0.15 });
    f.trim(u, 1.02, 1.3, 0.12, 0.22, 'steelPale', { tone: 0.8 });
    for (const y of [0.45, 0.75, 1.35, 1.65])
      f.trim(u, y, 1.24, 0.06, 0.2, 'iron', { tier: 2 });
  }
  for (const u of [-2.62, -0.88, 0.88, 2.62]) {
    f.trim(u, 0, 0.36, 2.95, 0.34, 'iron');
    f.trim(u, 0, 0.44, 0.4, 0.35, 'steel');
  }
  canopy(t, 'front', 0, 3.35, d / 2, 5.6, 2.1);
  f.text(0, 4.35, 4.6, 0.7, 'TIME OFFICE', { plate: true });
  f.trim(0, 5.5, w, 0.3, 0.2, 'trim', { tier: 0, tone: 0.85 });
  hoop(f, 0, 6.9, 0.7, 0.2, 'trim', { tone: 0.9 });
  disc(f, 0, 6.9, 0.6, 0.06, 'steelPale', { tone: 1.1 });
  spoke(f, 0, 6.9, 2.6, 0.14, 0.09, 0.4, 0.1, 'iron', { tier: 2 });
  spoke(f, 0, 6.9, 5.1, 0.2, 0.06, 0.55, 0.12, 'iron', { tier: 2 });
  // Clocking-off flank, facing the water tower.
  const s = t.face('right', w / 2);
  for (const u of [-2.6, 0.2, 3])
    s.opening(
      u,
      2,
      1.4,
      2.2,
      u > 2 ? 'bricked' : u > 0 ? 'sash' : 'sashBroken',
      {
        proud: 0.18,
      },
    );
  s.decal(0.2, 0.2, 2, 1.7, 'streakA');
  course(t, { x: 0, z: 0, w, d }, 0, 0.9, 0.13, 'concreteDark');
  t.stain(0, 0.005, d / 2 + 1.6, 5.4, 2.6, 'hazard', { tone: 0.6 });
  t.stain(-1, 0.012, d / 2 + 2, 4, 3, 'damp');
}
/** WEIGHBRIDGE LODGE: one storey, a round office corner that watches the
 * plate, and a hipped roof with deep eaves. The dead truck is still on it. */
export function weighbridgeLodge(k: LevelKit): void {
  const l = building(k, 'entrance', {
      id: 'ravel-weighbridge',
      name: 'WEIGHBRIDGE LODGE',
      x: 16.5,
      z: 58.4,
      w: 8,
      d: 6.4,
      h: 8.4,
      roof: 'pitched',
      damage: 0.3,
    }),
    h = 4.7,
    r = 2.2,
    cx = -4 + r,
    cz = 3.2 - r;
  l.box('body', (4 + cx) / 2, 0, 0, 4 - cx, h, 6.4, 'brick', { tone: 0.84 });
  l.box('rear', -4 + r / 2, 0, (cz - 3.2) / 2, r, h, cz + 3.2, 'brick', {
    tone: 0.84,
  });
  l.mass('drum', 'cylinder', cx, 0, cz, r * 2, h, r * 2, 'brick', {
    tone: 0.84,
  });
  l.mass(
    'drum-base',
    'cylinder',
    cx,
    0,
    cz,
    r * 2 + 0.24,
    1.05,
    r * 2 + 0.24,
    'concreteDark',
  );
  l.trim('cylinder', cx, 3.9, cz, r * 2 + 0.3, 0.35, r * 2 + 0.3, 'trim', {
    tier: 0,
  });
  // Lights on the facets of the drum, looking down the plate and the road.
  const flat = r * Math.cos(Math.PI / 12);
  for (const deg of [-75, -45, -15]) {
    const a = (deg * Math.PI) / 180,
      at = (q: number) => [cx + Math.sin(a) * q, cz + Math.cos(a) * q] as const,
      [wx, wz] = at(flat + 0.03),
      [sx, sz] = at(flat + 0.06);
    l.quad(
      wx,
      2.6,
      wz,
      0.82,
      2,
      a,
      'window',
      { tier: 0 },
      {
        tile: deg === -45 ? 'sashBroken' : 'sash',
      },
    );
    l.trim('box', sx, 1.45, sz, 1.1, 0.16, 0.3, 'trim', { ry: a });
    l.trim('box', sx, 3.6, sz, 1.1, 0.26, 0.24, 'trim', { ry: a });
  }
  const f = l.face('front', 3.2),
    back = l.face('back', 3.2),
    east = l.face('right', 4),
    west = l.face('left', 4);
  for (const [face, u, w] of [
    [f, 1.1, 5.8],
    [back, 0, 8],
    [east, 0, 6.4],
    [west, -1.1, 4.2],
  ] as const) {
    face.trim(u, 0, w, 1.05, 0.12, 'concreteDark');
    face.trim(u, 3.9, w, 0.35, 0.15, 'trim', { tier: 0 });
  }
  f.opening(0.6, 1.5, 1.1, 2.1, 'sash');
  f.window(2.7, 0.12, 1.1, 2.5, 'plankDoor', { out: 0.15 });
  for (const e of [-1, 1]) f.trim(2.7 + e * 0.68, 0, 0.26, 2.65, 0.28, 'trim');
  f.trim(2.7, 2.65, 1.7, 0.3, 0.34, 'trim');
  east.opening(-1.3, 1.5, 1.3, 2, 'pair');
  east.opening(1.5, 1.5, 1.3, 2, 'bricked');
  back.opening(-1.8, 1.5, 1.3, 2, 'pairBoarded');
  back.opening(1.6, 1.5, 1.3, 2, 'pair');
  west.opening(-1.6, 1.5, 1.3, 2, 'sashBoarded');
  // Hipped roof, boarded soffit and paired brackets.
  l.mass('roof', 'pyramid', 0, h + 0.16, 0, 10.6, 3.2, 9, 'slate');
  l.trim('box', 0, h - 0.06, 0, 10.7, 0.24, 9.1, 'timber', {
    tier: 0,
    tone: 1.5,
  });
  for (let x = -4.8; x < 5; x += 1.2)
    for (const s of [-1, 1])
      l.trim('box', x, h - 0.2, s * 3.9, 0.12, 0.16, 1.2, 'timber', {
        tone: 0.9,
      });
  l.trim('box', 0, h - 0.02, 4.55, 10.8, 0.28, 0.12, 'trim', { tone: 0.8 });
  l.trim('box', 0, h - 0.02, -4.55, 10.8, 0.28, 0.12, 'trim', { tone: 0.8 });
  for (const x of [-3.2, -0.6, 2, 3.8])
    for (const z of [-1, 1])
      if (x > -1 || z < 0)
        l.bar([x, h - 1, z * 3.2], [x, h, z * 4.2], 0.14, 'timber');
  for (const z of [-2.6, 0, 2.6])
    l.bar([4, h - 1, z], [5, h, z], 0.14, 'timber');
  l.box('stack', 2.4, h, -1.6, 1, 4.4, 1, 'brickSoot');
  course(l, { x: 2.4, z: -1.6, w: 1, d: 1 }, h + 4, 0.35, 0.14, 'trim');
  l.trim('frustum:0.8', 2.4, h + 4.35, -1.6, 0.5, 0.8, 0.5, 'rust', {
    tier: 0,
  });
  // Sign on the eaves board: on the wall the roof brackets would cross it.
  l.trim('box', 0.6, 4.48, 4.65, 5.7, 0.74, 0.08, 'timber', { tier: 0 });
  l.face('front', 4.69).text(0.6, 4.54, 5.4, 0.62, 'WEIGHBRIDGE', {
    plate: true,
    out: 0.02,
  });
  f.decal(0.6, 0.1, 1.6, 1.4, 'streakA', { out: 0.15 });
  weighPlate(l);
}
function weighPlate(l: Arch) {
  // Two steel leaves in a kerbed pit under the truck at (18, 66).
  const x = 1.5,
    z = 7.6;
  l.trim('box', x, 0, z, 11, 0.05, 4.2, 'concrete', { tier: 0, tone: 0.9 });
  for (const e of [-1, 1])
    l.trim('box', x + e * 2.6, 0, z, 5.1, 0.08, 3.5, 'plate', {
      tier: 0,
      tone: 0.8,
    });
  l.stain(x + 4.1, 0.08, z, 2, 3, 'oilB');
  l.stain(x + 5.9, 0.05, z, 1.2, 3.4, 'hazard', { tone: 0.6 });
  l.stain(x - 5.9, 0.05, z, 1.2, 3.4, 'hazard', { tone: 0.6 });
  // Steelyard pillar with its dial, in reach of the window.
  l.box('steelyard', -2.6, 0, 4.7, 0.36, 2.5, 0.36, 'iron');
  l.trim('box', -2.6, 0, 4.7, 0.6, 0.9, 0.6, 'iron');
  const f = l.face('front', 4.88);
  plaque(f, -2.6, 2.1, 0.4, 0.12, 'iron', { tier: 2 });
  plaque(f, -2.6, 2.1, 0.32, 0.16, 'steelPale', { tier: 2, tone: 1.1 });
}
/** ENGINE HOUSE of the works fire brigade on the south wall, west of the spawn:
 * a mansarded shed with two engine doors and a tall hose-drying tower. */
export function engineHouse(k: LevelKit): void {
  const e = building(k, 'entrance', {
      id: 'ravel-engine-house',
      name: 'ENGINE HOUSE / HOSE TOWER',
      x: -22,
      z: 81.8,
      turn: 2,
      w: 18,
      d: 8,
      h: 13,
      roof: 'pitched',
    }),
    shed = e.at(2.2, 0, 0),
    b: Block = { x: 0, z: 0, w: 13.6, d: 8 },
    f = shed.face('front', 4);
  shed.box('body', 0, 0, 0, b.w, 8.4, b.d, 'brick', { tone: 0.82 });
  course(shed, b, 0, 0.8, 0.13, 'concreteDark');
  shed.mass('mansard', 'taper', 0, 8.9, 0, 13.4, 3.4, 7.8, 'slate');
  course(shed, b, 8.35, 0.55, 0.45, 'trim', { tone: 0.9 });
  corbels(f, 0, 7.6, b.w, 0.97, 0.36, 0.7, 'trim');
  for (const [i, u] of [-3.5, 1.1].entries()) {
    blindArch(f, u, 0.05, 3.6, 3.1, {
      inset: 'iron',
      tone: 0.4,
      frame: 'trim',
      proud: 0.34,
      frameTone: 0.85,
    });
    f.window(u, 0.05, 3.3, 3.2, i ? 'plankDoor' : 'shutter', { out: 0.15 });
    f.trim(u, 3.2, 3.6, 0.22, 0.2, 'iron');
    for (const t of [-1, 0, 1])
      spoke(f, u, 3.2, t, 1, 0.08, 1.5, 0.14, 'iron', { tier: 1 });
    f.trim(u, 4.85, 0.6, 0.85, 0.5, 'trim');
    f.decal(u, 0.1, 3, 2.4, 'rustStreak', { out: 0.18 });
  }
  f.window(5.1, 0.15, 1.2, 2.6, 'plankDoor', { out: 0.15 });
  f.trim(5.1, 2.75, 1.9, 0.35, 0.34, 'trim');
  for (const u of [-5.4, -3.5, 1.1, 5.1])
    f.opening(
      u,
      5.9 + (Math.abs(u) < 4 ? 0.25 : -0.4),
      1.2,
      1.25,
      u === 1.1 ? 'pairBoarded' : 'pair',
      {
        sill: true,
      },
    );
  f.text(-1.2, 4.6, 1.2, 0.6, 'No.1', { plate: true, out: 0.1 });
  for (const u of [-4, 0, 4]) dormer(shed, u);
  downpipe(f, 6.4, 0, 7.4);
  shed.stain(-3.5, 0, 6, 4, 4, 'oilB');
  hoseTower(e.at(-6.7, 0, 0.2));
}
function dormer(s: Arch, x: number) {
  s.trim('box', x, 9.2, 3, 1.5, 1.7, 1.6, 'trim', { tier: 0, tone: 0.8 });
  s.trim('prismZ', x, 10.9, 2.9, 1.9, 0.8, 2.1, 'slate', { tier: 0 });
  s.face('front', 3.8).window(x, 9.45, 1, 1.25, 'pair');
}
function hoseTower(t: Arch) {
  const w = 4.2,
    b: Block = { x: 0, z: 0, w, d: w };
  t.box('tower', 0, 0, 0, w, 25.4, w, 'brick', { tone: 0.74 });
  course(t, b, 0, 1.2, 0.16, 'concreteDark');
  for (const y of [8.4, 16.5])
    course(t, b, y, 0.4, 0.16, 'trim', { tone: 0.85 });
  const sides: Facade[] = (['front', 'left', 'right', 'back'] as const).map(
    (s) => t.face(s, w / 2),
  );
  for (const [i, f] of sides.entries()) {
    for (const e of [-1, 1])
      f.trim(e * (w / 2 - 0.35), 1.2, 0.7, 23, 0.14, 'brick', {
        tier: 0,
        tone: 0.65,
      });
    if (i < 3)
      for (const [j, y] of [4.6, 11, 14, 18.6].entries())
        // The shed stands against the foot of the right-hand side.
        if (j || f.side !== 'right')
          f.opening(0, y, 0.7, 1.7, j === (i + 1) % 4 ? 'bricked' : 'sash');
    f.opening(0, 21.4, 2, 2.3, 'louvre', { proud: 0.24, arched: true });
    f.decal(0, 16.8, 2.6, 4.2, 'streakA', { out: 0.05 });
  }
  course(t, b, 25.2, 0.35, 0.28, 'trim', { tone: 0.85 });
  course(t, b, 25.55, 0.3, 0.55, 'trim');
  t.mass('spire', 'pyramid', 0, 25.85, 0, 5, 4.6, 5, 'slate');
  t.bar([0, 30, 0], [0, 32.4, 0], 0.12, 'iron', { tier: 0 });
  t.trim('box', 0.35, 31.7, 0, 0.9, 0.35, 0.06, 'rust', { tier: 0 });
}
