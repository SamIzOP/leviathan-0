import type { LevelKit } from '../../level-kit';
import {
  block,
  clad,
  doorset,
  gallery,
  hopper,
  ladder,
  legIron,
  site,
  strip,
} from './slag-kit';
/** BUNKER ROW: four concrete bins with pyramid bottoms on stout legs, one of
 * them burst, under a long conveyor gallery that climbs to a head house. */
export function bunkerRow(k: LevelKit): void {
  const X = 52,
    a = site(k, {
      id: 'slag-bunker-row',
      name: 'BUNKER ROW / HOPPERS ON LEGS',
      x: X,
      z: -52.5,
      w: 9,
      d: 39,
      h: 24,
      roof: 'flat',
      damage: 0.6,
    });
  const bins: [number, number, boolean][] = [
    [-67, 14, false],
    [-57.3, 15.6, false],
    [-47.6, 14, true],
    [-37.9, 15.6, false],
  ];
  for (const [i, [z, top, burst]] of bins.entries()) {
    for (const sx of [-3.4, 3.4])
      for (const sz of [-3.4, 3.4]) {
        a.box('leg-pad', X + sx, 0, z + sz, 1.7, 0.7, 1.7, 'concreteDark');
        a.box('leg', X + sx, 0.7, z + sz, 1.1, 5.9, 1.1, 'concrete', {
          tone: 1.01,
        });
      }
    a.box('ring-beam', X, 6.6, z, 8.6, 1.1, 8.6, 'concreteDark');
    hopper(a, X, 3.9, z, 6.6, 2.8, 6.6, 'concreteDark', 1.08);
    if (burst) {
      // The west wall blew out: stubs, bent bars and a spill of clinker.
      a.box('bin-back', X + 3.4, 7.7, z, 1.2, top - 7.7, 8, 'concrete', {
        tone: 0.94,
      });
      for (const s of [-1, 1])
        a.box(
          'bin-side',
          X - 0.2,
          7.7,
          z + s * 3.6,
          6,
          top - 7.7,
          0.8,
          'concrete',
          { tone: 0.94 },
        );
      a.box('bin-stub', X - 3.6, 7.7, z + 2.6, 0.8, 2.4, 2.8, 'concrete', {
        tone: 0.88,
      });
      a.trim('pyramid', X + 0.6, 7.7, z, 5, 2.6, 6, 'concreteDark', {
        tone: 0.45,
        tier: 0,
      });
      for (const [dz, dy] of [
        [-2.4, 0.4],
        [-1.2, 1],
        [0, 0.2],
        [1.2, 0.8],
      ] as const)
        a.bar(
          [X - 3.2, 7.7, z + dz],
          [X - 4.5, 8.4 + dy, z + dz * 1.15],
          0.07,
          'rust',
        );
      a.box('bin-lintel', X, top - 1, z, 8, 1, 6.4, 'concrete', { tone: 0.94 });
      a.model('spill', 'rebar-rubble', X - 6.4, 0, z, {
        quarter: 1,
        tint: 0.25,
      });
    } else {
      const b = block(
        a,
        'bin',
        [X - 4, X + 4],
        [7.7, top],
        [z - 4, z + 4],
        'concrete',
        0.72 + (i % 2) * 0.1,
      );
      for (const side of ['left', 'front', 'back'] as const) {
        const f = b[side];
        for (const u of [-3.75, -1.3, 1.3, 3.75])
          f.trim(u, 7.7, 0.45, top - 7.7, 0.24, 'concreteDark', { tier: 0 });
        f.trim(0, top - 0.6, 8.3, 0.6, 0.34, 'concreteDark', { tier: 0 });
      }
      b.left.text(0, 9.4, 1.9, 2.6, String(i + 1), { out: 0.05 });
      b.left.decal(-2.5, 7.8, 2, top - 8.6, i % 2 ? 'streakA' : 'rustStreak');
      b.left.decal(2.4, 8.2, 1.9, 2.4, i === 1 ? 'spall' : 'crack');
      b.front.decal(0, 8, 2.4, 5, 'streakB');
      b.back.decal(0, 8, 2.4, 5, 'crack');
    }
    a.stain(X, 0, z, 7, 7, i % 2 ? 'damp' : 'oilB');
  }
  // Conveyor house over the bins and its head at the north end.
  const g = block(
    a,
    'conveyor-house',
    [X - 2.4, X + 2.4],
    [15.6, 18.9],
    [-70.6, -33.8],
    'corrugatedDark',
    1.28,
  );
  for (const [z, top] of bins)
    if (top < 15)
      for (const s of [-1, 1])
        a.box('stool', X + s * 1.9, top, z, 0.5, 1.6, 6, 'iron');
  a.mass('conveyor-roof', 'prismZ', X, 18.9, -52.2, 5.6, 1.3, 37.6, 'iron');
  clad(g, ['left', 'front'], 1.7, 'iron');
  for (const [i, u] of [-13.9, -10.4, -5.6, 0.6, 5.6, 11, 14.2].entries())
    g.left.window(
      u,
      16.8,
      2.4,
      1.3,
      i === 3 ? 'void' : i % 3 ? 'ribbon' : 'gridBroken',
    );
  const h = block(
    a,
    'head-house',
    [X - 4, X + 4.2],
    [15, 22.6],
    [-73.4, -67.4],
    'corrugated',
    1.01,
  );
  a.mass('head-roof', 'shedE', X + 0.1, 22.6, -70.4, 9, 1.4, 6.8, 'iron');
  clad(h, ['left', 'back', 'front'], 2.6, 'iron');
  strip(h.left, 0, 19, ['sash', 'sashBroken', 'sash'], 1.1, 1.8);
  h.back.text(0, 20.5, 6.8, 1.5, 'BUNKERS');
  h.back.window(0, 16, 2.4, 2.4, 'louvre');
  a.box('head-post', X - 3.4, 0, -72.6, 0.8, 15, 0.8, 'iron');
  a.box('head-post', X + 3.4, 0, -72.6, 0.8, 15, 0.8, 'iron');
  a.bar([X - 3.4, 8, -72.6], [X + 3.4, 14.6, -72.6], 0.2, 'iron');
  a.bar([X + 3.4, 8, -72.6], [X - 3.4, 14.6, -72.6], 0.2, 'iron');
  a.bar([X - 3.4, 8, -72.6], [X + 3.4, 8, -72.6], 0.3, 'iron', { tier: 0 });
  // Loading track under the row with a wagon left at the second bin.
  for (const s of [-0.75, 0.75])
    a.box('rail', X + s, 0, -52.5, 0.14, 0.17, 42, 'rust');
  a.model('wagon', 'hopper-wagon', X, 0.17, -57.3, { tint: 0.3 });
  a.box('buffer', X, 0, -31, 3, 1.1, 0.8, 'timber', { tone: 0.81 });
  // Return-pulley house at the south end.
  const tail = block(
    a,
    'tail-house',
    [X - 2.8, X + 2.8],
    [14.6, 20.6],
    [-36.6, -33.4],
    'corrugated',
    0.92,
  );
  a.mass('tail-roof', 'prismX', X, 20.6, -35, 6.2, 1.3, 3.8, 'iron');
  clad(tail, ['front', 'left'], 2, 'iron');
  strip(tail.front, 0, 17.4, ['sash', 'sashBroken'], 1.2, 1.7);
  ladder(a.at(X, 0, -37.9).face('left', 4), 2.4, 7.8, 15.8);
}
/** CLINKER SILOS: twin riveted drums with cone bottoms in a braced frame. */
export function clinkerSilos(k: LevelKit): void {
  const a = site(k, {
    id: 'slag-clinker-silos',
    name: 'CLINKER SILOS / TWIN DRUM',
    x: 15,
    z: -102.6,
    w: 16,
    d: 9,
    h: 23,
    roof: 'stepped',
    damage: 0.5,
  });
  for (const [x, top, finish, tone] of [
    [11, 18.6, 'plate', 0.84],
    [19, 15.4, 'rust', 1.08],
  ] as const) {
    a.mass('drum', 'cylinder', x, 7.4, -102.6, 6.6, top - 7.4, 6.6, finish, {
      tone,
    });
    a.trim('cone', x, 3.8, -102.6, 6.4, 3.6, 6.4, finish, {
      rx: Math.PI,
      tier: 0,
      tone: tone * 0.9,
    });
    a.trim('cylinder', x, 3.3, -102.6, 0.9, 0.9, 0.9, 'iron');
    for (let y = 7.4; y <= top; y += (top - 7.4) / 4)
      a.trim('cylinder', x, y - 0.12, -102.6, 6.9, 0.26, 6.9, 'iron', {
        tier: 0,
        tone: 1.08,
      });
    a.trim('frustum:0.25', x, top, -102.6, 6.8, 1.7, 6.8, 'iron', { tier: 0 });
    a.trim('cylinder', x, top + 1.5, -102.6, 1.4, 1, 1.4, 'iron', { tier: 0 });
    const f = a.at(x, 0, -102.6).face('front', 3.3);
    f.decal(0.4, 8, 1.8, top - 9, 'rustStreak', { out: 0.12 });
    for (const sx of [-3.1, 3.1])
      for (const sz of [-3.1, 3.1]) {
        a.box('pad', x + sx, 0, -102.6 + sz, 1, 0.6, 1, 'concreteDark');
        a.box('post', x + sx, 0.6, -102.6 + sz, 0.5, 7.4, 0.5, 'iron');
        legIron(a, x + sx, -102.6 + sz, 0.6, 0.5);
      }
    for (const sz of [-3.1, 3.1]) {
      a.bar(
        [x - 3.1, 7.7, -102.6 + sz],
        [x + 3.1, 7.7, -102.6 + sz],
        0.4,
        'iron',
        { tier: 0 },
      );
      a.bar(
        [x - 3.1, 3.4, -102.6 + sz],
        [x + 3.1, 7.6, -102.6 + sz],
        0.14,
        'iron',
      );
      a.bar(
        [x + 3.1, 3.4, -102.6 + sz],
        [x - 3.1, 7.6, -102.6 + sz],
        0.14,
        'iron',
      );
    }
    a.stain(x, 0, -102.6, 6, 6, 'oilB');
  }
  const sign = a.at(11, 0, -102.6).face('front', 2.7);
  sign.trim(0, 14.2, 3.8, 1.4, 0.8, 'iron', { tier: 0 });
  sign.text(0, 14.3, 3.6, 1.2, 'ASH 1', { out: 0.82 });
  // Platform and dust plant between the drums.
  a.trim('box', 15, 18.8, -102.6, 9, 0.2, 2.2, 'iron', { tier: 0 });
  for (const s of [-1.05, 1.05])
    a.trim('box', 15, 19.9, -102.6 + s, 9, 0.07, 0.07, 'iron');
  a.box('dust-house', 15, 8, -104.4, 2.6, 11, 2.6, 'corrugatedDark', {
    tone: 1.22,
  });
  a.mass('dust-roof', 'pyramid', 15, 19, -104.4, 3.2, 2.6, 3.2, 'iron');
  a.box('dust-leg', 15, 0, -104.4, 0.9, 8, 0.9, 'iron');
  a.pipe(
    [
      [15, 21, -104.4],
      [15, 23, -104.4],
      [15, 23, -108.4],
    ],
    0.8,
    'rust',
    { tier: 0, joint: 2 },
  );
  a.model('cyclone', 'dust-cyclone', 25, 0, -105.2, { tint: 0.2 });
  // Feed gallery from the wall head down to the taller drum.
  gallery(a, [6.4, 25.5, -102.6], [10.4, 20.9, -102.6], {
    w: 2,
    h: 2,
    finish: 'corrugatedDark',
  });
  a.box('feed-tower', 5.2, 0, -102.6, 2.8, 28, 2.8, 'corrugated', {
    tone: 0.84,
  });
  a.mass('feed-roof', 'shedW', 5.2, 28, -102.6, 3.4, 1.2, 3.4, 'iron');
  const t = a.at(5.2, 0, -102.6);
  for (const side of ['front', 'right', 'left'] as const)
    for (let y = 3.5; y < 28; y += 3.5)
      t.face(side, 1.4).trim(0, y, 2.9, 0.22, 0.1, 'iron');
  strip(t.face('front', 1.4), 0, 24.6, ['sash', 'sashBroken'], 0.9, 1.5, 0.2);
  t.face('front', 1.4).window(0, 0, 1.4, 2.4, 'steelDoor');
  doorset(t.face('front', 1.4), 0, 1.4, 2.4);
  t.face('front', 1.4).decal(0, 8, 2.4, 12, 'rustStreak');
}
