import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { building } from '../registry';
import {
  canopy,
  corbels,
  course,
  disc,
  downpipe,
  hoop,
  rake,
  spoke,
} from './entrance-kit';
const W = 22,
  D = 14,
  EAVES = 9.6;
/** Two unequal gables side by side: three arched lights in one, the firing door
 * and a louvred fan bay in the other. Coal comes in from the hoist behind. */
export function boilerHouse(k: LevelKit): void {
  const b = building(k, 'entrance', {
    id: 'ravel-boiler-house',
    name: 'BOILER HOUSE / TWIN GABLE',
    x: 40,
    z: 15,
    turn: 3,
    w: W,
    d: D,
    h: 16,
    roof: 'pitched',
  });
  b.box('plinth', 0, 0, 0, W + 0.4, 1, D + 0.4, 'concreteDark');
  b.box('body', 0, 1, 0, W, EAVES - 1, D, 'brick', { tone: 0.86 });
  gable(b, -4.8, 12.4, 6.6, 'slate');
  gable(b, 6.2, 9.6, 4.7, 'corrugatedDark');
  front(b);
  flanks(b);
  chimney(b.at(W / 2 - 1.6, 0, -D / 2 - 2.6));
  coalHoist(b.at(-7.6, 0, -D / 2 - 5.4));
}
function gable(
  b: Arch,
  x: number,
  w: number,
  rise: number,
  roof: 'slate' | 'corrugatedDark',
) {
  const half = w / 2;
  b.mass('roof', 'prismZ', x, EAVES, -0.35, w + 0.5, rise, D - 0.5, roof);
  for (const s of [-1, 1]) {
    const z = s * (D / 2 - 0.25);
    b.trim('prismZ', x, EAVES - 0.02, z, w, rise + 0.25, 0.54, 'brick', {
      tier: 0,
      tone: 0.84,
    });
    for (const e of [-1, 1])
      rake(
        b,
        [x + e * (half + 0.1), EAVES + 0.1],
        [x, EAVES + rise + 0.55],
        z,
        0.34,
        0.9,
        'trim',
        { tone: 0.85 },
      );
    b.trim('box', x, EAVES + rise + 0.25, z, 0.7, 1, 0.9, 'trim', { tier: 0 });
  }
  const f = b.face('front', D / 2 + 0.02),
    r = w > 11 ? 1.15 : 0.8,
    y = EAVES + rise * 0.36;
  disc(f, x, y, r * 1.02, 0.05, 'iron', { tone: 0.35 });
  hoop(f, x, y, r * 1.22, 0.2, 'trim', { tone: 0.85 });
  for (const t of [0, Math.PI / 2])
    spoke(f, x, y, t, 0, 0.1, r * 2, 0.12, 'iron', { tier: 1 });
  f.decal(x, y + r, r * 2.6, rise * 0.4, 'soot');
  // Ridge ventilator.
  b.box('ridge-vent', x, EAVES + rise - 0.7, -1.4, 1.5, 1.5, 5, 'corrugated', {
    tone: 0.8,
  });
  b.trim('prismZ', x, EAVES + rise + 0.8, -1.4, 2.1, 0.7, 5.4, roof, {
    tier: 0,
  });
}
function front(b: Arch) {
  const f = b.face('front', D / 2);
  // Buttresses stand on the bay lines, lights between them.
  for (const u of [-10.55, -6.75, -2.85, 1.3, 6.5, 10.55]) {
    f.mass('buttress', 'box', u, 0, 0.9, 6.7, 0.8, 'brick', { tone: 0.72 });
    f.mass('buttress-cap', 'shedN', u, 6.7, 0.9, 1.2, 0.8, 'trim', {
      tone: 0.8,
    });
    b.face('front', D / 2 + 0.8).trim(u, 0, 1.06, 1.2, 0.08, 'concreteDark');
  }
  for (const [i, u] of [-8.65, -4.8, -0.78].entries()) {
    f.opening(u, 2.5, 2.1, 3.2, (['sash', 'sashBroken', 'sash'] as const)[i]!, {
      arched: true,
      proud: 0.22,
    });
    f.decal(u, 1, 2.6, 1.5, i % 2 ? 'streakA' : 'rustStreak');
  }
  f.decal(-4.8, 5.2, 3, 4, 'soot', { out: 0.06 });
  // Firing door, set back under a sheet canopy, and the fan louvres beside it.
  f.window(3.9, 0.25, 3, 3.3, 'steelDoor', { out: 0.24 });
  for (const e of [-1, 1])
    f.trim(3.9 + e * 1.68, 0.2, 0.36, 3.7, 0.32, 'trim', { tone: 0.8 });
  f.trim(3.9, 3.55, 3.72, 0.4, 0.34, 'trim', { tone: 0.85 });
  canopy(b, 'front', 3.9, 4.35, D / 2, 4, 1.7);
  f.opening(3.9, 6, 2.4, 1.4, 'gridBroken');
  f.opening(8.5, 2.5, 2.3, 1.9, 'louvre', { proud: 0.2 });
  f.opening(8.5, 5.1, 2.3, 1.9, 'louvre', { proud: 0.2, sill: false });
  f.decal(8.5, 1, 2.8, 1.6, 'streakA');
  corbels(f, 0, EAVES - 0.75, W, 0.92, 0.32, 0.6, 'brickPale');
  f.trim(0, EAVES - 0.15, W + 0.7, 0.32, 0.42, 'trim', { tier: 0, tone: 0.85 });
  f.text(-4.8, 7.94, 7.4, 0.86, 'RAVEL STEAM No.2', { tone: 1.15 });
  // It empties onto the canopy: the buttress and the doorcase leave no gap.
  downpipe(f, 2, 4.4, 9);
  b.stain(3.9, 0, D / 2 + 2.2, 5, 4, 'oilA');
  b.stain(-6, 0, D / 2 + 1.8, 7, 3, 'damp');
}
function flanks(b: Arch) {
  const s = b.face('right', W / 2);
  for (const u of [-5.2, -1.7, 1.8])
    s.opening(
      u,
      2.6,
      1.7,
      3,
      u < -4 ? 'bricked' : u < 0 ? 'sash' : 'sashBoarded',
      {
        arched: true,
        proud: 0.2,
      },
    );
  for (const u of [-6.6, -3.45, 0.05, 3.55])
    s.mass('pilaster', 'box', u, 0, 0.7, 8.4, 0.4, 'brick', { tone: 0.74 });
  corbels(s, 0, EAVES - 0.75, D, 0.93, 0.3, 0.6, 'brickPale');
  s.trim(0, EAVES - 0.15, D, 0.32, 0.4, 'trim', { tier: 0, tone: 0.85 });
  s.decal(-1.7, 5, 3, 4, 'soot', { out: 0.06 });
  s.decal(4.8, 1, 2, 3, 'spall');
  for (const side of ['left', 'back'] as const) {
    const f = b.face(side, side === 'left' ? W / 2 : D / 2),
      w = side === 'left' ? D : W;
    f.trim(0, EAVES - 0.3, w, 0.45, 0.35, 'trim', { tier: 0, tone: 0.8 });
    for (const u of side === 'left' ? [-3.5, 3.5] : [-6.5, 1])
      f.opening(u, 3.4, 2, 2.6, u < 0 ? 'bricked' : 'sash');
  }
}
/** Battered square stack on a stone-capped base, thirty metres to the pots. */
function chimney(c: Arch) {
  const w = 3.6,
    foot = 6.4,
    h = 23,
    at = (y: number) => w * (1 - (0.4 * (y - foot)) / h);
  c.box('chimney-base', 0, 0, 0, 4.4, foot, 4.4, 'brick', { tone: 0.72 });
  course(c, { x: 0, z: 0, w: 4.4, d: 4.4 }, 0, 1.2, 0.15, 'concreteDark');
  course(c, { x: 0, z: 0, w: 4.4, d: 4.4 }, foot - 0.2, 0.4, 0.2, 'trim');
  // Two plain shafts carry collision inside the drawn batter: a sloped solid
  // here would be a stair to the wall heads.
  c.box('shaft', 0, foot, 0, 2.8, 11.5, 2.8, 'brickSoot');
  c.box('shaft', 0, foot + 11.5, 0, 2.1, 11.5, 2.1, 'brickSoot');
  c.trim('taper', 0, foot, 0, w, h, w, 'brickSoot', { tier: 0, tone: 0.95 });
  for (const y of [10, 15.5, 21]) {
    const s = at(y) + 0.02;
    course(c, { x: 0, z: 0, w: s, d: s }, y, 0.35, 0.08, 'rust', { tier: 1 });
  }
  const top = foot + h,
    s = at(top);
  course(c, { x: 0, z: 0, w: s, d: s }, top - 2.4, 0.5, 0.18, 'trim', {
    tone: 0.7,
  });
  course(c, { x: 0, z: 0, w: s, d: s }, top - 1.2, 0.6, 0.3, 'brickPale');
  course(c, { x: 0, z: 0, w: s, d: s }, top - 0.6, 0.6, 0.55, 'trim');
  c.trim('cylinder', 0, top, 0, 1.6, 1.3, 1.6, 'rust', { tier: 0 });
  // Flue link into the boiler house wall.
  c.box('flue', -0.6, 0, 3, 2.6, 7.4, 2, 'brickSoot');
}
/** Raised bunker on steel legs with a chute into the boiler house. */
function coalHoist(c: Arch) {
  const s = 2.1;
  for (const x of [-s, s])
    for (const z of [-s, s])
      c.box('hoist-leg', x, 0, z, 0.45, 9.4, 0.45, 'steel');
  for (const z of [-s, s]) {
    c.bar([-s, 3, z], [s, 9, z], 0.16, 'iron');
    c.bar([s, 3, z], [-s, 9, z], 0.16, 'iron');
  }
  for (const x of [-s, s]) c.bar([x, 3, -s], [x, 9, s], 0.16, 'iron');
  c.box('bunker', 0, 9.2, 0, 5.2, 7.6, 5.2, 'corrugated', { tone: 0.75 });
  c.trim('pyramid', 0, 6.4, 0, 5, 2.8, 5, 'plate', {
    tier: 0,
    tone: 0.7,
    rx: Math.PI,
  });
  c.mass('hoist-roof', 'shedE', 0, 16.8, 0, 5.8, 1.6, 5.8, 'corrugatedDark');
  course(c, { x: 0, z: 0, w: 5.2, d: 5.2 }, 12.6, 0.3, 0.1, 'rust');
  const f = c.face('front', 2.6);
  f.window(0, 13.4, 3.6, 1.8, 'gridBroken');
  f.decal(0, 9.2, 4.6, 3.2, 'rustStreak');
  // Chute: a steep covered trough from the bunker to the boiler house wall.
  c.bar([0, 9.6, 2.2], [0, 6.2, 5.6], 1.3, 'plate', { tier: 0, tone: 0.8 });
  c.bar([0, 10.3, 2.4], [0, 7, 5.7], 0.3, 'rust', { tier: 1 });
  c.model('coal', 'rubble', 0, 0, 0.2);
  c.stain(0, 0.01, 0, 6, 6, 'soot');
  bunkerLadder(c);
}
function bunkerLadder(c: Arch) {
  for (const e of [-0.24, 0.24])
    c.bar([2.75, 3, e], [2.75, 17, e], 0.06, 'iron');
  for (let y = 3.2; y < 17; y += 0.45)
    c.bar([2.75, y, -0.24], [2.75, y, 0.24], 0.045, 'iron', { tier: 2 });
}
