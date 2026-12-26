import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import type { FinishName, WindowTile } from '../finishes';
import { building } from '../registry';
import {
  TAU,
  archBand,
  archGlass,
  boss,
  cornice,
  drum,
  oculus,
  plinthDoor,
  roundArch,
  run,
  type P3,
} from './pumps-kit';
import { strut, pipeRun } from './pumps-pipes';
/** VALE ENGINE HOUSE, hero of the district. It straddles the pump divider:
 * giant arched bays face the west road, a second front faces the pump house,
 * and the attic, hipped roof and lantern ride above both. Local front = west,
 * local +x = south, divider at z -7.5..-14.5. */
const W = 20.4,
  FRONT = 7.5,
  PLANE = 6.7,
  SIDE = 9.5,
  STRING = 20.6,
  EAVES = 25.3,
  WALL: FinishName = 'brickPale';
export function buildEngineHouse(k: LevelKit): void {
  const b = building(k, 'pumps', {
    id: 'vale-engine-house',
    name: 'VALE ENGINE HOUSE / ITALIANATE',
    x: -11,
    z: -189.3,
    turn: 3,
    w: W,
    d: 15,
    h: 34,
    roof: 'pitched',
    hero: true,
    damage: 0.6,
  });
  body(b);
  westFront(b);
  flywheel(b);
  northSide(b);
  southSide(b);
  eastFront(b);
  attic(b);
  roof(b);
  shoring(b);
  standpipe(b.at(12.2, 0, 8));
  ground(b);
}
function body(b: Arch) {
  const rear = FRONT + 3.9;
  b.box('body', 0, 0, (3.9 - FRONT) / 2, SIDE * 2, STRING, rear, WALL);
  // The front slab is open where the flywheel runs.
  b.box('body', -6.85, 0, 5.3, 5.3, STRING, 2.8, WALL);
  b.box('body', 6.25, 0, 5.3, 6.5, STRING, 2.8, WALL);
  b.box('body', -0.6, 8.7, 5.3, 7.2, STRING - 8.7, 2.8, WALL);
  // Rock-faced base, broken only by the wheel pit.
  b.box('base', -7.25, 0, 0.15, 6, 3, FRONT * 2 + 0.3, 'concreteDark');
  b.box('base', 6.65, 0, 0.15, 7.3, 3, FRONT * 2 + 0.3, 'concreteDark');
  for (const [x, w] of [
    [-7.25, 6.24],
    [6.65, 7.5],
  ] as const) {
    b.trim('box', x, 2.8, 0.2, w, 0.4, FRONT * 2 + 0.7, 'trim', { tier: 1 });
    b.trim('box', x, 1.3, 0.2, w + 0.04, 0.12, FRONT * 2 + 0.44, 'concrete');
  }
}
/** Tall sash bay between two piers, with a roundel in the wall above. */
function giantBay(
  f: Facade,
  u: number,
  w: number,
  depth: number,
  tiles: WindowTile[],
  eye?: WindowTile,
) {
  roundArch(f, u, 3.2, 15.4, STRING, w, depth, WALL);
  archGlass(f, u, 4.6, 15.4, w, tiles);
  f.trim(u, 4.2, w * 0.86, 0.4, 0.5, 'trim', { tier: 1 });
  const g = f.arch.face(f.side, f.plane + depth);
  if (eye) oculus(g, u, 18.9, 1.5, eye, { proud: 0.3 });
  run(g, u + w * 0.3, STRING, w * 0.7, 4.4, 'streakA');
}
function westFront(b: Arch) {
  const f = b.face('front', PLANE),
    deep = FRONT - PLANE,
    out = b.face('front', FRONT);
  for (const [u, w] of [
    [-9.5, 1.4],
    [-5, 1.4],
    [3.7, 1.4],
    [8.5, 1.8],
  ] as const) {
    f.mass('pier', 'box', u, 3, w, STRING - 3, deep, WALL);
    out.trim(u, 3.2, w - 0.5, STRING - 4.2, 0.14, 'render', { tier: 0 });
    out.trim(u, 14.8, w + 0.16, 0.5, 0.22, 'trim', { tier: 1 });
    out.trim(u, 9.7, w + 0.1, 0.3, 0.2, 'trim');
  }
  giantBay(f, -7.25, 3.1, deep, ['sashBroken', 'sash', 'sashBoarded', 'sash']);
  giantBay(f, 6, 3.2, deep, ['sash', 'sash', 'sashBroken', 'sash'], 'grid');
  // Door under the south bay, beneath a stone hood on consoles.
  plinthDoor(out, 6, 1.7, 2.6, 'steelDoor', 0.44);
  out.trim(6, 2.6, 2.6, 0.28, 1.1, 'trim', { tier: 1 });
  for (const [u, w] of [
    [-7.25, 2.5],
    [7.75, 1.2],
  ] as const)
    run(out, u, 2.8, w, 2.6, 'streakA', 0.33);
  // Wheel arch and the bob opening above it.
  roundArch(f, -0.65, 0, 4.7, 10.4, 7.3, deep, WALL, { proud: 0.14 });
  out.trim(-0.65, 10.2, 7.3, 0.4, 0.3, 'trim', { tier: 0 });
  for (const s of [-1, 1])
    f.mass(
      'bob-wall',
      'box',
      -0.65 + s * 2.9,
      10.4,
      1.5,
      STRING - 10.4,
      deep,
      WALL,
    );
  roundArch(f, -0.65, 11.4, 16.2, STRING, 4.3, deep, WALL);
  f.window(-0.65, 11.4, 4.2, 6.7, 'void');
  f.trim(-0.65, 10.6, 4.4, 0.9, deep, 'trim', { tier: 0 });
  oculus(out, -0.65, 19.6, 0.9, 'void', { proud: 0.2 });
  // Crack through the failing north corner.
  out.decal(-9.4, 9, 2.4, 8.4, 'crack', { out: 0.18 });
  out.decal(-9.2, 3.4, 2, 6, 'crack', { out: 0.18 });
  out.decal(-9.5, 17.4, 1.9, 2.4, 'spall', { out: 0.18 });
  for (const [u, t] of [
    [-5, 'streakA'],
    [3.7, 'rustStreak'],
    [8.5, 'streakA'],
  ] as const)
    run(out, u, 14.8, 1.5, 6, t, 0.18);
}
/** The wheel turns in a real pit; its shaft runs out to a crank pedestal and
 * the beam works overhead. */
