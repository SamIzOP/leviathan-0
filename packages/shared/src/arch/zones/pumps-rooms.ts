import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { roomFrame, wallFrame } from '../registry';
import {
  TAU,
  archBand,
  archGlass,
  boss,
  cornice,
  domeCap,
  drum,
  hoop,
  ladder,
  oculus,
  pier,
  roundArch,
  run,
  type P3,
} from './pumps-kit';
import { pipeRun, main } from './pumps-pipes';
/** VALE PUMP HOUSE: one great barrel roof between round gables, drum turrets
 * on the corners. Doors stay clear under half-round hoods. */
export function buildPumpHouse(k: LevelKit): void {
  const { arch: a, w, d, h } = roomFrame(k, 'vale-pump-house'),
    front = a.face('front', d / 2 + 0.3),
    back = a.face('back', d / 2 + 0.3);
  for (const [f, south] of [
    [front, true],
    [back, false],
  ] as const) {
    for (const u of [-8.3, -3.2, 3.2, 8.3])
      pier(f, u, 1, h - 0.8, 0.5, 'render');
    for (const [i, u] of [-5.75, 5.75].entries()) {
      roundArch(f, u, 1.4, 6.6, h - 0.8, 4.1, 0.36, 'render');
      archGlass(
        f,
        u,
        2.6,
        6.6,
        4.1,
        south
          ? i
            ? ['grid', 'gridBroken']
            : ['gridBroken', 'grid']
          : i
            ? ['louvre', 'grid']
            : ['bricked', 'gridBroken'],
      );
      f.trim(u, 2.1, 3.6, 0.5, 0.34, 'trim', { tier: 1 });
      run(f, u, 2.2, 3, 2.1, 'streakA', 0.05);
    }
    for (const u of [-10.7, 10.7]) {
      oculus(f, u, 8, 2, u > 0 ? 'grid' : 'louvre');
      f.window(u, 2.2, 1.5, 3, u > 0 === south ? 'sash' : 'bricked');
      f.trim(u, 1.95, 2, 0.25, 0.26, 'trim');
      f.trim(u, 5.2, 2, 0.3, 0.26, 'trim');
      run(f, u, 1.9, 1.8, 1.8, 'rustStreak');
    }
    hood(f, 3.75, 5.2);
    f.window(0, 6, 3.2, 3.2, south ? 'gridBroken' : 'louvre');
    archBand(f, 0, 9.2, 4, 2, 0.4, 'trim');
    f.shape('archFill', 0, 9.2, 3.2, 1.6, 0.06, 'iron');
    cornice(f, 0, h - 0.7, w + 0.2, 0.55, 'trim');
    if (south) {
      f.trim(0, 10.85, 5.1, 1, 0.6, 'iron', { tier: 0 });
      f.text(0, 10.9, 5, 0.9, 'PUMP HOUSE', { out: 0.62, plate: true });
    }
  }
  for (const side of ['left', 'right'] as const) flank(a, side, w, d, h);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      drum(
        a,
        'corner',
        x * (w / 2 + 0.7),
        0,
        z * (d / 2 + 0.7),
        1.25,
        h + 2.2,
        'brickPale',
        { foot: 'concreteDark' },
      );
      domeCap(
        a,
        x * (w / 2 + 0.7),
        h + 2.2,
        z * (d / 2 + 0.7),
        1.25,
        1.2,
        'steelPale',
      );
    }
  barrel(a, w, d, h + 0.35);
  main(
    a,
    [
      [-w / 2 - 1.5, 0.75, -9],
      [-w / 2 - 1.5, 0.75, 9],
    ],
    0.9,
    'rust',
  );
  for (const z of [-7, 0, 7])
    a.box('pipe-foot', -w / 2 - 1.5, 0, z, 1.2, 0.5, 0.5, 'concrete');
  a.stain(4, 0, d / 2 + 2.4, 7, 4, 'damp');
  a.stain(-7, 0, -d / 2 - 2, 7, 3.6, 'oilB');
}
/** Half-round hood on scroll brackets; everything stays above 3.7 m. */
function hood(f: Facade, y: number, w: number) {
  f.shape('vaultZ', 0, y, w, 1.3, 2, 'corrugatedDark', { tier: 1 });
  archBand(f, 0, y - 0.05, w + 0.2, 1.42, 2.12, 'iron', { thick: 0.14 });
  for (const s of [-1, 1]) {
    f.trim(s * (w / 2 - 0.3), y - 0.05, 0.3, 0.3, 1.9, 'iron');
    f.trim(s * (w / 2 - 0.3), y - 0.9, 0.24, 0.9, 0.5, 'trim');
  }
}
function flank(
  a: Arch,
  side: 'left' | 'right',
  w: number,
  d: number,
  h: number,
) {
  const f = a.face(side, w / 2 + 0.3);
  for (const u of [-10, -5, 0, 5, 10]) pier(f, u, 0.9, h - 0.8, 0.45, 'render');
  for (const [i, u] of [-12.4, -7.5, -2.5, 2.5, 7.5, 12.4].entries()) {
    if (i === 0 || i === 5) {
      f.window(u, 5, 1.6, 4, 'louvre');
      f.trim(u, 4.7, 2.1, 0.3, 0.26, 'trim');
      continue;
    }
    oculus(
      f,
      u,
      7.6,
      2.3,
      i === 2 ? 'gridBroken' : i === 4 ? 'bricked' : 'grid',
    );
    run(f, u, 6.4, 2, 5, i % 2 ? 'streakA' : 'rustStreak');
    if (i % 2) f.window(u, 1.8, 2.6, 1.8, i === 3 ? 'bricked' : 'grid');
  }
  cornice(f, 0, h - 0.7, d - 1, 0.55, 'trim');
}
/** 27 m barrel with ribs, monitor and glazed round gables. */
function barrel(a: Arch, w: number, d: number, y: number) {
  const rise = 5.2;
  a.mass('barrel', 'vaultZ', 0, y, 0, w - 0.7, rise, d + 0.4, 'slate');
  for (const z of [-11, -5.5, 0, 5.5, 11])
    a.trim('vaultZ', 0, y, z, w - 0.5, rise + 0.12, 0.35, 'iron', { tier: 1 });
  a.box('monitor', 0, y + rise - 0.5, 0, 3.4, 1.5, d - 9, 'steelPale');
  a.mass(
    'monitor-roof',
    'vaultZ',
    0,
    y + rise + 1,
    0,
    4.2,
    1.1,
    d - 8.2,
    'corrugatedDark',
  );
  for (const s of ['left', 'right'] as const) {
    const m = a.face(s, 1.7);
    for (const u of [-8, -4, 0, 4, 8])
      m.window(u, y + rise + 0.05, 3, 0.85, u === 4 ? 'void' : 'louvre');
  }
  for (const [side, s] of [
    ['front', 1],
    ['back', -1],
  ] as const) {
    const z = s * (d / 2 + 0.2);
    a.mass('gable', 'vaultZ', 0, y, z, w - 0.3, rise + 0.7, 0.6, 'brickPale');
    a.trim(
      'vaultZ',
      0,
      y + 0.02,
      z - s * 0.15,
      w + 0.2,
      rise + 1.05,
      0.5,
      'trim',
      { tier: 0 },
    );
    const f = a.face(side, d / 2 + 0.5);
    f.window(0, y + 0.7, 7.4, 2.4, s > 0 ? 'grid' : 'gridBroken');
    f.trim(0, y + 0.3, 9.4, 0.4, 0.3, 'trim', { tier: 1 });
    archBand(f, 0, y + 0.7, 9.2, 3.7, 0.34, 'trim', { thick: 0.5 });
    for (const t of [-0.8, -0.27, 0.27, 0.8])
      f.trim(Math.sin(t) * 1.9, y + 0.7, 0.12, 2.9, 0.12, 'iron', {
        rz: -t * 0.6,
      });
    for (const u of [-7.4, 7.4]) oculus(f, u, y + 1.9, 1.5, 'void');
    run(f, 7.4, y + 1.05, 1.4, 1, 'streakA');
  }
}
/** COMPRESSOR HOUSE: banded concrete box, three intake fans, a mansard with
 * round intake cowls. */
