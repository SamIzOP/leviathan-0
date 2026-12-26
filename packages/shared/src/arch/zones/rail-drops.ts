import type { LevelKit } from '../../level-kit';
import { building, wallFrame } from '../registry';
import type { Arch, Facade } from '../builder';
import {
  archedLight,
  archway,
  bracket,
  cornice,
  downpipe,
  over,
  piers,
  pipeRun,
  track,
  wagonDoor,
} from './rail-parts';
/** South face of the first dividing wall: the coal drops under its western
 * half, an oversailing transit loft under the eastern half. */
export function southRange(k: LevelKit) {
  coalDrops(k);
  dropsWall(k);
  transitLoft(k);
}
const PITCH = 7.4,
  DROPS = 7,
  R = 2.8,
  SPRING = 3.9,
  DECK = 9.4,
  DEPTH = 7.6;
/** Seven real arches deep enough to fight in, chutes hanging from their crowns,
 * a wagon road on top and a timber tippler house over two of them. */
function coalDrops(k: LevelKit) {
  const a = building(k, 'rail', {
      id: 'coal-drops',
      name: 'COAL DROPS / ARCHED VIADUCT',
      x: -170,
      z: -118.2,
      w: 53.6,
      d: DEPTH,
      h: 23.6,
      roof: 'stepped',
    }),
    front = a.face('front', DEPTH / 2),
    at = (i: number) => (i - (DROPS - 1) / 2) * PITCH;
  for (let i = 0; i <= DROPS; i++) {
    const x = at(i) - PITCH / 2;
    a.box('pier', x, 0, 0, PITCH - 2 * R, 7.25, DEPTH, 'brickSoot');
    a.box('buttress', x, 0, DEPTH / 2 + 0.3, 1, 7.4, 0.6, 'brick', {
      tone: 0.9,
    });
    a.mass(
      'buttress-head',
      'shedN',
      x,
      7.4,
      DEPTH / 2 + 0.3,
      1.06,
      1.2,
      0.6,
      'concrete',
    );
    a.trim(
      'box',
      x,
      0,
      0.03,
      PITCH - 2 * R + 0.12,
      0.9,
      DEPTH + 0.1,
      'concreteDark',
      { tier: 1 },
    );
    front.trim(x, SPRING - 0.35, PITCH - 2 * R + 0.14, 0.35, 0.16, 'trim');
  }
  for (let i = 0; i < DROPS; i++)
    archway(
      a,
      at(i),
      0,
      R,
      SPRING,
      DEPTH,
      i === 5 ? 'brickPale' : 'brick',
      'brickSoot',
    );
  const w = DROPS * PITCH + 1.8;
  a.box(
    'spandrel',
    0,
    SPRING + 1.18 * R,
    0,
    w,
    DECK - SPRING - 1.18 * R,
    DEPTH,
    'brickSoot',
  );
  front.trim(0, 8.7, w + 0.2, 0.34, 0.24, 'trim', { tier: 0 });
  // Parapet broken down at one drop where a wagon went through it.
  for (const [x, len, h] of [
    [-14.2, 25.2, 1.25],
    [4.6, 8, 1.25],
    [21.6, 10.4, 1.25],
    [12.4, 3.4, 0.6],
  ] as const) {
    a.box('parapet', x, DECK, DEPTH / 2 - 0.3, len, h, 0.6, 'brick', {
      tone: 0.92,
    });
    if (h > 1)
      a.trim(
        'box',
        x,
        DECK + h,
        DEPTH / 2 - 0.3,
        len + 0.2,
        0.22,
        0.86,
        'trim',
        { tier: 0 },
      );
  }
  a.bar([8.9, DECK + 0.5, 3.4], [14.4, DECK + 0.3, 3.6], 0.12, 'rust');
  drops(a, at, front);
  // Wagon road along the top, hoppers still standing over their drops.
  const road = a.at(0, DECK, -0.2);
  track(road, -w / 2 + 0.6, w / 2 - 0.6, 0);
  road.model('hopper-wagon', 'hopper-wagon', at(1), 0.12, 0, { quarter: 1 });
  road.model('hopper-wagon', 'hopper-wagon', at(2) + 1.3, 0.12, 0, {
    quarter: 1,
    tint: 0.3,
  });
  tippler(a.at(at(4) + PITCH / 2, 0, 0));
  a.stain(at(1), 0, DEPTH / 2 + 1.6, 7, 4.5, 'oilB');
  a.stain(at(3) + 1, 0, DEPTH / 2 + 1.4, 8, 4, 'oilA', { spin: 0.6 });
  a.stain(at(5), 0, DEPTH / 2 + 1.8, 7, 5, 'oilB', { spin: 2 });
}
/** Contents of each arch, in order from the west. */
function drops(a: Arch, at: (i: number) => number, front: Facade) {
  const back = a.face('front', -DEPTH / 2);
  for (let i = 0; i < DROPS; i++) {
    const x = at(i);
    back.trim(x, 0, 2 * R, 6.6, 0.08, 'brick', { tier: 1, tone: 0.64 });
    if (i === 0) {
      // Bricked up for a weigh clerk: door, sash and a flue.
      a.box('infill', x, 0, 2.9, 2 * R, SPRING + 0.1, 0.5, 'brick', {
        tone: 0.9,
      });
      const f = a.face('front', 3.15);
      a.trim('archFill', x, SPRING, 2.9, 2 * R, R, 0.5, 'brick', {
        tier: 0,
        tone: 0.9,
      });
      f.opening(x + 1.2, 1.3, 1.7, 1.9, 'sash', { frame: 'trim' });
      f.window(x - 1.4, 0.04, 1.2, 2.4, 'plankDoor');
      f.trim(x - 1.4, 2.44, 1.7, 0.3, 0.24, 'trim');
      f.text(x + 0.2, 4.3, 3, 0.8, 'WEIGH OFFICE', { plate: true });
      continue;
    }
    if (i === 4) {
      // Shuttered: timber doors standing in front of a flooded drop.
      a.box('shutter', x - 1.4, 0, 3, 2.7, 4.3, 0.18, 'timber', { tone: 0.77 });
      a.box('shutter', x + 1.75, 0, 2.2, 2, 4.3, 0.18, 'timber', { tone: 0.9 });
      for (const y of [0.6, 2.1, 3.6])
        a.trim('box', x - 1.4, y, 3.13, 2.7, 0.2, 0.1, 'iron');
    }
    if (i === 6) {
      // Failing arch: shores, a fallen ring and the brick it dropped.
      for (const s of [-1, 1])
        a.box('shore', x + s * 1.5, 0, 1.6, 0.34, 6, 0.34, 'timber');
      a.box('needle', x, 5.6, 1.6, 4.2, 0.36, 0.4, 'timber');
      a.model('rubble', 'rebar-rubble', x + 0.6, 0, -1.6);
      front.decal(x - 1.6, 7, 3, 1.7, 'crack');
      continue;
    }
    // Steel hopper throat through the crown, coal below.
    a.trim('box', x, 5.7, 0, 3.1, 1.1, 3.1, 'iron', { tier: 0 });
    a.trim('frustum:0.42', x, 3.3, 0, 3, 2.5, 3, 'rust', {
      tier: 0,
      rx: Math.PI,
    });
    a.trim('box', x, 3, 0, 1.4, 0.3, 1.2, 'iron');
    a.bar([x + 0.6, 3.1, 0.3], [x + 1.9, 4.3, 1.4], 0.09, 'iron');
    if (i % 2) {
      a.mass('coal', 'taper', x - 0.5, 0, -1.6, 4, 1.2, 3.4, 'slate', {
        tone: 0.4,
      });
      a.mass('coal', 'taper', x + 1.3, 0, -0.2, 2, 1, 2, 'slate', {
        tone: 0.34,
      });
    }
    // Yard chute: a raking trough from the wagon road to cart height.
    const z = DEPTH / 2;
    a.trim('box', x + 0.2, 6.6, z + 1.05, 1.7, 0.2, 3.9, 'rust', {
      tier: 0,
      rx: 0.86,
    });
    for (const s of [-0.85, 0.85])
      a.trim('box', x + 0.2 + s, 6.35, z + 1.1, 0.1, 0.8, 3.8, 'iron', {
        tier: 0,
        rx: 0.86,
      });
    bracket(a, x + 0.2, 6.2, z, 1.7, 1.2, 0.14, 'iron');
    a.trim('box', x + 0.2, 8.1, z + 0.12, 2.1, 1.3, 0.4, 'iron', { tier: 0 });
  }
}
/** Weatherboarded house on a braced frame that turned wagons over the drops. */
function tippler(t: Arch) {
  const w = 10,
    d = 6.4,
    base = 14.2,
    top = 19.4;
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3])
    for (const z of [-d / 2 + 0.3, d / 2 - 0.3])
      t.box('post', x, DECK, z, 0.42, base - DECK, 0.42, 'timber', {
        tone: 0.9,
      });
  for (const s of [-1, 1]) {
    const z = s * (d / 2 - 0.3);
    t.bar([-w / 2 + 0.3, DECK + 0.4, z], [0, base, z], 0.26, 'timber', {
      tier: 0,
      tone: 0.9,
    });
    t.bar([w / 2 - 0.3, DECK + 0.4, z], [0, base, z], 0.26, 'timber', {
      tier: 0,
      tone: 0.9,
    });
  }
  t.box('house', 0, base, 0, w, top - base, d, 'timber', { tone: 0.85 });
  t.trim('box', 0, base - 0.2, 0, w + 0.4, 0.4, d + 0.4, 'iron', { tier: 0 });
  t.mass(
    'house-roof',
    'prismZ',
    0,
    top,
    0,
    w + 1.1,
    3.4,
    d + 1.2,
    'corrugatedDark',
  );
  t.box('house-vent', -1.2, top + 2.3, 0, 1.6, 1.7, 1.6, 'iron');
  const f = t.face('front', d / 2);
  f.opening(-2.9, base + 1.2, 2.2, 2.2, 'gridBroken', { frame: 'timber' });
  f.opening(2.9, base + 1.2, 2.2, 2.2, 'grid', { frame: 'timber' });
  f.window(0, base + 0.1, 1.9, 3.4, 'void');
  f.trim(0, base + 3.5, 2.6, 0.3, 0.4, 'timber', { tone: 0.77 });
  for (const u of f.bays(w, 1.25))
    f.trim(u, base, 0.09, top - base, 0.08, 'timber', { tier: 2, tone: 0.7 });
  // Hoist beam and chain over the parapet.
  t.trim('box', 0, top + 0.7, d / 2 + 0.9, 0.34, 0.4, 2.6, 'iron', { tier: 0 });
  t.bar([0, top + 0.7, d / 2 + 2], [0, DECK + 2.6, d / 2 + 2], 0.07, 'iron');
  t.trim('box', 0, DECK + 1.9, d / 2 + 2, 0.5, 0.7, 0.4, 'rust');
  for (const side of ['left', 'right'] as const)
    t.face(side, w / 2).opening(0, base + 1.4, 2.4, 2, 'sashBoarded', {
      frame: 'timber',
    });
}
/** The metal-faced wall above the viaduct. */
function dropsWall(k: LevelKit) {
  const a = wallFrame(k, 'drops-wall', 'rail', -174, -122, 0),
    f = a.face('front', 0);
  piers(f, [-31, -23.6, -16.2, -8.8, -1.4], DECK, 21.4, 1.3, 0.6, 'brickSoot', {
    cap: 'trim',
  });
  for (const [i, u] of [-27.3, -19.9, -12.5, -5.1].entries()) {
    f.trim(u, DECK + 0.2, 6, 11.4, 0.12, i % 2 ? 'corrugatedDark' : 'brick', {
      tier: 0,
      tone: i % 2 ? 1.1 : 0.7,
    });
    if (i !== 2)
      f.shape('archRing', u, 16.6, 5.4, 2.7, 0.3, 'trim', { tier: 0 });
  }
  f.trim(-16.2, 12.9, 30.4, 3.1, 0.68, 'brick', { tier: 1, tone: 0.64 });
  f.text(-16.2, 13.2, 26, 2.5, 'COAL DROPS 1-7', { out: 0.72 });
  over(f, 0.13).opening(-12.5, 16.4, 3.4, 2.6, 'louvre', { frame: 'steel' });
  // The skyline steps: a brick upstand, then vents over the tippler.
  a.box('upstand', -20, 21.4, 0.1, 27, 3.4, 1.2, 'brickSoot');
  cornice(f, -20, 24.5, 27.6, 1);
  a.box('vent-house', -27.6, 24.9, -0.6, 6, 2.6, 2.6, 'corrugated');
  a.mass(
    'vent-roof',
    'prismX',
    -27.6,
    27.5,
    -0.6,
    6.6,
    1.3,
    3.4,
    'corrugatedDark',
  );
  a.face('front', 0.7).window(-27.6, 25.2, 5, 1.9, 'louvre');
  for (const [u, h] of [
    [-9.6, 3.4],
    [-7.9, 2.6],
  ] as const) {
    a.trim('cylinder', u, 24.9, 0, 1.1, h, 1.1, 'rust', { tier: 0 });
    a.trim('cone', u, 24.9 + h, 0, 1.7, 0.7, 1.7, 'iron', { tier: 0 });
  }
  // Behind and beyond the tippler house.
  f.trim(16, DECK + 0.2, 26, 11, 0.12, 'corrugated', { tier: 0, tone: 0.85 });
  a.box('attic', 18, 20.6, 0.2, 22, 3, 1.4, 'corrugatedDark');
  a.mass('attic-roof', 'shedN', 18, 23.6, 0.2, 22.6, 1.6, 2.2, 'slate');
  for (const u of [10.5, 20.2, 25])
    a.face('front', 0.9).window(
      u,
      21,
      3.6,
      2.1,
      u === 20.2 ? 'gridBroken' : 'grid',
    );
  pipeRun(a, 21, 28, [12.4, 11.4], 0.12, 0.5);
}
/** Timber loft oversailing a brick dock on cast brackets, corrugated above,
 * with two hoist gables breaking the wall top. */
