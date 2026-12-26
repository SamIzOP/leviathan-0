import type { LevelKit } from '../../level-kit';
import type { Arch, Turn } from '../builder';
import type { FinishName } from '../finishes';
import { wallFrame } from '../registry';
import {
  blindArch,
  corbels,
  cornice,
  course,
  disc,
  downpipe,
  hoop,
  ladder,
  quoins,
  rake,
  railing,
  spoke,
  type Block,
} from './entrance-kit';
/** Attached frontages on the four edges of the district. Each stretch is the
 * front of a different building, so no wall repeats a module. In every frame
 * z = 0 is the wall face, x runs to the viewer's right. */
export function entranceWalls(k: LevelKit): void {
  const wall = (id: string, x: number, z: number, turn: Turn) =>
    wallFrame(k, `ravel-${id}`, 'entrance', x, z, turn);
  patternStore(wall('pattern-store', -44.9, 1.5, 0));
  pipeWall(wall('pipe-wall', -28.6, 1.5, 0));
  bellGable(wall('bell-gable', 28.4, 1.5, 0));
  fanWall(wall('fan-wall', 46.2, 1.5, 0));
  gatePortal(wall('west-portal', -58.5, 10, 1));
  machineShop(wall('machine-shop', -58.5, 66.2, 1));
  sealGate(wall('seal-gate', 0, 86, 2));
  coreOvens(wall('core-ovens', -45, 86, 2));
}
/** Backing block with the wall behind it hidden to `h`. */
export const block = (
  a: Arch,
  x: number,
  w: number,
  h: number,
  d: number,
  tone: number,
  finish: FinishName = 'brick',
): Block => {
  a.box('front', x, 0, d / 2, w, h, d, finish, { tone });
  return { x, z: d / 2, w, d };
};
/** Upper part standing astride the wall head, `front` metres forward of it. */
export const attic = (
  a: Arch,
  x: number,
  y: number,
  w: number,
  h: number,
  front: number,
  tone: number,
  finish: FinishName = 'brick',
): Block => {
  const d = front + 2.8,
    z = (front - 2.8) / 2;
  a.box('attic', x, y, z, w, h, d, finish, { tone });
  return { x, z, w, d };
};
/** Four-storey store: giant arches, a stack of loading doors under a timber
 * hoist cabin and a crow-stepped centre. */