export function buildCompressorHouse(k: LevelKit): void {
  const { arch: a, w, d, h } = roomFrame(k, 'compressor-house'),
    P = d / 2 + 0.3;
  for (const side of ['front', 'back'] as const) {
    const f = a.face(side, P),
      south = side === 'front';
    for (const u of [-12.7, -7.7, -2.9, 2.9, 7.7, 12.7])
      pier(f, u, 1.1, h - 1, 0.42, 'concrete');
    for (const y of [5.2, 9.7])
      f.trim(0, y, w + 0.6, 0.45, 0.5, 'trim', { tier: y > 6 ? 0 : 1 });
    for (const [i, u] of [-10.2, -5.3, 5.3, 10.2].entries()) {
      const fan = south ? i !== 1 : i === 1;
      if (fan) intake(f, u, 7.5, 3);
      else {
        f.window(u, 5.8, 3.4, 3.6, i % 2 ? 'gridBroken' : 'grid');
        run(f, u, 5.2, 3, 3, 'streakA', 0.05);
      }
      f.window(
        u,
        1.5,
        3.4,
        2.4,
        (['grid', 'bricked', 'louvre', 'gridBroken'] as const)[
          (i + (south ? 0 : 2)) % 4
        ]!,
      );
      f.trim(u, 1.2, 3.8, 0.3, 0.3, 'trim');
      f.window(u, 10.6, 3.4, 1.9, i === 2 ? 'void' : 'ribbon');
      run(f, u, 9.7, 3, 2.2, i % 2 ? 'rustStreak' : 'streakA', 0.05);
    }
    // Flat canopy with rounded nosing on tie rods.
    f.trim(0, 3.8, 5.6, 0.34, 2.2, 'concrete', { tier: 0 });
    f.trim(0, 4.14, 5.2, 0.12, 2, 'iron');
    for (const s of [-1, 1])
      a.bar(
        south ? [s * 2.4, 4.1, P + 2] : [s * 2.4, 4.1, -P - 2],
        south ? [s * 2.4, 6.8, P] : [s * 2.4, 6.8, -P],
        0.09,
        'iron',
      );
    f.window(0, 6, 3.6, 3.2, 'grid');
    f.window(0, 10.6, 3.6, 1.9, 'ribbon');
    f.trim(0, h - 1, w + 0.9, 1, 0.62, 'concrete', { tier: 0 });
    f.trim(0, h - 0.1, w + 1.8, 0.3, 0.95, 'trim', { tier: 0 });
    if (south)
      f.text(0, h - 0.9, 10, 0.8, 'COMPRESSOR HOUSE', {
        out: 0.65,
        plate: true,
      });
  }
  for (const side of ['left', 'right'] as const) {
    const f = a.face(side, w / 2 + 0.3);
    for (const u of [-9.9, -5, 0, 5, 9.9])
      pier(f, u, 1.1, h - 1, 0.42, 'concrete');
    for (const y of [5.2, 9.7])
      f.trim(0, y, d - 0.4, 0.45, 0.5, 'trim', { tier: 1 });
    for (const [i, u] of [-7.5, -2.5, 2.5, 7.5].entries()) {
      f.window(
        u,
        5.8,
        3.4,
        3.6,
        (['louvre', 'grid', 'gridBroken', 'bricked'] as const)[i]!,
      );
      f.window(u, 10.6, 3.4, 1.9, 'ribbon');
      // Ground floor: two intakes, a bricked bay and one left blank.
      if (i !== 2) {
        f.window(
          u,
          1.5,
          3.4,
          2.9,
          (['grid', 'louvre', 'void', 'bricked'] as const)[i]!,
        );
        f.trim(u, 1.2, 3.8, 0.3, 0.3, 'trim');
        f.trim(u, 2.9, 3.4, 0.16, 0.14, 'iron', { tier: 2 });
      }
      run(f, u, 5.2, 3, 5, i % 2 ? 'streakA' : 'rustStreak', 0.05);
    }
    f.trim(0, h - 1, d, 1, 0.62, 'concrete', { tier: 0 });
  }
  roofCowls(a, w, d, h + 0.35);
  // Air receivers stand along the east side, tied into one ring main.
  const x = w / 2 + 2.6;
  for (const [i, z] of [-6.4, -1.8, 2.8].entries()) {
    drum(
      a,
      'air-receiver',
      x,
      0,
      z,
      1.2,
      6.6 - i * 0.7,
      i === 1 ? 'rust' : 'steelPale',
      { foot: 'concreteDark' },
    );
    a.trim(
      'dome',
      x,
      6.55 - i * 0.7,
      z,
      2.4,
      0.8,
      2.4,
      i === 1 ? 'rust' : 'steelPale',
      { tier: 1 },
    );
    hoop(a, x, 4.4, z, 1.26, 0.14, 'iron');
  }
  pipeRun(
    a,
    [
      [x, 7.6, -6.4],
      [x, 7.6, 2.8],
      [w / 2, 7.6, 2.8],
    ],
    0.36,
    'rust',
    { tier: 1, joint: 2 },
  );
  for (const [z, y] of [
    [-6.4, 7.2],
    [-1.8, 6.5],
    [2.8, 5.8],
  ] as const)
    a.bar([x, y, z], [x, 7.6, z], 0.22, 'iron');
  ladder(a.face('left', w / 2 + 0.72), 0, 2.9, h - 3.4);
  a.stain(x, 0, 0, 5, 9, 'oilA');
  a.stain(-3, 0, P + 3, 8, 4, 'damp');
}
/** Fan ring, blades and hub, standing in the wall like a ship's intake. */
function intake(f: Facade, u: number, y: number, d: number) {
  boss(f, 'cylinder', u, y, d, -0.02, 0.06, 'iron', 1);
  boss(f, 'ring', u, y, d * 1.18, -0.02, 0.62, 'steelPale', 1);
  for (let i = 0; i < 4; i++)
    f.trim(u, y - d * 0.44, 0.34, d * 0.88, 0.2, 'iron', {
      rz: (i * Math.PI) / 4 + 0.2,
      tier: 2,
    });
  boss(f, 'dome', u, y, d * 0.3, 0.14, 0.3, 'rust', 2);
  run(f, u, y - d * 0.5, d * 0.8, 2.2, 'rustStreak', 0.05);
}
function roofCowls(a: Arch, w: number, d: number, y: number) {
  a.mass('mansard', 'taper', 0, y, 0, w - 0.7, 3, d - 0.4, 'slate');
  a.box(
    'mansard-deck',
    0,
    y + 3,
    0,
    (w - 0.7) * 0.62,
    0.3,
    (d - 0.4) * 0.62,
    'concrete',
  );
  for (const [x, z, r, h] of [
    [-4.8, 1.6, 1.8, 3.4],
    [0.4, -1.4, 2.1, 4.6],
    [5.4, 1.4, 1.6, 2.8],
  ] as const) {
    drum(a, 'cowl', x, y + 3.2, z, r, h - 0.6, 'steelPale');
    hoop(a, x, y + 3.9, z, r + 0.08, 0.18, 'iron');
    for (let i = 0; i < 6; i++) {
      const p: P3 = [
        x + Math.sin((i * TAU) / 6) * r * 0.86,
        y + 2.6 + h,
        z + Math.cos((i * TAU) / 6) * r * 0.86,
      ];
      a.bar(p, [p[0], p[1] + 0.7, p[2]], 0.14, 'iron');
    }
    a.trim('cylinder', x, y + 3.2 + h, z, r * 2.7, 0.24, r * 2.7, 'iron', {
      tier: 1,
    });
    a.trim('dome', x, y + 3.4 + h, z, r * 2.6, r * 0.6, r * 2.6, 'steelPale', {
      tier: 0,
    });
  }
}
/** Gate portals. Both openings are 10 m wide and 7 m high. */
export function buildGates(k: LevelKit): void {
  arrival(wallFrame(k, 'pumps/gate-03-portal', 'pumps', -58.5, -220, 1));
  departure(wallFrame(k, 'pumps/gate-04-portal', 'pumps', 40, -111.5, 2));
}
/** Works entrance: a full round tympanum on banded piers. */
function arrival(a: Arch) {
  const f = a.face('front', 0),
    d = 1.5;
  for (const s of [-1, 1]) {
    f.mass('jamb', 'box', s * 6.5, 0, 2.7, 8.4, d, 'render');
    for (let y = 0.9; y < 8; y += 1.5)
      f.trim(s * 6.5, y, 2.94, 0.7, d + 0.12, 'trim', { tier: 1 });
    f.mass('jamb-pier', 'box', s * 8.5, 0, 1.3, 15, 0.9, 'brickPale');
    f.trim(s * 8.5, 15, 1.7, 0.5, 1.2, 'trim', { tier: 0 });
    a.trim('ball', s * 8.5, 15.4, 0.5, 1.4, 1.4, 1.4, 'trim', { tier: 1 });
    // Lamp on a bracket each side.
    a.bar([s * 6.5, 7.4, d], [s * 6.5, 7.9, d + 1.2], 0.12, 'iron');
    a.trim('box', s * 6.5, 7.2, d + 1.2, 0.5, 0.7, 0.5, 'steelPale');
  }
  f.trim(0, 7.05, 15.8, 1.4, d + 0.25, 'trim', { tier: 0 });
  f.shape('archFill', 0, 8.4, 13.4, 6.7, 0.7, 'render', { tier: 0 });
  archBand(f, 0, 8.4, 15.7, 7.85, d, 'trim', { tier: 0, thick: 1.15 });
  f.trim(0, 15, 1.5, 2.2, d + 0.3, 'trim', { tier: 0 });
  const t = a.face('front', 0.72);
  t.text(0, 11.9, 5, 2, 'VALE');
  t.text(0, 9.9, 9.6, 1.7, 'CONDENSERS');
  f.text(0, 7.3, 11, 0.9, '04  WATER AND GAS', {
    out: d + 0.28,
    plate: true,
  });
  run(t, -4.4, 10.6, 2, 2.6, 'rustStreak');
  run(t, 3.4, 12, 2.4, 3.4, 'streakA');
  for (const s of [-1, 1]) run(f, s * 6.5, 8.3, 2, 6, 'streakA', d + 0.16);
  f.decal(6.6, 3.4, 1.8, 2, 'spall', { out: d + 0.16 });
  a.stain(-7, 0, 3, 5, 4, 'damp');
}
/** Way out to the slag yard: domed pylons with a pair of mains between them. */
function departure(a: Arch) {
  const f = a.face('front', 0),
    r = 1.6;
  for (const s of [-1, 1]) {
    const u = s * 7.1,
      h = s > 0 ? 15 : 17.6;
    drum(a, 'pylon', u, 0, 0.8, r, h, 'render', { foot: 'concreteDark' });
    for (const y of [7.6, 13]) hoop(a, u, y, 0.8, r + 0.14, 0.36, 'trim', 1);
    domeCap(a, u, h, 0.8, r, 1.6, 'steelPale');
    f.trim(s * 5.35, 0, 0.6, 7.1, 0.34, 'trim', { tier: 1 });
    const g = a.face('front', 0.8 + r * 0.97);
    g.decal(u, 6, 1.6, 7, s > 0 ? 'rustStreak' : 'streakA');
    g.decal(u, 3.1, 1.4, 1.4, 'hazard', { out: 0.12 });
  }
  f.trim(0, 7.05, 11.6, 0.9, 1.1, 'trim', { tier: 0 });
  for (const s of [-2, -1, 0, 1, 2])
    f.trim(s * 2.2, 7.95, 0.5, 0.5, 0.9, 'trim', { tier: 1 });
  a.box('main-shelf', 0, 9.2, 0.7, 11.6, 0.3, 1.4, 'iron');
  for (const [y, z, dia, finish] of [
    [10.1, 0.75, 1.1, 'steelPale'],
    [11.6, 0.6, 0.7, 'rust'],
  ] as const)
    pipeRun(
      a,
      [
        [-6.6, y, z],
        [6.6, y, z],
      ],
      dia,
      finish,
      { tier: 0, joint: 3 },
    );
  for (const u of [-3.6, 3.6]) f.trim(u, 9.4, 0.4, 2.8, 0.5, 'iron');
  f.text(0, 7.1, 9, 0.8, 'TO ASH TRANSFER', { out: 1.14, plate: true });
  f.trim(0, 13.7, 9.4, 2.6, 0.4, 'iron', { tier: 0 });
  f.text(0, 14.3, 9, 1.6, 'VALE CONDENSERS', { out: 0.44, plate: true });
  for (const u of [-3.8, 3.8])
    f.trim(u, 12, 0.3, 4.6, 0.36, 'iron', { tier: 1 });
  run(f, 2, 13.7, 4, 1.8, 'rustStreak');
  archBand(f, 0, 18, 10, 5, 0.7, 'trim', { thick: 0.7 });
  f.trim(0, 17.4, 11, 0.6, 0.8, 'trim', { tier: 0 });
  oculus(f, 0, 20.2, 2.4, 'void', { proud: 0.4 });
}
