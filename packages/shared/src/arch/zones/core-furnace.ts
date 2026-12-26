import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { landmark } from '../registry';
import {
  band,
  door,
  handrail,
  hoop,
  ladder,
  ringPlatform,
  trestle,
  type P3,
  main,
} from './core-kit';
/** Levels of the stack, metres above grade. */
const DECK = 5.8,
  MANTLE = 22,
  THROAT = 57,
  TOP_DECK = 62;
/** Stack diameters at each 7 m tier from the mantle to the throat. */
const SHAFT = [13.4, 12.4, 11.4, 10.4, 9.4, 8.4];
/** Local axes are world axes: +x east (skip hoist), -x west (downcomer),
 * -z north (tap hole facing the burn point). */
export function buildFurnace(k: LevelKit) {
  const a = landmark(k, 'vesper-furnace', 'core', 115, 45, 84, {
    prop: 'prop.furnace',
    w: 21,
    d: 19,
  });
  hearth(a);
  stack(a);
  columns(a);
  furnaceTop(a);
  downcomer(a);
  skipHoist(a);
}
/** Concrete base with the tap hole, steel hearth jacket and tuyere belt. */
function hearth(a: Arch) {
  a.box('pad', 0, 0, 0, 21, 0.3, 19, 'concreteDark', { tone: 0.8 });
  a.box('base', 0, 0.3, 1.7, 13, 4.7, 9.4, 'concrete', { tone: 0.85 });
  for (const s of [-1, 1])
    a.box('base-cheek', s * 4.8, 0.3, -4.6, 3.4, 4.7, 3.2, 'concrete', {
      tone: 0.85,
    });
  a.box('tap-lintel', 0, 3.9, -4.6, 6.2, 1.1, 3.2, 'concreteDark');
  const back = a.face('back', 3);
  back.window(0, 0.3, 6.2, 3.6, 'void', { tier: 0 });
  back.shape('cylinderZ', 0, 1.1, 1.9, 1.9, 0.3, 'rust', { tier: 1 });
  back.shape('cylinderZ', 0, 1.5, 1.1, 1.1, 0.34, 'iron', {
    tier: 1,
    tone: 0.3,
  });
  const north = a.face('back', 6.2);
  north.trim(0, 3.7, 6.8, 0.35, 0.3, 'rust');
  north.decal(0, 3.7, 9, 2.6, 'soot', { tier: 1, out: 0.32 });
  for (const s of [-1, 1]) {
    north.decal(s * 4.8, 0.3, 3, 4, s > 0 ? 'scorch' : 'spall');
    north.trim(s * 4.8, 0.3, 3.7, 0.9, 0.25, 'concreteDark');
  }
  // Iron runner from the tap hole out over the pad, between low kerbs.
  for (const s of [-1, 1])
    a.trim('box', s * 0.75, 0.05, -8.6, 0.35, 0.3, 5, 'rust', { tier: 1 });
  a.stain(0, 0.31, -7.6, 6, 5, 'scorch');
  a.stain(0.4, 0.02, -12.6, 7, 6, 'scorch', { spin: 0.6 });
  // Cast floor.
  a.box('cast-floor', 0, 5, 0, 20, 0.8, 18, 'plate', { tone: 0.8 });
  a.trim('box', 0, 4.55, 0, 20.3, 0.5, 18.3, 'iron', { tier: 0 });
  handrail(
    a,
    [
      [-9.8, -8.8],
      [9.8, -8.8],
      [9.8, 8.8],
      [-9.8, 8.8],
      [-9.8, -8.8],
    ],
    DECK,
  );
  // Hearth jacket with vertical staves.
  a.mass('jacket', 'cylinder', 0, DECK, 0, 11.2, 6.8, 11.2, 'plate', {
    tone: 0.75,
  });
  for (let i = 0; i < 16; i++) {
    const q = (i / 16) * Math.PI * 2;
    a.bar(
      [Math.sin(q) * 5.6, DECK, Math.cos(q) * 5.6],
      [Math.sin(q) * 5.6, 12.4, Math.cos(q) * 5.6],
      0.4,
      'iron',
      { tier: 1 },
    );
  }
  for (const y of [6.4, 9.4]) band(a, 0, y, 0, 11.7, 0.5, 'iron');
  // Bustle pipe and the goosenecks that blow into the hearth.
  hoop(a, 0, 13.6, 0, 8, 12, 1.7, 'rust', { tier: 0, round: true });
  for (let i = 0; i < 12; i++) {
    const q = (i / 12) * Math.PI * 2,
      at = (r: number, y: number): P3 => [Math.sin(q) * r, y, Math.cos(q) * r];
    a.bar(at(7.9, 13), at(7.3, 10.9), 0.62, 'steel', { round: true });
    a.bar(at(7.35, 11.1), at(5.3, 10.2), 0.55, 'steel', { round: true });
    a.bar(at(8, 14.3), at(6.4, 17), 0.16, 'iron');
  }
}
/** Bosh, belly and battered shaft: solid cores under conical skins. */
function stack(a: Arch) {
  a.mass('bosh', 'cylinder', 0, 12.6, 0, 11, 6, 11, 'rust', { tone: 0.7 });
  a.trim('frustum:0.8', 0, 12.6, 0, 14, 6, 14, 'plate', {
    tier: 0,
    rx: Math.PI,
    tone: 1.05,
  });
  a.mass('belly', 'cylinder', 0, 18.6, 0, 14, MANTLE - 18.6, 14, 'plate', {
    tone: 1.15,
  });
  for (const y of [18.5, 20.2]) band(a, 0, y, 0, 14.5, 0.45, 'iron', 0);
  ringPlatform(a, 0, MANTLE, 0, 14, 1.9, { n: 14 });
  SHAFT.slice(1).forEach((top, i) => {
    const d = SHAFT[i]!,
      y = MANTLE + i * 7;
    a.mass('shaft', 'cylinder', 0, y, 0, top, 7, top, 'rust', { tone: 0.8 });
    a.trim(
      `frustum:${(top / d).toFixed(3)}` as `frustum:${number}`,
      0,
      y,
      0,
      d,
      7,
      d,
      i % 2 ? 'rust' : 'plate',
      { tier: 0, tone: [1.2, 1.25, 1.35, 1.2, 1.1][i] },
    );
    // Riveted hoops, closer together where the pressure is.
    for (const t of i < 2 ? [0, 0.35, 0.7] : [0, 0.5])
      band(
        a,
        0,
        y + t * 7,
        0,
        d - (d - top) * t + 0.36,
        0.34,
        'iron',
        t ? 1 : 0,
      );
    if (i === 1 || i === 3)
      ringPlatform(a, 0, y + 4.5, 0, d - (d - top) * 0.64, 1.6, { n: 12 });
  });
  a.mass('throat', 'cylinder', 0, THROAT, 0, 9.6, 5, 9.6, 'iron', {
    tone: 0.9,
  });
  band(a, 0, THROAT, 0, 10.2, 0.6, 'rust', 0);
  // Cooling-water ring mains and drops.
  hoop(a, 0, 30.6, 0, 7.1, 12, 0.35, 'steel', { round: true });
  for (let i = 0; i < 6; i++) {
    const q = ((i + 0.5) / 6) * Math.PI * 2;
    a.bar(
      [Math.sin(q) * 7.05, 30.6, Math.cos(q) * 7.05],
      [Math.sin(q) * 7.4, MANTLE, Math.cos(q) * 7.4],
      0.25,
      'steel',
      { round: true },
    );
  }
  ladder(a, 0, 23.6, 57, -6.5, [0, -1]);
}
/** Four corner columns, X bracing and the square platforms they carry. */
function columns(a: Arch) {
  const cx = 9,
    cz = 8,
    levels = [MANTLE, 31, 40, 49, TOP_DECK - 0.8];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      a.box('column', sx * cx, 0.3, sz * cz, 1.3, TOP_DECK - 0.6, 1.3, 'iron');
      a.trim('box', sx * cx, 0.3, sz * cz, 1.9, 1.1, 1.9, 'concreteDark', {
        tier: 1,
      });
    }
  levels.forEach((y, i) => {
    for (const s of [-1, 1]) {
      a.trim('box', 0, y - 0.9, s * cz, cx * 2, 0.9, 0.6, 'iron', { tier: 0 });
      a.trim('box', s * cx, y - 0.9, 0, 0.6, 0.9, cz * 2, 'iron', { tier: 0 });
    }
    const hi = levels[i + 1];
    if (!hi) return;
    for (const s of [-1, 1]) {
      a.bar([-cx, y, s * cz], [cx, hi - 0.9, s * cz], 0.3, 'iron', { tier: 0 });
      a.bar([cx, y, s * cz], [-cx, hi - 0.9, s * cz], 0.3, 'iron', { tier: 0 });
      a.bar([s * cx, y, -cz], [s * cx, hi - 0.9, cz], 0.3, 'iron', { tier: 0 });
      a.bar([s * cx, y, cz], [s * cx, hi - 0.9, -cz], 0.3, 'iron', { tier: 0 });
    }
  });
  // Walkways on the north and west beams with rails.
  for (const y of [31, 49]) {
    a.trim('box', 0, y, -cz - 0.7, cx * 2 + 1.6, 0.16, 2, 'plate', { tier: 0 });
    handrail(
      a,
      [
        [-cx - 0.6, -cz - 1.6],
        [cx + 0.6, -cz - 1.6],
      ],
      y + 0.16,
    );
  }
  // Name board on the mantle beam, facing the approach.
  a.trim('box', 0, 18.7, -cz - 0.35, 13, 2.6, 0.3, 'iron', { tier: 0 });
  a.face('back', cz + 0.5).text(0, 19.05, 12, 1.8, 'VESPER No.1', {
    tone: 1.15,
  });
}
/** Charging gear: top deck, bell hopper, hoist house, uptakes and bleeders. */
function furnaceTop(a: Arch) {
  a.box('top-deck', 0, TOP_DECK - 0.5, 0, 20, 0.6, 18, 'plate');
  handrail(
    a,
    [
      [-9.8, -8.8],
      [9.8, -8.8],
      [9.8, 8.8],
      [-9.8, 8.8],
      [-9.8, -8.8],
    ],
    TOP_DECK + 0.1,
  );
  a.trim('frustum:0.5', 0, TOP_DECK, 0, 9.6, 5, 9.6, 'rust', {
    tier: 0,
    tone: 0.8,
  });
  a.mass('gas-seal', 'cylinder', 0, TOP_DECK, 0, 4.7, 7.4, 4.7, 'iron');
  // Receiving hopper under the skip bridge, big end up.
  a.trim('frustum:0.5', 0, 69.4, 0, 6.2, 3.4, 6.2, 'rust', {
    tier: 0,
    rx: Math.PI,
  });
  band(a, 0, 72.6, 0, 6.6, 0.4, 'iron', 0);
  // Bell hoist frame over the hopper.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      a.box('hoist-post', sx * 5.4, 62.1, sz * 4.4, 0.8, 13, 0.8, 'iron');
      a.bar([sx * 5.4, 75, sz * 4.4], [sx * 1.1, 83.4, 0], 0.5, 'iron', {
        tier: 0,
      });
    }
  for (const s of [-1, 1]) {
    a.bar([-5.4, 63, s * 4.4], [5.4, 74, s * 4.4], 0.32, 'iron', { tier: 0 });
    a.bar([5.4, 63, s * 4.4], [-5.4, 74, s * 4.4], 0.32, 'iron', { tier: 0 });
    a.trim('box', 0, 74.2, s * 4.4, 11.6, 0.9, 0.6, 'iron', { tier: 0 });
    a.trim('box', s * 5.4, 74.2, 0, 0.6, 0.9, 9.4, 'iron', { tier: 0 });
  }
  a.box('hoist-house', -1.6, 75, 0, 6.4, 3, 5.6, 'corrugatedDark');
  a.mass('hoist-roof', 'shedW', -1.6, 78, 0, 7, 1.4, 6.2, 'slate');
  a.face('back', 2.8).window(1.6, 75.9, 4.4, 1.2, 'ribbon');
  a.trim('box', 0, 83, 0, 3, 0.9, 1.1, 'iron', { tier: 0 });
  a.bar([0, 83.2, 0], [0, 72, 0], 0.16, 'iron', { tier: 1 });
  // Four offtakes leave the throat, climb and join in pairs.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = sx * 7.3,
        z = sz * 5.9;
      main(
        a,
        [
          [sx * 3, 64, sz * 2.6],
          [x, 67.5, z],
          [x, 79, z],
        ],
        1.7,
        'rust',
        5,
      );
      // Bleeder with its valve head.
      a.bar([x, 79, z], [x, 82.6, z], 0.8, 'rust', { tier: 0, round: true });
      a.trim('cylinder', x, 82.4, z, 1.7, 0.3, 1.7, 'iron', { tier: 0 });
      a.trim('cone', x, 82.7, z, 1.5, 1.2, 1.5, 'iron', { tier: 0 });
    }
  for (const s of [-1, 1])
    main(
      a,
      [
        [7.3, 79, s * 5.9],
        [-7.3, 79, s * 5.9],
        [-11, 77.6, 0],
      ],
      1.9,
      'rust',
      0,
    );
}
/** The great gas pipe falling west, over the road, into the dust catcher. */
function downcomer(a: Arch) {
  main(
    a,
    [
      [-11, 77.6, 0],
      [-14.5, 74.6, 0.3],
      [-40.4, 38, 1.8],
      [-43.4, 33.6, 2],
      [-44, 26.8, 2],
    ],
    2.7,
    'rust',
    6,
  );
  // Access stair clamped to its back.
  a.bar([-14.5, 76.4, -0.6], [-40.4, 39.9, 0.9], 0.16, 'iron', { tier: 0 });
  a.bar([-14.5, 77.3, -0.6], [-40.4, 40.8, 0.9], 0.08, 'iron');
  for (let i = 0; i <= 12; i++) {
    const t = i / 12,
      x = -14.5 - 25.9 * t,
      y = 76 - 36.6 * t,
      z = -0.6 + 1.5 * t;
    a.bar([x, y - 0.4, z], [x, y + 1.3, z], 0.07, 'iron');
  }
}
/** Inclined skip bridge from the pit in the east yard to the hopper, carried by
 * trestles on the road, on the divider abutment and beside the furnace. */
