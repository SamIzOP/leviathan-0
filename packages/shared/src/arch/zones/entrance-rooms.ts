import type { LevelKit } from '../../level-kit';
import { Arch, type Facade } from '../builder';
import { roomFrame } from '../registry';
import { stairFrame } from '../stair-frame';
import {
  blindArch,
  canopy,
  corbels,
  course,
  downpipe,
  quoins,
  rake,
  railing,
  type Block,
} from './entrance-kit';
import { railing as guard } from './tenements-kit';
const SKIN = 0.1;
/** Brick skin over a room wall; the two door faces leave the 4 x 3.6 m doorway. */
function clad(
  f: Facade,
  w: number,
  h: number,
  door: boolean,
  finish: 'brick' | 'brickSoot',
  tone: number,
) {
  if (!door) return f.trim(0, 0, w, h, SKIN, finish, { tier: 0, tone });
  const side = (w - 4) / 2;
  for (const s of [-1, 1])
    f.trim(s * (2 + side / 2), 0, side, h, SKIN, finish, { tier: 0, tone });
  f.trim(0, 3.6, 4, h - 3.6, SKIN, finish, { tier: 0, tone });
}
/** GATE WORKSHOP: soot-brick engineering shop. Everything stops below the roof
 * slab, which players reach from the stair tower. */
