import type { LevelKit } from '../../level-kit';
import { oculus } from './pumps-kit';
import type { Arch } from '../builder';
import { wallFrame } from '../registry';
import { block } from './tenements-block';
import { shopfront } from './tenements-buildings';
import {
  closets,
  door,
  downpipe,
  gable,
  gallery,
  oriel,
  pane,
  PLINTH,
  row,
  stack,
  washing,
} from './tenements-kit';
import { hearths } from './tenements-ruin';
/** A house that is no longer there: hearths, flues and shores on the wall. */
export function missingHouse(a: Arch, u: number, w: number) {
  const b = a.at(u, 0, 0),
    f = b.face('front', 0);
  hearths(f);
  for (const s of [-1, 1])
    f.mass('party-end', 'box', s * (w / 2 - 0.3), 0, 0.6, 24, 0.5, 'brickSoot');
  // Raking shores spring from a pier tall enough to walk round.
  for (const x of [-w / 2 + 1.6, w / 2 - 1.6]) {
    b.box('shore-pier', x, 0, 2.3, 0.8, 2.8, 0.8, 'concreteDark');
    b.bar([x, 2.7, 2.3], [x, 9.4, 0.05], 0.3, 'timber', { tier: 0 });
    b.bar([x, 2.7, 2.2], [x, 5.6, 0.05], 0.26, 'timber', { tier: 0 });
    f.trim(x, 4.9, 0.36, 5.2, 0.12, 'timber', { tier: 0 });
  }
  stack(b, -1.5, 22.5, 0.35, 2.3, 7.2, 1, 4, 'brickSoot', 0);
  f.decal(0, 15.5, w - 2, 8, 'streakA');
}
/** North wall: gate 02, then the back streets. u runs west to east, x = u - 135. */
export function north(k: LevelKit) {
  const a = wallFrame(k, 'north-street', 'tenements', -135, -68.5, 0);
  // Slot between the west corner house and the gate turret.
  a.trim('box', -64.6, 0, 0.1, 3.4, 25.6, 0.5, 'brickSoot', { tier: 0 });
  {
    const f = block(a, {
      u: -42.3,
      courses: 'heads',
      w: 7.9,
      d: 4.6,
      h: 19.6,
      finish: 'brick',
      roof: 'gable',
      rise: 6.4,
      rows: ['pdp', 'p.p', 'p.P', 'p.p', 'x.p'],
      stacks: [[-2.8, 9, 3]],
    });
    oriel(f, 0, 8.6, 2.2, 7, 0.9, 'brickSoot', ['pair', 'pair']);
  }
  {
    const f = block(a, {
      u: -31.8,
      courses: 'heads',
      w: 13,
      d: 1.8,
      h: 26.8,
      finish: 'render',
      tone: 0.7,
      frame: 'concreteDark',
      roof: 'torn',
      rise: 4.2,
      rows: [
        'p.px..p',
        'pp.p..p',
        '.pP.p.p',
        'v.p.p.p',
        'pp.vv..',
        'vp.v..v',
        'v..vv.p',
      ],
    });
    closets(f, 3.8, 2.3, 1.5, 17.6, 'brickSoot');
    f.decal(-2, 17, 8, 9, 'scorch');
    f.decal(-3, 19, 6, 7, 'soot', { out: 0.05 });
  }
  {
    // Blank stores wall behind the workshop, buttressed and piped.
    const f = block(a, {
      u: -16,
      w: 17.6,
      d: 0.8,
      h: 24.2,
      finish: 'brickSoot',
      roof: 'parapet',
      rise: 2.6,
      rows: ['', '', '', '', 'x.pp.x', 'pp.pp.'],
    });
    for (const u of [-8.2, -2.8, 2.8, 8.2])
      f.mass('buttress', 'box', u, 0, 1, 14, 1, 'brick');
    for (const u of [-8.2, -2.8, 2.8, 8.2])
      f.shape('shedN', u, 14, 1, 1.6, 1, 'trim', { tier: 0 });
    for (const [i, u] of [-5.5, 0, 5.5].entries()) {
      f.window(u, 1, 3.4, 5.6, i === 1 ? 'shutter' : 'bricked');
      f.shape('archRing', u, 6.6, 4.4, 2.2, 0.2, 'brickPale');
      f.decal(u, 8.6, 4, 5, 'streakA');
    }
    f.arch.pipe(
      [
        [-8, 10.6, f.plane + 1.3],
        [8.4, 10.6, f.plane + 1.3],
      ],
      0.42,
      'rust',
      { joint: 5.4 },
    );
  }
  {
    const f = block(a, {
      u: 0,
      w: 13.6,
      courses: 'both',
      d: 3.4,
      h: 20.4,
      finish: 'brick',
      roof: 'mansard',
      rise: 4.4,
      rows: ['dp.pd', 'pp.pp', 'pp.xp', 'Pp.pp', 'pp.pp'],
      piers: 'brickSoot',
      skip: [1, 2],
      stacks: [
        [-4.6, 8.6, 5],
        [4.6, 7.8, 5],
      ],
    });
    f.mass('stair-bay', 'box', 0, 0, 3, 24.8, 1, 'brickPale');
    f.shape('pyramid', 0, 24.8, 3.4, 3.4, 1.8, 'slate', { tier: 0 });
    const g = f.arch.face('front', f.plane + 1);
    for (let i = 0; i < 6; i++)
      pane(g, 0, 3.2 + i * 3.45, 1.1, 1.9, i === 3 ? 'sashBroken' : 'sash');
    door(g, 0, { tile: 'plankDoor' });
  }
  block(a, {
    u: 13.4,
    w: 12,
    d: 2,
    h: 23.8,
    finish: 'brickSoot',
    frame: 'brickPale',
    roof: 'crow',
    rise: 6.6,
    rows: ['p.dp', 'pppp', 'pxpP', 'pp.p', '.ppp', 'pp.p'],
    stacks: [[-4.4, 7.4, 4]],
  });
  {
    const f = block(a, {
      u: 26.4,
      w: 13,
      d: 1.2,
      h: 26.4,
      finish: 'brick',
      roof: 'lean',
      rise: 2,
      rows: ['dpdpd', 'pdpdp', 'dpdxd', 'pdpdP', 'dvdpd', 'ppBpp', 'pppxp'],
      stacks: [
        [-3.6, 5.4, 5],
        [4.4, 4.8, 4],
      ],
    });
    for (const y of [4.7, 8.2, 11.6, 15.1])
      gallery(f, 0, 12.4, y, 1.4, { bay: 4.1 });
    for (const x of [-6, -2, 2, 6])
      f.arch.trim('box', x, 4.5, f.plane + 1.32, 0.14, 14, 0.14, 'iron');
    washing(
      f.arch,
      [-2, 9.9, f.plane + 1.5],
      [6, 9.9, f.plane + 1.5],
      'l.ss.l',
    );
  }
  boardSchool(a);
}
/** Board school: three tall-windowed gables and a bell flèche, not a house. */
function boardSchool(a: Arch) {
  const b = a.at(53.4, 0, 0),
    wing = b.face('front', 2);
  b.box('school', 0, 0, 0.85, 39.6, 19.4, 2.3, 'brickPale');
  b.trim('prismX', 0, 19.4, 0.3, 39.6, 5, 4.4, 'slate', { tier: 0 });
  wing.trim(0, 0, 39.6, 1.2, PLINTH, 'concreteDark');
  for (const y of [6.8, 13.3, 18.8]) wing.trim(0, y, 39.7, 0.35, 0.22, 'trim');
  for (const s of [-1, 1])
    for (const [y, pattern] of [
      [2, s > 0 ? 'gG' : 'gg'],
      [8.4, s > 0 ? 'gg' : 'Gg'],
      [14.6, 'gg'],
    ] as const)
      row(wing, s * 8.6, 5.6, y, pattern, { w: 2.2, h: 3.4, full: y < 3 });
  for (const [i, [u, w, h, rise]] of (
    [
      [-15.6, 8.4, 19.6, 6.4],
      [0, 11.6, 21.4, 8.6],
      [15.6, 8.4, 18.6, 6.4],
    ] as const
  ).entries()) {
    const f = b.at(u, 0, 0).face('front', 3.2);
    f.arch.box('gable-bay', 0, 0, 1.45, w, h, 3.5, 'brick');
    gable(f.arch, 0, h, 0.9, w, rise, 4.6, 'brick', 'slate', {
      over: 0.3,
      lap: 0.1,
      far: true,
    });
    f.trim(0, 0, w + 0.1, 1.2, PLINTH, 'concreteDark');
    for (const y of [6.8, 13.3]) f.trim(0, y, w + 0.1, 0.35, 0.22, 'trim');
    for (const s of [-1, 1])
      f.trim(s * (w / 2 - 0.4), 1.2, 0.8, h - 1.4, 0.24, 'brickSoot', {
        tier: 0,
      });
    // The first house of Pound Street stands across the corner of the last bay.
    const [at, run] = i === 2 ? [-0.95, 4.9] : [0, w - 2];
    row(f, at, run, 2, i === 1 ? 'g.g' : 'Gg', { w: 2.2, h: 3.6, full: true });
    row(f, at, run, 8.4, i === 1 ? 'ggG' : 'gg', { w: 2.3, h: 3.6 });
    row(f, at, run, 14.6, i === 1 ? 'gGg' : 'gB', { w: 2.2, h: 3.4 });
    if (i === 1) {
      door(f, 0, { w: 1.7, h: 2.7, hood: 'gable' });
      f.text(0, 19.4, 8.6, 1.1, 'BOARD SCHOOL');
      oculus(f, 0, 24.5, 1.9, 'void', { tier: 1 });
    } else f.window(0, h + 1.1, 1, 2, 'louvre');
  }
  b.trim('box', -8, 22.4, 0.4, 1.8, 4.4, 1.8, 'timber', { tier: 0 });
  for (const f of [
    b.at(-8, 0, 0.4).face('front', 0.9),
    b.at(-8, 0, 0.4).face('left', 0.9),
  ])
    f.window(0, 24.2, 1.3, 2.2, 'louvre');
  b.trim('pyramid', -8, 26.8, 0.4, 2.6, 4.4, 2.6, 'slate', { tier: 0 });
  stack(b, 8.4, 21, 0.3, 2.6, 7, 1.1, 5, 'brickSoot', 0);
}
/** East wall north of the corner block: u runs north to south, z = u - 42. */
export function eastNorth(k: LevelKit) {
  const a = wallFrame(k, 'pound-street', 'tenements', -61.5, -42, 3);
  {
    const f = block(a, {
      u: -19.4,
      courses: 'heads',
      w: 11.6,
      d: 3,
      h: 22.8,
      finish: 'brickSoot',
      roof: 'mansard',
      rise: 4,
      // Clear of the school's end bay on the left and the closets.
      rows: ['.pd..p', '.pp..p', '.pP..p', '.pp..p', '.xp..p', '.pp..P'],
      skip: [0, 2],
      piers: 'brick',
      stacks: [[-3.8, 8, 5]],
    });
    closets(f, 1.4, 2.2, 1.3, 19.2, 'brick', 4.1);
  }
  missingHouse(a, -7.4, 11);
  {
    const f = block(a, {
      u: 5.2,
      w: 12.6,
      d: 2.4,
      h: 19,
      finish: 'brick',
      frame: 'brickPale',
      roof: 'lean',
      rise: 4.4,
      slate: 'rust',
      rows: ['.', 'pp.pp', 'pP.xp', 'pp.pp', 'pv.pp'],
      skip: [3],
    });
    shopfront(f, 2.4, 6.4, 'RAG & BONE', 'sashBoarded');
    door(f, -4.4, { hood: 'slab' });
    // The wall above carries the taller flues of the house that was cut down.
    for (const x of [-3.6, 3])
      stack(f.arch, x, 17, 0.35, 2.4, 13.4, 1, 4, 'brickSoot', 0);
  }
  {
    const f = block(a, {
      u: 18,
      courses: 'heads',
      w: 12.2,
      d: 3.4,
      h: 24.4,
      finish: 'brickPale',
      roof: 'gable',
      rise: 6.4,
      rows: ['p.dp', 'p.p', 'P.p', 'p.p', 'x.p', 'p.p', 'ppp'],
      win: [1.15, 1.7],
      piers: 'brickSoot',
      stacks: [[4.6, 5.6, 3]],
    });
    oriel(f, 0, 5.2, 2.6, 13.2, 1, 'brick', [
      'pair',
      'pairBoarded',
      'pair',
      'pair',
    ]);
  }
}
/** East wall south of gate 01, along the first lane: z = u + 50. */
export function eastSouth(k: LevelKit) {
  const a = wallFrame(k, 'gate-street', 'tenements', -61.5, 50, 3);
  {
    const f = block(a, {
      u: -26.8,
      courses: 'both',
      w: 11.4,
      d: 2.8,
      h: 21,
      finish: 'brick',
      roof: 'gable',
      rise: 6.8,
      rows: ['pd.p', 'pp.p', 'p.pP', 'pp.p', 'ppxp'],
      piers: 'brickSoot',
      stacks: [[4.2, 8.4, 4]],
    });
    f.text(0, 19.2, 7.4, 0.9, 'MODEL DWELLINGS');
    downpipe(f, 4.7, 0, 20);
  }
  {
    const f = block(a, {
      u: -15,
      w: 11.8,
      d: 1.2,
      h: 26.6,
      finish: 'render',
      tone: 0.7,
      frame: 'concreteDark',
      roof: 'parapet',
      rise: 2.4,
      rows: ['dpdp', 'pdpd', 'dpxd', 'pdPd', 'dpdp', 'vdpd', 'pp.p'],
      stacks: [[-3.8, 5, 4]],
    });
    for (const y of [4.7, 8.2, 11.6, 15.1])
      gallery(f, 0, 11.4, y, 1.4, { bay: 3.8 });
    for (const x of [-5.5, 0, 5.5])
      f.arch.trim('box', x, 4.5, f.plane + 1.32, 0.14, 13.9, 0.14, 'iron');
    washing(
      f.arch,
      [-5.4, 13.2, f.plane + 1.5],
      [0, 13.2, f.plane + 1.5],
      'ss.l',
    );
  }
  {
    const f = block(a, {
      u: -2.4,
      courses: 'heads',
      w: 13,
      d: 3.6,
      h: 18.6,
      finish: 'brickPale',
      roof: 'mansard',
      rise: 4.2,
      rows: ['.', 'pp.pp', 'pPxpp', 'pp.pp', 'pp.pv'],
      skip: [1],
      piers: 'brick',
      stacks: [
        [-4.4, 8, 5],
        [4.6, 9, 4],
      ],
    });
    shopfront(f, -2.6, 6.2, 'PAWNBROKER', 'gridBroken');
    door(f, 1.9, {});
    pane(f, 4.4, 1.2, 1.4, 1.8, 'pairBoarded');
  }
  {
    const f = block(a, {
      u: 10.2,
      w: 12,
      d: 1.8,
      h: 25.8,
      finish: 'brick',
      frame: 'brickPale',
      roof: 'twin',
      rise: 5,
      rows: ['pd.p', 'pppp', 'pxpp', 'p.pP', 'pp.p', 'Pppp', 'p.pp'],
      skip: [0, 2],
      stacks: [[0, 6.4, 3]],
    });
    closets(f, -3, 1.6, 1.4, 20.4, 'brickSoot');
    closets(f, 3, 1.6, 1.4, 15, 'brickSoot', 4.1);
  }
  {
    const f = block(a, {
      u: 24,
      courses: 'heads',
      w: 15.4,
      d: 3.2,
      h: 22,
      finish: 'brickSoot',
      roof: 'crow',
      rise: 7,
      rows: ['p.pd.p', 'pp..pp', 'pP..pp', 'pp..xp', 'pp..pp', 'pp..pp'],
      win: [1, 1.6],
      stacks: [
        [-6, 7.6, 3],
        [6, 6.8, 3],
      ],
    });
    f.trim(0, 5.4, 4, 15, 0.08, 'render', { tier: 0, tone: 0.52 });
    f.text(0, 16.6, 3.7, 0.9, 'BEDS 4D', { out: 0.1 });
    f.decal(0, 8, 3.8, 7, 'streakA', { out: 0.1 });
    downpipe(f, -2.4, 0, 21);
  }
}
