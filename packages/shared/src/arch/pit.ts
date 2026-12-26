import type { LevelKit } from '../level-kit';
import { Arch, type Turn } from './builder';
import { put, putAll } from './props';
import { counter } from './furniture';
/** The casting pit in the floor of Narrow Iron. Its outline is a real hole in
 * the ground slab (foundry-redesign.ts); everything here lines and serves it. */
export const PIT = { x0: 149, x1: 158, z0: -185, z1: -117, depth: 5 } as const;
const { x0, x1, z0, z1, depth } = PIT,
  W = x1 - x0,
  D = z1 - z0,
  CX = (x0 + x1) / 2,
  CZ = (z0 + z1) / 2,
  /** Footbridges at floor level. */
  BRIDGES = [-160, -138] as const;
export function buildPit(k: LevelKit) {
  const a = new Arch(k, 'pit/narrow-iron', 'hall', 0, 0),
    zone = k.zone;
  k.zone = 'hall';
  // The floor is an earth slab like the lowered yards; the lining stands on it.
  k.box('sunken-hall', CX, -depth - 1, CZ, W + 1, 1, D + 1, 'concrete', true);
  for (const x of [x0 + 0.15, x1 - 0.15])
    a.box('lining', x, -depth, CZ, 0.3, depth - 0.04, D, 'brickSoot');
  // The end walls stop at the stairs, whose top treads close the rest.
  for (const [x, z] of [
    [154.92, z0 + 0.15],
    [152.08, z1 - 0.15],
  ] as const)
    a.box('lining', x, -depth, z, 5.5, depth - 0.04, 0.3, 'brickSoot');
  for (const [s, x] of [
    ['right', x0],
    ['left', x1],
  ] as const) {
    const f = a.at(x, 0, CZ).face(s, 0.3);
    for (const u of f.bays(D, 8.5))
      f.trim(u, -depth, 0.7, depth - 0.1, 0.14, 'concreteDark', { tier: 1 });
    f.trim(0, -1.2, D - 1, 0.24, 0.1, 'rust', { tier: 1 });
    for (const u of [-8.5, 8.5])
      f.decal(u + 2, -4.6, 5, 4, 'scorch', { out: 0.06 });
  }
  k.stairs('pit-hall-north', 150.75, -depth, z0 + 34 * 0.42, depth, 2.8, -1);
  k.stairs('pit-hall-south', 156.25, -depth, z1 - 34 * 0.42, depth, 2.8, 1);
  for (const z of BRIDGES) {
    a.box('bridge', CX, -0.32, z, W, 0.32, 3, 'plate', { platform: true });
    for (const s of [-1, 1]) {
      a.trim('box', CX, -0.8, z + s * 1.3, W - 0.4, 0.5, 0.2, 'rust', {
        tier: 0,
      });
      for (const x of [x0 + 1.5, CX, x1 - 1.5])
        put(a, 'railing', x, z + s * 1.42);
      a.bar(
        [x0 + 0.3, -2.4, z + s * 1.3],
        [x0 + 2.4, -0.7, z + s * 1.3],
        0.16,
        'rust',
      );
      a.bar(
        [x1 - 0.3, -2.4, z + s * 1.3],
        [x1 - 2.4, -0.7, z + s * 1.3],
        0.16,
        'rust',
      );
    }
  }
  // Rails round the rim, open at stairs and bridges and broken where the last
  // cast went over the side.
  const open = (x: number, z: number) =>
    BRIDGES.some((b) => Math.abs(z - b) < 3.1) ||
    (x < CX && z < z0 + 14.5 && z > z0 + 14) ||
    (x > CX && Math.abs(z + 149) < 3) ||
    (x < CX && Math.abs(z + 126) < 3);
  for (const x of [x0 - 0.12, x1 + 0.12])
    for (let z = z0 + 1.5; z < z1; z += 3.09)
      if (!open(x, z))
        put(a, 'railing', x, z, { quarter: 1, tint: (-z % 7) / 7 });
  for (const x of [153.75, 156.76]) put(a, 'railing', x, z0 - 0.12);
  for (const x of [150.24, 153.25]) put(a, 'railing', x, z1 + 0.12);
  // Casting bay: a bogie on its own track, ingot moulds, vats and slag pots.
  for (const x of [152.8, 154.2])
    a.trim('box', x, -depth, -150, 0.12, 0.12, 36, 'rust', { tier: 1 });
  put(a, 'flat-wagon', 153.5, -152.5, { y: -depth + 0.02, tint: 0.7 });
  for (let i = 0; i < 9; i++) {
    const z = -168 + i * 1.7;
    if (i === 5) continue;
    a.mass(
      'ingot-mould',
      'taper',
      156.6,
      -depth,
      z,
      1.1,
      1.9,
      1.1,
      i % 3 ? 'iron' : 'rust',
    );
  }
  putAll(
    a.at(0, -depth, 0),
    [
      ['vat', 151.3, -164.6],
      ['slag-pot', 151.2, -145.9],
      ['slag-pot', 151.2, -142.4, 1],
      ['press', 156.4, -178.6, 3],
      ['forge', 156.2, -174, 3],
      ['broken-slab', 156.2, -148.6, 1],
      ['rebar-rubble', 151.4, -128],
      ['drum', 157.2, -137.4],
      ['drum', 157.2, -138.3],
      ['tool-chest', 157.2, -135.6, 3],
      ['valve-station', 151, -135, 1],
    ].map((r) => r as [string, number, number, Turn?]),
  );
  put(a, 'furnace-door', 154.94, -184.5, { y: -depth, scale: 0.85 });
  a.stain(153.5, -depth, -150, 7, 12, 'scorch');
  a.stain(153, -depth, -173, 6, 6, 'soot');
  a.stain(153.5, -depth, -141, 1, 1, 'grille');
  k.decor(
    'flood-hall',
    'box',
    153.5,
    -depth + 0.02,
    -126,
    W - 0.7,
    0.02,
    14,
    'glass',
    'surface',
    undefined,
    '#30464d',
  );
  overhead(a);
  // Painted edge, so the drop reads from a sprint.
  for (const x of [x0 - 0.8, x1 + 0.8])
    for (let z = z0 + 6; z < z1; z += 11.2)
      a.stain(x, 0, z, 1, 4.4, 'hazard', { tier: 1 });
  controlBooth(a.at(146, 0, -92));
  k.zone = zone;
}
/** Two crane girders hang between the furnace range and the 18 m gallery. */
function overhead(a: Arch) {
  for (const [z, hook] of [
    [-152, 154],
    [-172, 151.5],
  ] as const) {
    a.box('crane-girder', 151.15, 16.4, z, 18.34, 1.24, 0.9, 'steel');
    for (let x = 143.5; x < 159; x += 2.6)
      a.bar([x, 16.4, z], [x + 1.3, 15.3, z], 0.14, 'iron', { tier: 1 });
    a.trim('box', 151.1, 15.15, z, 16.6, 0.18, 0.4, 'iron', { tier: 0 });
    a.trim('box', hook, 14.7, z, 2, 1.8, 1.8, 'rust', { tier: 0 });
    for (const s of [-0.35, 0.35])
      a.bar([hook + s, 14.8, z], [hook + s, 9, z], 0.07, 'iron', { tier: 0 });
    a.trim('box', hook, 8.4, z, 1.2, 0.7, 0.5, 'iron', { tier: 0 });
    if (z === -152) put(a, 'ladle', hook, z, { y: 6, hung: true, tint: 0.3 });
    else a.trim('ring', hook, 7.7, z, 0.8, 0.8, 0.8, 'iron', { tier: 1 });
  }
}
/** Foreman's booth where the pit bell was rung. */
function controlBooth(a: Arch) {
  a.box('booth', 0, 0, 0, 3.2, 3, 5.4, 'plate');
  a.trim('box', 0, 3, 0, 3.6, 0.2, 5.8, 'iron', { tier: 0 });
  for (const face of ['left', 'right'] as const) {
    const f = a.face(face, 1.6);
    f.window(0, 1.3, 4.6, 1.2, 'ribbon');
    f.trim(0, 1.1, 4.9, 0.14, 0.14, 'iron');
  }
  a.face('back', 2.7).opening(0, 0, 1, 2.2, 'steelDoor', {
    frame: 'iron',
    sill: false,
  });
  a.face('front', 2.7).text(0, 2.35, 2.6, 0.45, 'PIT CONTROL', { plate: true });
  counter(a, 0, 3.4, 2.6, 0.8, 0.95, 'steelPale');
}