function flywheel(b: Arch) {
  const x = -0.65,
    y = 3.7,
    back = b.face('front', 3.9);
  back.window(x, 2.4, 7, 6.2, 'void', { tone: 0.8 });
  // Cast splash guard behind the lower half of the wheel.
  b.box('wheel-guard', x, 0, 4.12, 6.7, 2.6, 0.34, 'iron');
  boss(back, 'ring', x, y, 6.7, 0.06, 0.5, 'iron');
  boss(back, 'ring', x, y, 5.7, 0.12, 0.34, 'rust', 1);
  for (let i = 0; i < 8; i++) {
    const t = (i * TAU) / 8 + 0.2,
      at = (r: number): P3 => [x + Math.sin(t) * r, y + Math.cos(t) * r, 4.22];
    b.bar(at(0.5), at(2.75), 0.24, 'iron', { tier: 0 });
  }
  boss(back, 'cylinder', x, y, 1.3, 0, 0.7, 'iron', 1);
  // Shaft, plummer block, crank and connecting rod.
  b.bar([x, y, 4], [x, y, 10], 0.38, 'steelPale', { tier: 1, round: true });
  b.box('crank-pedestal', x, 0, 9.9, 1.7, 3.2, 1.4, 'concrete');
  b.box('crank-base', x, 0, 9.9, 2.1, 0.7, 1.8, 'concreteDark');
  b.trim('box', x, 3.2, 9.9, 0.9, 0.9, 1, 'iron', { tier: 1 });
  b.box('pit-kerb', x, 0, 6.3, 5.9, 0.34, 0.6, 'concrete');
  const crank = b.face('front', 10.4);
  boss(crank, 'cylinder', x, y, 1.9, 0, 0.22, 'iron', 1);
  b.bar([x + 0.6, y + 0.1, 10.72], [x, 13.9, 10.6], 0.3, 'steelPale', {
    tier: 0,
  });
  // Cast beam: deep at the trunnion, light at the nose.
  b.box('beam', x, 13.3, 7.4, 0.55, 1.9, 3.4, 'iron');
  b.box('beam-nose', x, 13.7, 9.9, 0.5, 1.1, 2.2, 'iron');
  b.trim('box', x, 15.15, 7.6, 0.9, 0.2, 3.6, 'iron', { tier: 1 });
  b.trim('box', x, 13.15, 7.6, 0.9, 0.2, 3.6, 'iron', { tier: 1 });
  b.trim('cylinderX', x, 13.65, 10.6, 1.2, 0.8, 0.8, 'iron', { tier: 1 });
  b.trim('cylinderX', x, 13.8, 7.5, 1.6, 1, 1, 'rust');
  b.quad(x, 9.3, 7.54, 3.4, 1.7, 0, 'decal', { tier: 1 }, { tile: 'soot' });
}
function northSide(b: Arch) {
  const f = b.face('left', SIDE),
    deep = W / 2 - SIDE,
    out = b.face('left', W / 2);
  for (const u of [-6.9, -2.35, 2.35, 6.8]) {
    f.mass('pier', 'box', u, 3, u > 6 ? 1.4 : 1.2, STRING - 3, deep, WALL);
    out.trim(u, 3.2, 0.7, STRING - 4.2, 0.14, 'render', { tier: 0 });
    out.trim(u, 14.8, 1.36, 0.5, 0.22, 'trim', { tier: 1 });
  }
  giantBay(
    f,
    -4.6,
    3.4,
    deep,
    ['louvre', 'louvre', 'sash', 'sashBroken'],
    'louvre',
  );
  giantBay(f, 0, 3.5, deep, ['bricked', 'bricked', 'sash', 'sash'], 'grid');
  giantBay(f, 4.45, 3.3, deep, [
    'sashBoarded',
    'sashBroken',
    'sashBoarded',
    'sashBroken',
  ]);
  for (const u of [-4.6, 0, 4.45]) run(out, u, 2.8, 2.7, 2.6, 'streakA', 0.08);
  out.decal(5.6, 11, 3, 9, 'crack', { out: 0.18 });
  out.decal(3.4, 17.6, 2.4, 2.6, 'spall', { out: 0.05 });
  // Ghost of a demolished lean-to: its flashing line.
  out.trim(-4.4, 3, 5.4, 0.2, 0.18, 'iron', { rz: 0 });
}
function southSide(b: Arch) {
  const f = b.face('right', SIDE),
    deep = W / 2 - SIDE,
    out = b.face('right', W / 2);
  for (const u of [6.9, 2.35, -2.35]) {
    f.mass('pier', 'box', u, 3, 1.2, STRING - 3, deep, WALL);
    out.trim(u, 3.2, 0.7, STRING - 4.2, 0.14, 'render', { tier: 0 });
    out.trim(u, 14.8, 1.36, 0.5, 0.22, 'trim', { tier: 1 });
  }
  f.mass('tower-bond', 'box', -5.2, 3, 4.5, STRING - 3, deep, WALL);
  giantBay(f, 4.6, 3.4, deep, ['sash', 'sashBroken', 'sash', 'sash'], 'grid');
  giantBay(
    f,
    0,
    3.5,
    deep,
    ['sash', 'bricked', 'bricked', 'sashBroken'],
    'void',
  );
  for (const u of [4.6, 0]) run(out, u, 2.8, 2.7, 2.6, 'streakA', 0.13);
}
/** The side people see from the pump house: three bays grown out of the
 * divider, one of them a loading slot with a hoist beam. */
