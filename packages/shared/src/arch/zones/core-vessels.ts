import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { building } from '../registry';
import { band, blindArch, hoop, ladder, ringPlatform, main } from './core-kit';
/** Rounded pressure plant around the furnace: stoves and dust catcher. */
export function buildVessels(k: LevelKit) {
  stoves(k);
  dustCatcher(k);
}
/** World x and height of each stove; the row stands at z 76 facing north. */
const STOVES = [
    [98, 24],
    [107.5, 28.4],
    [117, 25.6],
    [126.5, 30],
  ] as const,
  SHELL = 7.2,
  FOOT = 5.4;
/** Four domed heat stores on concrete plinths, one hot blast main, one stack. */
function stoves(k: LevelKit) {
  const b = building(k, 'core', {
    id: 'vesper-stoves',
    name: 'HOT BLAST STOVES / DOMED QUARTET',
    x: 115,
    z: 76,
    w: 46,
    d: 16,
    h: 30,
    roof: 'stepped',
    damage: 0.35,
  });
  // Axes stay world-aligned (+z south), so the street front is the back face.
  STOVES.forEach(([wx, h], i) => stove(b, wx - 115, h, i));
  hotBlastMain(b);
  stoveStack(b);
  b.box('kerb', -2.6, 0, -8.6, 40, 0.3, 0.5, 'concreteDark');
}
function stove(b: Arch, x: number, h: number, i: number) {
  const a = b.at(x, 0, 0),
    dome = 3.5,
    shoulder = h - dome,
    front = a.face('back', 4.1);
  a.box('plinth', 0, 0, 0, 8.2, FOOT, 8.2, 'render', { tone: 0.85 });
  a.trim('box', 0, FOOT - 0.5, 0, 8.6, 0.5, 8.6, 'concreteDark', { tier: 0 });
  a.trim('box', 0, 0, 0, 8.6, 0.8, 8.6, 'concreteDark', { tier: 0 });
  // Each plinth keeps a different piece of the firing gear.
  if (i === 1) {
    front.window(0, 0.8, 2.4, 2.6, 'steelDoor');
    front.trim(0, 3.4, 3.2, 0.35, 0.34, 'concreteDark');
  } else {
    blindArch(front, 0, 0.8, 3, 3.6, {
      fill: i === 3 ? 'bricked' : 'void',
      frame: 'brickSoot',
    });
    front.shape('cylinderZ', 0, 1.4, 1.5, 1.5, 0.34, 'rust');
  }
  front.decal(
    i % 2 ? 2.6 : -2.6,
    0.6,
    2,
    4.4,
    i % 2 ? 'streakA' : 'rustStreak',
  );
  // Shell, riveted hoops, dome and relief valve.
  a.mass(
    'shell',
    'cylinder',
    0,
    FOOT,
    0,
    SHELL,
    shoulder - FOOT,
    SHELL,
    'plate',
    {
      tone: [1, 0.78, 1.12, 0.88][i],
    },
  );
  for (let y = FOOT + 0.2, n = 0; y < shoulder - 1; y += 3.3, n++)
    band(a, 0, y, 0, SHELL + 0.36, 0.3, n % 3 ? 'iron' : 'rust', n ? 1 : 0);
  band(a, 0, shoulder - 0.35, 0, SHELL + 0.7, 0.5, 'iron', 0);
  a.trim(
    'dome',
    0,
    shoulder,
    0,
    SHELL + 0.1,
    dome,
    SHELL + 0.1,
    i === 2 ? 'rust' : 'plate',
    {
      tier: 0,
      tone: 0.85,
    },
  );
  a.trim('cylinder', 0, h - 0.35, 0, 1.5, 1.1, 1.5, 'iron', { tier: 0 });
  a.trim('cone', 0, h + 0.75, 0, 2, 0.6, 2, 'iron', { tier: 1 });
  ringPlatform(a, 0, shoulder - 1.6, 0, SHELL, 1.15, { n: 10 });
  if (i !== 1)
    ringPlatform(a, 0, 12.2 + i * 0.9, 0, SHELL, 1.1, { n: 10, tier: 1 });
  ladder(
    a,
    i % 2 ? 1.3 : -1.3,
    FOOT + 0.2,
    shoulder - 1.5,
    -SHELL / 2 - 0.22,
    [0, -1],
  );
  // Hot blast branch with its disc valve housing, chimney valve behind.
  a.bar([0, 8.6, -3.4], [0, 8.6, -6.6], 1.5, 'rust', { tier: 0, round: true });
  a.trim('box', 0, 7.2, -5, 2.5, 3.6, 0.7, 'iron', { tier: 0 });
  a.trim('cylinderZ', 0, 7.6, -5, 2.1, 2.1, 1, 'rust');
  a.bar([0, 10.8, -5], [0, 12.4, -5], 0.2, 'iron');
  // Catwalk to the next stove at the shoulder of the lower one.
  const next = STOVES[i + 1];
  if (next) {
    const y = Math.min(shoulder, next[1] - dome) - 1.5;
    a.trim('box', 4.75, y, -1.2, 4.4, 0.2, 1.2, 'plate', { tier: 0 });
    for (const z of [-1.75, -0.65]) {
      a.bar([2.6, y + 1.2, z], [6.9, y + 1.2, z], 0.08, 'iron');
      a.trim('box', 4.75, y - 0.4, z, 4.4, 0.4, 0.16, 'iron', { tier: 0 });
    }
  }
}
/** Brick-lined main on saddles along the row, then a riser and a crossing over
 * the road into the bustle pipe. */
