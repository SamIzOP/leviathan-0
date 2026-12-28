import type { LevelKit } from '../level-kit';
import { Arch } from './builder';
import type { FinishName } from './finishes';
import { stack } from './zones/tenements-kit';
import { buildYardWorks } from './yard-works';
/** Finishing work done after the whole site is dressed, so that nothing placed
 * from a seed earlier moves because of it. */
export function polish(k: LevelKit) {
  buildYardWorks(k);
  dockScreen(k);
  boundaryRun(k);
  tenementRoof(k);
  skyline(k);
  thinOut(k);
}
/** Goods bays along the 45 m screen in front of the transit loft. Operators run
 * along this face, so nothing below head height stands more than 5 cm proud. */
function dockScreen(k: LevelKit) {
  const a = new Arch(k, 'run/dock-screen/front', 'rail', -117, -113.6),
    f = a.face('front', 0.35),
    bays: readonly FinishName[] = [
      'rust',
      'corrugated',
      'timber',
      'corrugatedDark',
      'rust',
      'corrugated',
    ],
    w = 45 / bays.length;
  bays.forEach((finish, i) => {
    const u = (i + 0.5) * w - 22.5;
    f.trim(u, 1, w - 0.4, 4.1, 0.03, finish, { tier: 0, tone: 0.85 });
    f.trim(u, 0, w - 0.4, 1, 0.05, 'concreteDark', { tier: 0 });
    if (i % 2 === 0) {
      f.window(
        u,
        0.9,
        3.6,
        i === 2 ? 2.4 : 3.5,
        i === 2 ? 'plankDoor' : 'shutter',
        {
          out: 0.05,
        },
      );
      f.trim(u, i === 2 ? 3.3 : 4.4, 4.2, 0.24, 0.12, 'steel', { tier: 1 });
      f.decal(u, 0, 4, 0.9, 'hazard', { out: 0.07, tier: 1 });
    } else f.decal(u + 1.4, 1.6, 2.4, 3.2, 'rustStreak', { out: 0.05 });
  });
  for (let i = 0; i <= bays.length; i++) {
    const x = Math.max(-22.2, Math.min(22.2, i * w - 22.5));
    // One post stops under the painted dock number.
    f.trim(x, 0, 0.36, i === 2 ? 3.2 : 5.9, 0.05, 'steel', { tier: 0 });
    // Wall jibs swing from every other post, well over anyone's head.
    if (i % 2) continue;
    a.bar([x, 5.3, 0.3], [x, 7.9, 0.3], 0.26, 'steel', { tier: 0 });
    a.bar([x, 7.6, 0.2], [x, 7.6, 2.7], 0.2, 'steel', { tier: 0 });
    a.bar([x, 6, 0.35], [x, 7.6, 1.8], 0.14, 'steel', { tier: 1 });
    a.bar([x, 7.6, 2.4], [x, 5.6, 2.4], 0.06, 'iron', { tier: 1 });
    a.trim('box', x, 5.2, 2.4, 0.3, 0.45, 0.3, 'rust', { tier: 1 });
  }
  f.trim(0, 5.4, 45, 0.16, 0.12, 'iron', { tier: 0 });
}
/** The 48 m yard wall beside the east lane: brick and render bays between piers,
 * blocked arches, a service pipe. Both faces are run along, so they stay flush. */
function boundaryRun(k: LevelKit) {
  const a = new Arch(k, 'rail/run-line/face', 'rail', -72, -143, 3),
    bays: readonly FinishName[] = [
      'brickSoot',
      'render',
      'brick',
      'brickSoot',
      'concreteDark',
      'brick',
      'brickSoot',
      'render',
    ];
  for (const side of ['front', 'back'] as const) {
    const f = a.face(side, 0.35),
      flip = side === 'front' ? 1 : -1;
    bays.forEach((finish, i) => {
      const u = flip * (i * 6 - 21);
      f.trim(u, 0.9, 5.6, 4.7, 0.03, finish, { tier: 0 });
      if (i % 3 === 0)
        f.window(u, 0.9, 2.6, 2.9, 'bricked', { out: 0.05, tier: 1 });
      else
        f.decal(u + 0.6, 1.2, 2.6, 4, i % 2 ? 'damp' : 'streakA', {
          out: 0.05,
        });
    });
    f.trim(0, 0, 48, 0.9, 0.05, 'concreteDark', { tier: 0 });
    for (let i = 0; i <= bays.length; i++)
      f.trim(
        Math.max(-23.8, Math.min(23.8, i * 6 - 24)),
        0,
        0.4,
        6,
        0.05,
        'trim',
        { tier: 0 },
      );
    f.text(flip * 9, 2.3, 4.6, 1.1, side === 'front' ? 'KAINOS' : 'ROAD 6', {
      out: 0.05,
    });
  }
  a.trim('box', 0, 6, 0, 48.2, 0.22, 1, 'trim', { tier: 0 });
  a.pipe(
    [
      [-23.6, 6.55, 0],
      [23.6, 6.55, 0],
    ],
    0.32,
    'rust',
    { joint: 6 },
  );
  for (let x = -21; x <= 21; x += 6)
    a.trim('box', x, 6.2, 0, 0.2, 0.3, 0.5, 'iron', { tier: 1 });
}
/** The 29 m roof of the open tenement: two roof lights, a party wall with its
 * stack, laid felt and old repairs, set between what already stands there. */
