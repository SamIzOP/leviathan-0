import type { LevelKit } from '../../level-kit';
import { Arch } from '../builder';
import { roomFrame } from '../registry';
import { stairFrame } from '../stair-frame';
import {
  closets,
  dormer,
  downpipe,
  gable,
  gallery,
  grime,
  pane,
  railing,
  row,
  stack,
  wall,
  type RowOptions,
} from './tenements-kit';
/** Exteriors for the two enterable houses and the roof stair. */
export function buildRooms(k: LevelKit) {
  tenement(k);
  workshop(k);
  roofStair(k);
}
/** BRACKEN TENEMENT: five storeys of one-room flats under a flat drying roof
 * (left open: it is playable). Bands and end piers do the work of a skyline. */
function tenement(k: LevelKit) {
  const { arch: a } = roomFrame(k, 'bracken-tenement'),
    P = 14.3,
    south = wall(a, 0, P),
    east = wall(a, 1, P),
    north = wall(a, 2, P),
    west = wall(a, 3, P),
    floors = [4.75, 8.3, 11.9, 15.3],
    small: RowOptions = { w: 1.15, h: 1.75 };
  for (const f of [south, north]) {
    const court = f === south;
    // Base, bands and a bracketed cornice under the roof slab.
    for (const s of [-1, 1]) {
      f.trim(s * 8.2, 0, 12.2, 1, 0.14, 'concreteDark');
      f.trim(s * 13.9, 1, 0.8, 16, 0.26, 'brickSoot', { tier: 0 });
      f.trim(s * 3.1, 1, 0.75, 16, 0.26, 'brickSoot', { tier: 0 });
      row(f, s * 8.5, 9.8, 1.25, s > 0 ? 'pxp' : 'Ppp', {
        w: 1.3,
        h: 1.8,
        full: true,
      });
      for (const [i, y] of floors.entries())
        row(
          f,
          s * 8.5,
          9.8,
          y,
          (court
            ? ['pp.p', 'pPpx', '.ppp', 'pxpp']
            : ['p.pp', 'ppxp', 'vppP', 'pp.p'])[(i + (s > 0 ? 1 : 0)) % 4]!,
          i % 2 ? { ...small, head: 'none' } : small,
        );
      for (const y of [floors[1]!, floors[3]!])
        f.trim(s * 8.5, y + 1.75, 9.9, 0.24, 0.13, 'trim');
      downpipe(f, s * 12.9, 0, 16.6);
      grime(f, s * 8.5, 10, s + 3, 0.17);
    }
    f.trim(0, 4.05, 28.4, 0.3, 0.2, 'trim', { tier: 0 });
    f.trim(0, 14.6, 28.4, 0.26, 0.2, 'trim', { tier: 0 });
    f.trim(0, 17.1, 28.9, 0.35, 0.32, 'trim', { tier: 0 });
    f.trim(0, 17.45, 29.2, 0.55, 0.56, 'brickSoot', { tier: 0 });
    for (let i = 0; i < 15; i++)
      f.trim(-13.3 + i * 1.9, 16.7, 0.26, 0.42, 0.3, 'trim', { tier: 2 });
    // Stair bay over the door: tall lights that ignore the floor lines.
    for (const [i, y] of [5.4, 9, 12.4].entries())
      pane(f, 0, y, 1.5, i === 2 ? 2.1 : 2.5, i === 1 ? 'sashBroken' : 'sash', {
        frame: 'brickPale',
        arch: i === 2,
      });
    // Canopy clear of the 3.6 m doorway, on tie rods.
    f.trim(0, 3.72, 5.6, 0.2, 1.9, 'concrete', { tier: 0 });
    f.trim(0, 3.92, 5.2, 0.12, 1.7, 'slate', { tier: 0 });
    for (const s of [-1, 1]) {
      f.arch.bar(
        [s * 2.5, 3.9, P + 1.7],
        [s * 2.5, 5.6, P + 0.02],
        0.07,
        'iron',
      );
      f.trim(s * 2.26, 0, 0.42, 3.72, 0.3, 'trim');
    }
    f.text(0, 4.42, 4.6, 0.72, court ? 'BRACKEN TENEMENT' : 'STAIR A', {
      plate: true,
    });
    f.decal(0.4, 6.8, 5, 4, 'streakA');
  }
  // West flank: closet stacks and chimney breasts climbing past the parapet.
  west.trim(0, 0, 28.6, 1, 0.14, 'concreteDark');
  closets(west, -8.6, 2.5, 1.6, 15.4, 'brickSoot');
  closets(west, 6.2, 2.5, 1.6, 13.2, 'brick', 4.1);
  for (const [u, h] of [
    [-1.4, 23.2],
    [11.8, 22.4],
  ] as const) {
    west.mass('breast', 'box', u, 0, 2.6, 18.6, 0.9, 'brickSoot');
    west.trim(u, 9, 2.9, 0.3, 1, 'trim', { tier: 0 });
    stack(west.arch, u, 18.6, P + 0.46, 2.2, h - 18.6, 0.9, 5, 'brickSoot', 0);
  }
  for (const [i, y] of [1.6, ...floors].entries()) {
    row(west, -4.9, 3, y, i % 2 ? 'p' : 'P', { ...small, sill: false });
    row(west, 2, 2.6, y, i === 2 ? 'x' : 'p', { ...small, sill: false });
    if (i !== 1)
      row(west, 8.9, 2.4, y, i === 3 ? 'v' : 'p', { ...small, sill: false });
  }
  gallery(west, -5, 4.7, 8.2, 1.3, { bay: 4.6, bars: 0.2 });
  west.trim(0, 17.1, 28.6, 0.8, 0.3, 'trim', { tier: 0 });
  // Damp only in the clear bays between closets and breasts.
  for (const u of [-11.8, -5, 1.8, 8.6])
    west.decal(u, 0.05, 3.2, 2.1, 'damp', { out: 0.17 });
  // East flank: the roof stair stands here, so relief stays shallow.
  east.trim(0, 0, 28.6, 1, 0.12, 'concreteDark');
  for (const y of [4.3, 14.6])
    east.trim(0, y, 28.5, 0.28, 0.14, 'trim', { tier: 0 });
  east.trim(0, 17.1, 28.6, 0.6, 0.2, 'trim', { tier: 0 });
  east.mass('breast', 'box', -9.4, 0, 2.8, 18.6, 0.8, 'brickSoot');
  stack(east.arch, -9.4, 18.6, P + 0.4, 2.4, 4.4, 0.8, 4, 'brickSoot', 0);
  for (const [i, y] of [1.6, ...floors].entries()) {
    row(east, -5.5, 4.2, y, ['pp', 'px', 'pp', 'Pp', 'pp'][i]!, {
      ...small,
      sill: i > 0,
    });
    row(east, -12.4, 2.4, y, i === 3 ? 'x' : 'p', { ...small, sill: false });
  }
  east.text(-5.4, 13.93, 4.6, 0.63, 'BRACKEN');
  east.decal(-9.4, 1, 2.6, 7, 'soot', { out: 0.84 });
  downpipe(east, -2.6, 0, 16.8);
}
/** COMMUNAL WORKSHOP: a joiners' and cobblers' shop under a tall slate roof
 * with a ridge vent, hoist gable over the south door and an outside stair. */