export function gateWorkshop(k: LevelKit): void {
  const { arch: a, w, d, h } = roomFrame(k, 'gate-workshop'),
    top = h - 0.05,
    faces = {
      front: a.face('front', d / 2 + 0.3),
      back: a.face('back', d / 2 + 0.3),
      right: a.face('right', w / 2 + 0.3),
      left: a.face('left', w / 2 + 0.3),
    };
  for (const [side, f] of Object.entries(faces)) {
    const ends = side === 'front' || side === 'back',
      run = (ends ? w : d) + 0.6;
    clad(f, run, top, ends, 'brickSoot', 0.86);
    f.trim(0, top - 0.75, run + 0.3, 0.7, 0.3, 'concrete', {
      tier: 0,
      tone: 0.8,
    });
    f.trim(0, 7.3, run, 0.4, 0.24, 'concrete', { tier: 0, tone: 0.75 });
    // Corner piers tie the four faces together.
    for (const e of [-1, 1])
      f.mass(
        'pier',
        'box',
        e * (run / 2 - 0.6),
        0,
        1.2,
        13.2,
        0.4,
        'brickSoot',
        {
          tone: 0.84,
        },
      );
  }
  const { front, back, right, left } = faces,
    skin = (f: Facade) => a.face(f.side, f.plane + SKIN);
  // Door faces: a wagon bay beside the doorway, glazing over it.
  for (const [f, flip] of [
    [front, 1],
    [back, -1],
  ] as const) {
    const s = skin(f);
    for (const e of [-1, 1]) {
      f.mass('door-pier', 'box', e * 2.55, 0, 0.7, 13.2, 0.4, 'brickSoot', {
        tone: 0.86,
      });
      s.trim(e * 2.55, 0, 0.8, 1.2, 0.34, 'concreteDark');
    }
    s.trim(0, 3.65, 4.4, 0.5, 0.3, 'steel', { tier: 0 });
    canopy(
      a,
      f.side as 'front' | 'back',
      0,
      4.35,
      d / 2 + 0.3 + SKIN,
      4.6,
      1.9,
    );
    s.text(0, 5.75, 3.8, 0.8, 'GATE SHOP', { plate: true });
    s.opening(0, 8.4, 3.4, 3.6, flip > 0 ? 'gridBroken' : 'grid', {
      frame: 'concrete',
    });
    s.window(flip * 5.9, 0.1, 4, 4.3, 'shutter');
    for (const e of [-1, 1])
      s.trim(flip * 5.9 + e * 2.12, 0, 0.28, 4.4, 0.24, 'steel');
    s.trim(flip * 5.9, 4.4, 4.7, 0.5, 0.26, 'steel');
    s.decal(flip * 5.9, 0.1, 3.6, 3, 'rustStreak', { out: 0.05 });
    s.opening(flip * -5.9, 1.7, 3, 2.9, 'gridBroken', { frame: 'concrete' });
    s.opening(-5.9, 8.4, 3.8, 3.6, 'grid', { frame: 'concrete' });
    s.opening(5.9, 8.4, 3.8, 3.6, flip > 0 ? 'louvre' : 'bricked', {
      frame: 'concrete',
    });
    s.decal(-5.9, 5, 4, 3, 'streakA');
    s.decal(flip * -5.9, 0.1, 3.6, 1.5, 'damp');
  }
  longSides(a, skin(right), skin(left));
}
function longSides(a: Arch, east: Facade, west: Facade) {
  // East face, seen from the main route: 4-2-3 rhythm with a ghost sign.
  const grid = (
    f: Facade,
    u: number,
    y: number,
    w: number,
    tile: 'grid' | 'gridBroken',
  ) => {
    f.opening(u, y, w, 3.4, tile, { frame: 'concrete' });
    f.trim(u, y, 0.16, 3.4, 0.1, 'steel');
    f.decal(u, y - 1.9, w, 1.7, 'streakA');
  };
  for (const u of [-6.4, 1.8, 6.6])
    a.face(east.side, east.plane - SKIN).mass(
      'pier',
      'box',
      u,
      0,
      0.9,
      13.2,
      0.4,
      'brickSoot',
      { tone: 0.86 },
    );
  grid(east, -9.4, 2.4, 3.6, 'gridBroken');
  grid(east, -9.4, 8.4, 3.6, 'grid');
  grid(east, 4.2, 8.4, 3.2, 'grid');
  grid(east, 9.6, 8.4, 3.6, 'gridBroken');
  east.window(4.2, 0.1, 2.6, 3.4, 'steelDoor');
  east.trim(4.2, 3.5, 3.4, 0.4, 0.3, 'concrete');
  east.opening(9.6, 2.2, 3.2, 2.4, 'louvre', { frame: 'concrete' });
  east.decal(9.6, 4.8, 4, 2.6, 'soot');
  // Blank panel with painted name, patched where the old lucam was.
  east.trim(-2.3, 8.3, 6.6, 3.6, 0.05, 'render', { tier: 0, tone: 0.55 });
  east.text(-2.3, 8.7, 6.2, 2.8, 'RAVEL', { out: 0.09, tone: 0.9 });
  east.decal(-2.3, 8.2, 6, 3.6, 'streakA', { out: 0.11 });
  east.opening(-4.4, 2.4, 2, 2.6, 'bricked', { frame: 'concrete' });
  east.opening(-0.6, 2.4, 2, 2.6, 'sashBoarded', { frame: 'concrete' });
  east.decal(-2.4, 4.6, 2, 3, 'crack');
  downpipe(east, 7.4, 0, 12.6);
  // This one runs down the pier: beside it the window leaves no clear wall.
  downpipe(a.face(east.side, east.plane - SKIN + 0.4), -6.4, 0, 12.6);
  for (const u of [-4.4, 4.4])
    a.face(west.side, west.plane - SKIN).mass(
      'pier',
      'box',
      u,
      0,
      0.9,
      13.2,
      0.4,
      'brickSoot',
      { tone: 0.86 },
    );
  grid(west, -8.6, 8.4, 3.8, 'grid');
  grid(west, 0, 8.4, 3.8, 'gridBroken');
  west.opening(8.6, 8.4, 3.8, 3.4, 'bricked', { frame: 'concrete' });
  west.opening(-8.6, 2.4, 3, 2.8, 'sashBoarded', { frame: 'concrete' });
  west.window(0, 0.1, 4, 4.3, 'shutter');
  west.trim(0, 4.4, 4.8, 0.45, 0.3, 'steel');
  west.opening(8.6, 2.4, 3, 2.8, 'gridBroken', { frame: 'concrete' });
  west.decal(0, 0.1, 3.6, 3, 'rustStreak', { out: 0.05 });
  downpipe(west, 5.2, 0, 12.6);
}
/** Steel frame of the open stair in the main street. Its last landing faces the
 * gate workshop roof, a jump away to the south-west: that corner stays open and
 * the lookout shelter covers only the far half. */