function hotBlastMain(b: Arch) {
  const z = -6.9,
    y = 7.4;
  b.mass('hot-main', 'cylinderX', -1.8, y, z, 37, 2.3, 2.3, 'rust', {
    tone: 0.9,
  });
  for (const x of [-20.4, 16.8])
    b.trim('cylinderX', x, y - 0.15, z, 0.5, 2.6, 2.6, 'iron', { tier: 0 });
  for (const x of [-15.5, -10, -5.6, 0.2, 4.2, 9.2, 14])
    b.trim('cylinderX', x, y - 0.1, z, 0.3, 2.5, 2.5, 'iron');
  // Saddles on battered piers between the stoves.
  for (const [i, x] of [-18.4, -12.3, -2.75, 6.75, 15.4].entries()) {
    b.box('saddle', x, 0, z, 1.5, 6.9, 1.7, 'render', { tone: 0.85 });
    b.trim('box', x, 6.6, z, 1.9, 1, 2.4, 'concreteDark', { tier: 0 });
    b.trim('box', x, 0, z, 1.9, 1, 2.1, 'concreteDark', { tier: 1 });
    b.face('back', -z + 0.85).decal(
      -x,
      2.4,
      1.4,
      4,
      i % 2 ? 'rustStreak' : 'streakA',
    );
  }
  // Riser and crossing; the far end meets the bustle at (120.6, 13.6, 50.7).
  main(
    b,
    [
      [6.2, 8.6, z],
      [6.2, 14.4, z],
      [6.2, 14.4, -21],
      [5.6, 14.2, -25],
    ],
    1.9,
    'rust',
    4,
  );
  b.trim('box', 6.2, 12.8, -15.6, 3, 0.5, 0.5, 'iron', { tier: 0 });
  b.stain(-9, 0, -8.4, 7, 5, 'oilA');
  b.stain(11, 0, -8.6, 6, 5, 'damp');
  b.model('valves', 'valve-station', 1.8, 0, -5.4);
  b.model('pump', 'pump-set', 11.8, 0, -5.2);
  b.model('gauges', 'gauge-board', -7.6, 0, -4.6, { quarter: 2 });
}
/** Shared chimney at the east end of the row. */
function stoveStack(b: Arch) {
  const a = b.at(22.6, 0, 2);
  a.box('stack-base', 0, 0, 0, 7, 7.6, 7, 'brickSoot');
  a.trim('box', 0, 7.1, 0, 7.6, 0.6, 7.6, 'render', { tier: 0, tone: 0.8 });
  a.trim('box', 0, 0, 0, 7.4, 1, 7.4, 'concreteDark', { tier: 0 });
  const f = a.face('back', 3.5);
  blindArch(f, 0, 1, 3.2, 4.6, { fill: 'bricked', frame: 'render' });
  for (const s of [-1, 1])
    f.trim(s * 3, 1, 0.9, 6.1, 0.3, 'brickSoot', { tier: 0 });
  for (const [y, h, d0, d1] of [
    [7.6, 17, 5.6, 4.6],
    [24.6, 17, 4.6, 3.7],
  ] as const) {
    a.mass('stack', 'cylinder', 0, y, 0, d1, h, d1, 'brickSoot');
    a.trim(
      `frustum:${(d1 / d0).toFixed(3)}` as `frustum:${number}`,
      0,
      y,
      0,
      d0,
      h,
      d0,
      'brickSoot',
      {
        tier: 0,
        tone: 1.15,
      },
    );
  }
  for (const [y, d] of [
    [13.2, 5.7],
    [19, 5.35],
    [24.5, 5],
    [30, 4.65],
    [35.6, 4.4],
  ] as const)
    band(a, 0, y, 0, d, 0.35, 'iron', y === 24.5 ? 0 : 1);
  a.trim('frustum:1.2', 0, 40.4, 0, 4, 1.4, 4, 'render', {
    tier: 0,
    tone: 0.7,
  });
  a.trim('cylinder', 0, 41.8, 0, 4.9, 0.5, 4.9, 'concreteDark', { tier: 0 });
  a.trim('cylinder', 0, 42.25, 0, 3.7, 0.4, 3.7, 'iron', {
    tier: 0,
    tone: 0.3,
  });
  ladder(a, 0, 8, 41.6, -2.9, [0, -1]);
  // Flue from the last stove.
  b.box('flue', 16.9, 5.4, 2, 5.4, 2.2, 2.4, 'brickSoot');
  b.box('flue-leg', 16.8, 0, 2, 1.2, 5.4, 2, 'brickSoot');
}
/** Fat vessel west of the road, hung on eight legs with the furnace downcomer
 * plunging into its crown. */
