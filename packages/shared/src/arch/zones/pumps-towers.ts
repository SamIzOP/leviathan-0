import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { building } from '../registry';
import {
  TAU,
  archBand,
  drum,
  facet,
  hoop,
  oculus,
  onRing,
  plinthDoor,
  type P3,
} from './pumps-kit';
import { strut, pipeRun, main, saddle } from './pumps-pipes';
interface Shell {
  id: string;
  name: string;
  x: number;
  z: number;
  /** Radii at the leg ring, throat and rim. */
  foot: number;
  throat: number;
  h: number;
  /** Leg pairs. */
  legs: number;
  /** Direction and half-width of the piece missing from the rim. */
  bite?: { at: number; half: number };
}
const LEG = 3.9,
  RIM = 2.6,
  STAVES = 28;
/** Two natural-draught towers of different size stand in the south yard. The
 * smaller one has lost a bite of its rim. Both are open between the legs. */
export function buildCoolingTowers(k: LevelKit): void {
  shell(k, {
    id: 'vale-cooling-west',
    name: 'COOLING TOWER / HYPERBOLIC SHELL',
    x: -17.5,
    z: -121.3,
    foot: 8,
    throat: 5.3,
    h: 24,
    legs: 12,
  });
  shell(k, {
    id: 'vale-cooling-east',
    name: 'COOLING TOWER / HYPERBOLIC SHELL',
    x: 1.8,
    z: -120.4,
    foot: 6.2,
    throat: 4.1,
    h: 18.5,
    legs: 9,
    bite: { at: Math.PI * 0.86, half: 0.85 },
  });
}
function shell(k: LevelKit, s: Shell) {
  const a = building(k, 'pumps', {
      id: s.id,
      name: s.name,
      x: s.x,
      z: s.z,
      turn: 2,
      w: s.foot * 2,
      d: s.foot * 2,
      h: s.h,
      roof: s.bite ? 'collapsed' : 'flat',
      damage: s.bite ? 0.8 : 0.4,
    }),
    waist = s.h * 0.74,
    // Hyperbola through the foot and throat radii.
    spread = (waist - LEG) / Math.sqrt((s.foot / s.throat) ** 2 - 1),
    radius = (y: number) =>
      s.throat * Math.sqrt(1 + ((y - waist) / spread) ** 2),
    crown = s.h - RIM,
    SEGMENTS = 5,
    level = (i: number) => LEG + ((crown - LEG) * i) / SEGMENTS;
  for (let i = 0; i < SEGMENTS; i++) {
    const y = level(i),
      h = level(i + 1) - y,
      lo = radius(y),
      hi = radius(y + h);
    a.trim(`frustum:${hi / lo}`, 0, y, 0, lo * 2, h, lo * 2, 'concrete', {
      tier: 0,
      tone: 1.12 - i * 0.025,
    });
    // One core per pair of lifts is all a bullet needs.
    const above = level(Math.min(i + 2, SEGMENTS));
    if (i % 2 === 0)
      drum(
        a,
        'core',
        0,
        y + 0.1,
        0,
        Math.min(lo, radius(above), s.throat + (i < 3 ? 0.35 : 0)) - 0.15,
        above - y,
        'concreteDark',
        { skin: false },
      );
    // Lift joints left by the climbing shutter.
    hoop(a, 0, y + h - 0.06, 0, hi + 0.05, 0.12, 'concreteDark');
  }
  hoop(a, 0, LEG - 0.35, 0, s.foot + 0.14, 0.75, 'concreteDark', 1);
  ribs(a, s, radius, crown);
  rim(a, s, radius, crown);
  legs(a, s);
  weather(a, s, radius, crown);
}
/** Meridional ribs carried over the whole shell. */
function ribs(a: Arch, s: Shell, radius: (y: number) => number, crown: number) {
  const n = s.legs,
    cuts = [LEG + 0.3, LEG + 4, LEG + 8.5, crown];
  for (let i = 0; i < n; i++)
    for (let j = 1; j < cuts.length; j++) {
      const t = (i * TAU) / n,
        lo = cuts[j - 1]!,
        hi = cuts[j]!;
      a.bar(
        onRing(radius(lo) + 0.02, t, lo),
        onRing(radius(hi) + 0.02, t, hi),
        0.16,
        'concrete',
        { tone: 0.85 },
      );
    }
}
/** The rim is built from separate staves, so it is open to the sky and can
 * break. */
