import type { LevelKit } from '../level-kit';
import { v } from '../level-kit';
import { Arch } from './builder';
import type { FinishName } from './finishes';
import { put } from './props';
type Route = NonNullable<LevelKit['level']['routes']>[number];
const add = (
  k: LevelKit,
  zone: string,
  id: string,
  kind: Route['kind'],
  width: number,
  ceiling: number,
  points: readonly (readonly [number, number, number])[],
) =>
  k.level.routes!.push({
    id,
    zone,
    width,
    ceiling,
    kind,
    points: points.map((p) => v(...p)),
    shortcut: true,
  });
/** Optional ways through each district for players who use the whole movement
 * set. The walking routes never depend on any of them. */
export function buildTraversal(k: LevelKit) {
  tunnels(k);
  runs(k);
  hops(k);
  hoardings(k);
}
/** Site hoardings where a view would otherwise run over 110 m. Positions come
 * from the sight-line measurement (arch/audit-structure.ts): each cuts as many
 * long views as any clear spot can. */
function hoardings(k: LevelKit) {
  for (const [zone, x, z, along] of [
    ['tenements', -96, 74, 'z'],
    ['tenements', -180, 32, 'x'],
    ['tenements', -141, 59, 'x'],
    ['tenements', -162, 41, 'z'],
    ['tenements', -162, 77, 'z'],
    ['rail', -105, -211, 'z'],
    ['rail', -105, -91, 'z'],
    ['rail', -132, -214, 'x'],
    ['rail', -186, -226, 'x'],
    ['pumps', -51, -208, 'x'],
    ['hall', 174, -169, 'x'],
    ['hall', 147, -214, 'x'],
    ['hall', 174, -214, 'x'],
    ['hall', 168, -163, 'x'],
    ['core', 192, 14, 'z'],
    ['core', 171, 11, 'x'],
    ['core', 192, -25, 'z'],
    ['core', 192, 32, 'z'],
  ] as const) {
    const a = new Arch(
      k,
      `run/hoarding-${x}-${z}`,
      zone,
      x,
      z,
      along === 'x' ? 0 : 1,
    );
    a.box('sheet', 0, 0, 0, 7, 2.9, 0.16, 'corrugated');
    for (const u of [-3.3, 0, 3.3])
      a.box('stay', u, 0, -0.35, 0.16, 3.1, 0.54, 'timber');
    const f = a.face('front', 0.08);
    f.trim(0, 2.7, 7.1, 0.14, 0.1, 'timber', { tier: 2 });
    f.trim(0, 0.2, 7.1, 0.14, 0.1, 'timber', { tier: 2 });
    f.decal(((x + z) % 5) * 0.5, 0.7, 2, 1.7, 'bills', { tier: 2 });
    f.decal(-1.8, 0.6, 1.6, 1.9, 'rustStreak', { tier: 2 });
  }
}
const LOW = 1.3;
/** Service ducts under the boiler yard. All three open on several sides, and
 * the first two face each other across the main lane, so slides link up. */