function patternStore(a: Arch) {
  const w = 16.4,
    d = 1.3,
    b = block(a, 0, w, 25, d, 0.56),
    f = a.face('front', d);
  course(a, b, 0, 1.4, 0.15, 'concreteDark', { tone: 0.85 });
  for (const [i, u] of [-7.6, -2.75, 2.75, 7.6].entries()) {
    f.mass('pier', 'box', u, 0, 1.1, 21.6, 0.65, 'brick', { tone: 0.74 });
    const p = a.face('front', d + 0.65);
    p.trim(u, 0, 1.3, 1.8, 0.12, 'concreteDark');
    p.trim(u, 6.2 + (i % 2) * 0.6, 1.24, 0.35, 0.08, 'trim', { tone: 0.8 });
    p.trim(u, 20.4, 1.4, 0.5, 0.16, 'trim', { tone: 0.85 });
  }
  // Outer bays: three storeys of lights in one tall arch each.
  const tiles = [
    ['gridBroken', 'grid', 'bricked', 'sashBoarded'],
    ['bricked', 'gridBroken', 'grid', 'louvre'],
  ] as const;
  for (const [i, u] of [-5.17, 5.17].entries()) {
    blindArch(f, u, 2, 3, 16.2, {
      tone: 0.42,
      frame: 'brickPale',
      frameTone: 0.8,
    });
    const g = a.face('front', d + 0.05);
    for (const [j, tile] of tiles[i]!.entries()) {
      const y = 2.6 + j * 4.1;
      g.window(u, y, 2.4, 2.4, tile);
      g.trim(u, y - 0.22, 2.7, 0.22, 0.2, 'trim', { tone: 0.85 });
      g.trim(u, y + 2.4, 2.7, 0.3, 0.14, 'trim', { tone: 0.8 });
      if (j % 2 === i) g.decal(u, y - 1.7, 2.6, 1.5, 'rustStreak');
    }
  }
  // Centre bay: wagon door, then a loading door on every floor.
  f.window(0, 0.1, 3.6, 3.9, 'shutter', { out: 0.17 });
  for (const e of [-1, 1])
    f.trim(e * 1.95, 0, 0.36, 4, 0.33, 'iron', { tone: 0.9 });
  f.trim(0, 4, 4.3, 0.6, 0.3, 'plate', { tone: 0.8 });
  for (const [j, y] of [6, 10.2, 14.4].entries()) {
    f.window(0, y, 1.9, 2.7, j === 1 ? 'void' : 'plankDoor', { out: 0.03 });
    f.trim(0, y - 0.3, 2.9, 0.3, 0.6, 'timber', { tier: 0, tone: 0.8 });
    f.trim(0, y + 2.7, 2.5, 0.4, 0.2, 'trim', { tone: 0.85 });
    for (const e of [-1, 1])
      f.trim(e * 1.1, y, 0.3, 2.7, 0.14, 'trim', { tone: 0.75 });
    f.decal(0, y - 2.6, 2.6, 2.2, j ? 'streakA' : 'rustStreak');
  }
  // Hoist cabin on raking struts, hook and fall still hanging.
  a.box('hoist-cabin', 0, 18.2, d + 1.05, 3.2, 3.6, 2.1, 'timber', {
    tone: 0.7,
  });
  a.trim('prismZ', 0, 21.8, d + 1.05, 4, 1.5, 2.7, 'slate', { tier: 0 });
  for (const e of [-1, 1])
    a.bar([e * 1.35, 18.2, d + 1.9], [e * 1.35, 16.1, d], 0.26, 'timber', {
      tier: 0,
    });
  a.face('front', d + 2.1).window(0, 18.6, 1.8, 2.2, 'louvre');
  a.bar([0, 18.2, d + 1.6], [0, 8.6, d + 1.6], 0.06, 'iron');
  a.trim('box', 0, 8.1, d + 1.6, 0.4, 0.6, 0.25, 'rust');
  f.trim(0, 22.4, w, 0.3, 0.25, 'trim', { tier: 0, tone: 0.8 });
  f.text(-5, 22.95, 5.4, 1.1, 'PATTERNS', { tone: 1.3 });
  const top = attic(a, 0, 25, w, 1.2, d, 0.54);
  cornice(a, top, 24.6, 0.6, 'trim', 0.85);
  for (const [sw, y, h] of [
    [9.4, 26.2, 1.6],
    [6.4, 27.8, 1.5],
    [3.4, 29.3, 1.4],
  ] as const) {
    a.box('crow', 0, y, 0.5, sw, h, 1.5, 'brick', { tone: 0.67 });
    course(
      a,
      { x: 0, z: 0.5, w: sw, d: 1.5 },
      y + h - 0.12,
      0.26,
      0.14,
      'trim',
    );
  }
  hoop(a.face('front', 1.25), 0, 27.9, 0.85, 0.2, 'trim');
  const pier = a.face('front', d + 0.65);
  pier.decal(-2.75, 7.4, 1.05, 6, 'crack');
  downpipe(pier, 7.6, 0, 20.3);
  a.stain(0, 0, d + 1.6, 6, 3, 'oilA');
}
/** Service wall between store and gatehouse: steam mains on brackets, a patched
 * sheet cladding, a flue and north lights over the top. */