function rim(a: Arch, s: Shell, radius: (y: number) => number, crown: number) {
  for (let i = 0; i < STAVES; i++) {
    const t = ((i + 0.5) * TAU) / STAVES,
      off = s.bite
        ? Math.abs(Math.atan2(Math.sin(t - s.bite.at), Math.cos(t - s.bite.at)))
        : 9,
      depth = s.bite ? Math.max(0, 1 - off / s.bite.half) : 0,
      jag = ((i * 7) % 5) * 0.16,
      h = depth ? Math.max(0.35, RIM * (1 - depth) - jag) : RIM,
      r = (radius(crown) + radius(crown + h)) / 2,
      f = facet(a, 0, 0, r - 0.16, t),
      w = (TAU * r) / STAVES;
    f.trim('box', 0, crown - 0.15, w + 0.06, h + 0.15, 0.28, 'concrete', {
      tier: 0,
      sink: 0,
      tone: 0.95 + (i % 3) * 0.04,
    });
    if (h === RIM)
      f.trim('box', 0, s.h, w + 0.12, 0.42, 0.62, 'concrete', {
        tier: 1,
        sink: 0.16,
        tone: 0.9,
      });
    // Bars still hold the torn edge.
    else
      for (const u of [-0.3, 0.05, 0.38])
        a.bar(
          onRing(r, t + u / r, crown + h - 0.2),
          onRing(r - 0.35 * (u + 0.5), t + u / r, crown + h + 0.9 + u),
          0.05,
          'rust',
          { tier: 1 },
        );
  }
  a.trim(
    'cylinder',
    0,
    crown - 0.1,
    0,
    radius(crown) * 1.9,
    0.16,
    2 * radius(crown) * 0.95,
    'iron',
    { tier: 0 },
  );
}
/** Raking A-legs on a low kerb, with the splash pond between them. */
function legs(a: Arch, s: Shell) {
  const r0 = s.foot + 0.55,
    r1 = s.foot - 0.05;
  for (let i = 0; i < s.legs; i++)
    for (const side of [-1, 1]) {
      const t = (i * TAU) / s.legs;
      strut(
        a,
        onRing(r0, t + (side * 0.16) / r0, 0),
        onRing(r1, t + (side * Math.PI) / s.legs, LEG),
        0.46,
        'concrete',
      );
    }
  a.trim(
    'ring',
    0,
    0,
    0,
    (r0 + 0.5) * 2,
    0.24,
    (r0 + 0.5) * 2,
    'concreteDark',
    {
      tier: 1,
    },
  );
  // Fill grids under the shell, seen by anyone who runs through.
  for (let u = -s.foot + 1.6; u < s.foot - 1; u += 1.5) {
    const reach = Math.sqrt((s.foot - 0.3) ** 2 - u * u);
    a.trim('box', u, LEG - 0.62, 0, 0.12, 0.34, reach * 2, 'timber', {
      tier: 2,
    });
  }
  a.stain(0, 0.01, 0, s.foot * 1.5, s.foot * 1.5, 'damp', { spin: 0.4 });
  a.stain(1.5, 0.02, -1, s.foot, s.foot, 'damp', { spin: 1.4 });
  a.stain(-s.foot * 0.4, 0, s.foot + 2.4, 7, 4.5, 'damp', { spin: 0.2 });
}
/** Lime and algae run down the shell; one tall access ladder. */
function weather(
  a: Arch,
  s: Shell,
  radius: (y: number) => number,
  crown: number,
) {
  for (let i = 0; i < s.legs * 2; i++) {
    const t = ((i + 0.5) * TAU) / (s.legs * 2),
      hi = i % 3 ? crown : crown - 4,
      lo = i % 3 ? crown - 4.6 : LEG + 0.6,
      y = (hi + lo) / 2,
      slope = (radius(lo) - radius(hi)) / (hi - lo),
      f = facet(a, 0, 0, radius(y) + 0.06 + Math.abs(slope) * 0.3, t);
    f.decal(
      0,
      lo,
      1.5,
      hi - lo,
      i % 4 === 0 ? 'streakB' : 'streakA',
      -Math.atan(slope),
    );
  }
  const f = facet(a, 0, 0, radius(crown - 3) - 0.02, 0.18);
  f.decal(0, crown - 6.2, 3.6, 3.6, 'ring');
  // Feed main climbs one leg bay into the distribution floor.
  const x = s.foot + 1.5;
  main(
    a,
    [
      [x, 0.1, -1.2],
      [x, 6.3, -1.2],
      [radius(6.3) - 0.6, 6.3, -1.2],
    ],
    0.8,
    'steelPale',
    { joint: 2.4 },
  );
  a.box('feed-foot', x, 0, -1.2, 1.5, 0.7, 1.5, 'concrete');
}
/** Two domed sludge digesters sharing a square stair tower, in the south-west
 * corner. */