function workshop(k: LevelKit) {
  const { arch: a } = roomFrame(k, 'communal-workshop'),
    PX = 14.3,
    PZ = 12.3,
    top = 14.75,
    south = wall(a, 0, PZ),
    north = wall(a, 2, PZ);
  // Roof: ridge along the front, masonry gables standing proud at both ends.
  const roof = a.at(0, 0, 0, 1);
  gable(roof, 0, top, 0, 25, 7.2, 28.2, 'brickSoot', 'slate', {
    over: 0.7,
    lap: -0.35,
  });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      a.box(
        'gable-step',
        s * 14.15,
        top,
        (i < 3 ? -1 : 1) * (11.3 - (i % 3) * 3.6),
        0.7,
        1.7 + (i % 3) * 2.05,
        3.4,
        'brickSoot',
      );
    a.box('gable-top', s * 14.15, top, 0, 0.7, 8, 4, 'brickSoot');
    stack(a, s * 13.9, top + 8, 0, 1.1, 2.2, 2.6, 4, 'brickSoot', 0);
  }
  a.box('ridge-vent', -2, top + 6.2, 0, 12, 1.9, 2.2, 'timber');
  a.mass('ridge-roof', 'prismX', -2, top + 8.1, 0, 12.6, 1.05, 3.2, 'slate');
  for (const f of [a.face('front', 1.1), a.face('back', 1.1)])
    for (let i = 0; i < 5; i++)
      f.window(
        (f.side === 'front' ? -2 : 2) + (i - 2) * 2.35,
        top + 6.75,
        1.9,
        1.1,
        'louvre',
      );
  for (const [f, name] of [
    [south, 'south'],
    [north, 'north'],
  ] as const) {
    const front = name === 'south';
    for (const s of [-1, 1]) {
      f.trim(s * 8.2, 0, 12.2, 0.9, 0.16, 'concreteDark');
      for (const u of [2.75, 7.4, 13.7])
        f.trim(s * u, 0.9, 0.8, 12.4, 0.34, 'brickSoot', { tier: 0 });
      // Workshop lights: broad arched windows, then loft hatches above.
      for (const [i, u] of [5.1, 10.5].entries()) {
        const w = i ? 3.6 : 2.6,
          c = (s > 0 ? ['grid', 'gridBroken'] : ['gridBroken', 'grid'])[
            (i + (front ? 0 : 1)) % 2
          ] as 'grid' | 'gridBroken';
        pane(f, s * u, 1.5, w, 2.5, i && s < 0 && front ? 'shutter' : c, {
          arch: true,
          frame: 'brickPale',
        });
        pane(f, s * u, 7.2, w - 0.6, 2.2, i ? 'grid' : 'sashBoarded');
        row(f, s * u, w + 0.4, 10.9, i ? 'p.p' : 'pp', { w: 0.95, h: 1.4 });
      }
      grime(f, s * 8, 11, s + 6, 0.19);
      downpipe(f, s * 12.7, 0, 13.4);
    }
    f.trim(0, 6.35, 28.6, 0.35, 0.36, 'trim', { tier: 0 });
    f.trim(0, 13.3, 28.9, 0.4, 0.42, 'trim', { tier: 0 });
    f.trim(0, 13.7, 29.2, 0.7, 0.66, 'brickSoot', { tier: 0 });
    f.trim(0, 3.75, 6.2, 0.18, 2.1, 'timber', { tier: 0 });
    f.trim(0, 3.93, 6.5, 0.12, 2.3, 'slate', { tier: 0 });
    for (const s of [-1, 1]) {
      f.trim(s * 2.28, 0, 0.44, 3.72, 0.32, 'trim');
      f.arch.bar(
        [s * 2.75, 2.75, f.plane + 0.3],
        [s * 2.75, 3.75, f.plane + 1.7],
        0.16,
        'timber',
      );
    }
    // The sign board spans the two door piers.
    f.trim(0, 5.25, 9.2, 1.05, 0.38, 'timber', { tier: 0 });
    f.text(0, 5.35, 9, 0.85, 'COMMUNAL WORKSHOP', { plate: front, out: 0.4 });
    // Loading doors stacked over the entrance.
    f.window(0, 7.3, 2, 2.6, 'plankDoor');
    f.trim(0, 9.9, 2.6, 0.3, 0.2, 'trim');
    f.trim(0, 7.05, 2.8, 0.25, 0.5, 'timber');
    f.window(0, 10.7, 1.8, 2, front ? 'void' : 'shutter');
  }
  // Hoist gable breaking the south eaves, its beam still out over the yard.
  gable(a, 0, top - 0.1, 10.6, 5.4, 4, 4.2, 'brickSoot', 'slate', {
    over: 0.3,
  });
  a.box('hoist-beam', 0, top + 1.9, 13.6, 0.3, 0.34, 3.4, 'iron');
  a.bar([0, top + 1.9, 14.9], [0, top - 1.5, 14.9], 0.05, 'iron');
  a.trim('box', 0, top - 1.9, 14.9, 0.36, 0.5, 0.3, 'rust');
  a.face('front', 12.7).window(0, top + 0.25, 1.5, 1.9, 'void', { out: 0.03 });
  for (const s of [-1, 1]) {
    dormer(
      a.face('front', 7.6),
      s * 8,
      top + 2.0,
      1.9,
      1.7,
      1.7,
      s > 0 ? 'pair' : 'void',
    );
    dormer(
      a.at(0, 0, 0, 2).face('front', 7.6),
      s * 7,
      top + 2.0,
      1.9,
      1.7,
      1.7,
    );
  }
  // Gable ends: tall blind arches, one painted, one patched.
  for (const [q, s] of [
    [1, 1],
    [3, -1],
  ] as const) {
    const f = wall(a, q, PX);
    f.trim(0, 0, 24.6, 0.9, 0.16, 'concreteDark');
    for (const u of [-11.7, -4, 4, 11.7])
      f.trim(u, 0.9, 1, 13, 0.36, 'brickSoot', { tier: 0 });
    f.trim(0, 13.4, 24.8, 0.5, 0.42, 'trim', { tier: 0 });
    f.shape('archRing', 0, 9.2, 6.4, 3, 0.26, 'brickPale');
    for (const u of [-7.9, 0, 7.9]) {
      row(f, u, 5.4, 2, s > 0 ? 'pp' : u ? 'xp' : 'gg', {
        w: 1.5,
        h: 2.1,
        full: true,
      });
      row(f, u, 5.4, 6.6, u === 0 ? 'xx' : 'Sp', { w: 1.4, h: 1.9 });
    }
    f.window(0, 9.5, 1.8, 1.9, 'louvre');
    grime(f, 0, 24, q, 0.19);
    if (s < 0) f.decal(3, 3, 4, 8, 'soot');
  }
}
/** The bare roof stair in its steel frame, with a covered top landing. */
function roofStair(k: LevelKit) {
  // World-aligned frame on the tower origin; flights run along z.
  const a = new Arch(k, 'court-roof-access/frame', 'tenements', -112, -9);
  // The house stands along the west side; the roof link lies over the last
  // landing.
  stairFrame(a, 6, (i) => (i === 5 ? ['west', 'end', 'inner'] : ['west']), {
    roof: 3.2,
  });
  railing(a, [5.1, 18, -4.08], [6.6, 18, -4.08], { post: 1.4, bars: 0.2 });
  // Roof over the top landing, carried by the north posts and the house wall.
  a.box('head-post', -3.06, 18.35, -4.65, 0.2, 3.1, 0.2, 'steel');
  a.box('head-beam', 1.8, 21.3, -4.4, 10, 0.24, 0.24, 'steel');
  a.box('head-beam', 1.8, 21.3, 0.1, 10, 0.24, 0.24, 'steel');
  a.box('head-post', -3.06, 18.35, 0.1, 0.2, 3.1, 0.2, 'steel');
  a.trim('box', 1.8, 21.7, -2.2, 10.8, 0.12, 6, 'corrugatedDark', {
    tier: 0,
    rx: 0.06,
  });
  railing(a, [-3.05, 18.35, -4.56], [5.05, 18.35, -4.56], {
    post: 1.5,
    bars: 0.2,
  });
  railing(a, [-3.06, 18.35, -4.5], [-3.06, 18.35, -0.7], {
    post: 1.4,
    bars: 0.2,
  });
  railing(a, [-1.7, 18.35, 2.56], [2.14, 18.35, 2.56], {
    post: 1.4,
    bars: 0.2,
  });
  a.stain(0, 0, -3, 5, 4, 'damp');
}