export function gateStair(k: LevelKit): void {
  const a = new Arch(k, 'gate-roof-access/frame', 'entrance', -22, 28),
    deck = 15,
    end = 12.48;
  stairFrame(a, 5, (i) => (i === 4 ? ['end', 'west'] : []));
  guard(a, [2.4, deck, end], [6.6, deck, end], { post: 1.4, bars: 0.2 });
  guard(a, [-2.1, deck, 8.4], [-2.1, deck, 10.2], { post: 1.8 });
  // Shelter: the two corner posts run on and carry the roof on raking struts.
  for (const z of [8.3, 12.55]) {
    a.bar([6.72, deck, z], [6.72, 18.3, z], 0.22, 'steel', { tier: 0 });
    a.bar([6.9, 18.36, z], [2.3, 17.9, z], 0.16, 'steel', { tier: 0 });
    a.bar([6.72, 16.3, z], [4, 18, z], 0.12, 'steel');
  }
  a.trim('box', 4.6, 18.15, 10.42, 5.1, 0.1, 5.1, 'corrugatedDark', {
    tier: 0,
    rz: 0.1,
  });
  a.trim('box', 6.76, 15.9, 9.7, 0.05, 2.3, 2.9, 'corrugated', { tier: 0 });
  a.trim('box', 6.76, 16.1, 11.8, 0.05, 1.5, 1.4, 'rust', { tier: 0 });
}
/** DISPATCH OFFICE: the company's counting house. Rusticated ground floor,
 * paired sashes, stone cornice, a mansard with dormers and a telegraph mast. */
export function dispatchOffice(k: LevelKit): void {
  const { arch: a, w, d, h, roof } = roomFrame(k, 'dispatch-office'),
    ends = [a.face('front', d / 2 + 0.3), a.face('back', d / 2 + 0.3)],
    flanks = [a.face('left', w / 2 + 0.3), a.face('right', w / 2 + 0.3)];
  for (const f of [...ends, ...flanks]) {
    const door = ends.includes(f),
      run = (door ? w : d) + 0.6,
      s = a.face(f.side, f.plane + SKIN);
    clad(f, run, h - 0.05, door, 'brick', 0.72);
    rusticate(s, run, door);
    s.trim(0, 5.1, run + 0.5, 0.5, 0.34, 'trim', { tier: 0, tone: 0.9 });
    s.trim(0, 13.7, run + 0.2, 0.35, 0.22, 'trim', { tier: 0, tone: 0.85 });
    corbels(s, 0, 16.1, run, 1.5, 0.42, 0.9, 'trim');
    s.trim(0, 17, run + 1, 0.4, 0.5, 'trim', { tier: 0, tone: 0.9 });
    s.trim(0, 17.4, run + 1.5, 0.5, 0.75, 'trim', { tier: 0 });
    quoins(s, -run / 2, 5.7, 16, 1);
    quoins(s, run / 2, 5.7, 16, -1);
  }
  for (const [i, f] of ends.entries()) doorFace(a, f, i === 0);
  for (const [i, f] of flanks.entries()) flank(a, f, i === 0);
  mansard(a, roof!);
}
/** Banded stone base, 5 m tall, with dark joints. */
function rusticate(s: Facade, run: number, door: boolean) {
  const halves: [number, number][] = door
    ? [
        [-(run + 4.8) / 4, (run - 4.8) / 2],
        [(run + 4.8) / 4, (run - 4.8) / 2],
      ]
    : [[0, run]];
  for (const [u, w] of halves) {
    s.mass('base', 'box', u, 0, w, 5.15, 0.12, 'render', { tone: 0.72 });
    s.trim(u, 0, w, 0.9, 0.2, 'concreteDark', { tier: 0 });
    for (const y of [1.6, 2.4, 3.2, 4, 4.7])
      s.trim(u, y, w, 0.07, 0.14, 'iron', { tone: 0.45 });
  }
  if (door) s.trim(0, 4.4, 4.8, 0.7, 0.12, 'render', { tier: 0, tone: 0.72 });
}
/** Sash with a stone surround; every second one on the piano nobile gets a
 * pediment. */