function tenementRoof(k: LevelKit) {
  const top = 18.35,
    a = new Arch(k, 'bracken-tenement/roofwork', 'tenements', -128, 5, 0, top);
  for (let x = -12; x <= 12; x += 3)
    a.trim('box', x, 0, 0, 0.14, 0.02, 27.6, 'iron', { tier: 1 });
  for (const [x, z, w, d, finish, tone] of [
    [-9, 9, 5.8, 5, 'slate', 1.2],
    [7.5, -7, 5.8, 7, 'slate', 0.8],
    [4.5, 10.5, 2.8, 6, 'concreteDark', 0.8],
    [-4.5, -8, 5.8, 4, 'plate', 0.8],
    [10.5, 3, 2.8, 5, 'plate', 0.7],
  ] as const)
    a.trim('box', x, 0, z, w, 0.03, d, finish, { tier: 1, tone });
  for (const [x, z] of [
    [-0.5, -3.8],
    [2.5, 4],
  ] as const) {
    a.box('light-kerb', x, 0, z, 6, 1.5, 2.2, 'trim', { tone: 0.8 });
    a.mass('light-roof', 'prismX', x, 1.5, z, 6.4, 1.2, 2.6, 'plate');
    for (const face of ['front', 'back'] as const)
      a.at(x, 0, z).face(face, 1.1).window(0, 0.45, 5.4, 0.9, 'ribbon');
  }
  a.box('party-wall', -9, 0, -8, 0.36, 1, 10, 'brickSoot');
  a.trim('box', -9, 1, -8, 0.56, 0.14, 10.1, 'trim', { tier: 0 });
  stack(a, -9, 0, -1.6, 1, 3.2, 2.6, 4, 'brickSoot', 0);
  for (const [x, z, tile] of [
    [-3, 8, 'damp'],
    [6, 0.2, 'oilB'],
    [-6.5, -11, 'damp'],
  ] as const)
    a.stain(x, 0.03, z, 4, 3.4, tile, { tier: 1 });
}
/** Two districts sit at their mid-distance triangle budget: pieces under 90 cm
 * there are drawn close up only, which pays for the yard works. */
function thinOut(k: LevelKit) {
  for (const s of k.level.skins!)
    if (
      s.tier === 1 &&
      (s.zone === 'core' || s.zone === 'hall') &&
      s.shape !== 'quad' &&
      Math.max(s.size.x, s.size.y, s.size.z) < 0.9
    )
      s.tier = 2;
}
/** Landmarks weather darkest where they stand highest: from the ground they are
 * read against a pale sky, and thin pale steel 150 m off vanished into it. The
 * long members up there are drawn stouter for the same reason. */
function skyline(k: LevelKit) {
  const ids = new Set(k.level.landmarks!.map((l) => l.id));
  for (const s of [...k.level.solids!, ...k.level.skins!]) {
    if (!s.owner || !ids.has(s.owner) || s.finish === 'text') continue;
    const up = Math.min(1, Math.max(0, (s.position.y - 14) / 16));
    s.tone = (s.tone ?? 1) * (1 - 0.6 * up);
    if (up && 'tier' in s && s.tier === 0 && s.rotation && s.size.y > 3)
      for (const axis of ['x', 'z'] as const)
        if (s.size[axis] < 1.3)
          s.size[axis] = Math.min(1.4, s.size[axis] * (1 + 0.7 * up));
  }
}
