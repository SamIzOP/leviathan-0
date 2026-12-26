import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { landmark } from '../registry';
import { railing, type Point } from './tenements-kit';
/** Heights of the horizontal frames; panels shorten as the mast narrows. */
const FRAMES = [
    0.35, 6.6, 13.2, 19.4, 25.2, 30.6, 35.6, 40.2, 44.4, 48.2, 51.7, 54.9, 58,
  ],
  TOP = 58,
  /** Diameter of the storm ball. */
  BALL = 11;
/** Half width of the mast: battered feet running up to a narrow waist. */
const half = (y: number) => 1 + 3.7 * Math.pow(1 - y / TOP, 1.55);
/** BRACKEN SIGNAL: the works' own signal and floodlight mast. Four battered
 * legs, X-braced panels, two cantilevered platforms, a cross-arm gantry with
 * hanging discs, and a storm ball on the spire. */
export function buildSignal(k: LevelKit) {
  const m = landmark(k, 'bracken-signal', 'tenements', -165, 14, 90, {
    prop: 'prop.signal-tower',
    w: 12,
    d: 12,
  });
  feet(m);
  lattice(m);
  // The lower platform reaches over the yard, the upper one back at the court.
  platform(m, 30.6, 1.9, 1.2, 9.2, 7.4);
  platform(m, 48.2, -1.5, -0.6, 7.4, 6);
  hut(m, 30.6);
  gantry(m);
  ladder(m);
  guys(m);
}
function feet(m: Arch) {
  const h = half(0.35);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      m.box('foot-slab', sx * h, 0, sz * h, 2.6, 0.32, 2.6, 'concrete');
      m.mass(
        'foot',
        'taper',
        sx * h,
        0.32,
        sz * h,
        1.9,
        2.3,
        1.9,
        'concreteDark',
      );
      m.trim(
        'box',
        sx * (h - 0.06),
        2.55,
        sz * (h - 0.06),
        1,
        0.16,
        1,
        'iron',
        { tier: 0 },
      );
      m.stain(sx * h, 0, sz * h, 4.6, 4.6, 'damp', { tier: 2 });
      m.stain(sx * (h + 0.4), 0, sz * (h + 0.4), 5, 5, 'oilA');
    }
  // Relay hut under the mast; the cable trunk climbs from its roof.
  m.box('relay-hut', 0, 0, 0, 3.4, 3.1, 2.8, 'brickSoot');
  m.box('relay-roof', 0, 3.1, 0, 3.9, 0.22, 3.3, 'concrete');
  const front = m.face('front', 1.4),
    west = m.face('left', 1.7);
  front.window(-0.7, 0.05, 1, 2.15, 'steelDoor');
  front.trim(-0.7, 2.2, 1.4, 0.2, 0.12, 'trim');
  front.window(0.95, 1.1, 0.9, 0.9, 'louvre');
  front.text(0.2, 2.45, 2.6, 0.5, 'BRACKEN SIGNAL', { plate: true });
  west.window(0, 1.1, 1.2, 0.9, 'louvre');
  m.box('cable-trunk', 0.5, 3.32, -0.6, 0.42, 27.3, 0.42, 'iron');
  m.stain(-0.7, 0, 2.6, 4, 3, 'oilB');
}
function lattice(m: Arch) {
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  FRAMES.forEach((y1, i) => {
    if (!i) return;
    const y0 = i === 1 ? 1.4 : FRAMES[i - 1]!,
      a = half(y0),
      b = half(y1),
      leg = 0.62 - i * 0.022,
      brace = 0.3 - i * 0.009;
    corners.forEach(([sx, sz], c) => {
      const [tx, tz] = corners[(c + 1) % 4]!;
      m.bar([sx * a, y0, sz * a], [sx * b, y1, sz * b], leg, 'steel', {
        tier: 0,
      });
      // The bottom panel is braced above head height only.
      const lo = i === 1 ? 3.6 : y0,
        l = half(lo);
      m.bar([sx * l, lo, sz * l], [tx * b, y1, tz * b], brace, 'steel', {
        tier: 0,
      });
      m.bar([tx * l, lo, tz * l], [sx * b, y1, sz * b], brace, 'steel', {
        tier: 0,
      });
      // Gusset at the crossing.
      const mid = (y0 + y1) / 2,
        h = half(mid);
      if (i > 1)
        m.trim(
          'box',
          ((sx + tx) / 2) * h,
          mid - 0.4,
          ((sz + tz) / 2) * h,
          sz === tz ? 0.8 : 0.16,
          0.8,
          sz === tz ? 0.16 : 0.8,
          'rust',
          { tier: 1 },
        );
    });
    const t = 0.34 - i * 0.008,
      w = b * 2;
    for (const s of [-1, 1]) {
      m.box('frame', 0, y1 - t / 2, s * b, w + 0.3, t, 0.26, 'steel');
      m.box('frame', s * b, y1 - t / 2, 0, 0.26, t, w - 0.3, 'steel');
    }
  });
}
function platform(
  m: Arch,
  y: number,
  x: number,
  z: number,
  w: number,
  d: number,
) {
  const b = half(y);
  m.box('platform', x, y + 0.14, z, w, 0.2, d, 'plate');
  for (const s of [-1, 1]) {
    m.box('platform-beam', x, y - 0.24, s * b, w, 0.38, 0.24, 'iron');
    m.box(
      'platform-edge',
      x,
      y - 0.02,
      z + s * (d / 2 - 0.1),
      w,
      0.3,
      0.16,
      'iron',
    );
    // Raking struts under both cantilevers.
    for (const t of [-1, 1]) {
      const tip = x + t * (w / 2 - 0.3);
      m.bar(
        [t * half(y - 3.4), y - 3.4, s * half(y - 3.4)],
        [tip, y - 0.2, s * b],
        0.2,
        'steel',
        { tier: 0 },
      );
    }
  }
  const x0 = x - w / 2 + 0.06,
    x1 = x + w / 2 - 0.06,
    z0 = z - d / 2 + 0.06,
    z1 = z + d / 2 - 0.06,
    up = y + 0.34,
    ring: Point[] = [
      [x0, up, z0],
      [x1, up, z0],
      [x1, up, z1],
      [x0, up, z1],
      [x0, up, z0],
    ];
  ring.slice(1).forEach((p, i) => {
    railing(m, ring[i]!, p, { h: 1.2, post: 1.5 });
    // Half the guard is plated: from the ground the platforms read as solid.
    if (i % 2 === 0)
      m.trim(
        'box',
        (ring[i]![0] + p[0]) / 2,
        up + 0.05,
        p[2],
        (x1 - x0) * 0.62,
        0.95,
        0.07,
        'plate',
        { tier: 0 },
      );
  });
  // Floodlights on the corners, dead and facing the courts.
  for (const [i, [fx, fz]] of [
    [x0 + 0.4, z1 - 0.2],
    [x1 - 0.4, z1 - 0.2],
    [x1 - 0.4, z0 + 0.2],
    [x0 + 0.4, z0 + 0.2],
  ].entries()) {
    const out = i < 2 ? 1 : -1;
    m.trim('box', fx!, up, fz!, 0.16, 1.7, 0.16, 'iron', { tier: 0 });
    m.trim('box', fx!, up + 1.6, fz!, 1.5, 0.95, 0.5, 'iron', {
      tier: 0,
      rx: out * 0.45,
    });
    m.trim(
      'box',
      fx!,
      up + 1.55,
      fz! + out * 0.26,
      1.3,
      0.76,
      0.06,
      'steelPale',
      { tier: 0, rx: out * 0.45, tone: 1.3 },
    );
  }
}
/** Signal cabin on the lower platform. */
function hut(m: Arch, y: number) {
  const base = y + 0.34,
    x = 4.4,
    z = 1.6;
  m.box('cabin', x, base, z, 2.6, 2.5, 3.2, 'corrugatedDark');
  m.mass('cabin-roof', 'prismZ', x, base + 2.5, z, 3.2, 1.05, 3.8, 'slate');
  for (const side of ['front', 'right', 'back'] as const) {
    const f = m.at(x, 0, z).face(side, side === 'right' ? 1.3 : 1.6);
    f.window(0, base + 1, 1.9, 1, side === 'back' ? 'gridBroken' : 'grid');
    f.trim(0, base + 0.85, 2.2, 0.14, 0.16, 'trim', { tier: 0 });
  }
  m.trim('cylinder', x + 0.7, base + 2.6, z - 0.8, 0.26, 2, 0.26, 'rust', {
    tier: 0,
  });
}
/** Cross-arm: a braced truss 24 m long carrying discs and lamp clusters, a
 * shorter arm across it below, and the spire. */
