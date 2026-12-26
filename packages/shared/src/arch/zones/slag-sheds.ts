import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import {
  age,
  block,
  catwalk,
  cowl,
  doorset,
  hopper,
  legIron,
  off,
  pilasters,
  plinth,
  rivets,
  site,
  strip,
} from './slag-kit';
/** SINTER SHED: long brick hall leaning on the east screen under one steep
 * roof, a raised louvred monitor along its spine, a drive-through bay to the
 * sunken yard and a square hoist tower at its south end. */
export function sinterShed(k: LevelKit): void {
  const a = site(k, {
    id: 'slag-sinter-shed',
    name: 'SINTER SHED / RAISED MONITOR',
    x: 18.5,
    z: -61,
    w: 21,
    d: 48,
    h: 24,
    roof: 'pitched',
    damage: 0.5,
  });
  const north = block(
      a,
      'north-hall',
      [20.4, 28.4],
      [0, 7],
      [-84.4, -69.5],
      'brick',
      0.97,
    ),
    south = block(
      a,
      'south-hall',
      [20.4, 28.4],
      [0, 7],
      [-56.5, -40.4],
      'brick',
      1.05,
    ),
    upper = block(
      a,
      'upper-hall',
      [15.5, 28.8],
      [6.6, 13],
      [-84.4, -40.2],
      'brickSoot',
      1.35,
    ),
    gable = block(
      a,
      'north-gable',
      [8.2, 20.4],
      [0, 13],
      [-84.4, -82],
      'brick',
      0.97,
    );
  a.mass('main-roof', 'shedW', 22.4, 13, -62.3, 13.8, 6.4, 45.6, 'slate');
  // Monitor on the slope, patched at mid length.
  const mon = block(
    a,
    'monitor',
    [17.4, 23],
    [15, 21.4],
    [-78, -46],
    'corrugatedDark',
    1.28,
  );
  a.mass('monitor-roof', 'prismZ', 20.2, 21.4, -62, 7, 2.4, 33, 'iron');
  const m = mon.right;
  m.trim(0, 17.9, 32, 0.26, 0.2, 'iron', { tier: 0 });
  m.trim(0, 21, 32, 0.4, 0.3, 'iron', { tier: 0 });
  for (const [i, u] of m.bays(32, 4).entries()) {
    m.window(
      u,
      18.3,
      3.2,
      2.5,
      (
        [
          'louvre',
          'louvre',
          'gridBroken',
          'louvre',
          'void',
          'grid',
          'louvre',
          'louvre',
        ] as const
      )[i]!,
    );
    m.trim(u - 2, 17.6, 0.3, 3.6, 0.2, 'iron');
  }
  age(m, [
    ['soot', 2, 19.6, 6, 1.8],
    ['soot', -9, 19.4, 5, 2],
  ]);
  strip(mon.front, 0, 18.4, ['sash', 'sashBroken', 'sash'], 1.1, 1.9, 0.4);
  strip(mon.back, 0, 18.4, ['louvre', 'louvre'], 1.8, 1.9, 0.4);
  // Roof lights, patches and purlins showing where slates have slid.
  const slope = 6.4 / 13.8,
    onRoof = (x: number) => 13 + (29.3 - x) * slope;
  for (const [z, w, finish, tone] of [
    [-75, 4, 'corrugated', 1.08],
    [-64, 3, 'rust', 1.22],
    [-50, 5, 'corrugated', 0.94],
  ] as const)
    a.trim('box', 26, onRoof(26) - 0.02, z, 5, 0.1, w, finish, {
      rz: -Math.atan(slope),
      tier: 0,
      tone,
    });
  for (const z of [-80.5, -69.5, -57, -43])
    a.quad(
      26,
      onRoof(26) + 0.09,
      z,
      4.4,
      2.4,
      Math.PI / 2,
      'window',
      { tilt: -Math.PI / 2 + Math.atan(slope) },
      { tile: 'skylight' },
    );
  for (const z of [-80.6, -43.4]) cowl(a, 18.4, 17.4, z, 1.9);
  a.trim('box', 29.2, 12.7, -62.3, 0.4, 0.4, 45.8, 'iron', { tier: 0 });
  // East elevation: two brick halls either side of the drive-through.
  for (const h of [north, south]) {
    const f = h.right;
    pilasters(
      f,
      h === north ? [-7, -2.3, 2.4, 7] : [-7.6, -3.8, 3.4, 7.6],
      [0, 7],
      0.9,
      0.3,
      'brickSoot',
      'concreteDark',
    );
    plinth(f, h.d, 0.9, 0.12, [h === north ? [4.7, 3.2] : [-0.2, 2.2]]);
  }
  north.right.opening(-4.6, 1.8, 2.6, 2.8, 'grid', {
    arched: true,
    frame: 'concrete',
  });
  north.right.opening(0, 1.8, 2.6, 2.8, 'bricked', {
    arched: true,
    frame: 'concrete',
  });
  north.right.window(4.7, 0, 3.2, 3.8, 'shutter');
  north.right.trim(4.7, 3.8, 3.9, 0.4, 0.3, 'trim');
  north.right.trim(4.7, 4.5, 4.2, 0.14, 1.3, 'corrugatedDark', { tier: 0 });
  south.right.opening(5.5, 1.8, 2.4, 2.8, 'gridBroken', {
    arched: true,
    frame: 'concrete',
  });
  south.right.window(-0.2, 0, 2.2, 2.8, 'steelDoor');
  doorset(south.right, -0.2, 2.2, 2.8);
  south.right.trim(-0.2, 2.8, 2.9, 0.32, 0.3, 'trim');
  south.right.trim(-0.2, 3.3, 3.6, 0.14, 1.3, 'corrugatedDark', { tier: 0 });
  south.right.opening(-5.7, 1.8, 2.4, 2.8, 'gridBroken', {
    arched: true,
    frame: 'concrete',
  });
  const e = upper.right;
  e.trim(0, 6.6, 44.2, 0.5, 0.3, 'concreteDark', { tier: 0 });
  e.trim(0, 12.3, 44.2, 0.7, 0.34, 'concreteDark', { tier: 0 });
  for (const u of [-21.6, -15.6, -9.8, -5.8, 7.2, 12, 16.8, 21.6])
    e.trim(u, 7.1, 0.9, 5.2, 0.26, 'brick', { tier: 0, tone: 1.08 });
  for (const [u, tile] of [
    [-18.6, 'grid'],
    [-12.7, 'gridBroken'],
    [9.6, 'grid'],
    [14.4, 'louvre'],
    [19.2, 'gridBroken'],
  ] as const)
    e.opening(u, 8, 3, 3, tile, { frame: 'trim' });
  // Over the bay: steel lintel girder and a ribbon of glazing.
  e.trim(0.7, 6.7, 13, 1.1, 0.36, 'plate', { tier: 0, tone: 0.81 });
  for (const y of [6.85, 7.55]) rivets(off(e, 0.35), [-5.6, 7], y, 42);
  e.window(0.7, 8.4, 10.6, 2.6, 'ribbon');
  for (const u of [-4.6, -1.9, 0.7, 3.3, 6])
    e.trim(u, 8.2, 0.24, 3, 0.16, 'iron');
  e.text(0.7, 11.2, 9.6, 1.05, 'SINTER SHED');
  age(e, [
    ['soot', -12.7, 10.2, 4, 2.4],
    ['soot', 0.7, 8.2, 12, 4],
    ['streakA', 9.6, 7.1, 3.8, 0.7],
    ['rustStreak', 14.4, 7.1, 3.4, 0.7],
    ['streakB', -18.6, 7.1, 4, 0.7],
  ]);
  age(north.right, [
    ['scorch', 0, 1.2, 3.6, 3.6],
    ['damp', -4.65, 0.9, 3.6, 0.7],
  ]);
  age(south.right, [
    ['soot', 5.5, 4.2, 3.2, 2.6],
    ['damp', -5.7, 0.9, 2.8, 0.7],
    ['bills', 1.7, 1.3, 0.8, 1.2],
  ]);
  // South end, beside the hoist tower.
  const g = upper.front;
  g.trim(0, 12.3, 13.4, 0.7, 0.34, 'concreteDark', { tier: 0 });
  g.trim(0, 6.6, 13.4, 0.5, 0.3, 'concreteDark', { tier: 0 });
  for (const u of [-5.2, 0.4, 6])
    g.trim(u, 7.1, 0.9, 5.2, 0.26, 'brick', { tier: 0 });
  g.opening(-2.4, 8, 3, 3, 'gridBroken', { frame: 'concrete' });
  g.opening(3.2, 8, 3, 3, 'louvre', { frame: 'concrete' });
  south.front.window(0, 0, 3.4, 3.8, 'shutter');
  south.front.trim(0, 3.8, 4.1, 0.4, 0.3, 'trim');
  south.front.trim(0, 4.6, 5, 0.14, 1.5, 'corrugatedDark', { tier: 0 });
  for (const u of [-3.4, 3.4])
    south.front.trim(u, 0, 0.9, 6.6, 0.3, 'brickSoot', { tier: 0 });
  age(g, [
    ['soot', 3.2, 10, 4.4, 2.6],
    ['streakA', -2.4, 7.1, 3.6, 0.7],
  ]);
  south.front.decal(2.2, 0, 2.4, 3, 'streakB');
  // Columns and jack arches of the drive-through.
  for (const x of [20.9, 27.9])
    for (const z of [-65.2, -60.8]) {
      a.box('column', x, 0, z, 0.9, 6.6, 0.9, 'plate', { tone: 0.81 });
      legIron(a, x, z, 0, 0.9);
      for (const s of [-1, 1])
        a.bar([x, 4.9, z], [x, 6.6, z + s * 1.7], 0.24, 'iron', { tier: 0 });
    }
  for (const z of [-67.6, -63, -58.4])
    a.trim('box', 22, 6.15, z, 13, 0.5, 0.34, 'iron', { tier: 0 });
  northGable(a, gable);
  hoistTower(a);
  westFace(a);
  // Walls of the drive-through and the underside over the yard.
  north.front.opening(1, 1.4, 2.2, 3, 'sashBoarded', { frame: 'concrete' });
  south.back.opening(-1, 1.4, 2.2, 3, 'bricked', { frame: 'concrete' });
  south.back.decal(1.6, 0, 3, 4, 'soot');
  hopper(a, 17.6, 3.6, -57.6, 3.2, 3, 3.4, 'plate', 0.74);
  hopper(a, 17.6, 3.6, -51.4, 3.2, 3, 3.4, 'plate', 0.68);
  for (const z of [-83.4, -77, -70.4, -55.6, -48.4, -41.2])
    a.bar([15.6, 3.6, z], [20.3, 6.5, z], 0.26, 'iron', { tier: 0 });
  // Back of the drive-through: ribs and an ash main on the screen wall.
  const back = a.at(12, 0, -62).face('right', 3.5);
  for (let u = -18; u <= 18; u += 3.6)
    back.trim(u, 0, 0.8, 6.4, 0.3, 'brickSoot', { tone: 1.2 });
  a.pipe(
    [
      [15.85, 4.6, -80],
      [15.85, 4.6, -44],
    ],
    0.5,
    'rust',
    { joint: 5 },
  );
  for (const u of [-1.8, 5.4]) {
    back.window(u, 0.5, 1.8, 2.4, 'steelDoor');
    back.decal(u, 2.4, 2.8, 3.4, 'soot');
  }
  undercroftEast(a);
}
/** Asymmetric north gable towards the main route. */
function northGable(a: Arch, gable: ReturnType<typeof block>) {
  const n = a.at(18.5, 0, -62.4).face('back', 22);
  // u runs west from x = 18.5.
  plinth(n, 20, 1, 0.14, [[4.6, 3.2]]);
  for (const u of [-9.5, -4.4, 2, 7.2, 9.8]) {
    n.trim(u, 0, 1, 12.6, 0.3, 'brickSoot', { tier: 0 });
    n.trim(u, 0, 1.4, 1.2, 0.34, 'concreteDark');
  }
  n.trim(0, 6.6, 20.6, 0.5, 0.26, 'concreteDark', { tier: 0 });
  n.trim(0, 12.4, 20.8, 0.6, 0.36, 'concreteDark', { tier: 0 });
  // Tall furnace-hall window, blown out, beside a bricked arch and a door.
  n.opening(-1.2, 1.9, 4, 3, 'gridBroken', {
    arched: true,
    frame: 'concrete',
    proud: 0.2,
  });
  n.opening(-6.9, 2, 2.6, 2.6, 'bricked', { arched: true, frame: 'concrete' });
  n.window(4.6, 0, 3.2, 3.8, 'plankDoor');
  doorset(n, 4.6, 3.2, 3.8);
  n.trim(4.6, 3.8, 4, 0.4, 0.34, 'trim');
  n.trim(4.6, 4.6, 4.4, 0.14, 1.5, 'corrugatedDark', { tier: 0 });
  strip(n, 4.6, 8.2, ['sash', 'sashBroken', 'sash'], 1, 2.4, 0.4, 'trim');
  strip(n, -1.2, 8, ['louvre', 'louvre'], 2, 2.8, 0.4, 'trim');
  n.opening(-6.9, 8, 2, 2.6, 'sashBoarded', { frame: 'trim' });
  age(n, [
    ['soot', -1.2, 5.6, 5.6, 6.6],
    ['streakA', -6.9, 5, 3.4, 3.2],
    ['rustStreak', 4.6, 5, 4.6, 3.2],
    ['damp', 8.5, 1, 1.6, 1.2],
  ]);
  gable.c.box('gable-parapet', -2.2, 13, -0.2, 7.4, 2.4, 1.6, 'brick', {
    tone: 0.97,
  });
  gable.c.box('gable-coping', -2.2, 15.4, -0.2, 7.9, 0.4, 2.1, 'concreteDark');
  gable.c
    .face('back', 1)
    .opening(2.2, 13.5, 1.4, 1.2, 'void', { frame: 'concrete', sill: false });
}
/** Square brick hoist tower that finishes the east screen towards the route. */
function hoistTower(a: Arch) {
  const t = block(a, 'hoist', [8, 16], [0, 19], [-42, -36.8], 'brick', 1.01);
  const head = block(
    a,
    'hoist-head',
    [7.7, 16.3],
    [19, 23],
    [-42.2, -36.5],
    'brickSoot',
    1.22,
  );
  a.mass('hoist-cap', 'prismX', 12, 23, -39.35, 9.2, 1.2, 6.6, 'slate');
  const s = t.front;
  pilasters(s, [-3.5, 3.5], [0, 19], 1, 0.3, 'brickSoot', 'concreteDark');
  s.window(0, 0, 3, 3.6, 'shutter');
  doorset(s, 0, 3, 3.6);
  s.trim(0, 3.6, 3.7, 0.4, 0.34, 'trim');
  s.trim(0, 4.6, 4.6, 0.14, 1.6, 'corrugatedDark', { tier: 0 });
  // One tall recess with a door at every hoist landing.
  for (const [y, tile] of [
    [6, 'plankDoor'],
    [10.2, 'sashBoarded'],
    [14.4, 'plankDoor'],
  ] as const) {
    s.window(0, y, 1.7, 2.7, tile);
    s.trim(0, y + 2.7, 2.3, 0.3, 0.2, 'trim');
    s.trim(0, y - 0.16, 2.4, 0.16, 0.7, 'iron', { tier: 0 });
  }
  s.text(0, 17.4, 5.6, 1.1, 'HOIST 2');
  head.front.window(0, 19.9, 2.4, 2.2, 'louvre');
  head.front.trim(0, 22.5, 8.6, 0.5, 0.4, 'concreteDark', { tier: 0 });
  a.trim('box', 12, 22.2, -35.4, 0.36, 0.46, 3, 'iron', { tier: 0 });
  a.bar([12, 22.2, -34.4], [12, 17.6, -34.4], 0.07, 'iron');
  a.trim('box', 12, 17, -34.4, 0.4, 0.6, 0.4, 'rust');
  age(s, [
    ['streakA', -2, 9, 2.2, 9],
    ['rustStreak', 1.2, 3, 2, 3],
    ['damp', 2.6, 0, 2.4, 2],
  ]);
  // The shed roof buries the north half of the east side.
  for (const [f, u] of [
    [t.right, -1],
    [t.left, 0],
  ] as const) {
    for (const y of [3, 9, 14.4])
      f.opening(u, y, 1.3, 2.4, y === 9 ? 'bricked' : 'sash', {
        frame: 'concrete',
      });
    f.trim(0, 18.4, 5.3, 0.6, 0.3, 'concreteDark', { tier: 0 });
    f.decal(u, 3, 2.6, 6, 'streakB');
  }
}
/** West face of the east screen, over the sunken yard: arcaded brick with a
 * hoist walkway and downpipes. */
