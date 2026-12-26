import type { Arch } from '../builder';
import type { FinishName } from '../finishes';
import { rebar, truss, type P3 } from './core-kit';
/** North end bay of the cast house (local z -38..-26): roof down, walls broken
 * in steps, one arch left standing without its wall, trusses hanging from the
 * torn gable onto the divider. */
export function castHouseRuin(b: Arch) {
  tornGable(b);
  brokenWalls(b);
  loneArch(b);
  fallenRoof(b);
}
function tornGable(b: Arch) {
  const f = b.face('back', 26);
  // Black mouth of the hall over the divider, ragged brick round it.
  f.window(0, 22.1, 13, 3.4, 'void', { tier: 0 });
  f.window(0.4, 25.5, 6.4, 1.6, 'void', { tier: 0 });
  for (const [u, y, w, h] of [
    [-6.2, 22, 1.4, 1.9],
    [6, 22, 1.8, 1.2],
    [-4.4, 24.6, 2.4, 1.1],
    [4.3, 24.2, 1.9, 1.5],
    [1.8, 26, 1.7, 1.2],
  ] as const)
    f.trim(u, y, w, h, 0.35, 'brickSoot', { tier: 0 });
  f.decal(0, 23, 15, 5.4, 'soot', { out: 0.4 });
  // Floor lines and the ghost of the lost bay on both returns.
  // The wall stubs stand against the inner part: 21 m high in the east (-u),
  // 12.2 m in the west.
  for (const [s, u, w, su, sw] of [
    [-1, -9.9, 1.9, -9.9, 2],
    [1, 8.4, 3, 10.1, 1.6],
  ] as const) {
    f.window(u, 12.4, w, 4.6, 'void', { tier: 0 });
    f.trim(s * 8.4, 11.6, 5, 0.8, 0.5, 'concreteDark', { tier: 0 });
    f.decal(u, 15.6, w + 0.2, 6, 'soot', { out: 0.06 });
    f.decal(su, 2, sw, 9, 'streakA');
  }
  // Sheeting torn past the gable.
  const slope = Math.atan2(6.2, 11);
  for (const [x, len, droop, w] of [
    [10.4, 3.6, 0.5, 2.6],
    [6.4, 2.4, 0.24, 2.2],
    [-9.2, 4.2, 0.62, 3],
    [-5.4, 1.9, 0.2, 2],
  ] as const)
    b.trim(
      'box',
      x,
      22 + 6.2 - Math.abs(x) * (6.2 / 11) + 0.1 - (droop * len) / 2,
      -26.6 - len / 2,
      w,
      0.12,
      len,
      x > 7 ? 'rust' : 'corrugated',
      { tier: 0, rz: -Math.sign(x) * slope, rx: -droop },
    );
}
/** Solid stub with an uneven, leaning broken head. */
function stub(
  b: Arch,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  finish: FinishName,
  lean: number,
) {
  b.box('stub', x, 0, z, w, h, d, finish, { tone: 0.9 });
  b.trim(
    'box',
    x - w * 0.08,
    h - 0.5,
    z - d * 0.14,
    w * 0.8,
    1.3,
    d * 0.6,
    finish,
    {
      tier: 0,
      rx: lean,
      rz: -lean * 0.7,
      tone: 0.85,
    },
  );
  b.trim(
    'box',
    x + w * 0.2,
    h - 0.35,
    z + d * 0.26,
    w * 0.45,
    0.8,
    d * 0.36,
    finish,
    {
      rx: -lean * 1.4,
      tone: 1,
    },
  );
}
function brokenWalls(b: Arch) {
  for (const [z, d, h, lean] of [
    [-27.8, 3.6, 21, 0.2],
    [-30.4, 1.6, 15.2, -0.3],
    [-32, 1.6, 16.6, 0.25],
    [-33.7, 1.8, 11.2, 0.35],
    [-35.3, 1.4, 8.2, -0.3],
    [-36.8, 1.6, 5.8, 0.3],
  ] as const)
    stub(b, 7.4, z, 2.8, h, d, 'brickSoot', lean);
  for (const [z, d, h, lean] of [
    [-27.4, 2.8, 12.2, 0.3],
    [-29.6, 1.6, 8.6, -0.3],
    [-31.6, 2.4, 7.3, 0.25],
  ] as const) {
    stub(b, -7.6, z, 3.2, h, d, 'brickSoot', lean);
    rebar(b, -7.6, h + 0.5, z, [1.8, 0.4], 4, z);
  }
  for (const [z, h] of [
    [-27.4, 9.6],
    [-32.4, 7.3],
  ] as const) {
    stub(b, -17, z, 2, h, 1.7, 'render', 0.3);
    rebar(b, -17, h + 0.6, z, [1.2, 0.8], 5, z);
  }
  // Raw divider core exposed on both sides where the bay is gone.
  for (const side of ['right', 'left'] as const) {
    const core = b.face(side, 6),
      m = side === 'right' ? 1 : -1;
    for (const u of [28.6, 32.4, 36.9])
      core.trim(m * u, 0, 1.1, 21.6, 0.34, 'concreteDark', { tier: 0 });
    for (const y of [6.4, 15.6])
      core.trim(m * 32, y, 12, 0.9, 0.7, 'render', { tier: 0, tone: 0.75 });
    // Pockets where the floor beams tore out, above the stubs.
    for (const [u, y] of side === 'right'
      ? ([
          [30.4, 16.8],
          [34.6, 16.8],
        ] as const)
      : ([
          [31.2, 7.6],
          [34.6, 7.6],
          [27.4, 16.8],
          [30.4, 16.8],
          [34.6, 16.8],
        ] as const))
      core.window(m * u, y, 0.9, 1.1, 'void', { out: 0.05 });
    core.decal(m * 34.6, 8.4, 4, 6, 'scorch');
    core.decal(m * 30.4, 16.6, 4, 5, 'soot');
    if (side === 'left') core.decal(m * 34.6, 1, 3, 5, 'crack');
  }
  // Floor slab snapped off its beams, still hanging by its bars.
  b.trim('box', 10.6, 7.7, -30.6, 5.2, 0.5, 5, 'render', {
    tier: 0,
    rz: -0.5,
    tone: 0.7,
  });
  rebar(b, 12.7, 6.6, -30.6, [0.4, 4], 6, 2);
  b.trim('box', -9.8, 6.6, -30.2, 3.6, 0.5, 4.4, 'render', {
    tier: 0,
    rz: 0.42,
    tone: 0.7,
  });
  // Rubble field: low, blocking, with bars.
  b.model('rubble', 'collapsed-wall', 12, 0, -28.4, { quarter: 1 });
  b.model('rubble', 'rebar-rubble', 12.2, 0, -35.2);
  b.model('rubble', 'broken-slab', -12.4, 0, -28.8);
  b.model('rubble', 'rebar-rubble', -12, 0, -33.2, { quarter: 1 });
  b.stain(12, 0, -32, 10, 9, 'soot');
  b.stain(20, 0, -36, 8, 6, 'damp');
}
/** Sixth tapping arch: ring and piers survive, everything above has gone. */
function loneArch(b: Arch) {
  const x = 16.6,
    f = b.face('right', 18);
  for (const [z, d, h] of [
    [-27.3, 2.4, 10.6],
    [-36.7, 2.4, 6.2],
  ] as const) {
    stub(b, x, z, 2.8, h, d, 'brickSoot', z < -30 ? 0.12 : 0.3);
    f.trim(-z, 5.9, d + 0.3, 0.4, 0.3, 'render', { tier: 0, tone: 0.85 });
    f.trim(-z, 0, d + 0.3, 0.9, 0.25, 'concreteDark', { tier: 0 });
  }
  f.shape('archRing', 32, 6.2, 8.5, 4.25, 0.7, 'render', {
    tier: 0,
    tone: 0.85,
  });
  b.at(x - 0.6, 0, -32)
    .face('right', 0.5)
    .shape('archRing', 0, 6.2, 8.4, 4.2, 1.6, 'brickSoot', { tier: 0 });
  // Spandrel teeth clinging to the haunches.
  for (const [z, y, w, h] of [
    [-29.1, 8.4, 1.2, 2.6],
    [-30, 9.8, 0.9, 1.6],
    [-35, 8, 1, 1.2],
  ] as const)
    b.trim('box', x, y, z, 2, h, w, 'brickSoot', { tier: 0, rx: 0.06 });
  rebar(b, x, 11.2, -27.6, [1.8, 1.4], 6, 1);
  f.decal(27.2, 1, 2.2, 5, 'streakA');
  f.decal(36.7, 1, 2.2, 4, 'crack');
}
function fallenRoof(b: Arch) {
  // First truss still up, sagging between the divider and the nave stub.
  truss(b, [-11, 20.8, -28.6], [9.6, 21.2, -29.2], 2.6, 8, 0.36, 'rust', {
    tier: 0,
  });
  // Second has slid off the divider and leans over the lone arch.
  truss(b, [2.4, 22.3, -33.4], [18.6, 9.6, -31.2], 2.2, 7, 0.34, 'rust', {
    tier: 0,
  });
  // Third went right through: nose down in the yard on a slab of wall.
  b.model('rubble', 'collapsed-wall', 22, 0, -34.6, { quarter: 1 });
  truss(b, [8.6, 15.4, -35.6], [22, 2.7, -34.8], 1.8, 6, 0.3, 'rust', {
    tier: 1,
  });
  // Fourth lies broken across the west stubs.
  truss(b, [-5.4, 21.9, -35.6], [-16.6, 7.4, -33], 1.9, 6, 0.3, 'rust', {
    tier: 1,
  });
  // Purlins torn out of the gable, kinked down.
  for (const [x, y, l, drop] of [
    [9.8, 22.9, 3.4, 1.1],
    [7, 24.5, 5.2, 2.6],
    [3.6, 26.4, 4, 0.7],
    [-3.2, 26.6, 5.6, 2.2],
    [-6.6, 24.6, 3.6, 0.6],
    [-9.6, 23, 4.8, 3],
  ] as const) {
    const mid: P3 = [x, y - drop * 0.15, -26 - l * 0.6];
    b.bar([x, y, -25.8], mid, 0.28, 'rust', { tier: 0 });
    b.bar(mid, [x + (x > 0 ? 0.6 : -0.5), y - drop, -26 - l], 0.26, 'rust', {
      tier: 0,
    });
  }
  // Runway girder survives as a stub with its stanchion.
  b.box('runway-stub', 12.6, 11.2, -29.5, 0.8, 1.4, 7, 'rust');
  b.box('stanchion', 12.6, 0, -32.4, 0.8, 11.3, 0.8, 'iron');
}
