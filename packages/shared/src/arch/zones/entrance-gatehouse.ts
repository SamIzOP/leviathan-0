import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { building } from '../registry';
import {
  blindArch,
  corbels,
  cornice,
  course,
  disc,
  downpipe,
  hoop,
  plaque,
  quoins,
  spoke,
  type Block,
} from './entrance-kit';
/** RAVEL GATEHOUSE. Local z = 0 is the face of the north partition; the main
 * route turns in front of it, so nothing west of x = 4.6 may pass z = 3.9. */
export function gatehouse(k: LevelKit): void {
  const g = building(k, 'entrance', {
    id: 'ravel-gatehouse',
    name: 'RAVEL GATEHOUSE',
    x: 0,
    z: 5,
    w: 44,
    d: 7,
    h: 34,
    roof: 'stepped',
    hero: true,
    damage: 0.6,
  }).at(0, 0, -3.5);
  portal(g);
  brokenTower(g.at(-14.2, 0, 0));
  clockTower(g.at(14.8, 0, 0));
}
function portal(g: Arch) {
  const core: Block = { x: 0, z: 0.8, w: 16.2, d: 1.6 };
  g.box('core', 0, 0, core.z, core.w, 21.9, core.d, 'brick', { tone: 0.79 });
  const f = g.face('front', 1.6),
    spring = 8;
  // Two recessed orders: stone jambs carry real half-round barrels.
  for (const s of [-1, 1]) {
    g.box('jamb', s * 4.66, 0, 2.15, 0.92, spring, 1.1, 'brickSoot');
    g.box('jamb-outer', s * 5.68, 0, 2.64, 1.12, spring, 2.08, 'trim', {
      tone: 0.8,
    });
    const outer: Block = { x: s * 5.68, z: 2.64, w: 1.12, d: 2.08 };
    course(g, outer, 0, 1.3, 0.1, 'concreteDark');
    course(g, outer, spring - 0.75, 0.3, 0.1, 'trim', { tier: 1 });
    course(g, outer, spring - 0.45, 0.45, 0.16, 'trim');
    for (const y of [2.5, 4.1, 5.7])
      course(g, outer, y, 0.12, 0.02, 'iron', { tone: 0.5, tier: 1 });
    g.box('buttress', s * 7.42, 0, 2.05, 1.3, 20.4, 0.9, 'brick', {
      tone: 0.7,
    });
    const b: Block = { x: s * 7.42, z: 2.05, w: 1.3, d: 0.9 };
    course(g, b, 0, 1.5, 0.14, 'concreteDark');
    for (const y of [5.6, 10.2, 14.8]) course(g, b, y, 0.4, 0.1, 'trim');
  }
  f.shape('archRing', 0, spring, 10.24, 5.12, 1.12, 'brickSoot', { tier: 0 });
  f.shape('archRing', 0, spring, 12.49, 6.245, 2.08, 'brick', {
    tier: 0,
    tone: 0.74,
  });
  f.shape('archRing', 0, spring, 14.4, 7.2, 0.5, 'trim', {
    tier: 0,
    tone: 0.8,
  });
  for (let i = 0; i < 10; i++) {
    const t = -Math.PI / 2 + ((i + 0.5) / 10) * Math.PI;
    spoke(f, 0, spring, t, 5.7, 0.9, 1.3, 2.13, 'trim', { tier: 0, tone: 0.9 });
  }
  spoke(f, 0, spring, 0, 6.15, 1.35, 2.2, 2.24, 'trim', { tier: 0 });
  doors(f, spring);
  forecourt(g);
  // Name stone.
  f.trim(0, 15.7, 16.4, 0.45, 0.3, 'trim', { tier: 0, tone: 0.85 });
  f.trim(0, 16.3, 12.9, 3.6, 0.22, 'trim', { tier: 0, tone: 0.9 });
  f.trim(0, 16.6, 12.1, 3, 0.3, 'slate', { tier: 0, tone: 0.6 });
  f.text(0, 16.75, 11.4, 2.7, 'RAVEL', { out: 0.34, tone: 1.15 });
  f.decal(0, 13.5, 12, 2.2, 'streakA');
  for (const s of [-1, 1]) {
    f.decal(s * 5, 13.2, 3.4, 3, 'streakB', { out: 0.06 });
    f.decal(s * 5.68, 3.4, 1.1, 3.4, 'rustStreak', { out: 2.12 });
  }
  // Fighting parapet on corbels, stepped up to the company roundel.
  corbels(f, 0, 20.4, 16.2, 1.35, 1.25, 1.5, 'trim');
  const parapet: Block = { x: 0, z: 1.45, w: 16.2, d: 2.9 };
  g.box('parapet', 0, 21.9, 1.45, 16.2, 3.1, 2.9, 'brick', { tone: 0.74 });
  course(g, parapet, 21.9, 0.35, 0.06, 'trim', { tone: 0.85 });
  const p = g.face('front', 2.9);
  for (const u of [-6.3, -4.2, 4.2, 6.3])
    blindArch(p, u, 22.7, 0.95, 1.1, {
      inset: 'iron',
      tone: 0.35,
      frame: 'trim',
      proud: 0.14,
      tier: 2,
    });
  const steps: [number, number, number][] = [
    [15.8, 25, 1.1],
    [9.6, 26.1, 1.5],
    [5.4, 27.6, 1.5],
  ];
  for (const [w, y, h] of steps) {
    // The upper steps sit astride the partition so they have real thickness.
    g.box('crest', 0, y, 0, w, h, 5.4, 'brick', { tone: 0.72 });
    course(g, { x: 0, z: 0, w, d: 5.4 }, y + h - 0.25, 0.3, 0.14, 'trim');
  }
  const c = g.face('front', 2.7);
  plaque(p, 0, 25.4, 2.3, 0.3, 'trim', { tone: 0.9 });
  plaque(p, 0, 25.4, 1.85, 0.36, 'slate', { tone: 0.55 });
  p.text(0, 24.05, 1.35, 2.7, 'R', { out: 0.4, tone: 1.15 });
  c.decal(0, 26, 5.2, 3, 'streakA');
  g.bar([0, 29, 0], [0.25, 36.5, 0], 0.16, 'iron', { tier: 0 });
  for (const s of [-1, 1])
    g.bar([0.1, 32, 0], [s * 2.4, 29, 0], 0.05, 'iron', { tier: 1 });
}
/** Granite cartway, iron wheel plates and drains in front of the doors. */
function forecourt(g: Arch) {
  g.trim('box', 0, 0, 6.2, 8.4, 0.03, 9, 'concreteDark', { tier: 0 });
  for (const s of [-1, 1]) {
    g.trim('box', s * 1.1, 0, 6.2, 0.45, 0.05, 9, 'plate', { tone: 0.8 });
    g.trim('box', s * 4.35, 0, 6.2, 0.3, 0.07, 9, 'trim', { tone: 0.7 });
    g.stain(s * 5.3, 0, 5.2, 0.9, 0.9, 'grille');
    // The clock tower stands further out than the broken one.
    g.stain(s * 9, 0, s > 0 ? 9.6 : 6.4, 6, 3.4, 'damp', { spin: s });
  }
  g.stain(0.6, 0.05, 5, 5, 4, 'oilA');
  // Kerb along the feet of both towers.
  g.trim('box', -13.4, 0, 3.98, 13.6, 0.12, 0.3, 'trim', { tone: 0.65 });
  g.trim('box', 12.8, 0, 7.4, 8.6, 0.12, 0.3, 'trim', { tone: 0.65 });
}
/** Riveted leaves with strap hinges, a wicket and an iron fanlight. */
function doors(f: Facade, spring: number) {
  f.trim(0, 0, 8.4, spring, 0.08, 'plate', { tier: 0, tone: 0.6 });
  for (const s of [-1, 1]) {
    for (const u of [0.28, 2.1, 3.95])
      f.trim(s * u, 0.15, 0.34, spring - 0.3, 0.2, 'iron', { tone: 0.9 });
    for (const y of [0.15, 2.55, 5.1, 7.5])
      f.trim(s * 2.1, y, 4, 0.34, 0.18, 'iron');
    for (const y of [1.5, 3.9, 6.5]) {
      f.trim(s * 2.75, y, 2.8, 0.2, 0.26, 'rust', { tone: 1.1 });
      f.trim(s * 4.05, y - 0.15, 0.3, 0.5, 0.32, 'iron');
    }
    for (let y = 0.5; y < spring; y += 0.62)
      for (const u of [0.28, 3.95])
        f.trim(s * u, y, 0.09, 0.09, 0.24, 'rust', { tier: 2, tone: 1.3 });
    f.decal(s * 2.2, 0.1, 3.6, 5.4, 'rustStreak', { out: 0.22 });
  }
  f.trim(0, 0.1, 0.1, spring - 0.2, 0.22, 'iron', { tone: 0.25 });
  // Wicket in the left leaf, with a lamp bracket over it.
  f.trim(-1.2, 0.1, 1.44, 2.5, 0.24, 'steelPale', { tone: 0.75 });
  f.trim(-1.2, 0.15, 1.1, 2.2, 0.28, 'plate', { tone: 0.85 });
  f.trim(-0.86, 1.1, 0.1, 0.3, 0.33, 'steelPale');
  f.trim(-1.2, 1.55, 0.5, 0.3, 0.3, 'iron', { tone: 0.3 });
  f.decal(2.2, 1.2, 1.6, 1.6, 'bills', { out: 0.23 });
  // Transom girder and fanlight.
  f.trim(0, spring - 0.2, 8.4, 0.6, 0.55, 'plate', { tier: 0, tone: 0.75 });
  f.shape('archFill', 0, spring, 8.44, 4.22, 0.06, 'iron', {
    tier: 0,
    tone: 0.35,
  });
  f.shape('archRing', 0, spring + 0.3, 5.4, 2.7, 0.3, 'iron', { tier: 0 });
  f.shape('archFill', 0, spring + 0.3, 2, 1, 0.36, 'plate', { tier: 0 });
  for (let i = 0; i < 7; i++) {
    const t = -Math.PI / 2 + ((i + 0.5) / 7) * Math.PI;
    if (i === 5) continue;
    spoke(f, 0, spring + 0.3, t, 2.4, 0.16, 3.1, 0.26, 'iron', { tier: 0 });
  }
  f.decal(-1.5, spring - 2.4, 3.4, 2.4, 'streakA', { out: 0.24 });
}
const plinth = (t: Arch, b: Block) => {
  course(t, b, 0, 1.5, 0.22, 'concreteDark', { tone: 0.8 });
  course(t, b, 1.5, 0.35, 0.12, 'trim', { tone: 0.75 });
};
/** West tower: three storeys, then a shell fire has opened to the sky. */
function brokenTower(t: Arch) {
  const b: Block = { x: 0, z: 1.7, w: 12.4, d: 3.4 };
  t.box('body', 0, 0, b.z, b.w, 23.2, b.d, 'brick', { tone: 0.74 });
  plinth(t, { ...b, d: 3.1, z: 1.55 });
  const f = t.face('front', b.d);
  for (const s of [-1, 1]) {
    f.mass('buttress', 'box', s * 5.45, 0, 1.5, 21.4, 0.46, 'brick', {
      tone: 0.65,
    });
    quoins(t.face('front', 3.86), s * 6.2, 1.9, 21, s === 1 ? -1 : 1);
  }
  // Ground storey: the old weigh-cart arch, boarded.
  blindArch(f, 0, 1.6, 5.2, 4.4, {
    frame: 'trim',
    proud: 0.32,
    frameTone: 0.8,
  });
  const inset = t.face('front', b.d + 0.05);
  inset.opening(-1.05, 2.5, 1.7, 3.4, 'sashBoarded', {
    frame: 'timber',
    proud: 0.2,
    tone: 1.2,
  });
  inset.opening(1.05, 2.5, 1.7, 3.4, 'bricked', {
    frame: 'timber',
    proud: 0.18,
  });
  spoke(f, 0, 6, 0, 2.95, 0.7, 1, 0.5, 'trim', { tier: 1 });
  f.trim(0, 9.4, 9.4, 0.5, 0.35, 'trim', { tier: 0, tone: 0.85 });
  f.trim(0, 9.12, 9.4, 0.28, 0.05, 'iron', { tone: 0.4 });
  // First storey: a pair of tall lancets under a blind roundel.
  for (const s of [-1, 1])
    f.opening(s * 2, 10.7, 1.7, 3.6, s < 0 ? 'sashBroken' : 'sash', {
      arched: true,
      proud: 0.26,
    });
  hoop(f, 0, 15.6, 0.75, 0.24, 'trim', { tier: 1, tone: 0.85 });
  f.trim(0, 16.9, 9.4, 0.4, 0.3, 'trim', { tier: 0, tone: 0.85 });
  // Second storey: four small lights, one blown out.
  const tiles = ['sash', 'void', 'bricked', 'sashBroken'] as const;
  tiles.forEach((tile, i) =>
    f.opening((i - 1.5) * 2.1, 18, 1.05, 1.9, tile, { arched: true }),
  );
  f.decal(-1.05, 19.6, 3.4, 3.8, 'soot', { out: 0.07 });
  f.decal(-3.2, 14, 3, 6, 'crack', { out: 0.05 });
  f.decal(3.4, 7, 3, 5, 'streakA', { out: 0.05 });
  f.decal(-3.6, 3.6, 2.4, 2.2, 'spall', { out: 0.06 });
  downpipe(f, 4.2, 0, 16.4);
  corbels(f, 2.6, 21.7, 7.2, 1.2, 0.46, 1.5, 'trim');
  // Shell above the wall head: open box with a ragged outer corner.
  const brick = (
    x: number,
    z: number,
    y: number,
    w: number,
    h: number,
    d: number,
    tone = 0.58,
  ) => t.box('shell', x, y, z, w, h, d, 'brick', { tone });
  brick(4, 3.3, 23.2, 4.4, 4.2, 1.1);
  course(t, { x: 4, z: 3.3, w: 4.4, d: 1.1 }, 27.4, 0.3, 0.14, 'trim');
  brick(5.2, 3.3, 27.7, 1.9, 1.2, 1.1);
  course(t, { x: 5.2, z: 3.3, w: 1.9, d: 1.1 }, 28.9, 0.25, 0.12, 'trim');
  brick(1.1, 3.2, 23.2, 1.4, 3, 0.9);
  brick(-0.1, 3.2, 23.2, 1, 2.1, 0.9);
  brick(-1.4, 3.2, 23.2, 1.6, 0.9, 0.9);
  brick(-5.6, 2.9, 23.2, 1.2, 1.7, 1.6);
  brick(-4.5, 3.2, 23.2, 1, 0.8, 0.9);
  brick(5.7, 0.1, 23.2, 1, 3.4, 5.4);
  brick(-5.8, -1, 23.2, 0.8, 2.9, 3.2);
  brick(0, -2.5, 25, 12.4, 1.9, 0.8);
  brick(2.6, -2.5, 26.9, 6, 1.2, 0.8);
  for (const [i, x] of [-3.6, -2.2, -0.7, 0.6, 1.7].entries())
    t.trim(
      'box',
      x,
      23.1 + [0.5, 0.7, 1.9, 2.8, 3.3][i]!,
      3.2,
      0.6,
      0.4,
      0.7,
      'brickSoot',
      { rz: 0.2 - i * 0.13, ry: i * 0.3, tier: 1 },
    );
  // Steel lantern that carried the lost roof.
  const steel = { tier: 0 } as const,
    posts: [number, number, number][] = [
      [-4.4, 2.2, 29.2],
      [4.2, 2.2, 31],
      [4.2, -1.6, 31],
      [-4.4, -1.6, 31],
    ];
  for (const [x, z, top] of posts)
    t.bar([x, 23, z], [x, top, z], 0.34, 'rust', steel);
  t.bar([-4.4, 29.2, 2.2], [4.2, 31, 2.2], 0.28, 'rust', steel);
  t.bar([4.2, 31, 2.2], [4.2, 31, -1.6], 0.28, 'rust', steel);
  t.bar([4.2, 31, -1.6], [-4.4, 31, -1.6], 0.28, 'rust', steel);
  t.bar([-4.4, 27.4, 2.2], [4.2, 27.4, 2.2], 0.2, 'rust', steel);
  t.bar([-4.4, 23.4, 2.2], [0, 27.4, 2.2], 0.16, 'rust', steel);
  t.bar([4.2, 27.4, 2.2], [0, 30.1, 2.2], 0.16, 'rust', steel);
  t.bar([4.2, 31, 2.2], [0, 34, 0.3], 0.24, 'rust', steel);
  t.bar([4.2, 31, -1.6], [0, 34, 0.3], 0.24, 'rust', steel);
  t.bar([-4.4, 31, -1.6], [0, 34, 0.3], 0.24, 'rust', steel);
  t.bar([-1.6, 32.9, 0.9], [-5.4, 26.6, 3.4], 0.2, 'rust', steel);
  t.bar([2.2, 32.4, 1.3], [2.2, 32.4, -0.9], 0.14, 'rust', steel);
  t.bar([2.2, 32.4, -0.9], [-2.2, 32.4, -0.7], 0.14, 'rust', steel);
  // Slates still hanging on the lee slope.
  t.trim('box', 3.1, 31.75, 0.3, 2.9, 0.12, 3, 'slate', { tier: 0, rz: -0.62 });
}
/** East tower: machicolated body, clock stage and a slated cap. */
function clockTower(t: Arch) {
  const b: Block = { x: 0, z: 3.1, w: 12.6, d: 6.2 },
    f = t.face('front', b.d),
    side = t.face('left', b.w / 2);
  t.box('body', 0, 0, b.z, b.w, 20.2, b.d, 'brick', { tone: 0.84 });
  plinth(t, b);
  f.mass('buttress', 'box', -5.4, 0, 1.8, 18.6, 0.8, 'brick', { tone: 0.72 });
  quoins(t.face('front', 7), -6.3, 1.9, 18.4, 1);
  course(t, { x: -5.4, z: 6.6, w: 1.8, d: 0.8 }, 0, 1.7, 0.16, 'concreteDark');
  side.mass('buttress', 'box', 5.35, 0, 1.7, 18.6, 0.7, 'brick', {
    tone: 0.67,
  });
  quoins(t.face('left', 7), 6.2, 1.9, 18.4, -1);
  // Round stair turret on the outer corner.
  t.mass('turret', 'cylinder', 6.1, 0, 5.9, 3.4, 23.4, 3.4, 'brick', {
    tone: 0.74,
  });
  t.mass('turret-base', 'cylinder', 6.1, 0, 5.9, 3.8, 1.6, 3.8, 'concreteDark');
  for (const [y, h, d] of [
    [9.4, 0.45, 3.76],
    [17, 0.4, 3.7],
    [22.6, 0.45, 3.8],
    [23.05, 0.4, 4.2],
  ] as const)
    t.trim('cylinder', 6.1, y, 5.9, d, h, d, 'trim', {
      tier: 0,
      tone: 0.85,
    });
  t.trim('cone', 6.1, 23.45, 5.9, 4.4, 4.6, 4.4, 'slate', { tier: 0 });
  t.bar([6.1, 27.6, 5.9], [6.1, 29.6, 5.9], 0.12, 'iron', { tier: 0 });
  const turret = t.at(6.1, 0, 5.9).face('front', 1.66);
  for (const [i, y] of [4, 8, 12, 15.6, 19.6].entries())
    turret.opening(i % 2 ? 0.1 : -0.1, y, 0.42, 1.5, 'void', { proud: 0.1 });
  // Ground storey: gate office under a deep arch.
  blindArch(f, -0.6, 1.4, 4.6, 4.2, {
    frame: 'trim',
    proud: 0.32,
    frameTone: 0.85,
  });
  f.window(-0.6, 0.25, 2.2, 3, 'plankDoor', { out: 0.27 });
  f.trim(-0.6, 0, 3.4, 0.24, 0.34, 'concrete');
  for (const s of [-1, 1])
    f.trim(-0.6 + s * 1.28, 0.24, 0.36, 3, 0.34, 'trim', { tone: 0.8 });
  f.trim(-0.6, 3.24, 3.3, 0.45, 0.5, 'trim', { tone: 0.9 });
  t.face('front', b.d + 0.05).opening(-0.6, 4, 2.4, 1.5, 'gridBroken', {
    frame: 'timber',
    proud: 0.2,
    sill: false,
  });
  f.trim(0, 9.4, 9.2, 0.45, 0.35, 'trim', { tier: 0, tone: 0.85 });
  f.trim(0, 9.12, 9.2, 0.28, 0.05, 'iron', { tone: 0.4 });
  // Committee room: one great window, its heraldic panel below the cornice.
  f.opening(-0.6, 10.6, 3.6, 4, 'grid', { arched: true, proud: 0.35 });
  for (const s of [-1, 1])
    f.opening(-0.6 + s * 3.1, 10.9, 0.95, 3, s > 0 ? 'sash' : 'bricked', {
      proud: 0.2,
    });
  spoke(f, -0.6, 14.6, 0, 2.2, 0.55, 0.9, 0.5, 'trim', { tier: 1 });
  f.trim(-0.2, 17.3, 9.4, 0.3, 0.25, 'trim', { tier: 0, tone: 0.8 });
  f.decal(-0.6, 7.6, 5, 2.6, 'streakA', { out: 0.06 });
  f.decal(2.8, 5.4, 2.2, 5, 'rustStreak', { out: 0.06 });
  f.decal(-3.4, 2, 2, 2, 'spall', { out: 0.06 });
  // West flank faces the route.
  side.opening(3, 3, 1.4, 3, 'sashBoarded', { proud: 0.2 });
  side.opening(3, 11, 1.4, 3.2, 'sash', { arched: true, proud: 0.2 });
  side.trim(2.4, 9.4, 5, 0.45, 0.3, 'trim', { tier: 0, tone: 0.85 });
  side.decal(3, 6, 2.4, 5, 'streakA', { out: 0.05 });
  corbels(f, -0.8, 18.5, 11, 1.22, 1, 1.5, 'trim');
  corbels(side, 3.1, 18.5, 6.2, 1.24, 1, 1.5, 'trim');
  corbels(t.face('right', b.w / 2), -1.6, 18.5, 3.2, 1.24, 1, 1.5, 'trim');
  const walk: Block = { x: 0, z: 2.6, w: 14.6, d: 9.2 };
  t.box('walk', 0, 20, walk.z, walk.w, 1.1, walk.d, 'brick', { tone: 0.72 });
  course(t, walk, 20, 0.3, 0.05, 'trim', { tone: 0.8 });
  course(t, walk, 21.1, 0.28, 0.12, 'trim');
  clockStage(t);
}
function clockStage(t: Arch) {
  const s: Block = { x: 0, z: 1.6, w: 9.8, d: 8.4 };
  t.box('clock-stage', 0, 21.1, s.z, s.w, 7.3, s.d, 'brick', { tone: 0.86 });
  course(t, s, 21.38, 0.5, 0.2, 'trim', { tone: 0.8 });
  const dials = [
    [t.face('front', s.z + s.d / 2), 0, 2.45],
    [t.face('left', s.w / 2), s.z, 2.1],
    [t.face('right', s.w / 2), -s.z, 2.1],
    [t.face('back', s.d / 2 - s.z), 0, 2.1],
  ] as const;
  for (const [f, u, r] of dials) {
    const half = (f.side === 'front' || f.side === 'back' ? s.w : s.d) / 2;
    for (const e of [-1, 1])
      f.trim(u + e * (half - 0.65), 21.9, 1.3, 6.2, 0.3, 'trim', {
        tier: 0,
        tone: 0.78,
      });
    clock(f, u, 25, r);
  }
  cornice(t, s, 28.1, 1.1);
  const f = t.face('front', s.z + s.d / 2);
  f.decal(0, 21.9, 5, 2, 'streakA', { out: 0.08 });
  for (const e of [-1, 1])
    f.decal(e * 4.2, 24, 1.3, 4, 'streakA', { out: 0.34 });
  // Stepped parapet: corner blocks with caps, one of them lost.
  const top = 28.97;
  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ] as const) {
    const px = x * 4.5,
      pz = s.z + z * 3.8;
    t.box('merlon', px, top, pz, 1.7, 1.5, 1.7, 'trim', { tone: 0.8 });
    if (x + z !== 0 || x < 0)
      t.trim('pyramid', px, top + 1.5, pz, 1.9, 1.7, 1.9, 'trim', { tier: 0 });
  }
  for (const e of [-1, 1])
    t.box('step', 0, top, s.z + e * 4.2, 3.6, 1.1, 0.8, 'brick', {
      tone: 0.72,
    });
  t.mass('cap', 'pyramid', 0, top, s.z, 8, 5, 6.8, 'slate');
  t.trim('box', 0, 33.6, s.z, 1, 0.5, 0.9, 'iron', { tier: 0 });
  t.bar([0, 34, s.z], [0, 37.2, s.z], 0.14, 'iron', { tier: 0 });
  t.bar([-0.7, 36, s.z], [0.7, 36, s.z], 0.09, 'iron', { tier: 0 });
}
/** Four-metre dial stopped at eleven minutes to five, with a lost pane. */
function clock(f: Facade, u: number, y: number, r: number) {
  const main = f.side === 'front';
  disc(f, u, y, r * 1.22, 0.3, 'trim', { tier: 0, tone: 0.7 });
  (main ? plaque : disc)(f, u, y, r, 0.38, 'steelPale', {
    tier: 0,
    tone: 1.15,
  });
  if (main) hoop(f, u, y, r * 1.08, 0.5, 'iron', { tier: 0 });
  for (let i = 0; i < 12; i++)
    spoke(
      f,
      u,
      y,
      (i / 12) * Math.PI * 2,
      r * 0.74,
      i % 3 ? 0.13 : 0.24,
      r * 0.24,
      0.43,
      'iron',
      { tier: main ? 1 : 2, tone: 0.5 },
    );
  const hour = ((4 + 49 / 60) / 12) * Math.PI * 2,
    minute = (49 / 60) * Math.PI * 2;
  spoke(f, u, y, hour, r * 0.24, 0.26, r * 0.62, 0.49, 'iron', {
    tier: 0,
    tone: 0.4,
  });
  spoke(f, u, y, minute, r * 0.34, 0.17, r * 0.92, 0.53, 'iron', {
    tier: 0,
    tone: 0.4,
  });
  spoke(f, u, y, 2.2, r * 0.42, r * 0.34, r * 0.4, 0.405, 'iron', {
    tier: 1,
    tone: 0.22,
  });
  // Below the back dial there is only the head of the district wall.
  if (f.side !== 'back')
    f.decal(u, y - r * 1.9, r * 2.2, r * 1.4, 'rustStreak');
}
