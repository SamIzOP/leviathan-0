import type { Arch } from '../builder';
import type { FinishName, WindowTile } from '../finishes';
import {
  archBand,
  archGlass,
  boss,
  cornice,
  domeCap,
  drum,
  hoop,
  ladder,
  oculus,
  pier,
  roundArch,
  run,
} from './pumps-kit';
import { pipeRun, main, wallMain } from './pumps-pipes';
/** Wall-front types of the Vale works. Every frame has its origin at the foot
 * of a boundary wall, local +z pointing into the yard. */
/** What fills one bay of an arcade. */
export type Bay = 'glass' | 'blind' | 'patch' | 'eye' | 'louvre' | 'outfall';
export interface ArcadeSpec {
  w: number;
  bays: Bay[];
  /** Height of the springing and of the parapet. */
  spring: number;
  h: number;
  depth: number;
  finish: FinishName;
  /** Bays whose parapet is lifted into a round-headed crest. */
  crest?: number[];
}
/** Giant round-arched arcade, read as an aqueduct built into the wall. */
export function arcade(a: Arch, s: ArcadeSpec): void {
  const f = a.face('front', 0),
    out = a.face('front', s.depth),
    n = s.bays.length,
    pitch = s.w / n,
    wide = 1.3,
    clear = pitch - wide,
    head = s.h - 1.9;
  for (let i = 0; i <= n; i++) {
    const u = (i - n / 2) * pitch;
    pier(f, u, wide, head, s.depth, s.finish, { cap: false, base: 1.4 });
    f.trim(u, s.spring - 0.4, wide + 0.2, 0.5, s.depth + 0.16, 'trim');
    if (i % 2) run(out, u, s.spring - 0.4, 1.3, 7, 'streakA', 0.05);
  }
  s.bays.forEach((bay, i) => {
    const u = (i + 0.5 - n / 2) * pitch;
    roundArch(f, u, 0, s.spring, head, clear, s.depth, s.finish);
    fill(a, bay, u, clear, s.spring, i);
    run(
      out,
      u + 0.6,
      head,
      clear * 0.6,
      3.2,
      i % 3 ? 'streakA' : 'rustStreak',
      0.05,
    );
  });
  f.trim(0, head, s.w + wide, 1.5, s.depth + 0.06, s.finish, { tier: 1 });
  f.trim(0, head + 1.5, s.w + wide + 0.5, 0.4, s.depth + 0.4, 'trim', {
    tier: 1,
  });
  for (const i of s.crest ?? []) {
    const u = (i + 0.5 - n / 2) * pitch;
    f.trim(u, s.h, pitch + 0.6, 1.4, s.depth, s.finish, { tier: 0 });
    f.shape(
      'archFill',
      u,
      s.h + 1.4,
      pitch + 0.6,
      pitch * 0.42,
      s.depth,
      s.finish,
      { tier: 0 },
    );
    archBand(
      f,
      u,
      s.h + 1.35,
      pitch + 1.1,
      pitch * 0.47,
      s.depth + 0.2,
      'trim',
      { tier: 0, thick: 0.5 },
    );
  }
}
function fill(
  a: Arch,
  bay: Bay,
  u: number,
  w: number,
  spring: number,
  i: number,
) {
  const f = a.face('front', 0),
    r = w / 2;
  if (bay === 'glass') {
    archGlass(
      f,
      u,
      3.4,
      spring,
      w,
      i % 2
        ? ['grid', 'gridBroken', 'grid']
        : ['gridBroken', 'grid', 'bricked'],
    );
    f.trim(u, 3, w * 0.84, 0.4, 0.4, 'trim');
    run(f, u, 3.1, w * 0.7, 2.6, 'streakA');
  } else if (bay === 'patch') {
    f.trim(u, 0, w * 0.82, spring - 0.6, 0.18, 'brick', { tier: 1 });
    f.trim(u - w * 0.1, spring - 0.6, w * 0.5, r * 0.7, 0.16, 'brickSoot');
    run(f, u, spring, w * 0.7, 6, 'rustStreak', 0.2);
    f.decal(u + 0.3, 2, w * 0.5, 5, 'crack', { out: 0.2 });
  } else if (bay === 'eye') {
    oculus(f, u, spring - 0.4, w * 0.62, 'gridBroken');
    f.window(u, 1.6, w * 0.5, 2.4, 'louvre');
    f.trim(u, 4, w * 0.58, 0.26, 0.3, 'trim');
    run(f, u, spring - w * 0.36, w * 0.6, 4, 'streakA');
  } else if (bay === 'louvre') {
    for (let y = 2.6, k = 0; y < spring - 1; y += 3.3, k++) {
      f.window(u, y, w * 0.78, 2.7, k === 1 ? 'void' : 'louvre');
      f.trim(u, y - 0.24, w * 0.86, 0.24, 0.3, 'iron');
    }
    f.trim(u, 1, w * 0.8, 1, 0.3, 'concreteDark');
  } else if (bay === 'outfall') outfall(a, u, 5.2, Math.min(3, w * 0.8));
  else {
    f.decal(u, 1, w * 0.7, 6, 'streakB');
    run(f, u, spring + r * 0.6, w * 0.8, 7, 'streakA');
  }
}
/** Barred pipe mouth with a lip, spilling down the wall. `y` is its centre;
 * `base` is the height of a plinth course 0.34 m proud of the wall. */