function sash(
  s: Facade,
  u: number,
  y: number,
  tile: 'sash' | 'sashBroken' | 'sashBoarded' | 'bricked',
  pediment = false,
) {
  s.opening(u, y, 1.5, 2.7, tile, { proud: 0.2 });
  if (pediment)
    s.shape('prismZ', u, y + 3, 2.5, 1, 0.42, 'trim', { tier: 1, tone: 0.95 });
  s.decal(u, y - 1.6, 1.9, 1.4, 'streakA');
}
function doorFace(a: Arch, f: Facade, south: boolean) {
  const s = a.face(f.side, f.plane + SKIN);
  // Doorcase: stone piers, entablature and a glazed iron canopy above head height.
  for (const e of [-1, 1]) {
    f.mass('door-pier', 'box', e * 2.55, 0, 0.8, 4.4, 0.42, 'trim', {
      tone: 0.8,
    });
    s.trim(e * 2.55, 0, 0.92, 0.9, 0.34, 'concreteDark');
    s.trim(e * 2.55, 4, 1, 0.4, 0.45, 'trim');
  }
  canopy(a, f.side as 'front' | 'back', 0, 4.45, f.plane + SKIN, 5.4, 2.1);
  s.text(0, 5.72, 5, 0.75, 'DISPATCH', { plate: true, out: 0.06 });
  s.opening(0, 7.1, 2.8, 3.2, 'grid', { arched: true, proud: 0.3 });
  // Shorter than the rest: the cornice brackets start at 16.1.
  s.opening(0, 14.2, 1.5, 1.6, south ? 'sash' : 'bricked', { proud: 0.2 });
  for (const e of [-1, 1]) {
    sash(s, e * 4.4, 6.7, e > 0 ? 'sash' : 'sashBroken', true);
    sash(s, e * 7.4, 6.7, south && e > 0 ? 'bricked' : 'sash');
    sash(s, e * 4.4, 10.7, 'sash');
    sash(s, e * 7.4, 10.7, south || e > 0 ? 'sash' : 'sashBoarded');
    const g = a.face(f.side, f.plane + SKIN + 0.12);
    g.opening(e * 5.9, 1.6, 2.6, 2.2, e > 0 ? 'gridBroken' : 'grid');
  }
  downpipe(s, south ? -9.2 : 9.2, 5.6, 15.6);
}
function flank(a: Arch, f: Facade, west: boolean) {
  const s = a.face(f.side, f.plane + SKIN),
    g = a.face(f.side, f.plane + SKIN + 0.12);
  // Bay rhythm 2 - 1 - 2 round a stair tower of light.
  const pairs = [-9.6, -6.8, 6.8, 9.6];
  for (const [i, u] of pairs.entries()) {
    sash(s, u, 6.7, i === 1 ? 'sashBroken' : 'sash', i % 3 === 0);
    sash(
      s,
      u,
      10.7,
      west ? (i === 2 ? 'sashBoarded' : 'sash') : i % 2 ? 'bricked' : 'sash',
    );
  }
  for (const u of [-8.2, 8.2]) {
    g.opening(u, 1.6, 3, 2.2, west === u > 0 ? 'grid' : 'gridBroken');
    s.opening(u, 14.4, 2.8, 1.2, 'ribbon', { proud: 0.16 });
  }
  // Centre: shallow projecting bay with one tall arched light.
  f.mass('centre', 'box', 0, 0, 7.6, 15.9, 0.5, 'brick', { tone: 0.79 });
  const c = a.face(f.side, f.plane + 0.5);
  rusticate(c, 7.6, false);
  c.trim(0, 5.1, 7.8, 0.5, 0.36, 'trim', { tier: 0, tone: 0.9 });
  for (const e of [-1, 1]) quoins(c, e * 3.8, 5.7, 15.6, e > 0 ? -1 : 1);
  blindArch(c, 0, 6.2, 3.6, 5.4, { tone: 0.4, frame: 'trim', proud: 0.34 });
  a.face(f.side, f.plane + 0.56).window(
    0,
    6.6,
    3.1,
    4.8,
    west ? 'gridBroken' : 'bricked',
  );
  for (const y of [8.2, 9.8]) c.trim(0, y, 3.2, 0.14, 0.16, 'trim');
  const base = a.face(f.side, f.plane + 0.62);
  if (west) {
    base.window(0, 0.1, 1.9, 2.9, 'plankDoor', { out: 0.1 });
    for (const e of [-1, 1]) base.trim(e * 1.15, 0, 0.36, 3, 0.26, 'trim');
    base.trim(0, 3, 3, 0.45, 0.34, 'trim');
  } else base.opening(0, 1.6, 3, 2.2, 'shutter');
  for (const e of [-2.6, 2.6]) base.opening(e, 1.7, 1.1, 2, 'sashBoarded');
  c.decal(0, 3.2, 5, 2, 'rustStreak', { out: 0.16 });
  s.decal(4.6, 9, 2, 5, 'crack');
  downpipe(s, west ? 5 : -5, 5.6, 15.6);
}
/** Roof over the northern three quarters; the tank stays on the open end. */
function mansard(a: Arch, slab: number) {
  const z = -3.7,
    b: Block = { x: 0, z, w: 18.2, d: 15 },
    y = slab;
  a.box('attic', 0, y - 0.05, z, b.w, 1.65, b.d, 'brick', { tone: 0.79 });
  course(a, b, y + 1.5, 0.3, 0.25, 'trim', { tone: 0.85 });
  a.mass('mansard', 'taper', 0, y + 1.6, z, b.w, 2.4, b.d, 'slate');
  course(
    a,
    { x: 0, z, w: b.w * 0.6, d: b.d * 0.6 },
    y + 3.85,
    0.3,
    0.15,
    'iron',
  );
  railing(a, [-5.2, y + 4.1, z + 4.3], [5.2, y + 4.1, z + 4.3], 0);
  railing(a, [-5.2, y + 4.1, z - 4.3], [-5.2, y + 4.1, z + 4.3], 0);
  // Dormers on the slopes that face the yard.
  for (const [x, dz, turn] of [
    [-7.4, -4, 3],
    [-7.4, 0, 3],
    [-7.4, 4, 3],
    [-4.6, 6.1, 0],
    [4.6, 6.1, 0],
    [-4.6, -6.1, 2],
    [4.6, -6.1, 2],
  ] as const) {
    const m = a.at(x, y, z + dz, turn);
    m.box('dormer', 0, 1.8, -0.4, 1.8, 1.9, 2.4, 'trim', { tone: 0.7 });
    m.trim('prismZ', 0, 3.7, -0.3, 2.3, 1, 2.9, 'slate', { tier: 0 });
    m.face('front', 0.8).window(0, 2, 1.2, 1.5, dz ? 'pair' : 'pairBoarded');
    m.face('front', 0.8).trim(0, 1.86, 1.7, 0.14, 0.2, 'trim');
  }
  for (const [x, dz] of [
    [7.6, -3.4],
    [7.6, 3.4],
  ] as const) {
    a.box('stack', x, y, z + dz, 1.3, 9.8, 2.4, 'brickSoot');
    course(a, { x, z: z + dz, w: 1.3, d: 2.4 }, y + 9.3, 0.5, 0.18, 'trim');
    for (const e of [-0.65, 0.65])
      a.trim('frustum:0.8', x, y + 9.8, z + dz + e, 0.55, 0.9, 0.55, 'rust', {
        tier: 0,
      });
  }
  // Telegraph mast with crossed arms, stayed to the roof edge.
  const foot = y + 4;
  a.bar([0, foot - 0.2, z], [0, foot + 9, z], 0.26, 'timber', { tier: 0 });
  for (const [i, q] of [8.4, 7.4, 6.4].entries()) {
    a.bar(
      [-1.7 + i * 0.2, foot + q, z],
      [1.7 - i * 0.2, foot + q, z],
      0.14,
      'timber',
      { tier: 0 },
    );
    for (const e of [-1.3, -0.6, 0.6, 1.3])
      a.trim('box', e, foot + q + 0.07, z, 0.12, 0.22, 0.12, 'steelPale', {
        tier: 1,
      });
  }
  for (const [x, dz] of [
    [-5, -4],
    [5, -4],
    [0, 4.2],
  ] as const)
    a.bar([0, foot + 6, z], [x, foot, z + dz], 0.05, 'iron');
  rake(a, [-1.5, foot - 0.1], [0, foot + 2.4], z, 0.16, 0.16, 'timber');
}