function tunnels(k: LevelKit) {
  // x, z, half width inside, length, side mouths (z offsets), name.
  for (const [n, x, z, inside, length, mouth] of [
    [1, -31.5, -171, 2.3, 21, 0],
    [2, 10, -152, 2.1, 19, 0],
  ] as const) {
    const a = new Arch(k, `tunnel/vale-${n}`, 'pumps', x, z),
      wall = (length - 3) / 2;
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        a.box(
          'duct-wall',
          s * (inside + 0.4),
          0,
          t * (1.5 + wall / 2),
          0.8,
          LOW,
          wall,
          'concrete',
        );
    a.box(
      'duct-roof',
      0,
      LOW,
      0,
      inside * 2 + 1.6,
      0.9,
      length,
      'concreteDark',
    );
    k.level.colliders.at(-1)!.mantleable = true;
    for (const t of [-1, 1]) {
      const f = a.at(0, 0, 0).face(t > 0 ? 'front' : 'back', length / 2);
      f.trim(0, LOW + 0.02, inside * 2 + 1.7, 0.3, 0.14, 'rust', { tier: 1 });
      f.text(0, LOW + 0.36, 2.2, 0.4, `DUCT ${n + 1}`, { plate: true });
    }
    for (const s of [-1, 1]) {
      const f = a.at(0, 0, 0).face(s > 0 ? 'right' : 'left', inside + 0.8);
      f.trim(mouth, LOW + 0.02, 3.2, 0.3, 0.14, 'rust', { tier: 1 });
      f.decal(mouth, LOW + 0.36, 0.5, 0.5, 'arrow');
    }
    // What the duct carries, laid along its roof.
    for (const s of [-0.9, 0.9]) {
      a.trim(
        'cylinderZ',
        s,
        LOW + 1,
        0,
        0.7,
        0.7,
        length - 1.4,
        s > 0 ? 'steelPale' : 'rust',
        { tier: 0 },
      );
      for (const t of [-6, 0, 6])
        a.trim('box', s, LOW + 0.9, t, 0.95, 0.4, 0.3, 'iron', { tier: 1 });
    }
    a.stain(0, 0, length / 2 + 1.4, 4, 3, 'damp');
    add(k, 'pumps', `steam-slide-${n + 1}`, 'slide', 4, LOW, [
      [x, 0, z - length / 2 - 1],
      [x, 0, z + length / 2 + 1],
    ]);
    add(k, 'pumps', `steam-slide-${n + 1}-cross`, 'slide', 3, LOW, [
      [x - inside - 1.8, 0, z + mouth],
      [x + inside + 1.8, 0, z + mouth],
    ]);
  }
}
/** Free-standing blast screens and retaining panels, runnable on both faces. */
function screen(
  k: LevelKit,
  a: Arch,
  x: number,
  z: number,
  along: 'x' | 'z',
  length: number,
  h: number,
  finish: FinishName,
  sign?: string,
) {
  const [w, d] = along === 'x' ? [length, 0.7] : [0.7, length],
    id = a.box('screen', x, 0, z, w, h, d, finish);
  k.level.colliders.find((c) => c.id === id)!.wallRunnable = true;
  a.trim('box', x, h, z, w + 0.2, 0.22, d + 0.2, 'iron', { tier: 0 });
  // Relief stays shallow and high or low: the band between is run on.
  for (const s of [-1, 1]) {
    const f = a
      .at(x, 0, z)
      .face(
        along === 'x' ? (s > 0 ? 'front' : 'back') : s > 0 ? 'right' : 'left',
        0.35,
      );
    f.trim(0, 0, length, 0.4, 0.1, 'concreteDark', { tier: 1 });
    f.trim(0, h - 0.5, length, 0.2, 0.08, 'iron', { tier: 1 });
    f.decal(length * 0.2, h - 3, 2.6, 2.4, 'streakA');
    if (sign)
      f.text(-length * 0.15, h - 1.7, Math.min(5, length * 0.5), 0.9, sign);
  }
}
function runs(k: LevelKit) {
  // Rail: one long straight along the timber dock.
  const rail = new Arch(k, 'run/dock-screen', 'rail', 0, 0);
  screen(
    k,
    rail,
    -117,
    -113.6,
    'x',
    45,
    5.4,
    'corrugatedDark',
    'KAINOS DOCK 2',
  );
  add(k, 'rail', 'rail/wallrun-dock', 'wallrun', 2, 20, [
    [-139.5, 0, -112],
    [-94.5, 0, -112],
  ]);
  // Core: blast screens left and right of a service walk, 90 m in all.
  const core = new Arch(k, 'run/blast-screens', 'core', 0, 0);
  for (const [i, z] of [-37, -23, -9, 5, 19, 33].entries())
    screen(
      k,
      core,
      i % 2 ? 77.6 : 71.4,
      z,
      'z',
      13,
      5.6,
      'concrete',
      i % 3 ? undefined : 'BLAST LINE',
    );
  add(k, 'core', 'core/wallrun-alternating', 'wallrun', 3, 20, [
    [74.5, 0, -44],
    [74.5, 0, 40],
  ]);
  // Tenements: a zigzag of yard walls behind the canteen.
  const yard = new Arch(k, 'run/yard-walls', 'tenements', 0, 0);
  for (const [x, z] of [
    [-160, -13.6],
    [-147.6, -20],
    [-135.2, -13.6],
    [-122.8, -20],
  ] as const)
    screen(
      k,
      yard,
      x,
      z,
      'x',
      11.4,
      4.8,
      'brickSoot',
      x === -135.2 ? 'NO BALL GAMES' : undefined,
    );
  add(k, 'tenements', 'tenements/wallrun-zigzag', 'wallrun', 3, 20, [
    [-166, 0, -16.8],
    [-117, 0, -16.8],
  ]);
  // Hall: two walls round a corner, for a run that carries on past it.
  const hall = new Arch(k, 'run/pattern-yard', 'hall', 0, 0);
  screen(k, hall, 130, -238.4, 'x', 18, 5.4, 'plate', 'PATTERN YARD');
  screen(k, hall, 139.4, -231.6, 'z', 13, 5.4, 'plate');
  add(k, 'hall', 'hall/wallrun-corner', 'wallrun', 3, 20, [
    [121, 0, -236.4],
    [137.4, 0, -236.4],
    [137.4, 0, -225.2],
  ]);
}
/** Mould stacks beside the warehouse: 5 m gaps, ending in reach of the 6 m
 * gallery, which walkers get to by the stairs. */