function pipeWall(a: Arch) {
  const w = 15.8,
    d = 0.5,
    b = block(a, 0, w, 25, d, 0.8, 'brickSoot'),
    f = a.face('front', d);
  course(a, b, 0, 1.1, 0.12, 'concreteDark');
  f.trim(0, 12.6, w, 12, 0.14, 'corrugated', { tier: 0, tone: 0.7 });
  f.trim(0, 12.2, w, 0.4, 0.3, 'steel', { tier: 0 });
  f.trim(-3.4, 16.4, 4.2, 4.6, 0.2, 'rust', { tier: 0, tone: 0.85 });
  f.trim(4.9, 13.2, 2.8, 3.8, 0.2, 'corrugatedDark', { tier: 0 });
  f.window(0.6, 17.4, 2.6, 3.2, 'void', { out: 0.15 });
  for (const y of [18.3, 19.4]) f.trim(0.6, y, 2.6, 0.14, 0.2, 'rust');
  for (const u of [-7.6, -2.6, 2.6, 7.6])
    f.trim(u, 1.1, 0.4, 23.6, 0.26, 'steel', { tier: 0, tone: 0.75 });
  for (const u of [-5.2, 0]) {
    f.opening(u, 2.6, 2.6, 2.6, u ? 'grid' : 'gridBroken', {
      frame: 'concrete',
    });
    f.decal(u, 1, 3, 1.5, 'streakA');
  }
  // Two steam mains cross the wall; one drops to the valve set.
  a.pipe(
    [
      [-7.8, 7.4, 1.25],
      [7.8, 7.4, 1.25],
    ],
    0.8,
    'rust',
    { tier: 0, joint: 4 },
  );
  a.pipe(
    [
      [-7.8, 9, 1.1],
      [3.2, 9, 1.1],
      [3.2, 3.2, 1.1],
      [3.2, 0.9, 1.1],
    ],
    0.42,
    'steelPale',
    { tone: 0.7 },
  );
  for (const u of [-6.6, -2.6, 1.6, 6.2]) {
    a.trim('box', u, 6.75, 0.95, 0.24, 0.24, 1.4, 'iron');
    a.bar([u, 6.8, 1.6], [u, 5.5, 0.5], 0.14, 'iron');
    a.trim('box', u, 8.55, 0.85, 0.2, 0.2, 1, 'iron');
    f.decal(u, 3, 1.4, 3.8, 'rustStreak', { out: 0.06 });
  }
  a.model('valves', 'valve-station', 3.2, 0, 1.15);
  // Boiler flue standing against the wall, stayed at the head.
  a.mass('flue', 'cylinder', 6.1, 0, 1.5, 1.5, 30.6, 1.5, 'rust', {
    tone: 0.8,
  });
  a.box('flue-base', 6.1, 0, 1.5, 2.1, 1.6, 2.1, 'brickSoot');
  for (const y of [10.8, 17.4, 24])
    a.trim('cylinder', 6.1, y, 1.5, 1.8, 0.35, 1.8, 'iron', { tier: 0 });
  a.trim('cone', 6.1, 31.3, 1.5, 2.3, 0.9, 2.3, 'iron', { tier: 0 });
  for (const e of [-0.5, 0.5])
    a.bar([6.1 + e, 30.4, 1.5], [6.1 + e, 31.5, 1.5], 0.1, 'iron');
  f.decal(5.8, 19.5, 3.4, 5, 'soot', { out: 0.24 });
  // North lights along the wall head, uneven because one was rebuilt.
  for (const [x, sw, h] of [
    [-5.3, 5, 3],
    [-0.3, 5, 3],
    [4.3, 4.2, 2.3],
  ] as const) {
    a.mass('north-light', 'shedW', x, 25, -0.9, sw, h, 3.4, 'corrugatedDark');
    a.face('front', 0.8).trim(x, 25, sw, 0.25, 0.1, 'trim', { tier: 0 });
  }
}
/** Bell gable east of the clock tower: rose window, shouldered head and an open
 * cote with the shift bell in it. */
