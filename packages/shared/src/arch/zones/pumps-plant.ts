import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import type { DecalTile } from '../finishes';
import { building } from '../registry';
import {
  TAU,
  archBand,
  archGlass,
  boss,
  drum,
  facet,
  hoop,
  ladder,
  oculus,
  pier,
  roundArch,
  run,
} from './pumps-kit';
import { vessel, pipeRun, main } from './pumps-pipes';
/** Four parallel barrel vaults behind round gables; the last one fell in. A
 * mushroom wash-water tower closes the west end. */
export function buildFilterHouse(k: LevelKit): void {
  const w = 32,
    d = 17,
    wall = 8.4,
    b = building(k, 'pumps', {
      id: 'vale-filter-house',
      name: 'FILTER HOUSE / FOUR VAULTS',
      x: -33,
      z: -237.5,
      w,
      d,
      h: 13,
      roof: 'collapsed',
      damage: 0.7,
    }),
    front = d / 2 - 0.7,
    f = b.face('front', front),
    centres = [-12, -4, 4, 12];
  b.box('body', 0, 0, -0.35, w - 1.2, wall, d - 0.7, 'brickPale');
  b.box('plinth', 0, 0, -0.1, w, 1.2, d, 'concreteDark');
  b.box('gutter', 0, wall, -0.3, w + 0.4, 0.4, d - 0.2, 'concrete');
  for (const u of [-16, -8, 0, 8, 16])
    pier(f, u, 1.1, wall + 0.6, 0.95, 'brickPale');
  f.trim(0, wall - 0.95, w, 0.95, 0.5, 'render', { tier: 0 });
  f.trim(0, wall - 0.05, w + 0.5, 0.35, 0.8, 'trim', { tier: 0 });
  f.text(-4, wall - 0.86, 6.7, 0.8, 'VALE FILTER HOUSE', {
    out: 0.53,
    plate: true,
  });
  for (const [i, u] of centres.entries()) {
    const fallen = i === 3,
      back = fallen ? 8 : d;
    b.mass(
      'vault',
      'vaultZ',
      u,
      wall + 0.4,
      fallen ? -4.4 : 0,
      7.9,
      3.4,
      back,
      i === 1 ? 'corrugatedDark' : 'slate',
    );
    gable(b, f, u, wall, i);
    // Roof lights on the sound vaults, ribs where the slates are gone.
    if (!fallen) {
      b.box('ridge-vent', u, wall + 3.6, -1.5, 1.5, 1, 7, 'corrugatedDark');
      b.mass('ridge-cap', 'vaultZ', u, wall + 4.6, -1.5, 2, 1, 7.4, 'slate');
    } else
      for (let r = 0; r < 4; r++) {
        const z = 0.6 + r * 2.1;
        if (r !== 2)
          archBand(b.face('front', z), u, wall + 0.4, 7.8, 3.4, 0.22, 'rust', {
            thick: 0.24,
          });
        else
          b.bar(
            [u - 3.8, wall + 0.4, z],
            [u - 2.6, wall + 2.6, z],
            0.3,
            'rust',
            { tier: 0 },
          );
      }
  }
  for (const [x, y] of [
    [9.3, 2.8],
    [12, 3.75],
    [14.7, 2.8],
  ] as const)
    b.bar([x, wall + y - 0.3, -0.5], [x, wall + y - 0.3, 7.2], 0.16, 'rust', {
      tier: 1,
    });
  bays(b, f, wall);
  sides(b, w, d, wall);
  washTower(b);
  b.model('fallen-roof', 'collapsed-wall', 12.6, 0, 10.6, { tint: 0.4 });
  b.model('pumps', 'pump-set', -7.6, 0, 10.4);
  b.model('gauges', 'gauge-board', -3.6, 0, 9.6);
  b.stain(-12, 0, 11, 7, 5, 'oilA');
  b.stain(1, 0, 10.8, 8, 4.5, 'damp');
  b.stain(12, 0, 11.6, 8, 6, 'scorch');
}
/** Round parapet gable standing proud of the roof, each with another eye. */
function gable(b: Arch, f: Facade, u: number, wall: number, i: number) {
  const y = wall + 0.3,
    z = f.plane + 0.35;
  b.mass('gable', 'vaultZ', u, y, z, 8, 4.1, 0.7, 'brickPale');
  archBand(b.face('front', z - 0.5), u, y, 8.3, 4.25, 1.05, 'trim', {
    thick: 0.5,
    tier: 1,
  });
  const g = b.face('front', z + 0.35);
  if (i === 0) oculus(g, u, y + 1.75, 2.5, 'grid', { proud: 0.3 });
  else if (i === 1)
    for (const s of [-1, 0, 1])
      oculus(g, u + s * 1.75, y + (s ? 1.1 : 2.1), 1.35, s ? 'grid' : 'louvre');
  else if (i === 2) {
    oculus(g, u, y + 1.75, 2.5, 'gridBroken', { proud: 0.3 });
    run(g, u, y + 0.7, 2.6, 2, 'rustStreak');
  } else {
    g.decal(u + 0.4, y - 0.4, 3.6, 4, 'crack');
    g.decal(u - 1.3, y + 0.5, 2, 2, 'spall');
    boss(g, 'cylinder', u, y + 1.7, 2.3, -0.02, 0.06, 'iron', 1);
    boss(g, 'ring', u, y + 1.7, 2.7, -0.02, 0.28, 'trim', 1);
    for (const s of [-1, 1])
      g.trim(u + s * 0.4, y + 0.9, 0.24, 1.7, 0.1, 'timber', { rz: s * 0.3 });
  }
}
/** Four different ground floors. */
function bays(b: Arch, f: Facade, wall: number) {
  const top = wall - 0.95,
    // Drips that end on the face of the plinth.
    drip = (u: number, w: number, tile: DecalTile) =>
      run(f, u, 1.18, w, 1.1, tile, 0.62);
  // Filter-sand door: a big round arch over a loading step, and a canopy.
  roundArch(f, -12, 0, 3.4, top, 5.6, 0.5, 'brickPale');
  f.trim(-12, 3.4, 5.6, 0.3, 0.34, 'iron', { tier: 1 });
  f.window(-12, 1.2, 4.6, 2.2, 'plankDoor');
  f.window(-12, 3.7, 4.6, 2.2, 'gridBroken');
  f.trim(-12, 6.35, 5, 0.18, 2.6, 'corrugatedDark', { tier: 1 });
  for (const s of [-1, 1])
    b.bar(
      [-12 + s * 2.2, 6.4, f.plane + 2.4],
      [-12 + s * 2.2, 7.9, f.plane + 0.4],
      0.08,
      'iron',
    );
  // Inlet bay: one fat main drops from the wall and dives below ground.
  oculus(f, -4, 5.4, 2.1, 'grid');
  for (const s of [-1, 1]) {
    f.window(-4 + s * 2.2, 1.8, 0.9, 3.6, s > 0 ? 'bricked' : 'sash');
    f.trim(-4 + s * 2.2, 1.55, 1.3, 0.25, 0.25, 'trim');
    f.trim(-4 + s * 2.2, 5.4, 1.3, 0.3, 0.25, 'trim');
    drip(-4 + s * 2.2, 1.3, 'streakA');
  }
  main(
    b,
    [
      [-4, 3.4, f.plane],
      [-4, 3.4, f.plane + 1.1],
      [-4, 0, f.plane + 1.1],
    ],
    0.8,
    'steelPale',
    { joint: 1.7 },
  );
  // Laboratory: a wide lunette over a stone apron.
  roundArch(f, 4, 1.2, 4, top + 0.9, 6.2, 0.5, 'brickPale');
  archGlass(f, 4, 1.9, 4, 6.2, ['grid', 'gridBroken']);
  f.trim(4, 1.2, 5.4, 0.7, 0.35, 'trim', { tier: 1 });
  drip(3, 3, 'streakA');
  // Ruined bay: boarded lights and a door kicked through.
  for (const u of [10.2, 13.8]) {
    f.opening(u, 2, 1.7, 2.6, u > 12 ? 'sashBoarded' : 'void', {
      arched: true,
    });
    drip(u, 2.2, 'rustStreak');
  }
  f.decal(12, 0.6, 3, 6.6, 'crack', { out: 0.05 });
  f.decal(15, 4.6, 1.8, 2.4, 'spall', { out: 0.05 });
  for (const [u, t] of [
    [-8, 'streakA'],
    [0, 'rustStreak'],
    [8, 'streakA'],
  ] as const)
    run(f, u, top, 0.9, 5, t, 0.97);
}
function sides(b: Arch, w: number, d: number, wall: number) {
  for (const side of ['left', 'right'] as const) {
    const f = b.face(side, w / 2 - 0.6);
    for (const u of [-d / 2 + 0.9, -2.8, 2.8, d / 2 - 0.9])
      f.mass('pier', 'box', u, 1.2, 0.9, wall - 1.2, 0.55, 'brickPale');
    f.trim(0, wall - 0.5, d - 0.6, 0.5, 0.65, 'trim', { tier: 0 });
    for (const [i, u] of [-5.4, 0, 5.4].entries()) {
      oculus(f, u, 5.4, 2, i === 1 ? 'gridBroken' : 'grid');
      run(f, u, 4.3, 2, 3, i ? 'streakA' : 'rustStreak');
      if (i !== 1) f.window(u, 1.5, 1.5, 1.4, 'louvre');
    }
  }
}
/** Round shaft, corbelled tank, conical cap: the only mushroom on the site. */
function washTower(b: Arch) {
  const x = -20.7,
    z = -1.5,
    // Flat on one side of the twelve-sided skin, clear of its corners.
    f = facet(b, x, z, 2.5 * Math.cos(TAU / 24), TAU / 24);
  drum(b, 'wash-shaft', x, 0, z, 2.5, 15.2, 'brickPale', {
    foot: 'concreteDark',
  });
  hoop(b, x, 7.8, z, 2.68, 0.35, 'trim', 1);
  b.trim('frustum:1.4', x, 13.6, z, 5, 1.8, 5, 'trim', { tier: 0 });
  drum(b, 'wash-tank', x, 15.4, z, 3.6, 4.6, 'plate');
  for (const y of [15.4, 17, 18.5, 19.7]) hoop(b, x, y, z, 3.68, 0.18, 'iron');
  b.trim('cone', x, 20, z, 8, 2.8, 8, 'slate', { tier: 0 });
  b.trim('ball', x, 22.5, z, 0.7, 0.7, 0.7, 'iron', { tier: 1 });
  for (const [i, y] of [3.4, 9.4].entries()) {
    f.window(0, y, 0.9, 2.6, i ? 'sashBroken' : 'louvre');
    f.trim('box', 0, y - 0.3, 1.3, 0.3, 0.3, 'trim');
    f.trim('box', 0, y + 2.6, 1.3, 0.3, 0.3, 'trim');
  }
  facet(b, x, z, 2.55, TAU / 24).window(0, 0, 1.1, 2.3, 'steelDoor');
  main(
    b,
    [
      [x + 1.6, 14.6, z + 2.6],
      [x + 1.6, 6.6, z + 2.6],
      [-15.4, 6.6, z + 2.6],
    ],
    0.6,
    'rust',
    { joint: 3 },
  );
  ladder(b.at(x, 0, z).face('front', 2.38), -1.3, 2.9, 12);
  b.stain(x + 1, 0, z + 5, 5, 4, 'damp');
}
/** Open steel frame on the east wall carrying five cross vessels, two long
 * receivers and their headers. People walk underneath. */
