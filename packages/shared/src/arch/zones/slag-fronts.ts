import type { Arch } from '../builder';
import type { FinishName, WindowTile } from '../finishes';
import {
  age,
  block,
  clad,
  doorset,
  pilasters,
  plinth,
  strip,
} from './slag-kit';
/** Frontages on the boundary walls. Each builder below is one kind of building
 * end; local x runs along the wall, z out of it, the wall head is at 25 m. */
/** Tall brick gable with arched machine windows and a round light. */
export function gableFront(
  a: Arch,
  x: number,
  w: number,
  d: number,
  eaves: number,
  peak: number,
  tiles: WindowTile[],
  tone = 1,
) {
  const b = block(
      a,
      'gable',
      [x - w / 2, x + w / 2],
      [0, eaves],
      [0, d],
      'brick',
      tone,
    ),
    f = b.front,
    n = tiles.length,
    step = (w - 1.4) / n;
  a.mass(
    'gable-head',
    'prismZ',
    x,
    eaves,
    d / 2,
    w + 0.5,
    peak - eaves,
    d,
    'brickSoot',
    { tone: 1.28 },
  );
  for (const s of [-1, 1])
    a.bar(
      [x + s * (w / 2 + 0.4), eaves - 0.1, d + 0.1],
      [x, peak + 0.2, d + 0.1],
      0.5,
      'concreteDark',
      { tier: 0 },
    );
  pilasters(
    f,
    Array.from({ length: n + 1 }, (_, i) => -w / 2 + 0.7 + i * step),
    [0, eaves],
    1,
    0.34,
    'brickSoot',
    'concreteDark',
  );
  f.trim(0, eaves - 0.5, w + 0.3, 0.6, 0.42, 'concreteDark', { tier: 0 });
  f.trim(0, 6.9, w, 0.4, 0.24, 'concreteDark', { tier: 0 });
  tiles.forEach((tile, i) => {
    const u = -w / 2 + 0.7 + (i + 0.5) * step,
      ww = Math.min(3.2, step - 1.7);
    f.opening(u, 9.2, ww, 6.4, tile, {
      arched: true,
      frame: 'concrete',
      proud: 0.18,
    });
    f.trim(u, 12.2, ww, 0.2, 0.1, 'iron');
    if (i % 2) f.window(u, 1.6, 2, 2.8, 'louvre');
    else f.opening(u, 1.6, 2, 2.8, 'bricked', { frame: 'concrete' });
    f.decal(u, 7.3, ww + 1, 2, i % 2 ? 'rustStreak' : 'streakA');
    f.decal(u, 14.6, ww + 1.2, 4, 'soot');
  });
  f.shape('archFill', 0, eaves + 0.9, 2, 1, 0.05, 'iron', {
    tier: 0,
    tone: 0.4,
  });
  f.shape('archRing', 0, eaves + 0.9, 2.7, 1.35, 0.2, 'brickPale', { tier: 0 });
  f.decal(-w / 2 + 2, 0, 4, 2.6, 'damp');
  return f;
}
/** Sheeted hoist shaft standing off the wall and well above its head. */
export function shaft(
  a: Arch,
  x: number,
  w: number,
  d: number,
  top: number,
  finish: FinishName,
  tone: number,
  roof: 'shedE' | 'shedW' | 'prismZ' | 'prismX',
) {
  // The brick core runs up inside the sheeting, so its head is no ledge.
  const base = block(
      a,
      'shaft-base',
      [x - w / 2 + 0.2, x + w / 2 - 0.2],
      [0, top - 0.2],
      [0, d - 0.2],
      'brickSoot',
    ),
    b = block(
      a,
      'shaft',
      [x - w / 2, x + w / 2],
      [5.4, top],
      [0, d],
      finish,
      tone,
    );
  a.mass(
    'shaft-roof',
    roof,
    x,
    top,
    d / 2 + 0.1,
    w + 0.8,
    1.9,
    d + 0.6,
    'iron',
  );
  clad(b, ['front', 'left', 'right'], 3.6, 'iron');
  base.front.window(0, 0, Math.min(2.6, w - 1.6), 3.2, 'shutter');
  base.front.trim(0, 3.2, Math.min(3.2, w - 1), 0.4, 0.3, 'trim');
  strip(b.front, 0, top - 4.2, ['sash', 'sashBroken'], 1.1, 1.8);
  strip(b.front, 0, 13, ['sashBoarded', 'sash'], 1.1, 1.8);
  b.front.window(0, 8.2, 2, 2.4, 'louvre');
  age(b.front, [
    ['rustStreak', 0, 9.4, w - 1.4, 3.8],
    ['streakB', w / 2 - 1, 15, 1.6, top - 19.4],
  ]);
  return b;
}
/** Concrete retaining wall: stout counterforts, dished panels, weep stains and
 * plates bolted over the worst cracks. */