function eastFront(b: Arch) {
  const face = 15.7,
    plane = 15.1,
    f = b.face('back', plane),
    out = b.face('back', face);
  b.box('east-wall', 0, 0, -14.75, 19.4, EAVES, 0.7, WALL);
  b.box('east-base', 0, 0, -15.1, 20, 2.6, 1.5, 'concreteDark');
  out.trim(0, 2.4, 20.3, 0.36, 0.36, 'trim', { tier: 0 });
  for (const u of [-9.3, -3.3, 3.3, 9.3]) {
    f.mass('pier', 'box', u, 2.6, 1.3, STRING - 2.6, face - plane, WALL);
    out.trim(u, 12.6, 1.5, 0.45, 0.2, 'trim', { tier: 1 });
  }
  for (const u of [-6.3, 6.3]) {
    roundArch(f, u, 2.7, 13.4, STRING, 4.6, face - plane, WALL);
    archGlass(
      f,
      u,
      4.2,
      13.4,
      4.6,
      u < 0 ? ['bricked', 'bricked', 'grid'] : ['grid', 'gridBroken', 'grid'],
    );
    f.trim(u, 3.8, 4, 0.4, 0.42, 'trim', { tier: 1 });
    run(out, u, 2.4, 3.6, 2.2, 'streakA', 0.18);
  }
  roundArch(f, 0, 2.7, 16.4, STRING, 5.3, face - plane, WALL);
  for (const [y, tile] of [
    [2.7, 'shutter'],
    [8, 'louvre'],
    [12.6, 'plankDoor'],
  ] as const) {
    f.window(0, y, 4.4, 4.2, tile);
    f.trim(0, y + 4.2, 4.5, 0.36, 0.34, 'iron', { tier: 1 });
  }
  b.box('hoist-beam', 0, 17.3, -16.3, 0.36, 0.5, 3.2, 'iron');
  b.bar([0, 17.3, -17.5], [0, 12.2, -17.5], 0.06, 'iron', { round: true });
  b.trim('box', 0, 11.6, -17.5, 0.5, 0.7, 0.4, 'rust');
  out.trim(0, STRING, 20.4, 0.4, 0.3, 'trim', { tier: 0 });
  out.text(0, 22.6, 13, 1.3, 'VALE WATER WORKS', { out: -0.55 });
}
/** Attic storey. Its north-west corner has come down. */
function attic(b: Arch) {
  const h = EAVES - STRING;
  b.box('attic', 1.3, STRING, 0, W - 2.6, h, FRONT * 2, WALL);
  b.box('attic', -8.9, STRING, -1.6, 2.6, h, FRONT * 2 - 3.2, WALL);
  b.box('attic-stump', -8.9, STRING, 6.7, 2.6, 1.5, 1.6, 'brick');
  b.box('attic-stump', -8.2, STRING + 1.5, 6.4, 1.2, 1.1, 1, 'brick');
  b.box('attic-over-wall', 0, 22, -11.1, W, EAVES - 22, 7.2, WALL);
  const f = b.face('front', FRONT),
    n = b.face('left', W / 2),
    s = b.face('right', W / 2);
  f.trim(1.3, STRING, W - 2.6, 0.42, 0.3, 'trim', { tier: 0 });
  n.trim(-1.6, STRING, FRONT * 2 - 3.2, 0.42, 0.3, 'trim', { tier: 0 });
  s.trim(1, STRING, 13, 0.42, 0.3, 'trim', { tier: 0 });
  f.text(0.4, 22, 13.4, 1.6, 'VALE ENGINE HOUSE');
  n.text(-1.6, 22.1, 9, 1.3, 'VALE 1871');
  run(f, 5, EAVES, 4, 4.4, 'streakA');
  run(f, -5.4, EAVES, 3, 4.4, 'rustStreak');
  cornice(f, 1.6, EAVES, W - 3.2, 0.95, 'trim', 1.15);
  cornice(n, -4.4, EAVES, 17, 0.95, 'trim', 1.3);
  cornice(s, 4.4, EAVES, 20, 0.95, 'trim', 1.3);
  cornice(b.face('back', 14.75), 0, EAVES, W, 0.95, 'trim', 1.3);
  // Rafter feet and a wall plate hang over the missing corner.
  b.box('wall-plate', -8.9, EAVES - 0.1, 6.4, 2.8, 0.4, 0.4, 'timber');
  b.box('wall-plate', -10, EAVES - 0.1, 5.5, 0.4, 0.4, 2.4, 'timber');
  b.box('corner-post', -9.9, STRING + 1.4, 7, 0.36, 3.4, 0.36, 'timber');
  for (let i = 0; i < 4; i++)
    b.bar(
      [-9.9 + i * 0.75, EAVES + 0.25, 7.2 + (i % 2) * 0.5],
      [-9.4 + i * 0.75, EAVES + 1.1, 4.4],
      0.16,
      'timber',
      { tier: 0 },
    );
}
function roof(b: Arch) {
  const z = -3.7,
    y = EAVES + 0.68;
  b.box('roof-slab', 0, y - 0.7, z, W - 0.4, 0.68, 22.2, 'concreteDark');
  b.mass('roof', 'pyramid', 0, y, z, W + 2.1, 4.6, 24.6, 'slate');
  // Hips and one patched slope.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.bar(
        [sx * 11.1, y + 0.1, z + sz * 12.2],
        [sx * 1, y + 4.35, z + sz * 1.1],
        0.26,
        'iron',
        { tier: 0 },
      );
  b.box('lantern', 0, y + 2.6, z, 4.6, 3.7, 4.6, 'render');
  b.box('lantern-eaves', 0, y + 6.2, z, 5.6, 0.34, 5.6, 'trim');
  b.mass('lantern-roof', 'pyramid', 0, y + 6.54, z, 5.3, 1.1, 5.3, 'slate');
  b.trim('ball', 0, y + 7.4, z, 0.6, 0.6, 0.6, 'iron', { tier: 1 });
  const l = b.at(0, 0, z);
  for (const side of ['front', 'back', 'left', 'right'] as const) {
    const f = l.face(side, 2.3);
    for (const u of [-1.35, 0, 1.35]) {
      f.window(u, y + 3.9, 0.95, 1.9, u ? 'louvre' : 'void');
      f.trim(u + 0.67, y + 3.7, 0.2, 2.4, 0.14, 'trim', { tier: 1 });
    }
  }
  for (const [x, dz] of [
    [6.6, 3],
    [-5.5, -8.6],
  ] as const) {
    b.box('stack', x, y + 0.6, z + dz, 1.3, 3.9, 0.9, 'brick');
    b.box('stack-head', x, y + 4.5, z + dz, 1.6, 0.35, 1.2, 'trim');
    for (const s of [-0.35, 0.35])
      b.trim('cylinder', x + s, y + 4.8, z + dz, 0.36, 0.8, 0.36, 'rust', {
        tier: 1,
      });
  }
}
/** Raking shores, wall plates and lacing against the cracked corner. */
function shoring(b: Arch) {
  const north = -W / 2 - 0.32,
    west = FRONT + 0.36;
  for (const z of [6.9, 5.3]) {
    b.box('shore-plate', north + 0.1, 0, z, 0.24, 17, 0.42, 'timber');
    b.box('shore-sole', north - 5.9, 0, z, 1.8, 0.34, 0.8, 'timber');
    const foot: P3 = [north - 5.7, 0.2, z];
    strut(b, foot, [north, 16.2, z], 0.36, 'timber');
    strut(b, [foot[0] + 0.5, 0.2, z], [north, 11, z], 0.34, 'timber');
    strut(b, [foot[0] + 1, 0.2, z], [north, 6.2, z], 0.32, 'timber');
    b.bar([north, 3, z], [foot[0] + 1.2, 4.6, z], 0.18, 'timber');
    b.bar([north, 6.6, z], [foot[0] + 2.6, 8.4, z], 0.18, 'timber');
  }
  for (const [x, y] of [
    [-4.7, 3.4],
    [-3.2, 7.6],
    [-1.5, 12.6],
  ] as const)
    b.bar([north + x, y, 5], [north + x, y, 7.2], 0.18, 'timber');
  for (const x of [-9.6, -6.6]) {
    b.box(
      'shore-plate',
      x,
      0,
      west - 0.08,
      0.42,
      x < -8 ? 13.4 : 10,
      0.24,
      'timber',
    );
    b.box('shore-sole', x, 0, west + 3, 0.8, 0.34, 1.2, 'timber');
    strut(
      b,
      [x, 0.2, west + 3.1],
      [x, x < -8 ? 12.8 : 9.4, west],
      0.34,
      'timber',
    );
    strut(b, [x, 0.2, west + 2.6], [x, 6, west], 0.3, 'timber');
  }
  b.bar([-9.8, 4.2, west + 2.05], [-6.4, 4.2, west + 1.9], 0.18, 'timber');
}
/** Square standpipe tower with a level board and an open belvedere. */
function standpipe(t: Arch) {
  const r = 2.5,
    top = 25.4;
  t.box('tower', 0, 0, 0, r * 2, top, r * 2, WALL);
  t.box('tower-base', 0, 0, 0, 5.9, 3.4, 5.9, 'concreteDark');
  t.trim('box', 0, 3.3, 0, 6.1, 0.36, 6.1, 'trim', { tier: 0 });
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      t.box('tower-pier', x * 2.2, 3.4, z * 2.2, 1.3, top - 3.4, 1.3, WALL);
  for (const y of [10.4, 18])
    t.trim('box', 0, y, 0, 5.9, 0.4, 5.9, 'trim', { tier: 0 });
  for (const side of ['front', 'left', 'right', 'back'] as const) {
    const f = t.face(side, r);
    roundArch(f, 0, 18.4, 21.6, top, 3.1, 0.32, WALL);
    if (side === 'back') continue;
    // Stair lights climb with the flights; no two faces match.
    const lift = side === 'front' ? 0 : side === 'left' ? 1.4 : 2.6;
    for (const [i, y] of [4.6, 12, 19.2].entries())
      f.window(
        0,
        y + (i < 2 ? lift : 0),
        1.1,
        i === 2 ? 3 : 2.8,
        i === 1 ? 'sashBroken' : side === 'left' && !i ? 'bricked' : 'sash',
      );
    for (const y of [4.6, 12]) {
      f.trim(0, y + lift - 0.25, 1.6, 0.25, 0.3, 'trim');
      archBand(f, 0, y + lift + 2.8, 1.6, 0.8, 0.24, 'trim', { tier: 2 });
      f.shape('archFill', 0, y + lift + 2.8, 1.3, 0.65, 0.06, 'iron', {
        tier: 2,
      });
      run(
        f,
        0,
        y + lift - 0.2,
        1.5,
        // Down to the string over the base, no further.
        Math.min(3.6, y + lift - 3.86),
        side === 'left' ? 'rustStreak' : 'streakA',
      );
    }
  }
  // Level board: painted scale and float pointer for the whole works.
  const f = t.face('front', 2.85);
  f.trim(1.9, 4.6, 0.8, 12.6, 0.1, 'steelPale', { tier: 0 });
  for (let i = 0; i <= 12; i++)
    f.trim(
      1.9 + (i % 3 ? 0.14 : 0),
      4.8 + i,
      i % 3 ? 0.4 : 0.7,
      0.12,
      0.14,
      'iron',
    );
  f.trim(1.9, 8.1, 1.2, 0.3, 0.22, 'rust', { tier: 1 });
  belvedere(t, top);
}
function belvedere(t: Arch, top: number) {
  for (const side of ['front', 'left', 'right', 'back'] as const)
    cornice(t.face(side, 2.85), 0, top - 0.1, 5.7, 0.62, 'trim', 0.95);
  const floor = top + 0.6,
    head = floor + 4.2;
  t.box('belvedere-floor', 0, floor - 0.6, 0, 5.9, 0.62, 5.9, 'concrete');
  for (const x of [-2.3, 2.3])
    for (const z of [-2.3, 2.3])
      t.box('belvedere-pier', x, floor, z, 1, 4.2, 1, WALL);
  // Open arches on all four sides: sky shows through the head of the tower.
  for (const side of ['front', 'left', 'right', 'back'] as const) {
    const f = t.face(side, 2.12);
    roundArch(f, 0, floor, floor + 2.1, head, 3.6, 0.6, WALL, {
      proud: 0.1,
      tier: 0,
    });
    f.trim(0, floor, 3.6, 0.85, 0.4, 'trim', { tier: 0 });
  }
  t.box('belvedere-head', 0, head, 0, 5.9, 0.5, 5.9, WALL);
  t.box('belvedere-eaves', 0, head + 0.5, 0, 7.2, 0.35, 7.2, 'trim');
  t.mass('belvedere-roof', 'pyramid', 0, head + 0.85, 0, 7, 1.75, 7, 'slate');
  t.trim('cylinder', 0, head + 2.5, 0, 0.3, 1.1, 0.3, 'iron', { tier: 1 });
  drum(t, 'standpipe', 0, floor, 0, 1, 3.4, 'rust');
  t.trim('dome', 0, floor + 3.35, 0, 2, 0.6, 2, 'rust', { tier: 1 });
  pipeRun(
    t,
    [
      [3.12, 0.4, -2.2],
      [3.12, 25.3, -2.2],
    ],
    0.32,
    'rust',
    { tier: 1, joint: 3.4 },
  );
  t.box('downpipe', 3.12, 0, -2.2, 0.26, 2.8, 0.26, 'rust');
}
function ground(b: Arch) {
  b.model('fallen-corner', 'rebar-rubble', -12.6, 0, 9.4, { quarter: 1 });
  b.model('valves', 'valve-station', 4, 0, 9.2);
  b.stain(-0.6, 0, 9.4, 7, 5, 'oilA');
  b.stain(6, 0, 9.6, 6, 3.6, 'damp');
  b.stain(-12, 0, 5, 5, 6, 'damp');
  b.stain(-7.5, 0, 9.6, 5, 4, 'scorch');
}