function gantry(m: Arch) {
  const y = 57.2,
    L = 12,
    dz = 1;
  for (const s of [-1, 1]) {
    m.box('arm', 0, y, s * dz, L * 2, 0.34, 0.3, 'steel');
    m.box('arm-top', 0, y + 2.3, s * dz * 0.6, L * 1.3, 0.28, 0.24, 'steel');
    for (let i = 0; i < 8; i++) {
      const a = -L + i * 3,
        up = (t: number) => (Math.abs(t) < 8 ? y + 2.4 : y + 0.3);
      m.bar(
        [a, i % 2 ? up(a) : y + 0.2, s * (i % 2 ? dz * 0.6 : dz)],
        [a + 3, i % 2 ? y + 0.2 : up(a + 3), s * (i % 2 ? dz : dz * 0.6)],
        0.17,
        'steel',
        { tier: 0 },
      );
    }
    // Stays from the spire to the arm ends.
    m.bar([0, 73, 0], [s * (L - 0.6), y + 0.3, 0], 0.13, 'iron', { tier: 0 });
    m.bar([s * L, y + 0.3, -dz], [s * (L - 3), y + 0.3, dz], 0.14, 'steel');
  }
  for (const x of [-L + 0.1, -7.6, -3.6, 3.6, 7.6, L - 0.1])
    m.box('arm-tie', x, y + 0.02, 0, 0.26, 0.3, dz * 2, 'iron');
  // Signal discs hang from the ties: two sizes, one missing its face.
  for (const [x, size, finish] of [
    [-L + 0.1, 3.4, 'steelPale'],
    [-7.6, 2.4, 'rust'],
    [7.6, 3.4, 'steelPale'],
    [L - 0.1, 2.4, 'iron'],
  ] as const) {
    m.box('disc-hanger', x, y - 1.3, 0, 0.22, 1.35, 0.22, 'iron');
    m.trim('cylinderZ', x, y - 1.2 - size, 0, size, size, 0.22, finish, {
      tier: 0,
      tone: 1.15,
    });
    m.trim(
      'cylinderZ',
      x,
      y - 1.2 - size * 0.66,
      0,
      size * 0.32,
      size * 0.32,
      0.34,
      'iron',
      { tier: 0 },
    );
    m.trim(
      'box',
      x,
      y - 1.2 - size * 0.56,
      0.14,
      size * 0.94,
      size * 0.12,
      0.1,
      'iron',
      { tier: 0 },
    );
  }
  // Lamp clusters stand on the arm.
  for (const x of [-9.6, 9.6])
    for (const t of [-0.9, 0.1, 1.1]) {
      m.trim('box', x + t, y + 0.3, dz, 0.12, 0.6, 0.12, 'iron', { tier: 0 });
      m.trim('box', x + t, y + 0.75, dz, 0.8, 0.8, 0.5, 'iron', {
        tier: 0,
        rx: 0.35,
      });
      m.trim('box', x + t, y + 0.7, dz + 0.28, 0.66, 0.66, 0.06, 'steelPale', {
        tier: 0,
        rx: 0.35,
        tone: 1.3,
      });
    }
  // Short arm across the first one, with semaphore blades.
  const low = 53.4;
  for (const s of [-1, 1]) {
    m.box('cross', s * 1.25, low, 0, 0.26, 0.3, 14, 'steel');
    m.bar([0, y, s * 1], [0, low + 0.2, s * 6.6], 0.15, 'steel', { tier: 0 });
    m.box('cross-tie', 0, low + 0.02, s * 6.8, 2.7, 0.26, 0.26, 'iron');
    m.box('blade-post', 0, low + 0.2, s * 6.8, 0.22, 2.4, 0.22, 'iron');
    m.trim(
      'box',
      0,
      low + 1.5,
      s * 5.6,
      0.12,
      0.6,
      2.8,
      s > 0 ? 'steelPale' : 'rust',
      { tier: 0, rx: s * 0.5 },
    );
  }
  m.box('spire', 0, TOP - 0.2, 0, 1, 17, 1, 'steel');
  m.box('spire-top', 0, TOP + 16.8, 0, 0.6, 15.2, 0.6, 'iron');
  // The storm ball is what shows above the roofs from the other districts.
  m.trim('ball', 0, TOP + 18, 0, BALL, BALL, BALL, 'iron', {
    tier: 0,
    tone: 0.7,
  });
  for (const y of [TOP + 17.4, TOP + 18 + BALL])
    m.box('ball-yoke', 0, y, 0, 2.4, 0.6, 2.4, 'rust');
  for (const [h, w] of [
    [64, 3.2],
    [71, 5.2],
  ] as const) {
    m.box('spire-yard', 0, h, 0, w, 0.2, 0.2, 'iron');
    m.box('spire-yard', 0, h + 0.5, 0, 0.2, 0.2, w, 'iron');
  }
  for (const [sx, sz] of [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ] as const)
    m.bar([sx, TOP, sz], [0, 69, 0], 0.16, 'steel', { tier: 0 });
}
/** Caged ladder up the east face, starting out of reach. */
function ladder(m: Arch) {
  const at = (y: number) => half(y) + 0.3;
  for (let i = 1; i < 10; i++) {
    const y0 = i === 1 ? 5 : FRAMES[i - 1]!,
      y1 = FRAMES[i]!;
    for (const s of [-1, 1]) {
      m.bar([at(y0), y0, s * 0.27], [at(y1), y1, s * 0.27], 0.08, 'iron');
      m.bar(
        [at(y0) + 0.3, y0, s * 0.42],
        [at(y1) + 0.3, y1, s * 0.42],
        0.05,
        'iron',
      );
    }
    m.bar([at(y0) + 0.75, y0, 0], [at(y1) + 0.75, y1, 0], 0.05, 'iron');
    const n = Math.round((y1 - y0) / 1.3);
    for (let j = 0; j < n; j++) {
      const y = y0 + ((j + 0.5) * (y1 - y0)) / n,
        x = at(y);
      for (const d of [0, 0.65])
        m.bar([x, y + d, -0.27], [x, y + d, 0.27], 0.045, 'iron', { tier: 2 });
      for (const s of [-1, 1]) {
        m.bar([x, y, s * 0.27], [x + 0.3, y, s * 0.44], 0.05, 'iron', {
          tier: 2,
        });
        m.bar([x + 0.3, y, s * 0.44], [x + 0.77, y, 0], 0.05, 'iron', {
          tier: 2,
        });
      }
    }
  }
}
/** Four guys down to concrete deadmen; the blocks are the only ground cover. */
function guys(m: Arch) {
  for (const [x, z] of [
    [-15.5, 8.6],
    [14, 8],
    [-14, -20],
    [16, -21],
  ] as const) {
    const sx = Math.sign(x),
      sz = Math.sign(z);
    m.box('deadman', x, 0, z, 2.6, 0.5, 2, 'concrete');
    m.mass('deadman', 'taper', x, 0.5, z, 1.9, 2.1, 1.6, 'concreteDark');
    m.trim('box', x, 2.5, z, 0.5, 0.35, 0.5, 'rust');
    for (const y of [44.4, 25.2])
      m.bar(
        [x, 2.6, z],
        [sx * half(y), y, sz * half(y)],
        y > 30 ? 0.13 : 0.1,
        'iron',
        { tier: 0 },
      );
    m.stain(x, 0, z + 0.6, 4.4, 4, 'rustStreak');
  }
}