export function counterforts(
  a: Arch,
  x: number,
  w: number,
  n: number,
  tops: number[],
) {
  const step = w / n,
    f = a.at(x, 0, 0).face('front', 0);
  f.trim(0, 0, w, 1.3, 0.26, 'concreteDark', { tier: 0 });
  for (let i = 0; i <= n; i++) {
    const u = -w / 2 + i * step,
      top = tops[i % tops.length]!;
    f.mass('counterfort', 'box', u, 0, 1.3, top, 1.5, 'concrete', {
      tone: 0.97,
    });
    f.mass('counterfort-head', 'shedN', u, top, 1.5, 2.2, 1.6, 'concreteDark');
    f.trim(u, 0, 1.6, 1.2, 1.62, 'concreteDark');
    if (i === n) break;
    const mid = u + step / 2,
      lo = Math.min(top, tops[(i + 1) % tops.length]!);
    f.trim(mid, lo - 2, step - 1.3, 0.7, 0.8, 'concreteDark', { tier: 0 });
    f.trim(mid, 6.4, step - 1.3, 0.5, 0.45, 'concreteDark', { tier: 0 });
    f.trim(mid, 1.3, step - 1.9, 4.8, 0.12, 'concrete', { tone: 0.81 });
    f.decal(
      mid,
      1.4,
      step - 2,
      4.6,
      (['streakA', 'crack', 'spall'] as const)[i % 3]!,
      { out: 0.15 },
    );
    if (i % 2) {
      f.decal(mid + 0.4, 6.9, 1.9, 2.1, 'streakB');
      f.trim(mid + 0.6, 9, 2.2, 2.8, 0.14, 'plate', { tone: 0.81 });
      for (const [du, dy] of [
        [-0.9, 0.2],
        [0.9, 0.2],
        [-0.9, 2.4],
        [0.9, 2.4],
      ] as const)
        f.trim(mid + 0.6 + du, 9 + dy, 0.16, 0.16, 0.2, 'rust', { tier: 2 });
    } else f.decal(mid, 7.2, step - 1.6, lo - 9.6, 'crack');
  }
}
/** Pipe risers and headers clipped to the wall. */
export function risers(
  a: Arch,
  x: number,
  list: [number, number, number, FinishName][],
  header?: { x0: number; x1: number; y: number; dia: number },
) {
  const f = a.at(x, 0, 0).face('front', 0);
  for (const [u, top, dia, finish] of list) {
    a.pipe(
      [
        [x + u, 2.8, dia / 2 + 0.08],
        [x + u, top, dia / 2 + 0.08],
      ],
      dia,
      finish,
      { joint: 4 },
    );
    // The foot stands in a brick guard: solid where a player can touch it.
    f.mass(
      'pipe-guard',
      'box',
      u,
      0,
      dia + 0.5,
      2.8,
      dia + 0.3,
      'concreteDark',
    );
    for (let y = 4; y < top; y += 5)
      f.trim(u, y, dia + 0.5, 0.14, dia + 0.2, 'iron', { tier: 2 });
  }
  if (!header) return;
  const { x0, x1, y, dia } = header;
  a.pipe(
    [
      [x + x0, y, dia / 2 + 0.3],
      [x + x1, y, dia / 2 + 0.3],
    ],
    dia,
    'rust',
    { tier: 0, joint: 5 },
  );
  for (let u = x0 + 1; u < x1; u += 4) {
    f.trim(u, y - dia / 2 - 0.24, 0.24, 0.24, dia + 0.5, 'iron');
    a.bar(
      [x + u, y - dia / 2 - 1.3, 0.05],
      [x + u, y - dia / 2 - 0.1, dia + 0.3],
      0.14,
      'iron',
    );
    f.decal(u, y - dia / 2 - 4, 1.2, 3.6, 'rustStreak');
  }
}
/** Two-storey blind arcade in soot brick with an uneven attic. */
export function arcade(
  a: Arch,
  x: number,
  w: number,
  tiles: WindowTile[],
  attic: number[],
  depth = 0.6,
) {
  const n = tiles.length,
    step = w / n,
    b = block(
      a,
      'arcade',
      [x - w / 2, x + w / 2],
      [0, 19.4],
      [0, depth],
      'brickSoot',
    ),
    f = b.front;
  plinth(
    f,
    w,
    1.1,
    0.2,
    tiles.flatMap((_, i) =>
      i % 3 === 1 ? [[-w / 2 + (i + 0.5) * step, 2] as const] : [],
    ),
  );
  f.trim(0, 8.6, w, 0.5, 0.3, 'concreteDark', { tier: 0 });
  f.trim(0, 18.8, w + 0.2, 0.7, 0.5, 'concreteDark', { tier: 0 });
  for (let i = 0; i <= n; i++)
    f.trim(
      -w / 2 + i * step + (i ? (i === n ? -0.5 : 0) : 0.5),
      1.1,
      1,
      17.7,
      0.34,
      'brick',
      { tier: 0, tone: 0.94 },
    );
  tiles.forEach((tile, i) => {
    const u = -w / 2 + (i + 0.5) * step,
      span = step - 1.4;
    f.shape('archRing', u, 15, span, span / 2, 0.26, 'brick', { tone: 1.28 });
    f.opening(u, 10.4, Math.min(2.6, span - 1.2), 3.8, tile, {
      frame: 'brick',
    });
    if (i % 3 !== 1)
      f.opening(
        u,
        2.6,
        Math.min(2.6, span - 1.2),
        3.2,
        i % 3 ? 'louvre' : 'bricked',
        { frame: 'brick' },
      );
    else {
      f.window(u, 0, 2, 2.6, 'steelDoor');
      f.trim(u, 2.6, 2.6, 0.32, 0.3, 'trim');
      doorset(f, u, 2, 2.6);
      f.trim(u, 3.2, 3, 0.14, 1.1, 'corrugatedDark', { tier: 0 });
    }
    f.decal(u, 9, span, 3.4, i % 2 ? 'streakA' : 'soot');
    const h = attic[i % attic.length]!;
    if (h) {
      a.box('attic', x + u, 19.4, depth / 2, step - 0.3, h, depth, 'brick', {
        tone: 0.94,
      });
      a.trim(
        'box',
        x + u,
        19.4 + h,
        depth / 2,
        step + 0.1,
        0.36,
        depth + 0.4,
        'concreteDark',
        { tier: 0 },
      );
    }
  });
  f.decal(-w / 2 + 2.5, 1.1, 3, 1.3, 'damp');
  return f;
}
/** Brick chimney breast with weathered set-offs and pots above the wall. */
export function breast(
  a: Arch,
  x: number,
  w: number,
  top: number,
  pots: number,
) {
  a.box('breast', x, 0, 0.8, w, 11, 1.6, 'brickSoot');
  a.mass('breast-offset', 'prismZ', x, 11, 0.8, w, 2.4, 1.6, 'concreteDark');
  a.box('breast-flue', x, 11, 0.7, w * 0.62, top - 11, 1.4, 'brickSoot', {
    tone: 1.15,
  });
  a.trim('box', x, top - 1, 0.7, w * 0.62 + 0.5, 0.4, 1.9, 'brickPale', {
    tier: 0,
    tone: 1.08,
  });
  a.trim('box', x, top, 0.7, w * 0.62 + 0.7, 0.4, 2.1, 'concreteDark', {
    tier: 0,
  });
  for (let i = 0; i < pots; i++)
    a.trim(
      'frustum:0.75',
      x + (i - (pots - 1) / 2) * 0.85,
      top + 0.4,
      0.7,
      0.62,
      1.4 - (i % 2) * 0.4,
      0.62,
      'rust',
      { tier: 0 },
    );
  const f = a.at(x, 0, 0).face('front', 1.6);
  // A slender breast has no room for a hearth.
  if (w > 2.6) f.opening(0, 1.2, 1.6, 2, 'bricked', { frame: 'brick' });
  f.decal(0, 3.4, w - 0.6, 6, 'soot');
  a.at(x, 0, 0)
    .face('front', 1.4)
    .decal(0, top - 9, w * 0.5, 8, 'streakA');
}
/** Sheeted oriel carried on raking struts. */
export function oriel(
  a: Arch,
  x: number,
  w: number,
  y: number,
  h: number,
  d: number,
  tiles: WindowTile[],
) {
  const b = block(
    a,
    'oriel',
    [x - w / 2, x + w / 2],
    [y, y + h],
    [0, d],
    'corrugatedDark',
    1.22,
  );
  a.mass(
    'oriel-roof',
    'shedN',
    x,
    y + h,
    d / 2 + 0.1,
    w + 0.6,
    1.8,
    d + 0.4,
    'iron',
  );
  clad(b, ['front', 'left', 'right'], 2.4, 'iron');
  strip(b.front, 0, y + h * 0.42, tiles, 1.3, 1.9);
  for (const u of [-w / 2 + 0.4, 0, w / 2 - 0.4])
    a.bar([x + u, y - 2.6, 0.05], [x + u, y, d - 0.2], 0.26, 'iron', {
      tier: 0,
    });
  b.front.decal(0, y, w - 1, h * 0.4, 'rustStreak');
  return b;
}
/** Low mono-pitch store against the wall: solid, so it is cover, not a room. */
export function leanTo(
  a: Arch,
  x: number,
  w: number,
  d: number,
  tiles: WindowTile[],
  finish: FinishName = 'brick',
) {
  const b = block(
    a,
    'store',
    [x - w / 2, x + w / 2],
    [0, 5.3],
    [0, d],
    finish,
    1.1,
  );
  a.mass(
    'store-roof',
    'shedN',
    x,
    5.3,
    d / 2 + 0.2,
    w + 0.7,
    2.6,
    d + 0.6,
    'corrugatedDark',
  );
  const at = (i: number) => -w / 2 + ((i + 0.5) * w) / tiles.length,
    door = (tile: WindowTile) =>
      tile === 'plankDoor' || tile === 'shutter' || tile === 'steelDoor';
  plinth(
    b.front,
    w,
    0.8,
    0.12,
    tiles.flatMap((tile, i) => (door(tile) ? [[at(i), 2.4] as const] : [])),
  );
  b.front.trim(0, 5, w + 0.5, 0.36, 0.4, 'iron', { tier: 0 });
  tiles.forEach((tile, i) => {
    const u = at(i);
    if (door(tile)) {
      b.front.window(u, 0, 2.4, 3, tile);
      b.front.trim(u, 3, 3, 0.34, 0.26, 'trim');
      b.front.decal(u, 0, 2.4, 1.6, 'damp');
    } else b.front.opening(u, 1.5, 1.8, 2, tile, { frame: 'concrete' });
  });
  return b;
}
