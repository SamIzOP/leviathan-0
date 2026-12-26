import type { Recipe } from './forge-data';
import type { Rig, Build, P3 } from './forge-structures-kit';
/** Tube-and-fitting frame: standards on a grid, ledgers and boards per lift. */
function tubes(
  m: Rig,
  xs: number[],
  zs: number[],
  lifts: number[],
  top: number,
  steel: Recipe,
) {
  const [x0, x1] = [xs[0]!, xs.at(-1)!],
    [z0, z1] = [zs[0]!, zs.at(-1)!];
  for (const x of xs)
    for (const z of zs) {
      const edge = x === x0 || x === x1 || z === z0 || z === z1;
      if (!edge) continue;
      m.rod('y', x, top / 2 + 0.03, z, 0.07, top - 0.06, steel);
      m.box(x, 0.075, z, 0.18, 0.05, 0.18, 'iron', true);
      m.box(x, 0.03, z, 0.32, 0.06, 0.3, 'wood');
    }
  for (const y of [0.35, ...lifts]) {
    for (const z of zs)
      m.box(
        (x0 + x1) / 2,
        y - 0.08,
        z + 0.05,
        x1 - x0 + 0.2,
        0.055,
        0.055,
        steel,
      );
    for (const x of xs)
      m.box(
        x + 0.05,
        y - 0.02,
        (z0 + z1) / 2,
        0.055,
        0.055,
        z1 - z0 + 0.2,
        steel,
        y < 1,
      );
    for (const x of xs)
      for (const z of [z0, z1])
        m.box(x + 0.02, y - 0.05, z + 0.02, 0.12, 0.13, 0.12, 'rust', true);
  }
}
const guard = (m: Rig, a: P3, b: P3, steel: Recipe) => {
  for (const h of [0.55, 1.02])
    m.beam([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.05, steel, true);
};
/** Leaning ladder between two lifts. */
function climb(
  m: Rig,
  x: number,
  z0: number,
  y0: number,
  z1: number,
  y1: number,
) {
  for (const s of [-1, 1])
    m.beam([x + s * 0.2, y0, z0], [x + s * 0.2, y1, z1], 0.055, 'wood');
  const n = Math.floor((y1 - y0) / 0.32);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    m.box(
      x,
      y0 + (y1 - y0) * t,
      z0 + (z1 - z0) * t,
      0.38,
      0.035,
      0.035,
      'wood',
      true,
    );
  }
}
/** Torn sheeting hung on a frame face: strips of unequal length. */
function sheeting(
  m: Rig,
  x: number,
  z0: number,
  z1: number,
  top: number,
  drop: number[],
) {
  const w = (z1 - z0) / drop.length;
  m.box(x, top, (z0 + z1) / 2, 0.04, 0.05, z1 - z0, 'galvanized');
  drop.forEach((h, i) => {
    if (!h) return;
    m.tilt(
      'box',
      [x + (i % 2) * 0.03, top - h / 2, z0 + (i + 0.5) * w],
      [0.03, h, w * 1.04],
      [(i % 3) * 0.02 - 0.02, (i % 2) * 0.1 - 0.05, 0],
      'tarp',
      i % 2 === 1,
    );
  });
}
const scaffoldTower: Build = (m, v, roll) => {
  const steel: Recipe = v === 1 ? 'rust' : 'galvanized',
    e = 1.31,
    lifts = [2.05, 4.05, 6.05],
    top = 7.98;
  tubes(m, [-e, e], [-e, e], [...lifts, 7.2], top, steel);
  // Face braces zigzag up; one variant has lost a run.
  for (let i = 0; i < 4; i++) {
    const [y0, y1] = [0.3 + i * 1.95, 0.3 + Math.min((i + 1) * 1.95, 7)],
      f = i % 2 ? 1 : -1;
    if (!(v === 1 && i === 1))
      m.beam([-f * e, y0, e + 0.09], [f * e, y1, e + 0.09], 0.055, steel);
    m.beam([f * e, y0, -e - 0.08], [-f * e, y1, -e - 0.08], 0.055, steel, true);
    m.beam([-e - 0.08, y0, f * e], [-e - 0.08, y1, -f * e], 0.055, steel);
  }
  lifts.forEach((y, l) => {
    const hole = (i: number) =>
      i > 6
        ? false
        : v === 0
          ? l === 1 && i > 1 && i < 5
          : v === 1
            ? l === 2 && i > 2
            : l === 0 && i !== 0 && i !== 5;
    m.boards(
      -e - 0.1,
      e + 0.1,
      -e,
      e,
      y + 0.03,
      10,
      roll,
      // Every lift has a ladder coming up through it.
      (i) => hole(i) || i > 7,
    );
    guard(m, [-e - 0.04, y, e], [e + 0.04, y, e], steel);
    if (!(v === 1 && l === 1))
      guard(m, [-e - 0.04, y, -e], [e + 0.04, y, -e], steel);
    guard(m, [e, y, -e], [e, y, e], steel);
    m.box(0, y + 0.13, e - 0.05, e * 2, 0.17, 0.03, 'wood', true);
    // A dropped board spans the gap at a slant, down to the lift below.
    if ((v === 0 && l === 1) || (v === 1 && l === 2))
      m.tilt(
        'box',
        [0.1, y - 0.98, -0.15],
        [3.05, 0.05, 0.22],
        [0.1, 0.05, v ? -0.69 : 0.69],
        'wood',
      );
  });
  for (let l = 0; l < 3; l++) {
    const y0 = l ? lifts[l - 1]! + 0.06 : 0.02;
    climb(m, l % 2 ? 0.75 : -0.75, e - 0.62, y0, e - 0.12, lifts[l]! + 0.8);
  }
  if (v === 2) sheeting(m, e + 0.09, -e, e, 7.16, [4.7, 3.1, 5.4, 2.2, 3.8]);
  if (v === 0) {
    // Gin wheel and rope on a cat-head.
    m.box(0.3, 7.18, 0, 0.06, 0.06, 2.9, steel);
    m.rod('x', 0.3, 7.02, 1.32, 0.26, 0.05, 'iron', true);
    m.beam([0.3, 7, 1.4], [0.3, 1.2, 1.36], 0.03, 'wood', true);
    m.rod('y', 0.3, 1.05, 1.32, 0.3, 0.32, 'rust', true);
  }
  m.box(e + 0.13, 0.35 - 0.08, 0, 0.1, 0.055, 2.9, steel, true);
  for (let i = 0; i < 3; i++)
    m.box(
      -0.2 + i * 0.12,
      lifts[2]! + 0.11 + i * 0.06,
      -0.8,
      0.34,
      0.055,
      0.22,
      'brick',
      true,
    );
};
const scaffold: Build = (m, v, roll) => {
  const steel: Recipe = v === 1 ? 'rust' : 'galvanized',
    xs = [-4.36, -1.45, 1.45, 4.36],
    zs = [-2.3, 0, 2.3],
    lifts = [2.05, 4.05, 6.05, 8.05, 10.05];
  tubes(m, xs, zs, lifts, 11.12, steel);
  // Boards in the front run, and how many the ladders shift on odd lifts.
  const rows = 6,
    row = (2.2 - 0.05) / rows,
    shift = (l: number) => (l % 2) * 3;
  for (let l = 0; l < 5; l++) {
    const y0 = l ? lifts[l - 1]! : 0.3,
      y1 = lifts[l]!;
    for (let b = 0; b < 3; b++) {
      const f = (l + b) % 2 ? 1 : 0;
      if ((l + b) % 2 === 0 || b === 1)
        m.beam(
          [xs[b + f]!, y0, 2.39],
          [xs[b + 1 - f]!, y1, 2.39],
          0.055,
          steel,
          b === 1,
        );
    }
    m.beam(
      [-4.45, y0, l % 2 ? -2.3 : 0],
      [-4.45, y1, l % 2 ? 0 : -2.3],
      0.055,
      steel,
    );
    m.beam(
      [4.45, y0, l % 2 ? 2.3 : 0],
      [4.45, y1, l % 2 ? 0 : 2.3],
      0.055,
      steel,
    );
  }
  lifts.forEach((y, l) => {
    for (let b = 0; b < 3; b++) {
      // The front run is boarded, the back run only patchily.
      const bare = [l === 2 && b === 1, l === 3 && b > 0, l === 1 && b === 0][
        v
      ];
      if (!bare)
        m.boards(
          xs[b]! - 0.05,
          xs[b + 1]! + 0.05,
          0.05,
          2.2,
          y + 0.03 + (b % 2) * 0.05,
          rows,
          roll,
          // The last bay is the ladder bay: two boards out for the hatch.
          (i) =>
            b === 2
              ? i === shift(l) || i === shift(l) + 1
              : (l + b + i) % 9 === 4,
        );
      else
        m.tilt(
          'box',
          [(xs[b]! + xs[b + 1]!) / 2, y - 0.97, 1.2],
          [3.45, 0.05, 0.24],
          [0.1, 0.03, b % 2 ? 0.58 : -0.58],
          'wood',
        );
      const chute = v === 0 && b === 0;
      if ((l + b + v) % 3 === 0) {
        m.boards(
          chute ? -3.45 : xs[b]! - 0.05,
          xs[b + 1]! + 0.05,
          -2.2,
          -0.9,
          y + 0.03,
          3,
          roll,
        );
        // Boards cut short at the chute end on a tube of their own.
        if (chute) m.box(-3.25, y - 0.02, -1.1, 0.055, 0.055, 2.4, steel);
      }
    }
    guard(m, [-4.4, y, 2.3], [v === 1 && l === 3 ? -1.4 : 4.4, y, 2.3], steel);
    guard(m, [-4.4, y, -2.3], [4.4, y, -2.3], steel);
    m.box(0, y + 0.15, 2.22, 8.7, 0.18, 0.03, 'wood', true);
  });
  // Each ladder leans on the board behind its hatch. The second scaffold has
  // lost the last one with the deck it stood on.
  for (let l = 0; l < (v === 1 ? 4 : 5); l++)
    climb(
      m,
      l % 2 ? 3 : 3.6,
      0.3 + shift(l) * row,
      l ? lifts[l - 1]! + 0.06 : 0.02,
      0.9 + shift(l) * row,
      lifts[l]! + 0.8,
    );
  if (v === 2) sheeting(m, -4.49, -2.3, 2.3, 10.2, [6.2, 4.1, 7.4, 0, 3, 5.2]);
  if (v === 0) {
    // Rubbish chute: barrels strung down one corner.
    for (let i = 0; i < 9; i++)
      m.rod(
        'y',
        -3.9,
        1.3 + i * 0.95,
        -1.55 + (i % 2) * 0.03,
        0.62 - (i % 2) * 0.05,
        1,
        i % 4 === 2 ? 'steel' : 'rust',
      );
    m.box(-3.6, 0.4, -1.5, 1.3, 0.8, 1.2, 'rust');
  }
  // Bricks stacked on two bays that still have their boards.
  for (const [x, l, y] of [
    v === 2 ? [-0.6, 1, 0.13] : [-3, 1, 0.1],
    v === 1 ? [-3, 3, 0.1] : [0.4, 3, 0.13],
  ] as P3[])
    for (let i = 0; i < 4; i++)
      m.box(
        x + (i % 2) * 0.24,
        lifts[l]! + y + Math.floor(i / 2) * 0.075,
        1.6,
        0.22,
        0.07,
        0.4,
        'brick',
        true,
      );
};
export const SCAFFOLDS: Record<string, Build> = {
  'scaffold-tower': scaffoldTower,
  scaffold,
};
