import type { LevelKit } from '../../level-kit';
import { building } from '../registry';
import type { Arch } from '../builder';
import type { FinishName, WindowTile } from '../finishes';
import { archedLight, downpipe, stiffeners, wagonDoor } from './rail-parts';
import {
  AXIS,
  BAY,
  BAYS,
  FRONT,
  HALF,
  RISE,
  SPAN,
  SPRING,
  STRIPPED,
  bayCentre,
  clockTower,
  curve,
  endScreen,
  interior,
} from './rail-shed-ends';
/** Hero of the district: a train shed 76 m long and 28 m to the crown, built
 * against the dividing wall, open to the yard under a bracketed canopy. */
export function goodsShed(k: LevelKit) {
  const a = building(k, 'rail', {
    id: 'kainos-goods-shed',
    name: 'TRAIN SHED / BASKET VAULT',
    x: -134,
    z: -173,
    w: HALF * 2,
    d: 18,
    h: 32,
    roof: 'collapsed',
    hero: true,
  });
  pitInfill(a);
  frontWall(a);
  groundBays(a);
  loadingBank(a);
  canopy(a);
  vault(a);
  endScreen(a.at(HALF, 0, 0, 1), 1);
  endScreen(a.at(-HALF, 0, 0, 3), -1);
  interior(a);
  clockTower(a.at(HALF + 3.1, 0, 8.7));
}
/** The sunken road runs under the dividing wall: close it with a retaining
 * arcade so the shed floor is whole and the wall stands on something. */