export function outfall(
  a: Arch,
  u: number,
  y: number,
  d: number,
  base = 0,
): void {
  const f = a.face('front', 0);
  boss(f, 'cylinder', u, y, d * 0.98, -0.02, 0.08, 'iron', 1);
  boss(f, 'ring', u, y, d * 1.24, -0.02, 0.75, 'concrete', 1);
  for (const s of [-0.28, 0, 0.28])
    f.trim(u + s * d, y - d * 0.42, 0.1, d * 0.84, 0.42, 'rust', { tier: 2 });
  f.trim(u, y - d * 0.68, d * 0.9, 0.3, 1, 'trim');
  run(f, u, y - d * 0.45, d * 0.95, y - d * 0.45 - base, 'streakB', 0.05);
  const low = base || y - d * 0.5;
  run(f, u + 0.2, low, d * 0.7, low, 'streakA', base ? 0.36 : 0.06);
  a.stain(u, 0, 1.8, d * 1.7, 3.4, 'damp');
}
/** Bank of drums let into the wall, each [u, radius, height]. */
export function silos(
  a: Arch,
  list: [number, number, number][],
  finish: FinishName,
): void {
  for (const [i, [u, r, h]] of list.entries()) {
    const z = r * 0.3;
    drum(a, 'silo', u, 0, z, r, h, finish, {
      foot: 'concreteDark',
      tone: 1 - (i % 2) * 0.12,
    });
    for (let y = 5.5; y < h - 1; y += 3.6)
      hoop(a, u, y, z, r + 0.07, 0.24, 'iron');
    if (i % 2) domeCap(a, u, h, z, r, r * 0.7, 'steelPale');
    else {
      a.trim('cylinder', u, h, z, r * 2.16, 0.4, r * 2.16, 'trim', { tier: 1 });
      a.trim('cone', u, h + 0.4, z, r * 2.1, r * 0.9, r * 2.1, 'slate', {
        tier: 1,
      });
      a.trim('cylinder', u, h + r * 0.8, z, 0.8, 1.6, 0.8, 'rust', { tier: 1 });
    }
    const f = a.face('front', z + r * 0.985);
    f.decal(
      0 + u,
      h * 0.45,
      r * 0.8,
      h * 0.5,
      i % 2 ? 'rustStreak' : 'streakA',
    );
    f.decal(u + r * 0.1, 3.2, r * 0.7, 5, 'streakB');
    if (i % 2 === 0)
      f.decal(u, h * 0.62, r * 0.75, r * 0.75, 'ring', { out: 0.06 });
  }
  // Filling main along the shoulders, dropping between the first two.
  const first = list[0]!,
    last = list.at(-1)!,
    low = Math.min(...list.map((l) => l[2])) - 2.4,
    z = first[1] * 1.3 + 0.34;
  pipeRun(
    a,
    [
      [first[0], low, z],
      [last[0], low, z],
    ],
    0.55,
    'rust',
    { tier: 1, joint: 3.4 },
  );
  const mid = (first[0] + list[1]![0]) / 2;
  main(
    a,
    [
      [mid, low, z],
      [mid, 0.2, z],
    ],
    0.45,
    'rust',
    { tier: 1, joint: 3 },
  );
  ladder(a.face('front', last[1] * 1.28), last[0] + 0.3, 2.9, last[2] - 3.6);
}
/** Working wall: pilaster strips, two mains, a riser, louvres and repairs. */
export function pipeWall(
  a: Arch,
  w: number,
  o: {
    strips: number;
    mains?: [number, number][];
    panels: [number, number, number, number, WindowTile][];
    risers?: number[];
    top?: number;
  },
): void {
  const f = a.face('front', 0),
    top = o.top ?? 24.4,
    n = o.strips;
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * (w - 1);
    f.trim(u, 0, 1, top - 0.8, 0.34, 'render', { tier: 0 });
    f.trim(u, 0, 1.3, 1.6, 0.35, 'concreteDark', { tier: 2 });
    // Beside the strip where a riser stands in front of it.
    const hid = o.risers?.some((r) => Math.abs(r - u) < 0.5);
    run(
      f,
      hid ? u + 1 : u,
      top - 0.8,
      1,
      8,
      i % 2 ? 'streakA' : 'rustStreak',
      hid ? 0.035 : 0.37,
    );
  }
  f.trim(0, top - 0.8, w, 0.8, 0.5, 'trim', { tier: 1 });
  f.trim(0, 11.6, w - 1, 0.36, 0.26, 'trim', { tier: 1 });
  for (const [u, y, pw, ph, tile] of o.panels) {
    f.opening(u, y, pw, ph, tile, { proud: 0.2, tier: 2 });
    run(
      f,
      u,
      y - 0.2,
      pw,
      Math.min(y, 4),
      tile === 'louvre' ? 'rustStreak' : 'streakA',
    );
  }
  for (const [y, dia] of o.mains ?? [])
    wallMain(
      a,
      -w / 2 + 0.6,
      w / 2 - 0.6,
      y,
      dia,
      dia * 0.5 + 0.55,
      y > 8 ? 'steelPale' : 'rust',
      { every: 5 },
    );
  for (const [i, u] of (o.risers ?? []).entries())
    main(
      a,
      [
        [u, top + (i % 2 ? 2.4 : 1.2), 0.7],
        [u, 0.2, 0.7],
      ],
      i % 2 ? 0.5 : 0.8,
      i % 2 ? 'rust' : 'steelPale',
      { tier: 1, joint: 4.2 },
    );
}
/** Induced-draught cooler in timber and louvre with fan stacks on top. */
export function coolerBlock(a: Arch, cells: number, h: number): void {
  const wide = 5.4,
    w = cells * wide,
    deep = 3.4,
    f = a.face('front', deep);
  a.box('cooler', 0, 1.2, deep / 2, w, h - 1.2, deep, 'timber', { tone: 0.8 });
  a.box(
    'cooler-basin',
    0,
    0,
    deep / 2 + 0.2,
    w + 0.8,
    1.2,
    deep + 0.4,
    'concreteDark',
  );
  f.trim(0, h - 0.5, w + 0.6, 0.5, 0.35, 'trim', { tier: 1 });
  for (let i = 0; i <= cells; i++)
    f.trim((i - cells / 2) * wide, 1.2, 0.5, h - 1.7, 0.3, 'concrete', {
      tier: 1,
    });
  for (let i = 0; i < cells; i++) {
    const u = (i + 0.5 - cells / 2) * wide;
    for (let y = 1.7, r = 0; y < h - 3; y += 3.1, r++) {
      f.window(u, y, 4.3, 2.6, r === 1 && i === 1 ? 'void' : 'louvre');
      f.trim(u, y + 2.6, 4.6, 0.3, 0.34, 'timber', { tier: 1 });
    }
    run(f, u, h - 0.6, 4, 6, i % 2 ? 'streakB' : 'streakA', 0.06);
    a.trim('frustum:0.84', u, h, deep / 2, 4.6, 1.3, 4.6, 'steelPale', {
      tier: 1,
    });
    a.trim(
      'ring',
      u,
      h + 1.3,
      deep / 2,
      3.9,
      1.9 + (i % 2) * 0.7,
      3.9,
      'steelPale',
      { tier: 1 },
    );
    a.trim('box', u, h + 1.5, deep / 2, 3.4, 0.14, 0.4, 'iron', {
      ry: 0.5 + i,
    });
    a.trim('box', u, h + 1.5, deep / 2, 0.4, 0.14, 3.4, 'iron', {
      ry: 0.5 + i,
    });
  }
  // Hot riser at one end, feeding every cell through a header.
  main(
    a,
    [
      [-w / 2 - 0.7, 0.2, 1],
      [-w / 2 - 0.7, h - 2, 1],
      [-w / 2 + 0.6, h - 2, 1],
    ],
    0.7,
    'rust',
    { tier: 1 },
  );
}
/** Reservoir wall with stepped buttresses and spilling pipe mouths. */
export function weir(
  a: Arch,
  w: number,
  mouths: [number, number, number][],
  h = 18,
): void {
  const f = a.face('front', 0),
    n = mouths.length;
  f.trim(0, 0, w, 2.4, 0.34, 'concreteDark', { tier: 1 });
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * (w - 1.4);
    for (const [y, high, deep] of [
      [0, h * 0.42, 1.7],
      [h * 0.42, h * 0.33, 1.15],
      [h * 0.75, h * 0.25, 0.65],
    ] as const) {
      f.mass('buttress', 'box', u, y, 1.4, high, deep, 'concrete');
      f.shape('shedN', u, y + high, 1.4, 0.8, deep, 'trim', { tier: 1 });
    }
    f.decal(u, 1, 1.4, h * 0.4, i % 2 ? 'streakA' : 'rustStreak', {
      out: 1.74,
    });
  }
  for (const [u, y, d] of mouths) outfall(a, u, y, d, 2.4);
  f.trim(0, h - 1, w, 0.7, 0.9, 'trim', { tier: 1 });
  f.trim(0, h - 0.3, w + 0.4, 0.4, 1.2, 'concrete', { tier: 1 });
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * (w - 1.4);
    // Spill slots above, one of them choked with brick.
    f.window(u, h - 4.2, w / n - 2.6, 1.6, i === 1 ? 'bricked' : 'void');
    f.trim(u, h - 4.5, w / n - 2.2, 0.3, 0.4, 'trim');
    run(f, u, h - 4.4, w / n - 2.4, 6.5, i % 2 ? 'streakA' : 'streakB');
    f.decal(u + 1, 3, 2, 2.2, 'spall');
  }
}
/** Hoist tower grown out of the wall; its open head stands above the coping. */
export function hoistTower(
  a: Arch,
  w: number,
  d: number,
  h: number,
  round: boolean,
): void {
  const f = a.face('front', d),
    top = h - 4.4;
  a.box('hoist-tower', 0, 0, d / 2, w, top, d, 'brickPale');
  a.box(
    'hoist-tower-base',
    0,
    0,
    d / 2 + 0.12,
    w + 0.4,
    2.8,
    d + 0.24,
    'concreteDark',
  );
  for (const s of [-1, 1])
    f.trim(s * (w / 2 - 0.5), 2.8, 1, top - 2.8, 0.24, 'brickPale', {
      tier: 1,
    });
  for (const y of [2.7, 9.4, 16.2])
    f.trim(0, y, w + 0.4, 0.36, 0.42, 'trim', { tier: 1 });
  f.window(0, 0, 1.8, 2.5, 'steelDoor', { out: 0.27 });
  for (const [i, y] of [3.8, 10.6, 17.3].entries()) {
    const tile = (['sash', 'bricked', 'sashBroken'] as const)[i]!;
    f.window(0, y, w * 0.34, 4, tile);
    f.shape('archFill', 0, y + 4, w * 0.34, w * 0.17, 0.06, 'iron');
    archBand(f, 0, y + 4, w * 0.44, w * 0.22, 0.26, 'trim');
    f.trim(0, y - 0.3, w * 0.46, 0.3, 0.34, 'trim');
    if (i) run(f, 0, y - 0.2, w * 0.4, 3.4, 'streakA');
    else run(f, 1.9, 2.7, 1.4, 2.5, 'rustStreak', 0.26);
  }
  cornice(f, 0, top, w, 0.7, 'trim', 0.9);
  a.box('hoist-floor', 0, top, d / 2, w + 0.3, 0.7, d + 0.3, 'concrete');
  const z = d / 2,
    base = top + 0.7;
  for (const x of [-1, 1])
    for (const dz of [-1, 1])
      a.box(
        'hoist-pier',
        x * (w / 2 - 0.5),
        base,
        z + dz * (d / 2 - 0.45),
        0.9,
        3,
        0.9,
        'brickPale',
      );
  for (const x of [-0.17, 0.17])
    a.trim('cylinder', x * w, base, d - 0.45, 0.4, 3, 0.4, 'trim', { tier: 1 });
  a.box('hoist-head', 0, base + 3, z, w + 0.5, 0.6, d + 0.5, 'trim');
  if (round)
    a.mass(
      'hoist-roof',
      'vaultX',
      0,
      base + 3.6,
      z,
      w + 0.2,
      1.8,
      d + 0.2,
      'slate',
    );
  else
    a.mass(
      'hoist-roof',
      'pyramid',
      0,
      base + 3.6,
      z,
      w + 0.9,
      2.2,
      d + 0.9,
      'slate',
    );
  // Hoist beam, chain and the sheave it runs on.
  a.box('hoist-jib', 0, base + 2.56, d + 0.6, 0.34, 0.45, 3.2, 'iron');
  a.bar([0, base + 2.7, d + 2], [0, 6.4, d + 2], 0.07, 'iron', { round: true });
  a.trim('box', 0, 5.75, d + 2, 0.5, 0.8, 0.4, 'rust');
}