export function buildDigesters(k: LevelKit): void {
  const a = building(k, 'pumps', {
    id: 'vale-digesters',
    name: 'SLUDGE DIGESTERS / TWIN DOMES',
    x: -52.6,
    z: -128,
    turn: 1,
    w: 26,
    d: 11,
    h: 17.5,
    roof: 'stepped',
  });
  // Local +x runs north. South digester is broad and low, north one taller.
  digester(a, -7.4, 5.3, 7.4, 3.2, 'render');
  digester(a, 8.6, 4.4, 10.6, 2.6, 'concrete');
  const x = 1.35,
    w = 4.4;
  a.box('stair', x, 0, -1, w, 15.4, 5.4, 'brickPale');
  a.box('stair-foot', x, 0, -0.85, w + 0.5, 1.2, 5.5, 'concreteDark');
  a.mass('stair-roof', 'vaultZ', x, 15.9, -1, w + 0.7, 1.7, 6, 'slate');
  a.box('stair-eaves', x, 15.4, -1, w + 0.8, 0.5, 6.2, 'trim');
  const f = a.at(x, 0, 0).face('front', 1.7);
  plinthDoor(f, 0, 1.6, 2.8, 'steelDoor', 0.22);
  f.trim(0, 2.9, 2.6, 0.22, 0.9, 'concrete', { tier: 1 });
  f.trim(0, 4.4, 1.3, 9, 0.02, 'iron', { tier: 1 });
  for (let i = 0; i < 3; i++) {
    f.window(0, 4.6 + i * 3, 1.1, 2.6, i === 1 ? 'sashBroken' : 'sash', {
      out: 0.04,
    });
    f.trim(0, 4.3 + i * 3, 1.5, 0.22, 0.25, 'trim');
  }
  for (const s of [-1, 1])
    f.trim(s * 1.75, 1.2, 0.8, 14.2, 0.18, 'brickPale', { tier: 1 });
  oculus(f, 0, 14.4, 1.2, 'void', { proud: 0.3 });
  f.decal(-1.2, 1, 1.8, 5, 'streakA', { out: 0.22 });
  // Bridges from the stair to each dome, and gas pipes off both crowns.
  a.box('bridge', -3.4, 10.4, -1, 5.4, 0.3, 1.3, 'iron');
  a.box('bridge-seat', -5.7, 7, -1, 0.7, 3.4, 1.5, 'concreteDark');
  a.box('bridge', 4.4, 12.1, -1, 2.4, 0.3, 1.3, 'iron');
  for (const z of [-1.6, -0.4]) {
    a.trim('box', -3.4, 11.4, z, 5.4, 0.08, 0.08, 'iron');
    for (const u of [-5.8, -4.2, -2.6, -1.2])
      a.trim('box', u, 10.6, z, 0.07, 0.85, 0.07, 'iron', { tier: 2 });
  }
  pipeRun(
    a,
    [
      [-7.4, 11.2, 0],
      [-7.4, 12.6, 0],
      [-7.4, 12.6, 2.4],
      [8.6, 12.6, 2.4],
      [8.6, 13.4, 1],
    ],
    0.45,
    'rust',
    { tier: 1, joint: 3 },
  );
  a.stain(-3, 0, 6.6, 8, 4, 'damp');
  a.stain(9, 0, 6, 6, 3.6, 'oilB');
}
function digester(
  a: Arch,
  x: number,
  r: number,
  h: number,
  rise: number,
  finish: 'render' | 'concrete',
) {
  drum(a, 'digester', x, 0, 0, r, h, finish, { foot: 'concreteDark' });
  hoop(a, x, h - 0.55, 0, r + 0.32, 0.6, 'trim', 1);
  a.trim('dome', x, h, 0, r * 1.94, rise, r * 1.94, 'steelPale', { tier: 0 });
  a.trim('cylinder', x, h + rise - 0.25, 0, 1.7, 1.1, 1.7, 'iron', { tier: 1 });
  a.trim('cone', x, h + rise + 0.85, 0, 2.1, 0.7, 2.1, 'iron', { tier: 1 });
  for (let i = 0; i < 16; i++) {
    const t = ((i + 0.5) * TAU) / 16,
      f = facet(a, x, 0, r - 0.03, t),
      at = (q: number): P3 => {
        const [px, y, pz] = onRing(
          r * 0.97 * q,
          t,
          h + 0.03 + rise * Math.sqrt(1 - q * q),
        );
        return [x + px, y, pz];
      };
    // Prestressing buttresses and dome ribs line up.
    f.trim('box', 0, 2.9, 0.5, h - 3.4, 0.22, finish);
    a.bar(at(0.99), at(0.7), 0.16, 'iron', { tier: 2 });
    a.bar(at(0.7), at(0.2), 0.16, 'iron', { tier: 2 });
    const g = facet(a, x, 0, r * 0.99, (i * TAU) / 16);
    g.decal(0, h * 0.35, 1.7, h * 0.58, i % 5 === 1 ? 'rustStreak' : 'streakA');
  }
  for (let y = 4; y < h - 1; y += 1.4)
    hoop(a, x, y, 0, r + 0.04, 0.12, 'iron', 2);
}
/** Twelve-sided gas valve house under a ribbed dome; four mains leave it. */
export function buildValveHouse(k: LevelKit): void {
  const a = building(k, 'pumps', {
      id: 'vale-valve-house',
      name: 'VALVE HOUSE / DOMED ROTUNDA',
      x: 52,
      z: -126.5,
      turn: 3,
      w: 8.6,
      d: 8.6,
      h: 11.5,
      roof: 'pitched',
    }),
    r = 3.7,
    eaves = 6;
  drum(a, 'rotunda', 0, 0, 0, r, eaves, 'brickPale');
  hoop(a, 0, 4.9, 0, r + 0.12, 0.25, 'trim', 1);
  hoop(a, 0, eaves - 0.35, 0, r + 0.45, 0.5, 'trim', 1);
  hoop(a, 0, eaves + 0.15, 0, r + 0.7, 0.28, 'trim', 0);
  a.trim('dome', 0, eaves + 0.4, 0, r * 2.06, 2.9, r * 2.06, 'steelPale', {
    tier: 0,
  });
  a.trim('cylinder', 0, 9, 0, 1.9, 1.3, 1.9, 'trim', { tier: 0 });
  a.trim('cylinder', 0, 10.2, 0, 2.3, 0.2, 2.3, 'iron', { tier: 1 });
  a.trim('dome', 0, 10.4, 0, 2, 0.9, 2, 'iron', { tier: 1 });
  for (let i = 0; i < 12; i++) {
    const t = ((i + 0.5) * TAU) / 12,
      flat = r * Math.cos(TAU / 24),
      f = facet(a, 0, 0, flat, t),
      edge = facet(a, 0, 0, r - 0.06, (i * TAU) / 12);
    edge.trim('box', 0, 1, 0.42, 3.9, 0.16, 'trim', { tier: 1 });
    const at = (q: number) =>
      onRing(
        r * 1.03 * q,
        (i * TAU) / 12,
        eaves + 0.42 + 2.9 * Math.sqrt(1 - q * q),
      );
    a.bar(at(0.99), at(0.7), 0.14, 'iron', { tier: 2 });
    a.bar(at(0.7), at(0.28), 0.14, 'iron', { tier: 2 });
    // One door; every other facet is glazed, two are bricked up.
    if (i === 0) {
      f.window(0, 0.1, 1.35, 2.5, 'steelDoor');
      f.trim('box', 0, 2.6, 1.7, 0.2, 0.7, 'concrete');
    } else if (i % 3) {
      f.window(
        0,
        1.5,
        1.2,
        2.3,
        i % 5 === 2 ? 'bricked' : i % 2 ? 'sash' : 'sashBroken',
      );
      f.trim('box', 0, 1.3, 1.5, 0.2, 0.22, 'trim', { tier: 2 });
      archBand(f, 0, 3.8, 1.5, 0.75, 0.16, 'trim', { tier: 2 });
      f.trim('archFill', 0, 3.8, 1.24, 0.62, 0.05, 'iron', { tier: 2 });
    }
    f.decal(0, 0.9, 1.4, 3.8, i % 3 ? 'streakA' : 'rustStreak');
  }
  mains(a, r);
}
/** The mains that leave the rotunda. Local front faces west; +x is south. */
function mains(a: Arch, r: number) {
  const y = 0.95,
    d = 1.05;
  // North: along the yard to the condenser bank, over a crossing portal.
  main(
    a,
    [
      [-r + 0.4, y, 0],
      [-13, y, 0],
      [-13, 4.8, 0],
      [-20, 4.8, 0],
      [-20, y, 0],
      [-38.6, y, 0],
      [-38.6, 5.2, 0],
      [-44, 5.2, 0],
    ],
    d,
    'steelPale',
  );
  for (const x of [-6, -10.6, -23, -27.5, -32, -36.4])
    saddle(a, x, y, 0, d, 'x');
  // West branch off the portal, across to the gasholder tank on trestles.
  main(
    a,
    [
      [-16.5, 4.8, 0],
      [-16.5, 4.8, 9],
      [-22.6, 4.8, 9],
      [-22.6, 4.8, 15.8],
    ],
    0.8,
    'rust',
  );
  for (const [x, z] of [
    [-16.5, 9],
    [-22.6, 9.6],
  ] as const) {
    a.box('trestle', x, 0, z, 0.45, 4.4, 0.45, 'iron');
    a.box('trestle-foot', x, 0, z, 1.1, 0.35, 1.1, 'concrete');
  }
  // South: straight into the boundary wall. East: a bend into the wall.
  main(
    a,
    [
      [r - 0.4, y, 0],
      [14.9, y, 0],
    ],
    d,
    'rust',
  );
  for (const x of [6.4, 11.2]) saddle(a, x, y, 0, d, 'x');
  a.box('collar', 14.6, 0, 0, 0.7, 2, 2, 'concrete');
  main(
    a,
    [
      [0, y, -r + 0.4],
      [0, y, -6.4],
    ],
    d,
    'steelPale',
  );
  // Handwheels where people would turn them.
  for (const [x, z] of [
    [-8.2, 0],
    [8.8, 0],
  ] as const) {
    a.box('valve', x, 0, z, 0.9, 2.1, 1.2, 'iron');
    a.trim('cylinder', x, 2.1, z, 0.16, 0.28, 0.16, 'rust');
    a.trim('ring', x, 2.3, z, 0.9, 0.1, 0.9, 'rust');
  }
  a.stain(-8, 0, 2, 5, 4, 'oilA');
  a.stain(-29, 0, 1.6, 9, 3.4, 'damp');
  a.stain(9, 0, 1.8, 6, 4, 'oilB');
}