function bellGable(a: Arch) {
  const w = 10.4,
    d = 1.4,
    b = block(a, 0, w, 25, d, 0.8, 'brickSoot'),
    f = a.face('front', d);
  course(a, b, 0, 1.6, 0.15, 'concreteDark');
  for (const e of [-1, 1]) {
    f.mass('clasp', 'box', e * 4.5, 0, 1.4, 23.6, 0.7, 'brick', { tone: 0.7 });
    quoins(a.face('front', d + 0.7), e * 5.2, 1.8, 23, e === 1 ? -1 : 1);
    blindArch(f, e * 2, 5.6, 1.9, 5, {
      tone: 0.42,
      frame: 'trim',
      proud: 0.24,
    });
    a.face('front', d + 0.05).window(
      e * 2,
      6,
      1.5,
      4.4,
      e < 0 ? 'sashBroken' : 'sash',
    );
    f.decal(e * 2, 3.8, 2.2, 1.8, 'streakA');
  }
  // Chapel door for the shift prayer, long since boarded.
  f.window(0, 0.15, 2, 3, 'plankDoor', { out: 0.17 });
  for (const e of [-1, 1])
    f.trim(e * 1.2, 0, 0.42, 3.1, 0.34, 'trim', { tone: 0.8 });
  rake(a, [-1.9, 3.3], [0, 4.5], d + 0.2, 0.32, 0.6, 'trim');
  rake(a, [1.9, 3.3], [0, 4.5], d + 0.2, 0.32, 0.6, 'trim');
  f.trim(0, 3.05, 3.6, 0.3, 0.4, 'trim');
  // Rose window.
  disc(f, 0, 17.2, 2.6, 0.08, 'iron', { tier: 1, tone: 0.32 });
  hoop(f, 0, 17.2, 3, 0.34, 'trim', { tone: 0.9 });
  hoop(f, 0, 17.2, 1, 0.24, 'trim', { tone: 0.8 });
  for (let i = 0; i < 8; i++)
    if (i !== 3)
      spoke(f, 0, 17.2, (i * Math.PI) / 4, 1.7, 0.2, 1.7, 0.2, 'trim', {
        tier: 0,
        tone: 0.8,
      });
  f.decal(0, 11.4, 5, 3.4, 'streakA');
  f.trim(0, 13.2, 7.6, 0.35, 0.24, 'trim', { tier: 0, tone: 0.85 });
  corbels(f, 0, 21.8, 7.6, 1.1, 0.5, 1.1, 'trim');
  // Shoulders and cote.
  const s = attic(a, 0, 25, 9.4, 1.4, d, 0.6);
  course(a, s, 26.3, 0.28, 0.16, 'trim');
  a.box('shoulder', 0, 26.4, 0.4, 6.4, 1.3, 1.8, 'brick', { tone: 0.72 });
  course(a, { x: 0, z: 0.4, w: 6.4, d: 1.8 }, 27.6, 0.28, 0.14, 'trim');
  for (const e of [-1, 1])
    a.box('cote-pier', e * 1.45, 27.7, 0.4, 0.8, 2.9, 1.4, 'brick', {
      tone: 0.72,
    });
  a.box('cote-head', 0, 30.6, 0.4, 3.9, 0.6, 1.6, 'trim', { tone: 0.9 });
  a.mass('cote-roof', 'prismZ', 0, 31.2, 0.4, 4.3, 1.9, 2, 'slate');
  a.bar([-1.1, 30.2, 0.4], [1.1, 30.2, 0.4], 0.2, 'timber', { tier: 0 });
  a.trim('frustum:0.55', 0, 28.7, 0.4, 1.3, 1.4, 1.3, 'rust', { tier: 0 });
  a.trim('ball', 0, 28.45, 0.4, 0.3, 0.4, 0.3, 'iron');
}
/** Behind the boiler house: a rendered fan loft over soot-black brick. */
function fanWall(a: Arch) {
  const w = 24.4,
    d = 0.7,
    b = block(a, 0, w, 25.4, d, 0.75, 'brickSoot'),
    f = a.face('front', d);
  course(a, b, 0, 1.2, 0.12, 'concreteDark');
  f.trim(0, 13.4, w, 10.4, 0.12, 'render', { tier: 0, tone: 0.62 });
  f.trim(0, 13, w, 0.45, 0.3, 'trim', { tier: 0, tone: 0.8 });
  const g = a.face('front', d + 0.12);
  for (const [i, u] of [-10, -6.6, -1.8, 1.6, 8.6].entries()) {
    g.opening(
      u,
      16,
      2.2,
      3.6,
      (['louvre', 'louvre', 'grid', 'louvre', 'bricked'] as const)[i]!,
      {
        proud: 0.2,
      },
    );
    if (i !== 3) g.decal(u, 13.2, 2.8, 2.6, i % 2 ? 'streakA' : 'rustStreak');
  }
  // The last pier stands 0.1 clear of the coal wall's face in the corner.
  for (const u of [-12, -4.2, 5, 11.9])
    f.trim(u, 1.2, 0.6, 23.6, 0.33, 'brickSoot', { tier: 0, tone: 0.78 });
  g.decal(5.2, 19.6, 5, 4.4, 'spall');
  cornice(a, b, 24.6, 0.55, 'trim', 0.8);
  // Two extract stacks on the wall head.
  for (const [x, h] of [
    [-9, 3.4],
    [2, 2.6],
  ] as const) {
    a.box('fan-stack', x, 25.4, -0.9, 2.6, h, 2.4, 'corrugated', { tone: 0.8 });
    a.trim('pyramid', x, 25.4 + h, -0.9, 3.2, 1, 3, 'corrugatedDark', {
      tier: 0,
    });
  }
  f.decal(-4, 6, 3, 7, 'soot');
}
/** Portal round gate-01: unequal pylons, a riveted lintel and a blind arch.
 * Local x runs north here; the opening is x -5..5 below y 7. */