function transitLoft(k: LevelKit) {
  const w = 46,
    d = 4.4,
    a = building(k, 'rail', {
      id: 'transit-loft',
      name: 'TRANSIT LOFT / OVERSAILING TIMBER',
      x: -117.5,
      z: -119.8,
      w,
      d,
      h: 24.9,
      roof: 'pitched',
    }),
    f = a.face('front', d / 2);
  a.box('dock-wall', 0, 0, 0, w, 5.4, d, 'brick', { tone: 0.79 });
  f.trim(0, 0, w + 0.1, 1.1, 0.16, 'concrete', { tier: 0 });
  // Dock doors in uneven groups, each under the loft's shelter.
  const doors: [number, 'door' | 'shut' | 'win' | 'void'][] = [
    [-19.8, 'win'],
    [-15, 'door'],
    [-9.6, 'shut'],
    [-4.4, 'win'],
    [0.6, 'door'],
    [6, 'void'],
    [11.8, 'shut'],
    [16.4, 'win'],
    [20.4, 'win'],
  ];
  for (const [i, [u, kind]] of doors.entries()) {
    if (kind === 'door')
      wagonDoor(a, f, u, 0.2, 3.6, 3.9, {
        slide: i % 2 ? 1.8 : -1.8,
        tone: 0.8,
      });
    else if (kind === 'shut')
      over(f, 0.17).opening(u, 0.2, 3.4, 3.8, 'shutter', {
        frame: 'iron',
        sill: false,
      });
    else if (kind === 'void') {
      over(f, 0.17).opening(u, 0.2, 3, 3.7, 'void', {
        frame: 'iron',
        sill: false,
      });
      f.trim(u - 1, 0.2, 1, 3.5, 0.26, 'timber', { tone: 0.77 });
    } else
      archedLight(f, u, 1.7, 1.6, 2.2, i === 7 ? 'bricked' : 'sashBroken', {
        frame: 'brickPale',
      });
    f.decal(u, 0.1, 3.2, 1.4, i % 2 ? 'streakA' : 'damp', { out: 0.25 });
  }
  // Loft: weatherboarding, posts, a band of lights and two loading slaps.
  const reach = 2.6,
    loft = a.face('front', d / 2 + reach);
  a.box('loft', 0, 5.4, reach / 2, w, 5.6, d + reach, 'timber', { tone: 0.8 });
  a.trim(
    'box',
    0,
    5.2,
    reach / 2 + 0.1,
    w + 0.3,
    0.36,
    d + reach + 0.3,
    'timber',
    { tier: 0, tone: 0.7 },
  );
  a.mass(
    'loft-roof',
    'shedN',
    0,
    11,
    reach / 2,
    w + 0.8,
    2.8,
    d + reach + 0.9,
    'corrugatedDark',
  );
  for (let i = 0; i <= 10; i++) {
    const u = -w / 2 + 0.3 + (i * (w - 0.6)) / 10;
    loft.trim(u, 5.4, 0.3, 5.6, 0.14, 'timber', { tone: 0.64 });
    if (i % 2 === 0) bracket(a, u, 5.15, d / 2, reach, 1.9, 0.26, 'timber', 0);
  }
  for (const [i, u] of [-20.4, -16, -11.5, -2.3, 2.3, 11.4, 16].entries())
    loft.opening(
      u,
      7.4,
      i % 3 === 1 ? 3 : 2.2,
      1.9,
      i === 2 ? 'gridBroken' : i === 5 ? 'sashBoarded' : 'grid',
      { frame: 'timber' },
    );
  for (const u of [-7, 6.8]) {
    loft.window(u, 5.7, 2.2, 3.6, 'plankDoor');
    loft.trim(u, 9.3, 2.9, 0.26, 0.5, 'timber', { tone: 0.64 });
    a.trim('box', u, 10.3, d / 2 + reach + 0.9, 0.24, 0.3, 2.2, 'iron', {
      tier: 0,
    });
    a.bar(
      [u, 10.3, d / 2 + reach + 1.8],
      [u, 6.2, d / 2 + reach + 1.8],
      0.06,
      'iron',
    );
    a.trim('box', u, 5.6, d / 2 + reach + 1.8, 0.4, 0.6, 0.3, 'rust');
  }
  loft.trim(20.6, 5.8, 4, 3.6, 0.1, 'rust', { tier: 0 });
  loft.decal(-14, 5.4, 6, 2, 'streakA');
  loft.decal(12, 5.4, 6, 2, 'streakA');
  // Iron-clad upper wall with a long clerestory.
  a.box('upper', 0, 11, -1.4, w, 11, 1.6, 'corrugated', { tone: 0.9 });
  const u1 = a.face('front', -0.6);
  for (const [i, u] of u1.bays(w - 2, 7.3).entries()) {
    u1.window(
      u,
      15,
      6.6,
      2.4,
      i === 3 ? 'gridBroken' : i === 1 ? 'louvre' : 'ribbon',
    );
    u1.trim(u - 3.65, 13.8, 0.36, 8.2, 0.3, 'steel', { tier: 0 });
    if (i % 2) u1.decal(u, 12.9, 5, 2, 'rustStreak');
  }
  u1.trim(0, 17.5, w, 0.24, 0.34, 'iron', { tier: 0 });
  u1.trim(0, 14.8, w, 0.2, 0.3, 'iron', { tier: 0 });
  u1.trim(-4, 18.4, 22.4, 2.5, 0.34, 'corrugatedDark', { tier: 0 });
  u1.text(-4, 18.5, 22, 2.3, 'TRANSIT LOFT No.4', { out: 0.36 });
  // A hoist gable over each loading slap; the second lost its cladding.
  for (const u of [-7, 6.8]) {
    const bare = u > 0;
    a.mass(
      'hoist-gable',
      'prismZ',
      u,
      22,
      -1.2,
      12.4,
      2.9,
      2.4,
      bare ? 'rust' : 'corrugatedDark',
    );
    a.face('front', 0).window(u, 22.2, 2, 1.6, bare ? 'void' : 'louvre', {
      out: 0.04,
    });
  }
  u1.trim(0, 21.8, w + 0.3, 0.3, 0.5, 'iron', { tier: 0 });
  for (const u of [-22.6, 0, 22.6])
    downpipe(a, u, d / 2 + reach, 0.3 + 5.2, 11);
}