function hops(k: LevelKit) {
  const a = new Arch(k, 'run/mould-stacks', 'hall', 0, 0),
    spots = [-128.5, -120.5, -112.5] as const;
  for (const [i, z] of spots.entries()) {
    const h = 1.4 + i * 0.5;
    a.box('stack', 114, 0, z, 3, h, 3, 'rust', { platform: false });
    k.level.colliders.at(-1)!.mantleable = true;
    for (const s of [-1, 1])
      a.trim('box', 114, h * 0.5, z + s * 1.5, 3.1, 0.14, 0.12, 'iron', {
        tier: 1,
      });
    if (i)
      add(k, 'hall', `hall/jump-${i}`, 'jump', 3, 20, [
        [114, h - 0.5, spots[i - 1]! + 1.5],
        [114, h, z - 1.5],
      ]);
  }
  put(a, 'girder-stack', 119.6, -120, { quarter: 0 });
  // Slag: hopper lids across the ash road.
  const b = new Arch(k, 'run/hopper-lids', 'slag', 0, 0),
    lids = [2, 10, 18] as const;
  for (const [i, x] of lids.entries()) {
    b.box('lid', x, 0, -22.4, 2.6, 1.5 + (i % 2) * 0.5, 2.6, 'iron');
    k.level.colliders.at(-1)!.mantleable = true;
    const h = 1.5 + (i % 2) * 0.5;
    b.trim('box', x, h - 0.2, -22.4, 2.8, 0.14, 2.8, 'rust', { tier: 1 });
    b.trim('box', x, h, -22.4, 0.5, 0.05, 2.3, 'steelPale', { tier: 2 });
    for (const face of ['front', 'back', 'left', 'right'] as const) {
      const f = b.at(x, 0, -22.4).face(face, 1.3);
      f.trim(0, 0, 2.6, 0.24, 0.12, 'concreteDark', { tier: 2 });
      for (const u of [-0.8, 0, 0.8])
        f.trim(u, 0.24, 0.12, h - 0.44, 0.08, 'steel', { tier: 2 });
    }
    if (i)
      add(k, 'slag', `slag/jump-${i}`, 'jump', 3, 20, [
        [lids[i - 1]! + 1.3, 1.5 + ((i - 1) % 2) * 0.5, -22.4],
        [x - 1.3, 1.5 + (i % 2) * 0.5, -22.4],
      ]);
  }
}