function gatePortal(a: Arch) {
  const pylons = [
    { x: 6.75, w: 3.3, h: 27.4, d: 2.6 },
    { x: -7.4, w: 4.4, h: 30.2, d: 3 },
  ];
  for (const { x, w, h, d } of pylons) {
    const b: Block = { x, z: d / 2, w, d };
    a.box('pylon', x, 0, d / 2, w, 25, d, 'brick', { tone: 0.72 });
    a.box('pylon-head', x, 25, (d - 2.6) / 2, w, h - 25, d + 2.6, 'brick', {
      tone: 0.7,
    });
    course(a, b, 0, 1.8, 0.16, 'concreteDark', { tone: 0.9 });
    course(a, b, 1.8, 0.3, 0.08, 'trim', { tone: 0.8 });
    for (const y of [4.4, 9.6, 18.2])
      course(a, b, y, 0.45, 0.12, 'trim', { tone: 0.85 });
    const f = a.face('front', d);
    blindArch(f, x, 11, w * 0.42, 4.6, {
      tone: 0.4,
      frame: 'trim',
      proud: 0.2,
    });
    a.face('front', d + 0.06).window(
      x,
      11.4,
      w * 0.34,
      3.6,
      x > 0 ? 'sash' : 'sashBroken',
    );
    f.decal(x, 5, w * 0.8, 4.4, x > 0 ? 'streakA' : 'rustStreak');
    f.decal(x, 12.4, w * 0.8, 5.6, 'streakA', { out: 0.06 });
    const top: Block = { x, z: (d - 2.6) / 2, w, d: d + 2.6 };
    corbels(f, x, h - 2.1, w, 0.85, 0.4, 1, 'trim');
    cornice(a, top, h - 0.9, 0.55);
    a.mass(
      'pylon-cap',
      'pyramid',
      x,
      h - 0.03,
      top.z,
      w + 0.4,
      2.6,
      d + 2.8,
      'slate',
    );
  }
  // Lintel: twin plate girders with stiffeners, over the full opening.
  const f = a.face('front', 0);
  a.box('lintel', 0, 7.1, 0.7, 10.2, 1.7, 1.4, 'plate', { tone: 0.75 });
  const g = a.face('front', 1.4);
  for (const y of [7.1, 8.55])
    g.trim(0, y, 10.2, 0.25, 0.22, 'iron', { tier: 0 });
  for (const u of g.bays(10, 1.25)) g.trim(u, 7.3, 0.14, 1.3, 0.16, 'iron');
  g.decal(0, 7.15, 9, 1.5, 'rustStreak', { out: 0.18 });
  g.decal(-3, 7.15, 3, 1.4, 'hazard', { out: 0.17, tone: 0.7 });
  // Relieving arch and name tablet above.
  f.trim(0, 8.8, 9.8, 16.2, 0.4, 'brickSoot', { tier: 0, tone: 0.8 });
  const h = a.face('front', 0.4);
  h.shape('archFill', 0, 9.6, 8, 4, 0.08, 'iron', { tone: 0.42 });
  h.shape('archRing', 0, 9.6, 9.7, 4.85, 0.6, 'trim', { tone: 0.85 });
  for (let i = 0; i < 5; i++)
    spoke(h, 0, 9.6, (i - 2) * 0.62, 2.3, 0.18, 3.4, 0.24, 'iron');
  h.trim(0, 9.3, 9.7, 0.35, 0.65, 'trim', { tier: 0, tone: 0.85 });
  h.trim(0, 15.6, 8.8, 2, 0.2, 'slate', { tier: 0, tone: 0.6 });
  h.text(0, 15.8, 8, 1.6, 'RAVEL GATE', { out: 0.25, tone: 1.2 });
  h.trim(0, 15.25, 9.2, 0.35, 0.36, 'trim', { tier: 0 });
  h.trim(0, 17.6, 9.2, 0.3, 0.36, 'trim', { tier: 0 });
  for (const u of [-3, 0, 3])
    h.opening(u, 19.2, 1.4, 2.4, u > 0 ? 'void' : 'louvre', { arched: true });
  h.decal(0, 12, 8, 3.4, 'soot', { out: 0.1 });
  const top = attic(a, 0, 25, 10.2, 0.8, 0.9, 0.56);
  cornice(a, top, 24.9, 0.5, 'trim', 0.85);
  // Warning lamps on the pylons.
  for (const x of [5.6, -5.7]) a.model('bollard', 'bollard', x, 0, 3.6);
}
/** Long machine shop behind the time office and the gate workshop: glazed bays
 * between buttresses, unequal north lights, one bay sheeted over. */
