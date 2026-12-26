import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { landmark } from '../registry';
import { ladder, type P3 } from './entrance-kit';
const LIFT = 10, // the tank group is drawn at a 43.6 m ring and raised by this
  TOP = 43.6 + LIFT, // underside of the tank ring girder
  FOOT = 6.3, // half the leg spread at the footings
  HEAD = 4.5, // half the leg spread under the tank
  R = 6.6; // tank radius
const spread = (y: number) => FOOT + ((HEAD - FOOT) * (y - 2.7)) / (TOP - 2.7);
const CORNERS = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
] as const;
/** Riveted water tower: four battered legs, girder rings, a bowl-bottomed tank
 * with lettering that follows its curve, a conical roof and a caged ladder. */
export function waterTower(k: LevelKit): void {
  const t = landmark(k, 'water-tower', 'entrance', -47, 22, 78, {
    prop: 'prop.water-tower',
    w: 14,
    d: 14,
  });
  legs(t);
  tank(t.at(0, LIFT, 0));
  base(t);
}
function legs(t: Arch) {
  for (const [sx, sz] of CORNERS) {
    t.box('footing', sx * FOOT, 0, sz * FOOT, 1.8, 2.8, 1.8, 'concrete');
    t.trim('box', sx * FOOT, 2.8, sz * FOOT, 1.2, 0.18, 1.2, 'iron', {
      tier: 0,
    });
    t.bar(
      [sx * FOOT, 2.7, sz * FOOT],
      [sx * HEAD, TOP + 1, sz * HEAD],
      0.78,
      'plate',
      { tier: 0, tone: 0.8 },
    );
    // Splice plates where each storey of the leg is joined.
    for (const y of [9, 21, 33, 45])
      t.trim('box', sx * spread(y), y, sz * spread(y), 1, 1.3, 1, 'rust', {
        tier: 0,
        tone: 0.9,
      });
  }
  const levels = [3.6, 14, 24.5, 34.5, 44, TOP - 0.2];
  levels.forEach((y, i) => {
    const r = spread(y),
      next = levels[i + 1];
    CORNERS.forEach(([ax, az], c) => {
      const [bx, bz] = CORNERS[(c + 1) % 4]!;
      if (i)
        t.bar([ax * r, y, az * r], [bx * r, y, bz * r], 0.5, 'plate', {
          tier: 0,
          tone: 0.75,
        });
      if (next === undefined) return;
      const q = spread(next),
        rod = { tier: 0, tone: 0.9 } as const;
      t.bar([ax * r, y, az * r], [bx * q, next, bz * q], 0.2, 'iron', rod);
      t.bar([bx * r, y, bz * r], [ax * q, next, az * q], 0.2, 'iron', rod);
      // Gusset where the rods cross.
      const m = (y * q + next * r) / (r + q),
        g = spread(m);
      const [nx, nz] = [(ax + bx) / 2, (az + bz) / 2];
      t.trim(
        'box',
        nx * g,
        m - 0.45,
        nz * g,
        nx ? 0.3 : 0.9,
        0.9,
        nz ? 0.3 : 0.9,
        'rust',
      );
    });
    // Horizontal ties hold the riser on the axis.
    if (i > 0 && next !== undefined)
      for (const [sx, sz] of CORNERS)
        t.bar([sx * r, y, sz * r], [0, y, 0], 0.18, 'iron', { tier: 0 });
  });
}
function tank(t: Arch) {
  const deck = 46,
    rim = 58.2;
  t.mass('tank', 'cylinder', 0, deck, 0, 12.6, rim - deck, 12.6, 'plate');
  t.trim('cylinder', 0, deck, 0, R * 2, rim - deck, R * 2, 'plate', {
    tier: 0,
    tone: 0.92,
  });
  // Deep bowl, its curb ring and the girder it shares with the legs.
  t.trim('dome', 0, 40.4, 0, R * 2, 5.7, R * 2, 'plate', {
    tier: 0,
    tone: 0.66,
    rx: Math.PI,
  });
  t.trim('cylinder', 0, deck - 0.75, 0, 13.9, 0.75, 13.9, 'rust', { tier: 0 });
  t.trim('cylinder', 0, deck, 0, 16.4, 0.22, 16.4, 'iron', { tier: 0 });
  for (const y of [48.6, 51.4, 54.2, 57])
    t.trim('cylinder', 0, y, 0, 13.42, 0.2, 13.42, 'rust', { tier: 0 });
  // Conical roof with an eaves ring, a vent and a finial.
  t.trim('cylinder', 0, rim - 0.1, 0, 14.4, 0.4, 14.4, 'iron', { tier: 0 });
  t.trim('cone', 0, rim + 0.3, 0, 14.6, 5.4, 14.6, 'slate', { tier: 0 });
  t.trim('cylinder', 0, 62.5, 0, 2.2, 1.5, 2.2, 'plate', { tier: 0 });
  t.trim('cone', 0, 64, 0, 3, 1.4, 3, 'slate', { tier: 0 });
  t.trim('ball', 0, 65.2, 0, 0.8, 0.8, 0.8, 'rust', { tier: 0 });
  t.bar([0, 65, 0], [0, 68, 0], 0.18, 'iron', { tier: 0 });
  const polar = (deg: number, r: number, y: number): P3 => [
    Math.sin((deg * Math.PI) / 180) * r,
    y,
    Math.cos((deg * Math.PI) / 180) * r,
  ];
  for (let i = 0; i < 24; i++) {
    const a = i * 15,
      b = a + 15;
    t.bar(polar(a, 8.05, 47.2), polar(b, 8.05, 47.2), 0.1, 'iron', { tier: 0 });
    t.bar(polar(a, 8.05, 46.7), polar(b, 8.05, 46.7), 0.07, 'iron');
    t.bar(polar(a, 8.05, 46.1), polar(a, 8.05, 47.25), 0.1, 'iron', {
      tier: 0,
    });
    if (i % 2 === 0)
      t.bar(polar(a, 8, 46), polar(a, 5.9, 43.4), 0.16, 'iron', { tier: 0 });
    // Vertical laps, staggered from one strake to the next.
    if (i % 3 === 0)
      for (const [j, y] of [46.3, 48.8, 51.6, 54.4].entries())
        t.bar(
          polar(a + (j % 2) * 15, R, y),
          polar(a + (j % 2) * 15, R, y + 2.5),
          0.14,
          'rust',
        );
  }
  // Each letter lies flat on one facet of the 24-sided shell.
  const flat = R * Math.cos(Math.PI / 24);
  for (const side of [0, 1, 2, 3])
    [...'RAVEL'].forEach((letter, i) => {
      const deg = side * 90 + (i - 2) * 15 + 7.5,
        [x, , z] = polar(deg, flat + 0.06, 0);
      t.quad(
        x,
        52.8,
        z,
        1.62,
        3.24,
        (deg * Math.PI) / 180,
        'text',
        { tier: 0, tone: 0.95 },
        { text: letter, tile: 'paint' },
      );
    });
  for (let i = 0; i < 24; i++) {
    const deg = i * 15 + 7.5,
      [x, , z] = polar(deg, flat + 0.09, 0),
      y = [56, 53.2, 50.4, 47.8][i % 4]!;
    if (i % 5 === 3) continue;
    t.quad(
      x,
      y - (i % 3) * 0.25,
      z,
      1.6,
      2.6 + (i % 3) * 0.5,
      (deg * Math.PI) / 180,
      'decal',
      {},
      { tile: i % 4 === 2 ? 'streakA' : 'rustStreak' },
    );
  }
}
function base(t: Arch) {
  // Riser with its valve drum, inlet main and the caged ladder beside it.
  t.mass('riser', 'cylinder', 0, 0, 0, 1.5, 51, 1.5, 'plate', { tone: 0.8 });
  t.mass('valve-drum', 'cylinder', 0, 0, 0, 3, 2.9, 3, 'rust');
  t.trim('cylinder', 0, 2.9, 0, 3.3, 0.2, 3.3, 'iron');
  for (const y of [10, 19, 29.5, 38, 48])
    t.trim('cylinder', 0, y, 0, 1.9, 0.35, 1.9, 'iron', { tier: 0 });
  t.model('valve', 'valve-station', 3.4, 0, -1.6);
  t.model('gauge', 'gauge-board', -3, 0, 0.6, { quarter: 3 });
  t.box('main', -2.2, 0, -3.4, 0.7, 0.7, 5.4, 'rust');
  ladder(t, 0, 0.98, 2.9, 51.5);
  for (let y = 5; y < 51; y += 1.5)
    t.trim('ring', 0, y, 1.35, 0.9, 0.07, 0.9, 'iron', { tier: 2 });
  for (const s of [-1, 0, 1])
    t.bar([s * 0.42, 5, 1.72], [s * 0.42, 51, 1.72], 0.05, 'iron', { tier: 2 });
  t.stain(0, 0, 0, 9, 9, 'damp');
  t.stain(3.8, 0.01, 1.4, 4, 3, 'oilA');
  for (const [sx, sz] of CORNERS)
    t.stain(sx * FOOT, 0.01, sz * FOOT, 3.4, 3.4, 'damp', { spin: sx + sz });
}
