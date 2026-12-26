import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { roomFrame, wallFrame } from '../registry';
import type { WindowTile } from '../finishes';
import { dressStanchion, lattice } from './hall-kit';
/** Exterior of the enterable NORTH LIGHT WAREHOUSE and the crane that serves
 * it from the lane. The west gallery runs through the building, so its three
 * decks meet blind doors on both end walls. */
export function northLightWarehouse(k: LevelKit): void {
  const { arch: a, w, d, h } = roomFrame(k, 'north-light-warehouse'),
    south = a.face('front', d / 2 + 0.3),
    north = a.face('back', d / 2 + 0.3),
    west = a.face('left', w / 2 + 0.3),
    east = a.face('right', w / 2 + 0.3);
  endWall(a, south, w, h, 1);
  endWall(a, north, w, h, -1);
  laneFront(west, d, h);
  alleyFront(east, d, h);
  northLights(a, w, h);
  laneCrane(wallFrame(k, 'lane-crane', 'hall', 0, 0, 0));
}
/** End wall face, half the room's depth plus half its wall. */
const PLANE = 30.3;
/** Door end: canopy, gallery doors one above another, stair windows. */
function endWall(a: Arch, f: Facade, w: number, h: number, dir: 1 | -1) {
  // The gallery crosses at world x 105, three metres west of the centre line.
  const g = -3 * dir;
  for (const u of [-w / 2 + 0.55, w / 2 - 0.55])
    f.trim(u, 0, 1.3, h, 0.3, 'brickPale', { tier: 0 });
  for (const u of [4.4, -7.2])
    f.trim(u * dir, 0, 0.9, 19.2, 0.3, 'brickSoot', { tier: 0 });
  f.trim(0, 19.2, w + 0.4, 0.4, 0.34, 'trim', { tier: 0 });
  // Steel door surround and a canopy on tie rods; the 4 m doorway stays open.
  for (const s of [-1, 1]) {
    f.trim(s * 2.35, 0, 0.6, 3.9, 0.3, 'steel', { tier: 0 });
    a.bar(
      [s * 2.6, 4.5, dir * (PLANE + 2.1)],
      [s * 2.6, 5.5, dir * PLANE],
      0.08,
      'iron',
    );
  }
  f.trim(0, 3.7, 5.4, 0.6, 0.32, 'steel', { tier: 0 });
  f.trim(0, 4.3, 6.4, 0.2, 2.3, 'corrugatedDark', { tier: 0 });
  for (const y of [6, 12, 18]) {
    f.window(g, y, 1.8, 2.5, y === 12 ? 'plankDoor' : 'steelDoor');
    f.trim(g, y + 2.5, 2.6, 0.3, 0.3, 'trim');
  }
  f.text(4.8 * dir, 20.6, 8.2, 1.5, 'NORTH LIGHT');
  for (const [u, y, tile] of [
    [7.6, 2.4, 'bricked'],
    [7.6, 8.4, 'sash'],
    [7.6, 14.6, 'sashBroken'],
    [2.6, 8.4, 'sashBoarded'],
    [2.6, 14.6, 'sash'],
    [-9.2, 3, 'sash'],
    [-9.2, 9.4, 'bricked'],
  ] as const)
    f.opening(u * dir, y, 1.7, 3.2, tile, { frame: 'brickPale' });
  f.decal(7.6 * dir, 5.6, 2.6, 2.8, 'streakA');
  f.decal(2.6 * dir, 11.6, 2.6, 3, 'rustStreak');
  eaves(f, w, h);
}
function eaves(f: Facade, w: number, h: number) {
  f.trim(0, h - 0.7, w + 1.4, 0.7, 0.5, 'trim', { tier: 0 });
  f.trim(0, h - 1.1, w + 0.8, 0.4, 0.28, 'brickPale');
}
/** Sixty metres along the lane: giant piers in three rhythms, not a grid. */
function laneFront(f: Facade, d: number, h: number) {
  for (const u of [-29.6, -23, -16.4, -5.6, 1, 10.4, 16.4, 22.6, 29.6])
    f.trim(u, 0, 1.1, h, 0.3, 'brickSoot', { tier: 0 });
  const tall = (u: number, tile: WindowTile, top: WindowTile) => {
    f.opening(u, 2.6, 3, 6.4, tile, { frame: 'brickPale', proud: 0.2 });
    f.opening(u, 11, 3, 4.6, top, {
      arched: true,
      frame: 'brickPale',
      tier: 2,
    });
    f.decal(u, 0, 3.4, 2.4, 'streakA');
  };
  tall(-26.3, 'gridBroken', 'sash');
  tall(-19.7, 'grid', 'sashBroken');
  tall(4, 'grid', 'bricked');
  tall(7.6, 'gridBroken', 'sash');
  tall(19.5, 'sashBoarded', 'sash');
  tall(26.1, 'bricked', 'sashBroken');
  // Wide bay: blocked cart door, tie-rod crosses and the painted name.
  f.trim(-11, 0.2, 7.4, 5.4, 0.1, 'brick', { tier: 0 });
  f.window(-11, 0.2, 4, 4, 'shutter', { out: 0.12 });
  f.trim(-11, 5.4, 8, 0.6, 0.34, 'steel', { tier: 0 });
  f.window(-11, 7.4, 7, 2.6, 'ribbon');
  f.text(-11, 11.6, 9.4, 1.5, 'WAREHOUSE 4');
  f.window(-11, 14.6, 5.4, 3, 'louvre');
  // Narrow blind bay that hides the hoist shaft.
  f.trim(13.4, 0, 4.4, h, 0.18, 'corrugatedDark', { tier: 0 });
  f.window(13.4, 0.1, 2.4, 2.8, 'steelDoor', { out: 0.2 });
  for (const y of [7, 12, 17])
    f.window(13.4, y, 2, 2.4, y === 12 ? 'void' : 'louvre', { out: 0.2 });
  for (const u of [-21.4, -8, 6, 21])
    f.trim(u, 18.6, 0.9, 0.9, 0.42, 'iron', { rz: 0.78 });
  f.trim(0, 17.8, d + 0.3, 0.4, 0.3, 'trim', { tier: 0 });
  for (const u of [-26.3, -19.7, 4, 7.6, 19.5, 26.1])
    f.window(u, 19.6, 2.4, 2.2, u === 4 ? 'pairBoarded' : 'pair');
  f.decal(-13, 5, 4, 7, 'crack');
  f.decal(23, 8, 5, 8, 'rustStreak');
  eaves(f, d, h);
}
/** The alley face is plainer, patched, and laced with pipes. */
function alleyFront(f: Facade, d: number, h: number) {
  for (const u of [-29.6, -20, -10.4, -1.6, 9, 19, 29.6])
    f.trim(u, 0, 1, h, 0.3, 'brickSoot', { tier: 0 });
  for (const [u, tile, high] of [
    [-24.8, 'sashBoarded', 'grid'],
    [-15.2, 'bricked', 'gridBroken'],
    [-6, 'gridBroken', 'louvre'],
    [3.7, 'louvre', 'bricked'],
    [14, 'bricked', 'grid'],
    [24.3, 'grid', 'gridBroken'],
  ] as const) {
    f.opening(u, 3, 3.6, 3.4, tile, { frame: 'brickPale' });
    f.window(u, 13, 5, 3.6, high);
    f.trim(u, 12.7, 5.6, 0.3, 0.26, 'trim');
    if (u !== -15.2) f.decal(u, 7, 4.4, 5.6, u > 0 ? 'streakA' : 'rustStreak');
  }
  // A sheet patch covers the wall here, so the run-off is on the sheet.
  f.trim(-15, 8.6, 8.4, 3.4, 0.14, 'corrugatedDark', { tier: 0 });
  f.decal(-15, 8.6, 4.4, 3.4, 'rustStreak', { out: 0.16 });
  f.trim(0, 17.8, d + 0.3, 0.4, 0.3, 'trim');
  eaves(f, d, h);
}
/** Five unequal north lights on the slab, with a gap for the old tank. */
function northLights(a: Arch, w: number, h: number) {
  const roof = h + 0.35,
    glass = [
      [-25.2, 8.4, 4.4],
      [-16.2, 8.4, 4.4],
      [-5.6, 10.6, 5.4],
      [5.4, 9.4, 4.8],
      [23.4, 11, 5.4],
    ] as const;
  for (const [i, [z, len, rise]] of glass.entries()) {
    a.mass(
      'north-light',
      'shedN',
      0,
      roof,
      z,
      w - 0.8,
      rise,
      len,
      i % 2 ? 'corrugatedDark' : 'slate',
    );
    const f = a.face('back', -(z - len / 2));
    for (let n = 0; n < 4; n++) {
      f.window(
        -7.95 + n * 5.3,
        roof + 0.6,
        4.9,
        rise - 1.1,
        (n + i) % 3 ? 'skylight' : 'gridBroken',
      );
      f.trim(-5.3 + n * 5.3, roof, 0.24, rise, 0.2, 'iron');
    }
    f.trim(0, roof + rise - 0.4, w - 0.4, 0.4, 0.36, 'iron', { tier: 0 });
  }
}
/** Crane runway along the lane: the old columns westwards, corbels eastwards. */
function laneCrane(a: Arch) {
  const columns = [-215, -191, -167, -143, -119];
  for (const z of columns) {
    dressStanchion(a, 73, z, 30, 1.6, 1.6);
    a.trim('box', 73, 30, z, 2.2, 0.5, 2.2, 'iron', { tier: 0 });
    a.box('corbel', 74.3, 18.4, z, 1.1, 1.2, 0.9, 'steel');
    a.bar([74.6, 18.5, z], [73.7, 16, z], 0.26, 'steel', { tier: 0 });
    // Ties back to the boundary keep the row upright.
    if (z !== -215)
      a.bar([72.3, 26.6, z], [61.4, 23, z], 0.3, 'steel', { tier: 0 });
  }
  a.box('runway', 74.5, 19.6, -167, 0.5, 1.5, 97, 'steel');
  a.trim('box', 74.5, 21.1, -167, 0.9, 0.14, 97, 'iron', { tier: 0 });
  a.trim('box', 74.5, 19.5, -167, 0.9, 0.12, 97, 'iron', { tier: 0 });
  a.box('runway', 95.9, 19.6, -164, 0.5, 1.5, 60, 'steel');
  a.trim('box', 95.9, 21.1, -164, 0.9, 0.14, 60, 'iron', { tier: 0 });
  for (let i = 0; i < 6; i++) {
    const z = -190 + i * 10.4;
    a.box('corbel', 96.2, 18.4, z, 1, 1.2, 0.8, 'concrete');
    a.bar([95.8, 18.5, z], [96.6, 16.4, z], 0.3, 'steel');
  }
  // Gullies along the warehouse foot, and what decades of cranes dripped.
  for (const z of [-188, -171.6, -151, -139])
    a.stain(95.6, 0, z, 1.1, 1.1, 'grille');
  for (const [x, z, w, d, tile] of [
    [88.6, -156, 7, 8, 'oilA'],
    [79, -167, 6, 9, 'damp'],
    [93.6, -176, 4, 10, 'damp'],
    [84, -196, 9, 7, 'oilB'],
    [124, -172, 7, 12, 'damp'],
    [123, -143, 6, 7, 'oilB'],
  ] as const)
    a.stain(x, 0, z, w, d, tile);
  // Lattice bridge parked half way, chains swinging over the lane.
  const z = -156;
  for (const s of [-1, 1]) {
    lattice(
      a,
      [74.6, 21.4, z + s],
      [95.8, 21.4, z + s],
      [0, 2.2, 0],
      9,
      0.28,
      'steel',
    );
    a.box('carriage', s < 0 ? 74.5 : 95.9, 21.15, z, 0.8, 0.6, 4, 'iron');
  }
  a.box('lane-crab', 88.4, 23.5, z, 2.6, 1.3, 2.6, 'rust');
  a.trim('box', 85.2, 23.6, z, 20, 0.1, 1.4, 'iron');
  a.bar([88.4, 23.6, z], [88.4, 12.4, z], 0.09, 'iron', { tier: 0 });
  a.trim('box', 88.4, 11.4, z, 0.7, 1.1, 0.5, 'rust', { tier: 0 });
  for (const s of [-1, 1])
    a.bar([88.4, 11.5, z], [88.4 + s * 1.4, 9.6, z], 0.08, 'iron');
  a.trim('box', 88.4, 9.2, z, 4.6, 0.45, 0.4, 'iron', { tier: 0 });
}