function machineShop(a: Arch) {
  const w = 39.4,
    d = 0.7,
    b = block(a, 0, w, 24.4, d, 0.72, 'concreteDark'),
    f = a.face('front', d);
  course(a, b, 0, 1.3, 0.14, 'concreteDark', { tone: 0.75 });
  const edges = [-19.2, -11.4, -4.4, 2.2, 11, 19.2];
  for (const u of edges) {
    f.mass('buttress', 'box', u, 0, 1.2, 20.6, 1, 'concrete', { tone: 0.72 });
    f.mass('buttress-cap', 'shedN', u, 20.6, 1.2, 2.4, 1, 'concrete', {
      tone: 0.8,
    });
    a.face('front', d + 1).decal(u, 0.2, 1.2, 4, 'damp');
  }
  // Bays: glazing, glazing over a wagon door, brick panel, glazing, sheeting.
  const mid = (i: number) => (edges[i]! + edges[i + 1]!) / 2,
    span = (i: number) => edges[i + 1]! - edges[i]! - 1.4;
  const glaze = (i: number, y: number, h: number, broken: boolean) => {
    const n = Math.max(2, Math.round(span(i) / 2.6)),
      pw = span(i) / n;
    for (let j = 0; j < n; j++) {
      const u = mid(i) + (j - (n - 1) / 2) * pw;
      f.window(
        u,
        y,
        pw - 0.24,
        h,
        broken === (j % 2 === 0) ? 'gridBroken' : 'grid',
      );
      if (j) f.trim(u - pw / 2, y, 0.26, h, 0.2, 'steel');
    }
    f.trim(mid(i), y - 0.35, span(i), 0.35, 0.35, 'concrete', { tier: 0 });
    f.trim(mid(i), y + h, span(i), 0.5, 0.25, 'concrete', { tier: 0 });
    f.decal(mid(i), y - 2.6, span(i) * 0.8, 2.3, 'streakA');
  };
  glaze(0, 4, 5.4, true);
  glaze(0, 11.6, 5.4, false);
  f.window(mid(1), 0.1, 4, 4.2, 'shutter', { out: 0.16 });
  for (const e of [-1, 1]) f.trim(mid(1) + e * 2.2, 0, 0.4, 4.3, 0.34, 'steel');
  f.trim(mid(1), 4.3, 5, 0.5, 0.5, 'steel');
  glaze(1, 11.6, 5.4, true);
  f.trim(mid(2), 1.3, span(2), 17, 0.12, 'brickSoot', { tier: 0, tone: 0.8 });
  a.face('front', d + 0.12).opening(mid(2), 12, 2, 3, 'louvre', {
    proud: 0.24,
  });
  f.text(mid(2), 8.2, 4.4, 1.1, 'SHOP 3', { out: 0.15, tone: 1.2 });
  glaze(3, 4, 5.4, false);
  glaze(3, 11.6, 5.4, true);
  f.trim(mid(4), 1.3, span(4), 17.4, 0.14, 'corrugated', {
    tier: 0,
    tone: 0.75,
  });
  f.trim(mid(4) + 1.2, 9.6, 3.2, 4.2, 0.22, 'rust', { tier: 0 });
  f.decal(mid(4), 2, 5, 6, 'rustStreak', { out: 0.17 });
  a.pipe(
    [
      [-19, 10.6, 1.05],
      [11.2, 10.6, 1.05],
    ],
    0.5,
    'rust',
    { tier: 0, joint: 5 },
  );
  for (const u of [-15.3, -7.9, -1.1, 6.6])
    a.trim('box', u, 10.05, 0.95, 0.2, 0.3, 0.7, 'iron');
  // Roof: five north lights of two sizes over the wall head.
  for (let i = 0; i < 5; i++) {
    const sw = edges[i + 1]! - edges[i]!,
      h = [4.2, 3.6, 2.2, 4.6, 3.4][i]!;
    a.mass(
      'north-light',
      i === 2 ? 'shedE' : 'shedW',
      mid(i),
      24.4,
      -0.9,
      sw - 0.1,
      h,
      3.8,
      i === 3 ? 'slate' : 'corrugatedDark',
    );
  }
  f.trim(0, 24, w + 0.4, 0.45, 0.45, 'trim', { tier: 0, tone: 0.75 });
}
/** Street gate behind the spawn, sealed from outside: portcullis of girders in
 * a brick arch. Local x runs west. */