function dustCatcher(k: LevelKit) {
  const b = building(k, 'core', {
    id: 'vesper-dust-catcher',
    name: 'DUST CATCHER / BELLIED CONE',
    x: 71,
    z: 47,
    w: 12,
    d: 12,
    h: 24,
    roof: 'stepped',
  });
  const D = 10.8,
    Y0 = 11,
    Y1 = 18.4,
    r = 4.9;
  b.mass('belly', 'cylinder', 0, Y0, 0, D, Y1 - Y0, D, 'plate', { tone: 1.05 });
  b.trim('frustum:0.24', 0, 5.2, 0, D, Y0 - 5.2, D, 'rust', {
    tier: 0,
    rx: Math.PI,
  });
  b.box('cone-core', 0, 7.4, 0, 3.6, 3.6, 3.6, 'rust');
  b.trim('frustum:0.3', 0, Y1, 0, D, 5.4, D, 'plate', { tier: 0, tone: 0.85 });
  b.mass('neck', 'cylinder', 0, Y1, 0, 3.1, 8.4, 3.1, 'rust');
  for (const [y, d] of [
    [Y0 - 0.2, D + 0.7],
    [Y1 - 0.3, D + 0.6],
  ] as const)
    band(b, 0, y, 0, d, 0.6, 'iron', 0);
  for (const y of [13, 15.4]) band(b, 0, y, 0, D + 0.3, 0.25, 'iron');
  for (const y of [23.8, 26.3]) band(b, 0, y, 0, 3.7, 0.5, 'iron', 0);
  // Legs, ring beam and bracing.
  for (let i = 0; i < 8; i++) {
    const at = (j: number) => {
        const q = ((j + 0.5) / 8) * Math.PI * 2;
        return [Math.sin(q) * r, Math.cos(q) * r] as const;
      },
      [x, z] = at(i),
      [nx, nz] = at(i + 1);
    b.box('leg', x, 0, z, 0.9, Y0 + 0.4, 0.9, 'iron');
    b.trim('box', x, 0, z, 1.4, 0.7, 1.4, 'concreteDark');
    b.bar([x, 7.2, z], [nx, 7.2, nz], 0.4, 'iron', { tier: 0 });
    b.bar([x, 3.4, z], [nx, 7.1, nz], 0.2, 'iron', { tier: 0 });
    b.bar([nx, 3.4, nz], [x, 7.1, z], 0.2, 'iron', { tier: 0 });
  }
  // Dust valve and the wagon it filled.
  b.trim('cylinder', 0, 4, 0, 2, 1.5, 2, 'iron', { tier: 0 });
  b.trim('box', 0, 4.4, 0, 3, 0.5, 1.2, 'rust');
  b.model('wagon', 'hopper-wagon', 0, 0, 0);
  b.stain(1.4, 0, -4, 8, 9, 'oilB');
  b.stain(-1, 0, 5, 9, 7, 'scorch');
  ringPlatform(b, 0, Y1, 0, D, 1.2, { n: 14 });
  ringPlatform(b, 0, 26.8, 0, 3.1, 1.2, { n: 8 });
  ladder(b, 1.6, Y0 + 0.2, Y1 + 0.2, 5.6, [0, 1]);
  hoop(b, 0, 21.4, 0, 3.7, 10, 0.12, 'iron');
  // Stencil on the belly, on a flat backing plate.
  const e = b.face('right', 5.75);
  b.trim('box', 5.5, 13.4, 0, 0.5, 2.5, 5.4, 'iron', { tier: 0 });
  e.text(0, 13.7, 5, 1.9, 'D.C. 1', { tone: 1.1 });
  // Clean gas outlet: from the crown out west and down to the wall main.
  main(
    b,
    [
      [-3.2, 20.6, 0.6],
      [-6.6, 20.6, 0.6],
      [-6.6, 15, 0.6],
      [-6.6, 15, 12],
    ],
    1.8,
    'rust',
    5,
  );
}