function pitInfill(a: Arch) {
  a.box('pit-infill', -31, -3, -11, 30, 3, 8, 'concreteDark');
  const f = a.at(-31, -3, -15, 2).face('front', 0);
  for (const u of f.bays(28, 5.6)) {
    f.shape('archFill', u, 1.1, 3.8, 1.5, 0.06, 'iron', { tone: 0.5 });
    f.trim(u, 0, 3.8, 1.1, 0.05, 'iron', { tone: 0.5 });
    f.shape('archRing', u, 1.1, 4.6, 1.85, 0.26, 'brickSoot');
    f.decal(u, 0, 3.6, 2.6, 'streakA', { out: 0.09 });
  }
  for (const u of f.bays(33.6, 5.6)) f.trim(u, 0, 0.9, 2.8, 0.3, 'brickSoot');
}
function frontWall(a: Arch) {
  const f = a.face('front', FRONT);
  for (let i = 0; i <= BAYS; i++) {
    const x = -HALF + i * BAY,
      brick = i < 3 || i > 5;
    a.box('pier', x, 0, FRONT - 0.5, 1.4, 6.3, 1.5, 'brickSoot');
    a.trim('box', x, 0, FRONT - 0.5, 1.66, 1.1, 1.76, 'concrete', { tier: 1 });
    a.trim('box', x, 5.7, FRONT - 0.5, 1.74, 0.6, 1.84, 'trim', { tier: 1 });
    a.box(
      'pilaster',
      x,
      7.5,
      FRONT + 0.22,
      1.15,
      10.9,
      0.5,
      brick ? 'brick' : 'steel',
    );
    f.trim(x, 17.7, 1.6, 0.7, 0.75, brick ? 'trim' : 'steel');
    if (i % 2 === 0 && i < BAYS) downpipe(a, x + 0.95, FRONT, 7.6, 18.2);
  }
  // Plate girder over every opening, then masonry wings and an iron middle.
  a.box('girder', 0, 6.3, FRONT - 0.5, HALF * 2 + 1.4, 1.25, 1.2, 'steel');
  stiffeners(a, -HALF, HALF, 6.35, 1.15, FRONT + 0.12, 2.375);
  for (const [x, w, finish, tone] of [
    [-HALF + 9.5, 19, 'brick', 1],
    [-4.75, 28.5, 'corrugated', 0.95],
    [14.25, 9.5, 'corrugatedDark', 1.1],
    [HALF - 9.5, 19, 'brick', 0.95],
  ] as const)
    a.box('upper-wall', x, 7.55, FRONT - 0.5, w, SPRING - 7.55, 1, finish, {
      tone,
    });
  // Wings: a tall centre light between two lower ones, one of them bricked.
  for (const i of [0, 1, 6, 7]) {
    const u = bayCentre(i);
    archedLight(f, u, 9.2, 2.2, 4.6, i === 6 ? 'sashBroken' : 'sash', {
      frame: 'brickPale',
    });
    for (const s of [-1, 1])
      archedLight(
        f,
        u + s * 2.75,
        9.2,
        1.5,
        3.3,
        (i * 3 + s) % 4 === 1
          ? 'bricked'
          : i === 1 && s > 0
            ? 'sashBoarded'
            : 'sash',
        { frame: 'brickPale' },
      );
    f.decal(u + 0.4, 8.1, 7, 0.9, i % 2 ? 'streakA' : 'rustStreak');
    f.trim(u, 7.75, 8.3, 0.35, 0.2, 'brickSoot', { tier: 0 });
  }
  // Iron middle: long yard lights with louvred ends and patched sheets.
  const lights: [number, number, WindowTile][] = [
    [-15.9, 3.6, 'grid'],
    [-12.2, 3.2, 'gridBroken'],
    [-6.6, 3.2, 'louvre'],
    [-2.9, 3.6, 'grid'],
    [2.9, 3.6, 'gridBroken'],
    [6.6, 3.2, 'grid'],
    [12.2, 3.2, 'gridBroken'],
  ];
  for (const [u, w, tile] of lights)
    f.opening(u, 9, w, 4.6, tile, { frame: 'steel', proud: 0.18 });
  f.trim(15.9, 8.6, 3.9, 5.4, 0.16, 'rust', { tier: 0 });
  f.trim(16.2, 9.6, 3, 3.1, 0.24, 'corrugatedDark');
  f.decal(-6.6, 7.6, 3.4, 1.5, 'rustStreak');
  f.decal(3.4, 7.5, 4, 1.6, 'streakA');
  // Painted fascia with the company name.
  f.trim(0, 14.6, 30.5, 3, 0.56, 'corrugatedDark', { tier: 0, tone: 0.8 });
  for (const y of [14.5, 17.5]) f.trim(0, y, 30.7, 0.16, 0.7, 'iron');
  f.text(0, 14.85, 29, 2.5, 'KAINOS GOODS SHED', { out: 0.62 });
  f.decal(9, 14.6, 5, 2.9, 'rustStreak', { out: 0.66 });
  // Eaves: stone cornice on the wings, a box gutter over the iron.
  for (const s of [-1, 1]) {
    f.trim(s * (HALF - 9.4), 18.4, 19.6, 0.8, 0.7, 'trim', { tier: 0 });
    a.box(
      'parapet',
      s * (HALF - 9.4),
      SPRING,
      FRONT - 0.35,
      19.4,
      s > 0 ? 1.9 : 2.7,
      0.7,
      'brick',
      { tone: 0.9 },
    );
    a.trim(
      'box',
      s * (HALF - 9.4),
      SPRING + (s > 0 ? 1.9 : 2.7),
      FRONT - 0.35,
      19.8,
      0.3,
      1.1,
      'trim',
      { tier: 0 },
    );
  }
  f.trim(0, 18.55, 37.6, 0.65, 0.6, 'iron', { tier: 0 });
}
/** What fills each ground-floor bay. Three stay open to walk through. */
function groundBays(a: Arch) {
  const f = a.face('front', FRONT - 0.55),
    wall = (x: number, w: number, finish: FinishName, tone = 1) =>
      a.box('bay-wall', x, 0, FRONT - 0.85, w, 6.3, 0.6, finish, { tone });
  const w = BAY - 1.4;
  // 0 and 7: offices behind brick, with a real door and mixed lights.
  for (const i of [0, 7]) {
    const u = bayCentre(i);
    wall(u, w, 'brick');
    f.trim(u, 0, w, 0.9, 0.12, 'concrete', { tier: 1 });
    archedLight(f, u - 2.4, 1.9, 1.7, 2.7, i ? 'sashBoarded' : 'sash', {
      frame: 'brickPale',
    });
    f.opening(u + 2.5, 1.9, 1.5, 2.5, i ? 'bricked' : 'sashBroken', {
      frame: 'trim',
    });
    f.window(u, 0.05, 1.5, 2.7, i ? 'plankDoor' : 'steelDoor', { out: 0.14 });
    for (const s of [-1, 1]) f.trim(u + s * 0.92, 0, 0.34, 2.75, 0.26, 'trim');
    f.trim(u, 2.75, 2.5, 0.36, 0.34, 'trim');
    f.decal(u - 2.4, 0.3, 2.4, 1.5, 'streakA', { out: 0.14 });
  }
  f.text(bayCentre(0), 5, 5.4, 0.75, 'CARTAGE OFFICE', {
    plate: true,
    out: 0.06,
  });
  // 2: shut wagon door in timber boarding.
  wall(bayCentre(2), w, 'timber', 0.75);
  wagonDoor(a, f, bayCentre(2) - 0.4, 1.15, 4.6, 4.3, { slide: 2 });
  // 3: door slid half away.
  wall(bayCentre(3) - 2.55, 3, 'corrugated', 0.9);
  a.box(
    'sliding-leaf',
    bayCentre(3) - 1.6,
    1.15,
    FRONT - 0.3,
    4.2,
    4.4,
    0.18,
    'timber',
    { tone: 0.85 },
  );
  for (const y of [1.6, 3.2, 4.8])
    a.trim(
      'box',
      bayCentre(3) - 1.6,
      y,
      FRONT - 0.18,
      4.2,
      0.2,
      0.08,
      'timber',
      { tone: 0.6 },
    );
  a.trim('box', bayCentre(3) + 0.4, 5.6, FRONT - 0.34, 8.2, 0.2, 0.34, 'iron');
  // 5: buckled sheeting over a hole, beside a braced leaf.
  wall(bayCentre(5), w, 'corrugatedDark');
  f.window(bayCentre(5) + 2.3, 1.2, 2.3, 2.4, 'void');
  f.trim(bayCentre(5) + 2.9, 2.4, 1.9, 2.4, 0.14, 'rust', {
    rz: -0.2,
    tier: 0,
  });
  wagonDoor(a, f, bayCentre(5) - 1.5, 1.15, 3.9, 4.1, {
    slide: -1.4,
    tone: 0.8,
  });
  f.text(bayCentre(2) - 0.4, 5.62, 1.8, 0.6, 'ROAD 1', {
    plate: true,
    out: 0.36,
  });
}
/** Timber deck on brick dwarf piers, outside and in. */
function loadingBank(a: Arch) {
  for (const [z, d] of [
    [10.85, 3.1],
    [4.2, 7],
  ] as const) {
    a.box('bank-base', 0, 0, z, 37.6, 0.9, d - 0.3, 'brickSoot', {
      tone: 0.75,
    });
    a.box('bank-deck', 0, 0.9, z, 38, 0.25, d, 'timber', { tone: 0.85 });
    const edge = z > 9 ? z + d / 2 : z - d / 2,
      s = z > 9 ? 1 : -1;
    for (let x = -18; x <= 18; x += 3)
      a.trim('box', x, 0, edge - s * 0.07, 0.32, 0.9, 0.16, 'timber', {
        tone: 0.6,
      });
    a.trim('box', 0, 0.98, edge + s * 0.04, 38, 0.14, 0.12, 'iron');
  }
  for (const s of [-1, 1])
    for (const [i, h] of [0.76, 0.38].entries())
      a.box('bank-step', s * (19.3 + i * 0.55), 0, 11, 0.55, h, 2, 'concrete');
  a.stain(-23, 0, 13, 7, 5, 'oilA');
  a.stain(24.5, 0, 12, 6, 6, 'damp');
}
function canopy(a: Arch) {
  const reach = 4.1,
    pitch = 0.17;
  for (let i = 0; i < BAYS; i++) {
    const x = bayCentre(i),
      purlins = i === 4;
    // One bay has lost its sheets: purlins and a hanging valance remain.
    if (!purlins)
      a.trim(
        'box',
        x,
        6.98 - (i === 6 ? 0.18 : 0),
        FRONT + 0.1 + reach / 2,
        BAY - 0.05,
        0.14,
        reach,
        i === 1 || i === 6 ? 'rust' : i % 3 ? 'corrugated' : 'corrugatedDark',
        { tier: 0, rx: pitch, rz: i === 6 ? -0.025 : 0 },
      );
    for (const t of [0.35, 0.7, 1])
      a.trim(
        'box',
        x,
        7.02 - reach * t * pitch - (purlins ? 0 : 0.18),
        FRONT + 0.1 + reach * t,
        BAY,
        0.16,
        0.14,
        'iron',
        { tier: purlins ? 0 : 1 },
      );
    if (i === 6) continue;
    a.trim(
      'box',
      x,
      5.62,
      FRONT + 0.1 + reach + 0.06,
      BAY - 0.3,
      0.72,
      0.07,
      'timber',
      { tier: 0, tone: i % 2 ? 0.75 : 0.9 },
    );
  }
  for (let i = 0; i <= BAYS; i++) {
    const x = -HALF + i * BAY,
      z = FRONT + 0.25;
    a.bar([x, 6.95, z], [x, 6.25, z + reach - 0.1], 0.24, 'steel', { tier: 0 });
    a.bar([x, 3.7, z], [x, 6.3, z + reach * 0.82], 0.2, 'steel', { tier: 0 });
    a.bar([x, 5.1, z], [x, 6.62, z + reach * 0.42], 0.13, 'steel');
    a.trim('box', x, 3.4, z + 0.05, 0.6, 0.9, 0.16, 'iron');
  }
}
function vault(a: Arch) {
  const skins: FinishName[] = [
    'corrugated',
    'slate',
    'corrugated',
    'corrugatedDark',
    'slate',
    'iron',
    'corrugated',
    'corrugatedDark',
  ];
  // The arch band extrudes along its own z, so the whole roof is a turned frame.
  const r = a.at(0, 0, AXIS, 1);
  for (let i = 0; i < BAYS; i++) {
    const x = bayCentre(i);
    if (i !== STRIPPED) {
      const grow = (i % 3) * 0.08;
      r.trim(
        'archRing',
        0,
        SPRING,
        x,
        SPAN * 2 + grow,
        RISE + grow,
        BAY,
        skins[i]!,
        { tier: 0, tone: 0.92 + (i % 2) * 0.12 },
      );
      // Patent glazing on the yard slope, some of it blind.
      if (i !== 2) glazing(a, x, i);
    }
    // Standing seam rolls cover each joint.
    r.trim(
      'archRing',
      0,
      SPRING,
      x - BAY / 2,
      SPAN * 2 + 0.55,
      RISE + 0.3,
      0.34,
      'iron',
      { tier: 1 },
    );
  }
  r.trim(
    'archRing',
    0,
    SPRING,
    HALF,
    SPAN * 2 + 0.7,
    RISE + 0.36,
    0.5,
    'iron',
    { tier: 0 },
  );
  // Riveted ribs and tie rods seen from inside.
  for (let i = 0; i <= BAYS; i++) {
    const x = -HALF + i * BAY;
    r.trim('archRing', 0, SPRING, x, SPAN * 1.64, RISE * 0.82, 0.3, 'rust', {
      tier: 1,
      tone: 0.8,
    });
    a.bar(
      [x, SPRING + 0.3, AXIS - 9.6],
      [x, SPRING + 0.3, FRONT - 0.6],
      0.14,
      'iron',
      { round: true },
    );
    a.bar([x, SPRING + 0.3, AXIS], [x, SPRING + 6.6, AXIS], 0.1, 'iron');
  }
  // Stripped bay: intermediate ribs, purlins and a few hanging sheets.
  const x0 = bayCentre(STRIPPED);
  for (const dx of [-BAY / 6, BAY / 6])
    r.trim(
      'archRing',
      0,
      SPRING,
      x0 + dx,
      SPAN * 1.96,
      RISE * 0.99,
      0.22,
      'rust',
      { tier: 0 },
    );
  for (let n = 1; n < 12; n++) {
    const p = curve((n / 12) * Math.PI, 0.99);
    a.trim(
      'box',
      x0,
      p.y - 0.1,
      p.z,
      BAY,
      0.2,
      0.2,
      n === 4 ? 'iron' : 'rust',
      { tier: 0, rz: n === 4 ? 0.05 : 0 },
    );
  }
  for (const [n, dx, w] of [
    [2.5, -3.1, 3],
    [4.6, 2.4, 2.6],
    [7.5, -2.2, 4.4],
    [8.6, 1.8, 3.4],
    [10.4, -1, 6],
  ] as const)
    sheet(a, x0 + dx, (n / 12) * Math.PI, w, 2.4, 'corrugatedDark');
  // Louvred smoke lantern along the crown, in unequal lengths.
  for (const [x, w, h] of [
    [-24, 24, 2],
    [-3.2, 9, 1.5],
    [30.4, 13, 2],
  ] as const) {
    a.box('lantern', x, SPRING + RISE - 0.3, AXIS, w, h, 3, 'iron', {
      tone: 0.9,
    });
    a.mass(
      'lantern-roof',
      'prismX',
      x,
      SPRING + RISE - 0.3 + h,
      AXIS,
      w + 0.7,
      1.1,
      4.2,
      'corrugatedDark',
    );
    for (const side of ['front', 'back'] as const) {
      const f = a.face(side, side === 'front' ? AXIS + 1.5 : 1.5 - AXIS);
      for (const u of f.bays(w - 1, 3.2))
        f.window(
          (side === 'front' ? 1 : -1) * x + u,
          SPRING + RISE + 0.25,
          2.6,
          h - 0.75,
          'louvre',
        );
    }
  }
}
/** Flat sheet lying on the vault at curve parameter t. */
function sheet(
  a: Arch,
  x: number,
  t: number,
  w: number,
  h: number,
  finish: FinishName,
) {
  const p = curve(t, 1.01),
    tilt = Math.atan2(Math.sin(t) / RISE, Math.cos(t) / SPAN);
  a.trim('box', x, p.y - h / 2, p.z, w, h, 0.1, finish, { tier: 0, rx: -tilt });
}
function glazing(a: Arch, x: number, i: number) {
  const t = 0.92,
    p = curve(t, 1.015),
    tilt = Math.atan2(Math.sin(t) / RISE, Math.cos(t) / SPAN),
    out = 0.16;
  a.trim('box', x, p.y - 1.9, p.z, 6.4, 3.8, 0.3, 'iron', {
    tier: 0,
    rx: -tilt,
  });
  a.quad(
    x,
    p.y + Math.sin(tilt) * out,
    p.z + Math.cos(tilt) * out,
    6,
    3.4,
    0,
    'window',
    { tier: 0, tilt: -tilt, tone: i % 2 ? 0.8 : 1 },
    { tile: 'skylight' },
  );
}