function sealGate(a: Arch) {
  for (const s of [-1, 1]) {
    const b: Block = { x: s * 7.2, z: 1.2, w: 3, d: 2.4 };
    a.box('pier', b.x, 0, b.z, b.w, 26, b.d, 'brick', { tone: 0.72 });
    a.box('pier-head', b.x, 26, 0.2, b.w, s > 0 ? 2.6 : 1.2, 4.4, 'brick', {
      tone: 0.7,
    });
    course(a, b, 0, 1.6, 0.16, 'concreteDark');
    for (const y of [5, 10.4, 17])
      course(a, b, y, 0.45, 0.12, 'trim', { tone: 0.85 });
    cornice(a, { ...b, z: 0.2, d: 4.4 }, s > 0 ? 27.7 : 26.4, 0.5);
    a.trim('pyramid', b.x, s > 0 ? 28.6 : 27.27, 0.2, 3.4, 2, 4.8, 'slate', {
      tier: 0,
    });
    const f = a.face('front', 2.4);
    f.opening(b.x, 12, 1, 3, s > 0 ? 'sash' : 'bricked', { arched: true });
    f.decal(b.x, 5.4, 2.6, 4.6, 'streakA');
  }
  const f = a.face('front', 0),
    spring = 6;
  a.box('leaf', 0, 0, 0.25, 11.4, spring, 0.5, 'plate', { tone: 0.62 });
  const g = a.face('front', 0.5);
  for (const u of [-5.2, -2.6, 0, 2.6, 5.2])
    g.trim(u, 0, 0.36, spring, 0.24, 'iron', { tier: 0 });
  for (const y of [0.1, 2.9, 5.6])
    g.trim(0, y, 11.4, 0.36, 0.2, 'iron', { tier: 0 });
  g.trim(0, 1.5, 11, 0.5, 0.32, 'rust', { tier: 0 });
  g.decal(-2.6, 0.2, 5, 5, 'rustStreak', { out: 0.26 });
  g.decal(3, 0.6, 3, 3, 'cross', { out: 0.27 });
  g.decal(1.3, 3.4, 1.8, 1.8, 'bills', { out: 0.06 });
  f.trim(0, spring, 11.4, 19.6, 0.5, 'brickSoot', { tier: 0, tone: 0.9 });
  g.shape('archFill', 0, spring, 9.4, 4.7, 0.1, 'iron', {
    tier: 0,
    tone: 0.35,
  });
  g.shape('archRing', 0, spring, 11.4, 5.7, 1.4, 'brick', {
    tier: 0,
    tone: 0.72,
  });
  for (let i = 0; i < 7; i++)
    spoke(g, 0, spring, (i - 3) * 0.44, 5.2, 0.7, 1.2, 1.46, 'trim', {
      tier: 0,
      tone: 0.9,
    });
  for (const u of [-3, -1.5, 0, 1.5, 3])
    g.trim(u, spring, 0.16, Math.sqrt(4.7 ** 2 - u ** 2), 0.2, 'iron', {
      tier: 0,
    });
  g.trim(0, spring - 0.25, 11.4, 0.5, 0.6, 'plate', { tier: 0, tone: 0.8 });
  g.trim(0, 13.4, 11.4, 0.4, 0.4, 'trim', { tier: 0 });
  g.trim(0, 14.2, 9.6, 2.2, 0.2, 'slate', { tier: 0, tone: 0.6 });
  g.text(0, 14.45, 8.6, 1.72, 'RAVEL GATE', { out: 0.25, tone: 1.2 });
  corbels(g, 0, 22.4, 11.4, 1.14, 0.7, 1.2, 'trim');
  a.box('walk', 0, 23.6, 0.6, 11.4, 2.8, 1.2, 'brick', { tone: 0.7 });
  course(a, { x: 0, z: 0.6, w: 11.4, d: 1.2 }, 26.3, 0.35, 0.16, 'trim');
  for (const u of [-4.2, 0, 4.2]) {
    a.box('merlon', u, 26.6, 0.6, 2, 1.1, 1.1, 'brick', { tone: 0.7 });
    a.trim('box', u, 27.7, 0.6, 2.24, 0.25, 1.34, 'trim', { tier: 0 });
  }
}
/** South-west corner: two drying kilns with square pyramids and cowls. */
function coreOvens(a: Arch) {
  const b = block(a, 0, 26.6, 25, 0.6, 0.7, 'concreteDark');
  course(a, b, 0, 1.2, 0.1, 'concreteDark', { tone: 0.8 });
  for (const [x, w, d, h] of [
    [-6.8, 9.2, 3.4, 26.6],
    [4.4, 7.8, 2.6, 26.2],
  ] as const) {
    const f = a.face('front', d),
      kiln: Block = { x, z: d / 2, w, d };
    a.box('kiln', x, 0, d / 2, w, h, d, 'brick', { tone: 0.7 });
    course(a, kiln, 0, 1.6, 0.16, 'concreteDark');
    course(a, kiln, 8.2, 0.4, 0.16, 'trim', { tone: 0.8 });
    course(a, kiln, 17, 0.4, 0.16, 'trim', { tone: 0.8 });
    for (const e of [-1, 1])
      f.trim(x + e * (w / 2 - 0.5), 1.6, 1, h - 1.6, 0.24, 'brick', {
        tier: 0,
        tone: 0.62,
      });
    blindArch(f, x, 0.2, 3, 2.8, {
      inset: 'iron',
      tone: 0.4,
      frame: 'trim',
      proud: 0.3,
    });
    f.window(x, 0.1, 2.4, 3, x < 0 ? 'steelDoor' : 'plankDoor', { out: 0.19 });
    for (const e of x < 0 ? [-2, 0, 2] : [-1.2, 1.2])
      f.opening(x + e, 11, 0.8, 2.6, e > 0 ? 'bricked' : 'louvre', {
        arched: true,
      });
    f.opening(x, 19.6, 2.2, 2.6, 'louvre', { proud: 0.24 });
    f.decal(x, 22.4, w * 0.6, 4, 'soot');
    f.decal(x, 13.6, w * 0.5, 3.4, 'streakA', { out: 0.06 });
    course(
      a,
      { x, z: (d - 3.6) / 2, w, d: d + 3.6 },
      h - 0.2,
      0.4,
      0.4,
      'trim',
    );
    const z = (d - 3.6) / 2;
    a.mass('kiln-roof', 'pyramid', x, h + 0.2, z, w + 0.4, 5.6, d + 4, 'slate');
    a.trim('cylinder', x, h + 5, z, 1.2, 1.5, 1.2, 'timber', { tier: 0 });
    a.trim('cone', x, h + 6.4, z, 1.9, 1.3, 1.9, 'iron', { tier: 0, rx: 0.18 });
  }
  const f = a.face('front', 0.6);
  for (const u of [-12.4, 10.7]) {
    f.opening(u, 6, 1.6, 3, 'bricked', { frame: 'concrete' });
    f.opening(u, 14, 1.6, 3, u < 0 ? 'gridBroken' : 'grid', {
      frame: 'concrete',
    });
    f.decal(u, 1, 1.8, 4.4, 'damp');
  }
  // Gallery between the kilns.
  a.box('gallery', -0.85, 12.6, 1.5, 2.7, 0.3, 1.8, 'iron');
  railing(a, [-2.1, 12.9, 2.3], [0.4, 12.9, 2.3]);
  for (const x of [-1.9, 0.2])
    a.bar([x, 12.6, 2.2], [x, 11.2, 0.6], 0.14, 'iron');
  f.window(-0.85, 12.9, 1.1, 2.2, 'steelDoor');
  ladder(a, -0.85, 0.8, 3.2, 12.6);
}
