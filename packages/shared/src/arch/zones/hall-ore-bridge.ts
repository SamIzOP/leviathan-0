import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { landmark, wallFrame } from '../registry';
import { lattice, sheetX, type P3 } from './hall-kit';
/** Ore-handling bridge over the north yard: a broad pier leg, a thin shear
 * leg, a through truss with the belt gallery on top, and the shore apron
 * jammed in its raised position. Local x runs west to east, -32 to 32. */
const DECK = 44,
  DEPTH = 8.4,
  SIDE = 4,
  HINGE = -17,
  EAST_END = 32,
  PIER = -9,
  SHEAR = 26;
export function oreBridge(k: LevelKit): void {
  const a = landmark(k, 'ore-bridge', 'hall', 160, -235, 78, {
    prop: 'prop.ore-bridge',
    w: 49,
    d: 10,
    dx: 7.5,
  });
  pierLeg(a);
  shearLeg(a);
  girder(a);
  apron(a);
  conveyor(a);
  trolley(a);
  orePockets(wallFrame(k, 'ore-pockets', 'hall', 0, -246, 0));
}
const t0 = { tier: 0 } as const;
/** Four battered legs on concrete blocks, braced in every plane. */
function pierLeg(a: Arch) {
  const levels = [4.6, 14, 23.5, 33.5, DECK],
    leg = (sx: number, sz: number, y: number): P3 => {
      const t = (y - 4.6) / (DECK - 4.6);
      return [PIER + sx * (6.6 - 2.6 * t), y, sz * (4.4 - (4.4 - SIDE) * t)];
    };
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      a.box('footing', PIER + sx * 6.6, 0, sz * 4.2, 2.6, 0.9, 1.6, 'concrete');
      a.box('foot', PIER + sx * 6.6, 0.9, sz * 4.3, 1.5, 3.9, 1.2, 'steel');
      a.trim('box', PIER + sx * 6.6, 4.5, sz * 4.3, 1.9, 0.3, 1.5, 'iron', t0);
      a.bar(leg(sx, sz, 4.6), leg(sx, sz, DECK), 0.95, 'steel', t0);
    }
  for (let i = 0; i < levels.length; i++) {
    const y = levels[i]!,
      up = levels[i + 1];
    for (const s of [-1, 1]) {
      if (i) {
        a.bar(leg(-1, s, y), leg(1, s, y), 0.5, 'steel', t0);
        a.bar(leg(s, -1, y), leg(s, 1, y), 0.45, 'steel', t0);
      }
      if (!up) continue;
      a.bar(leg(-1, s, y), leg(1, s, up), 0.34, 'steel', t0);
      a.bar(leg(1, s, y), leg(-1, s, up), 0.34, 'steel', t0);
      a.bar(leg(s, -1, y), leg(s, 1, up), 0.28, 'steel', t0);
    }
  }
  // Zigzag ladder flights and landings inside the tower.
  for (let i = 0; i < 6; i++) {
    const y = 8 + i * 5.8,
      s = i % 2 ? 1 : -1;
    a.bar(
      [PIER - s * 2.6, y, -1.4],
      [PIER + s * 2.6, y + 5.8, -1.4],
      0.22,
      'iron',
      { tier: 1 },
    );
    a.trim('box', PIER + s * 3.1, y + 5.7, 0, 1.6, 0.14, 8.4, 'iron');
  }
}
/** Hinged A-shaped leg: a single plane, so it reads as a line from the south. */
function shearLeg(a: Arch) {
  for (const s of [-1, 1]) {
    a.box('footing', SHEAR, 0, s * 4.2, 2.2, 0.9, 1.6, 'concrete');
    a.box('foot', SHEAR, 0.9, s * 4.3, 1.1, 3.9, 1, 'steel');
    a.trim('box', SHEAR, 4.5, s * 4.3, 1.5, 0.3, 1.4, 'iron', t0);
    a.bar([SHEAR, 4.6, s * 4.3], [SHEAR, 41.6, s * 1.6], 0.8, 'steel', t0);
  }
  for (const [y0, y1] of [
    [6, 16],
    [16, 26],
    [26, 35],
  ] as const) {
    const w = (y: number) => 4.3 - (2.7 * (y - 4.6)) / 37;
    a.bar([SHEAR, y1, -w(y1)], [SHEAR, y1, w(y1)], 0.4, 'steel', t0);
    a.bar([SHEAR, y0, -w(y0)], [SHEAR, y1, w(y1)], 0.26, 'steel', t0);
  }
  a.trim('cylinderZ', SHEAR, 41.4, 0, 1.7, 1.7, 5, 'rust', t0);
  a.box('saddle', SHEAR, 42.8, 0, 2.4, 1.3, 9, 'steel');
}
/** Deep through truss: two planes, floor beams and portal bracing. */
function girder(a: Arch) {
  const n = 7,
    w = (EAST_END - HINGE) / n;
  for (const s of [-1, 1]) {
    // Solid chords so the span shows up to anything that samples the masses.
    for (const [name, y, h] of [
      ['chord', DECK, 0.9],
      ['top-chord', DECK + DEPTH - 0.8, 0.8],
    ] as const)
      a.box(
        name,
        (HINGE + EAST_END) / 2,
        y,
        s * SIDE,
        EAST_END - HINGE,
        h,
        0.7,
        'steel',
      );
    for (let i = 0; i <= n; i++) {
      const x = HINGE + i * w;
      a.bar(
        [x, DECK + 0.4, s * SIDE],
        [x, DECK + DEPTH - 0.4, s * SIDE],
        0.5,
        'steel',
        t0,
      );
      if (i === n) break;
      const flip = i < 3;
      a.bar(
        [x, DECK + (flip ? DEPTH - 0.4 : 0.4), s * SIDE],
        [x + w, DECK + (flip ? 0.4 : DEPTH - 0.4), s * SIDE],
        0.42,
        'steel',
        t0,
      );
      a.bar(
        [x + w / 2, DECK + DEPTH / 2, s * SIDE],
        [x + w / 2, DECK + 0.4, s * SIDE],
        0.2,
        'steel',
      );
    }
    // Walkway outside the south chord, with its rail.
    if (s === 1) {
      a.trim('box', 7.5, DECK - 0.1, 5, 48, 0.12, 1.3, 'iron', t0);
      lattice(
        a,
        [-16, DECK, 5.6],
        [31.4, DECK, 5.6],
        [0, 1.1, 0],
        12,
        0.1,
        'iron',
        {
          tier: 1,
          web: 1,
        },
      );
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = HINGE + i * w;
    a.trim('box', x, DECK - 0.3, 0, 0.5, 0.7, 9, 'steel', t0);
    a.trim('box', x, DECK + DEPTH - 0.6, 0, 0.4, 0.5, 8.4, 'steel', t0);
    if (i < n)
      a.bar(
        [x, DECK + DEPTH - 0.3, i % 2 ? -SIDE : SIDE],
        [x + w, DECK + DEPTH - 0.3, i % 2 ? SIDE : -SIDE],
        0.22,
        'steel',
        t0,
      );
  }
  for (const z of [-1.7, 1.7])
    a.trim('box', 7.5, DECK - 0.5, z, 49, 0.4, 0.3, 'rust', t0);
}
/** Shore apron, hinged at the west end and hauled up to sixty degrees. */
function apron(a: Arch) {
  const angle = (61 * Math.PI) / 180,
    len = 30,
    dir: P3 = [-Math.cos(angle), Math.sin(angle), 0],
    up: P3 = [Math.sin(angle), Math.cos(angle), 0],
    at = (t: number, lift: number, z: number): P3 => [
      HINGE + dir[0] * t + up[0] * lift,
      DECK + 0.6 + dir[1] * t + up[1] * lift,
      z,
    ],
    n = 6;
  for (const s of [-1, 1]) {
    a.bar(at(0, 0, s * 3.4), at(len, 0, s * 2.6), 0.6, 'steel', t0);
    a.bar(at(1, 5, s * 3.4), at(len, 1.4, s * 2.6), 0.5, 'steel', t0);
    for (let i = 0; i < n; i++) {
      const p = (len * i) / n,
        q = (len * (i + 1)) / n,
        depth = (t: number) => 5 - (3.6 * t) / len,
        z = (t: number) => s * (3.4 - (0.8 * t) / len);
      a.bar(at(q, 0, z(q)), at(q, depth(q), z(q)), 0.26, 'steel', t0);
      a.bar(at(p, 0, z(p)), at(q, depth(q), z(q)), 0.26, 'steel', t0);
      if (s === 1) {
        a.bar(at(q, 0, -z(q)), at(q, 0, z(q)), 0.26, 'steel', t0);
        a.bar(at(p, 0, -z(p)), at(q, 0, z(q)), 0.18, 'steel', t0);
      }
    }
  }
  a.trim('cylinderZ', HINGE, DECK - 0.4, 0, 1.6, 1.6, 9.4, 'rust', t0);
  // Gallows frame over the pier, back stays and the apron hoist ropes.
  const head: P3 = [PIER + 1, 75.6, 0];
  for (const s of [-1, 1]) {
    a.bar([PIER - 2.4, DECK + DEPTH, s * SIDE], head, 0.6, 'steel', t0);
    a.bar([PIER + 5.6, DECK + DEPTH, s * SIDE], head, 0.5, 'steel', t0);
    a.bar([25, DECK + DEPTH, s * SIDE], head, 0.24, 'iron', t0);
    a.bar(at(len - 1.5, 1.4, s * 2.6), head, 0.16, 'iron', t0);
    a.bar(at(len * 0.55, 3, s * 2.9), head, 0.16, 'iron', t0);
  }
  a.bar([PIER - 0.6, 65, -1.9], [PIER - 0.6, 65, 1.9], 0.36, 'steel', t0);
  a.box('gallows-head', head[0], 75, 0, 2.2, 1.4, 3, 'iron');
  a.trim('cylinderZ', head[0], 76, 0, 1.5, 1.5, 2, 'rust', t0);
  a.trim('box', head[0], 77.3, 0, 0.16, 0.8, 0.16, 'iron', t0);
}
/** Enclosed belt gallery on the top chords, with the drive house. */
function conveyor(a: Arch) {
  const y = DECK + DEPTH,
    x0 = -2.4,
    x1 = 30.5,
    mid = (x0 + x1) / 2,
    w = x1 - x0;
  a.box('conveyor', mid, y, 0, w, 2.9, 3.6, 'corrugated');
  for (const s of [-1, 1])
    a.mass(
      'conveyor-roof',
      'prismX',
      s < 0 ? x0 + w / 4 : x1 - w / 4 + 1,
      y + 2.9,
      0,
      s < 0 ? w / 2 + 0.6 : w / 2 - 2,
      1.2,
      4.3,
      s < 0 ? 'corrugatedDark' : 'rust',
    );
  for (const side of ['front', 'back'] as const) {
    const f = a.at(mid, 0, 0).face(side, 1.8);
    for (let i = 0; i < 8; i++) {
      const u = -w / 2 + 2.6 + i * 3.95;
      // The drive house swallows the east end of the gallery.
      if (mid + (side === 'front' ? u : -u) > EAST_END - 9.5) continue;
      f.window(u, y + 1.2, 2.4, 1, i % 3 === 2 ? 'void' : 'ribbon');
    }
  }
  a.box('drive-house', EAST_END - 6, y + 0.1, 0, 7, 5.4, 6.4, 'corrugatedDark');
  a.mass(
    'drive-roof',
    'shedW',
    EAST_END - 6,
    y + 5.5,
    0,
    7.8,
    1.8,
    7.2,
    'slate',
  );
  for (const side of ['front', 'back'] as const)
    a.at(EAST_END - 6, 0, 0)
      .face(side, 3.2)
      .window(0, y + 1.6, 4.4, 2.2, 'gridBroken');
}
/** Man-trolley under the bridge, its cab, and a clamshell grab hanging high. */
function trolley(a: Arch) {
  const x = 9;
  a.box('trolley', x, DECK - 2.4, 0, 5, 1.9, 4.4, 'plate');
  a.trim('box', x, DECK - 0.6, 0, 5.6, 0.3, 4.8, 'iron', t0);
  a.box('trolley-cab', x + 3.6, DECK - 5, 1.2, 2.2, 2.8, 2.2, 'plate');
  for (const side of ['front', 'right'] as const)
    a.at(x + 3.6, 0, 1.2)
      .face(side, 1.1)
      .window(0, DECK - 4.2, 1.8, 1.5, 'gridBroken');
  a.bar([x + 3.6, DECK - 2.2, 1.2], [x + 2, DECK - 1, 1.2], 0.4, 'iron', t0);
  const grab = 25.6;
  for (const sx of [-0.5, 0.5])
    for (const sz of [-0.4, 0.4])
      a.bar(
        [x + sx * 2, DECK - 2.4, sz],
        [x + sx, grab + 3.6, sz],
        0.12,
        'iron',
        t0,
      );
  a.box('grab-head', x, grab + 2.7, 0, 1.9, 1, 1.5, 'rust');
  for (const s of [-1, 1]) {
    a.bar(
      [x + s * 0.8, grab + 3, 0],
      [x + s * 2.1, grab + 1.5, 0],
      0.4,
      'iron',
      t0,
    );
    // Open jaws: two dished shells and their teeth.
    sheetX(
      a,
      [x + s * 0.35, grab + 0.9],
      [x + s * 2.4, grab + 1.9],
      0,
      2.9,
      0.5,
      'rust',
    );
    sheetX(
      a,
      [x + s * 2.2, grab - 0.9],
      [x + s * 2.5, grab + 1.9],
      0,
      2.7,
      0.4,
      'rust',
    );
    for (const z of [-1, 0, 1])
      a.bar(
        [x + s * 2.2, grab - 0.8, z],
        [x + s * 1.7, grab - 1.6, z],
        0.24,
        'iron',
        t0,
      );
  }
}
/** Low concrete stock pens against the north wall, below the grab. */
function orePockets(a: Arch) {
  const depth = 5;
  for (const [i, x] of [160.4, 168.2, 175.4, 182.6].entries()) {
    a.box('pen-wall', x, 0, depth / 2, 0.8, 5.2, depth, 'concreteDark');
    a.mass(
      'pen-toe',
      'shedN',
      x,
      0,
      depth + 0.9,
      0.8,
      5.2,
      1.8,
      'concreteDark',
    );
    if (i === 3) break;
    const w = [7, 6.4, 6.4][i]!,
      cx = x + 0.4 + w / 2,
      h = [3.6, 1.7, 2.8][i]!;
    a.mass(
      'ore',
      'shedN',
      cx,
      0,
      depth / 2,
      w,
      h,
      depth,
      i === 1 ? 'rust' : 'iron',
    );
    a.stain(cx, 0, depth + 2.4, w + 1, 5, 'soot', { spin: Math.PI });
  }
}