function skipHoist(a: Arch) {
  const foot: P3 = [53.6, 5, 0],
    head: P3 = [2.4, 74, 0],
    at = (t: number, up = 0, z = 0): P3 => [
      foot[0] + (head[0] - foot[0]) * t,
      foot[1] + (head[1] - foot[1]) * t + up,
      z,
    ],
    under = (x: number) => at((foot[0] - x) / (foot[0] - head[0]))[1];
  // Winding pit: stepped concrete, closed on all sides, sheave frame on top.
  a.box('skip-pit', 53.6, 0, 0, 8, 2.7, 6.6, 'render', { tone: 0.8 });
  a.box('skip-pit', 53.6, 2.7, 0, 7.5, 2.7, 6.1, 'render', { tone: 0.75 });
  a.trim('box', 53.6, 5.1, 0, 8, 0.4, 6.6, 'concreteDark', { tier: 0 });
  a.trim('box', 53.6, 0, 0, 8.4, 0.7, 7, 'concreteDark', { tier: 0 });
  for (const z of [-2.1, 2.1]) {
    a.bar([56.8, 5.4, z], [54.6, 8.4, z], 0.34, 'iron', { tier: 0 });
    a.bar([52.6, 5.4, z], [54.6, 8.4, z], 0.34, 'iron', { tier: 0 });
  }
  a.trim('cylinderZ', 54.6, 7.2, 0, 2.4, 2.4, 0.4, 'rust', { tier: 0 });
  a.bar([54.6, 8.4, -2.3], [54.6, 8.4, 2.3], 0.3, 'iron', { tier: 0 });
  for (const side of ['front', 'back'] as const) {
    const f = a.face(side, 3.3),
      e = side === 'front' ? 1 : -1;
    f.trim(e * 53.6, 2.45, 8.2, 0.35, 0.18, 'concreteDark');
    door(f, e * 51.6, 2, 2.4, e > 0 ? 'steelDoor' : 'bricked', { head: 0.3 });
    f.decal(e * 55.2, 0.3, 3.4, 2.2, 'rustStreak');
  }
  const east = a.face('right', 57.6);
  door(east, 0.6, 3, 2.4, 'shutter', { head: 0.3 });
  east.decal(-2.2, 0.4, 1.6, 1.6, 'cross');
  a.stain(48.4, 0, 0.6, 6, 6, 'oilA');
  // Four chords, lattice sides, sleepers and the abandoned skip.
  for (const z of [-1.8, 1.8])
    for (const up of [0, 3])
      a.bar(at(0, up, z), at(1, up, z), 0.42, 'iron', { tier: 0 });
  const panels = 16;
  for (let i = 0; i <= panels; i++) {
    const t = i / panels,
      n = (i + 1) / panels;
    for (const z of [-1.8, 1.8]) {
      a.bar(at(t, 0, z), at(t, 3, z), 0.24, 'iron', { tier: 1 });
      if (i < panels)
        a.bar(at(i % 2 ? n : t, 0, z), at(i % 2 ? t : n, 3, z), 0.24, 'iron', {
          tier: 0,
        });
    }
    a.bar(at(t, 0.1, -1.8), at(t, 0.1, 1.8), 0.3, 'iron', { tier: 1 });
    if (i % 2) a.bar(at(t, 3, -1.8), at(t, 3, 1.8), 0.24, 'iron', { tier: 1 });
  }
  for (const z of [-0.8, 0.8])
    a.bar(at(0, 0.4, z), at(1, 0.4, z), 0.16, 'rust', { tier: 1 });
  a.trim('box', ...at(0.62, 0.7), 3.4, 2, 2.2, 'rust', {
    tier: 0,
    rz: -Math.atan2(head[1] - foot[1], foot[0] - head[0]),
  });
  // Trestles: road, abutment (divider top is 22 m), and the tall one.
  trestle(a, 40, 0, 2.8, 4.6, 0, under(40) + 0.6, 0.8, 'iron', { panel: 6 });
  trestle(a, 25, 0, 2.8, 4.6, 22, under(25) + 0.6, 0.7, 'iron', {
    panel: 6,
    from: 22.4,
  });
  trestle(a, 12.8, 0, 2.6, 4.6, 0, under(12.8) + 0.6, 0.9, 'iron', {
    panel: 7,
  });
  for (const x of [40, 12.8])
    a.trim('box', x, 0, 0, 4.2, 0.34, 6, 'concreteDark', { tier: 1 });
}