function westFace(a: Arch) {
  const f = a.at(12, 0, -62).face('left', 3.5);
  // u runs south from z = -62.
  for (const u of [-19.4, -13, -6.6, -0.2, 6.2, 12.6, 19.2]) {
    f.trim(u, 0, 1, 18.6, 0.32, 'brickSoot', { tier: 0 });
    f.trim(u, 18.1, 1.4, 0.6, 0.42, 'concreteDark', { tier: 0 });
  }
  for (const [i, u] of [-16.2, -9.8, -3.4, 3, 9.4, 15.9].entries()) {
    f.shape('archRing', u, 14.6, 5.6, 2.8, 0.26, 'brick', { tone: 1.28 });
    if (i !== 2 && i !== 4)
      f.opening(
        u,
        8.6,
        2.6,
        4.6,
        (
          [
            'sash',
            'sashBroken',
            'sash',
            'bricked',
            'sash',
            'sashBoarded',
          ] as const
        )[i]!,
        { frame: 'concrete' },
      );
    f.decal(u, i % 2 ? 2 : 4.6, 3.6, 6, i % 2 ? 'streakA' : 'rustStreak');
  }
  f.window(-3.4, 9, 3.6, 3.8, 'louvre');
  f.decal(-3.4, 12, 5, 6, 'soot');
  f.trim(0, 18.7, 40, 0.5, 0.4, 'concreteDark', { tier: 0 });
  // Broken parapet above the wall head.
  for (const [u, w, h] of [
    [-16, 7, 1.7],
    [-7.5, 5, 1],
    [14, 9, 2.1],
  ] as const) {
    f.trim(u, 21.9, w, h, 0.3, 'brickSoot', { tier: 0 });
    f.trim(u, 21.9 + h, w + 0.4, 0.26, 0.4, 'concreteDark', { tier: 0 });
  }
  catwalk(f, [-12.6, 6], 6);
  a.pipe(
    [
      [8.38, 0.2, -76.4],
      [8.38, 21.4, -76.4],
    ],
    0.3,
    'iron',
  );
}
function undercroftEast(a: Arch) {
  for (const [z, x1] of [
    [-74.4, 15.3],
    [-68.6, 13.7],
    [-62.8, 13.7],
    [-57, 15.3],
    [-51.2, 15.3],
    [-45.6, 15.3],
  ] as const)
    a.box('pier', (x1 + 8.7) / 2, -3, z, x1 - 8.7, 3, 1.2, 'brickSoot');
  a.box('landing-pier', 19.4, -3, -62.6, 0.8, 2.7, 3, 'concrete');
  a.box('landing', 17, -0.3, -63.1, 6, 0.3, 3, 'concrete');
}