export function buildCondenserBank(k: LevelKit): void {
  const columns = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5],
    b = building(k, 'pumps', {
      id: 'vale-condenser-bank',
      name: 'CONDENSER BANK / OPEN FRAME',
      x: 51.6,
      z: -186,
      turn: 3,
      w: 36,
      d: 10,
      h: 19,
      roof: 'flat',
    });
  for (const x of columns) {
    for (const z of [-4.6, 4.6]) {
      b.box('column', x, 0, z, 0.5, 13.4, 0.5, 'iron');
      b.box('footing', x, 0, z, 1.2, 0.35, 1.2, 'concrete');
      b.trim('box', x, 0.35, z, 0.8, 0.3, 0.8, 'iron');
      for (const s of [-1, 1])
        if (Math.abs(x + s * 1.4) < 17.6)
          b.bar([x, 3.2, z], [x + s * 1.2, 4.5, z], 0.18, 'iron', { tier: 2 });
    }
    for (const y of [4.4, 9.4, 13])
      b.box('cross-beam', x, y, 0, 0.3, 0.5, 9.2, 'iron');
  }
  for (const y of [4.4, 9.4, 13])
    for (const z of [-4.6, 4.6])
      b.box('girder', 0, y, z, 35.4, 0.5, 0.34, y > 10 ? 'rust' : 'iron');
  for (const [i, x] of columns.slice(1).entries()) {
    const p = columns[i]!;
    if (i === 1 || i === 4)
      for (const z of [-4.7, 4.7]) {
        b.bar([p, 4.9, z], [x, 9.4, z], 0.16, 'iron', { tier: 0 });
        b.bar([x, 4.9, z], [p, 9.4, z], 0.16, 'iron', { tier: 0 });
      }
    crossVessel(b, (p + x) / 2, i);
  }
  receivers(b);
  walkway(b);
  // Machines under the frame leave the front half open for people.
  b.model('pump', 'pump-set', -14, 0, -2.6);
  b.model('pump', 'pump-set', -7, 0, -2.6);
  b.model('exchanger', 'heat-exchanger', 0.4, 0, -2.4, { quarter: 1 });
  b.model('compressor', 'compressor', 14, 0, -2.4);
  b.model('fallen', 'condenser', 7.6, 0, 1.2, { quarter: 1, tint: 0.35 });
  for (const [x, z, t] of [
    [-13, 1, 'oilA'],
    [-3, 1.6, 'damp'],
    [7, 3.6, 'oilB'],
    [14, 1.4, 'damp'],
  ] as const)
    b.stain(x, 0, z, 7, 5, t);
}
/** Dished vessel lying front to back; its round head faces the yard. */
function crossVessel(b: Arch, x: number, i: number) {
  const r = 1.4,
    y = 5.3;
  for (const z of [-3.2, 3.2])
    b.box('cradle', x, 4.9, z, 2.9, 0.75, 0.4, i === 3 ? 'rust' : 'concrete');
  // The fourth was cut out and dropped: only its cradles are left.
  if (i === 3) {
    b.bar([x - 0.9, 13, 2], [x - 0.9, 8.2, 2], 0.07, 'rust');
    b.bar([x + 0.9, 13, 2], [x + 0.9, 7.6, 2], 0.07, 'rust');
    for (const z of [-3.2, 3.2])
      for (const s of [-1, 1])
        b.bar([x + s * 3.4, 4.8, z], [x + s * 1.4, 5.2, z], 0.24, 'iron');
    return;
  }
  for (const z of [-3.2, 3.2])
    b.box('cradle-beam', x, 4.6, z, 6.8, 0.34, 0.36, 'iron');
  vessel(b, 'condenser', x, y, 0.2, r, 9.4, 'z', i % 2 ? 'steelPale' : 'steel');
  const f = b.face('front', 4.9),
    back = b.face('back', 4.5);
  boss(f, 'dome', x, y + r, r * 2, 0, 0.75, i % 2 ? 'steelPale' : 'steel', 1);
  boss(back, 'dome', -x, y + r, r * 2, 0, 0.75, 'steel', 2);
  for (const z of [-3.4, -0.8, 1.8, 4.5])
    b.trim('cylinderZ', x, y - 0.06, z, r * 2.09, r * 2.09, 0.22, 'iron', {
      tier: z < -3 ? 2 : 1,
    });
  boss(f, 'cylinder', x, y + r, 1, 0.55, 0.32, 'iron', 2);
  boss(f, 'cylinder', x, y + r, 1.3, 0.62, 0.1, 'rust', 2);
  // Gas off the crown into the header, condensate down to the pumps.
  pipeRun(
    b,
    [
      [x, y + 2 * r - 0.1, 2.6],
      [x, 9.05, 2.6],
      [x, 9.05, 5.3],
    ],
    0.45,
    'rust',
    { tier: 1, joint: 0 },
  );
  main(
    b,
    [
      [x + 0.6, y + 0.3, -2.6],
      [x + 0.6, 1.2, -2.6],
    ],
    0.3,
    'steelPale',
    { tier: 1, joint: 1.8 },
  );
  b.quad(
    x,
    y + 0.75,
    5.28,
    1.9,
    1.5,
    0,
    'decal',
    { tier: 1 },
    { tile: 'rustStreak' },
  );
}
function receivers(b: Arch) {
  for (const [x, z, r, l, finish] of [
    [-7.4, -1.9, 1.05, 18, 'steelPale'],
    [6.8, 1.6, 0.9, 15, 'plate'],
  ] as const) {
    vessel(b, 'receiver', x, 10.3, z, r, l, 'x', finish);
    for (const s of [-1, 1]) {
      b.trim(
        'dome',
        x + s * (l / 2 + 0.25),
        10.3 + r - 0.25,
        z,
        r * 2,
        0.5,
        r * 2,
        finish,
        {
          tier: 1,
          rz: -s * Math.PI * 0.5,
        },
      );
      b.trim(
        'cylinderX',
        x + s * (l / 2 - 0.4),
        10.3 - 0.05,
        z,
        0.22,
        r * 2 + 0.1,
        r * 2 + 0.1,
        'iron',
      );
    }
    for (const u of [-l * 0.38, -l * 0.13, l * 0.13, l * 0.38])
      b.box('saddle', x + u, 9.2, z, 0.4, 1.7, r * 1.7, 'iron');
  }
  for (const x of [-14, -7, 0, 7, 14])
    b.box('receiver-floor', x, 9.75, -0.2, 6.7, 0.15, 5.6, 'plate');
  // Gas header along the front with an expansion loop.
  pipeRun(
    b,
    [
      [-17.5, 9.05, 5.3],
      [-1.6, 9.05, 5.3],
      [-1.6, 11.6, 5.3],
      [2, 11.6, 5.3],
      [2, 9.05, 5.3],
      [17.6, 9.05, 5.3],
    ],
    0.75,
    'steelPale',
    { tier: 0, joint: 3.4 },
  );
  main(
    b,
    [
      [-17.5, 9.05, 5.3],
      [-17.5, 0.1, 5.3],
    ],
    0.75,
    'steelPale',
  );
  // Separators break the flat top of the frame.
  for (const [x, z, h] of [
    [-14, 0.4, 5.2],
    [-10.9, 0.4, 3.6],
    [13.6, -1, 4.4],
  ] as const) {
    drum(b, 'separator', x, 13.5, z, 1.15, h, x > 0 ? 'rust' : 'steelPale');
    b.trim('dome', x, 13.45 + h, z, 2.3, 0.7, 2.3, 'steelPale');
    b.trim('cylinder', x, 14 + h, z, 0.35, 1.3, 0.35, 'iron', { tier: 1 });
    hoop(b, x, 14.4, z, 1.2, 0.14, 'iron');
    hoop(b, x, 13.5 + h * 0.75, z, 1.2, 0.14, 'iron');
    b.box('separator-seat', x, 13.35, z, 3, 0.2, 9, 'plate');
  }
}
function walkway(b: Arch) {
  const f = b.face('front', 4.75);
  for (let i = 0; i < 24; i++) {
    const x = -17.3 + i * 1.5;
    if (i > 14 && i < 18) continue;
    b.trim('box', x, 9.9, 4.55, 0.07, 1.05, 0.07, 'iron', { tier: 2 });
  }
  for (const y of [10.4, 10.9]) {
    b.trim('box', -6.6, y, 4.55, 21.6, 0.07, 0.07, 'iron');
    b.trim('box', 13.4, y, 4.55, 8.4, 0.07, 0.07, 'iron');
  }
  b.box('walkway', 0, 9.9, 3.8, 35, 0.12, 1.1, 'plate');
  ladder(b.face('right', 17.75), 3.2, 2.9, 7.4);
  f.text(-7, 4.42, 6.4, 0.5, 'CONDENSERS 1-5');
}
