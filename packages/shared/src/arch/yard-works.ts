import type { LevelKit } from '../level-kit';
import type { Vec3 } from '../types';
import { Arch, type Face, type Turn } from './builder';
import type { FinishName } from './finishes';
import { track } from './zones/rail-parts';
/** Working pieces that stand in the open yards: huts, wagons, stock, plant.
 * Every one is taller than eye level and really collides, so each also ends a
 * view that used to run on for 110 m or more (arch/audit-structure.ts). */
interface Work {
  w: number;
  text: string;
  wall: FinishName;
}
type Build = (a: Arch, work: Work) => void;
const FACES = ['front', 'back', 'left', 'right'] as const,
  out = (face: Face, w: number, d: number) =>
    (face === 'front' || face === 'back' ? d : w) / 2;
/** Brick or timber office with a hipped roof, a stove pipe and one door. */
const hut: Build = (a, { w, text, wall }) => {
  const d = Math.min(w, 3.4),
    h = 3.2;
  a.box('base', 0, 0, 0, w + 0.24, 0.45, d + 0.24, 'concreteDark');
  a.box('hut', 0, 0.45, 0, w, h - 0.45, d, wall);
  a.mass('hut-roof', 'pyramid', 0, h, 0, w + 0.7, 1.5, d + 0.7, 'slate');
  a.trim('box', 0, h - 0.12, 0, w + 0.5, 0.2, d + 0.5, 'timber', { tier: 1 });
  a.trim('cylinder', w * 0.28, h + 0.2, 0, 0.3, 2.1, 0.3, 'rust', { tier: 1 });
  for (const face of FACES) {
    const f = a.face(face, out(face, w, d)),
      front = face === 'front';
    if (front) {
      f.opening(-w * 0.28, 0.45, 1.05, 2.05, 'plankDoor', { sill: false });
      f.text(w * 0.18, 2.62, w * 0.5, 0.42, text, { plate: true });
    }
    f.opening(
      front ? w * 0.2 : 0,
      1.25,
      1.3,
      1.1,
      face === 'left' ? 'bricked' : front ? 'grid' : 'gridBroken',
      { tier: 2 },
    );
    f.decal(front ? w * 0.4 : w * 0.2, 0.5, 0.9, 2.2, 'streakB', { tier: 2 });
  }
};
/** Terrace of brick lock-ups under one ridge: coal, tools, a barrow each. */
const lockups: Build = (a, { w, text, wall }) => {
  const d = 3.2,
    h = 3.2,
    f = a.face('front', d / 2),
    back = a.face('back', d / 2),
    bays = f.bays(w - 0.4, 2.8);
  a.box('base', 0, 0, 0, w + 0.2, 0.3, d + 0.2, 'concreteDark');
  a.box('lockups', 0, 0.3, 0, w, h - 0.3, d, wall);
  a.mass('lockup-roof', 'prismX', 0, h, 0, w + 0.5, 1.3, d + 0.7, 'slate');
  bays.forEach((u, i) => {
    f.opening(
      u,
      0.32,
      1.7,
      2.05,
      (['plankDoor', 'shutter', 'plankDoor', 'void'] as const)[i % 4]!,
      { sill: false, tier: 2, frame: 'brickPale' },
    );
    f.text(u, 2.72, 0.5, 0.34, String(i + 1));
    if (i % 2) back.window(-u, 1.7, 1.1, 0.7, 'louvre', { tier: 1 });
    else back.decal(-u, 0.4, 1.6, 2.4, 'damp', { tier: 2 });
  });
  for (let i = 0; i <= bays.length; i++)
    for (const face of [f, back])
      face.trim(
        (i / bays.length - 0.5) * (w - 0.44),
        0.3,
        0.4,
        h - 0.3,
        0.12,
        'brickPale',
        { tier: 1 },
      );
  back.text(0, 2.6, Math.min(4.6, w * 0.5), 0.4, text, { plate: true });
};
/** Rack of rolled steel: a dark core with loose ends and stanchions. */
const stock: Build = (a, { w, text }) => {
  a.box('stock', 0, 0.2, 0, w - 0.4, 2.5, 1.5, 'rust', { tone: 0.7 });
  a.trim('box', 0, 0, 0, w - 1, 0.24, 1.3, 'timber', { tone: 0.7 });
  const n = Math.max(2, Math.round(w / 3));
  for (let i = 0; i <= n; i++)
    for (const s of [-1, 1])
      a.trim(
        'box',
        (i / n - 0.5) * (w - 1),
        0,
        s * 0.84,
        0.22,
        3.1,
        0.2,
        'steel',
        {
          tier: 1,
        },
      );
  for (const s of [-1, 1])
    for (const [i, finish] of (
      ['steel', 'rust', 'iron', 'steelPale', 'rust'] as const
    ).entries())
      a.trim(
        'box',
        ((i * 7) % 5) * 0.12 - 0.24,
        0.3 + i * 0.48,
        s * 0.7,
        w - 0.5 + (i % 2) * 0.4,
        0.3,
        0.2,
        finish,
        { tier: i % 2 ? 2 : 1 },
      );
  a.face('front', 0.8).text(
    n % 2 ? 0 : (w - 1) / n / 2,
    1.32,
    1.8,
    0.36,
    text,
    { plate: true },
  );
};
/** Packing cases for machinery that was never unpacked. */
const cases: Build = (a, { text }) => {
  for (const [x, z, w, h, d] of [
    [-0.65, 0, 2.3, 2.5, 2.3],
    [1.15, 0.2, 1.2, 1.15, 1.7],
  ] as const) {
    a.box('case', x, 0.12, z, w, h, d, 'timber', { tone: 0.85 });
    a.trim('box', x, 0, z, w - 0.4, 0.14, d - 0.4, 'timber', { tone: 0.6 });
    const c = a.at(x, 0, z);
    for (const face of FACES) {
      const f = c.face(face, out(face, w, d)),
        span = face === 'front' || face === 'back' ? w : d;
      for (const y of [0.14, h - 0.1])
        f.trim(0, y, span, 0.2, 0.06, 'timber', { tier: 2, tone: 0.6 });
      if (w > 2) f.text(0, 1.4, 1.5, 0.4, text);
    }
  }
};
/** Yard substation: transformer on a plinth behind its blast wall. */
const substation: Build = (a, { w, text }) => {
  a.box('pad', 0, 0, 0.1, w, 0.2, 3.4, 'concrete');
  a.box('blast-wall', 0, 0.2, -1.4, w, 3.4, 0.4, 'brickSoot');
  a.trim('box', 0, 3.6, -1.4, w + 0.2, 0.18, 0.6, 'trim', { tier: 1 });
  a.model('transformer', 'transformer-bank', -w * 0.14, 0.2, 0.3);
  a.model('cabinet', 'electrical-cabinet', w * 0.36, 0.2, -0.85);
  const front = a.face('front', -1.2),
    back = a.face('back', 1.6);
  front.text(w * 0.36, 2.4, 1.2, 0.36, 'DANGER', { plate: true });
  back.text(w / 4, 2.3, 2.2, 0.4, text, { plate: true });
  for (const u of [-1, 0, 1])
    back.trim(u * (w / 2 - 0.3), 0.2, 0.5, 3.4, 0.14, 'brick', { tier: 1 });
  back.decal(-w * 0.25, 0.3, 2, 2.6, 'soot', { tier: 1 });
};
/** Brick yard wall with piers, a blocked door and years of posters. */
const yardWall: Build = (a, { w, text, wall }) => {
  a.box('wall', 0, 0, 0, w, 3, 0.36, wall);
  a.trim('box', 0, 3, 0, w, 0.16, 0.56, 'trim', { tier: 1 });
  const n = Math.round(w / 3.6),
    faces = [a.face('front', 0.18), a.face('back', 0.18)];
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (w - 0.6);
    a.box('pier', x, 0, 0, 0.62, 3.35, 0.7, 'brickPale');
    a.trim('box', x, 3.35, 0, 0.82, 0.16, 0.9, 'trim', { tier: 1 });
  }
  const mid = (i: number) => ((i + 0.5) / n - 0.5) * (w - 0.6);
  for (const [s, f] of faces.entries()) {
    f.opening(mid(s), 0, 1.1, 2.1, s ? 'bricked' : 'plankDoor', {
      sill: false,
      tier: 2,
    });
    f.text(mid((1 + s) % n), 1.7, 2.3, 0.6, text);
    f.decal(mid(2 % n), 0.5, 2, 1.7, s ? 'damp' : 'bills', { tier: 1 });
  }
};
/** Tram shelter: boarded back and ends, open front, bench. */
const shelter: Build = (a, { w, text }) => {
  const back = a.face('back', 1.2);
  a.box('shelter-back', 0, 0, -1.1, w, 2.7, 0.2, 'timber');
  for (const s of [-1, 1]) {
    a.box('shelter-end', s * (w / 2 - 0.1), 0, 0, 0.2, 2.7, 2.4, 'timber', {
      tone: 0.8,
    });
    a.face(s > 0 ? 'right' : 'left', w / 2).window(0, 1.1, 1.4, 1.1, 'pair', {
      tier: 1,
    });
  }
  a.box('shelter-roof', 0, 2.7, 0.1, w + 0.5, 0.2, 3, 'corrugatedDark');
  a.box('fascia', 0, 2.9, 1.5, w + 0.5, 0.5, 0.14, 'timber', { tone: 0.7 });
  a.box('bench', 0, 0, -0.7, w - 1.6, 0.48, 0.5, 'timber', { tone: 0.7 });
  a.face('front', 1.57).text(0, 2.94, Math.min(4, w * 0.6), 0.4, text);
  for (const u of [-1, 1])
    back.decal((u * w) / 4, 0.4, 2, 1.8, u > 0 ? 'bills' : 'damp', { tier: 1 });
};
/** A vehicle left on its own short length of rail. */
const wagon =
  (family: string, alongX: boolean, laid = false): Build =>
  (a, { w }) => {
    // `laid`: it stands on a road that is already there.
    if (!laid) track(a, -w / 2 - 1.5, w / 2 + 1.5, 0, { flush: true });
    a.model('wagon', family, 0, 0, 0, { quarter: alongX ? 0 : 1 });
  };
/** New plant still on its timber skids, waiting for a crane. */
const plant =
  (family: string, count: number, quarter: Turn = 0): Build =>
  (a, { w }) => {
    for (const s of [-0.6, 0.6])
      a.trim('box', 0, 0, s, w - 0.4, 0.1, 0.3, 'timber', { tone: 0.6 });
    for (let i = 0; i < count; i++)
      a.model('plant', family, ((i + 0.5) / count - 0.5) * w, 0, 0, {
        quarter,
        tint: 0.3 + i * 0.2,
      });
  };
const freightCar = wagon('freight-car', true),
  hopper = wagon('hopper-wagon', false),
  tanker = wagon('tank-wagon', false);
const onRoad = [
  wagon('hopper-wagon', false, true),
  wagon('tank-wagon', false, true),
] as const;
/** Zone, centre, quarter turn, length, kind, sign, wall. Positions are clear of
 * lanes, markers and cover, and were chosen by how many long views they cut. */
const WORKS: readonly [
  zone: string,
  x: number,
  z: number,
  turn: Turn,
  w: number,
  build: Build,
  text?: string,
  wall?: FinishName,
][] = [
  ['tenements', -177.5, 45, 0, 13.6, lockups, 'BRACKEN COAL', 'brickSoot'],
  ['tenements', -197, 62.5, 1, 14, yardWall, 'NO BALL GAMES', 'brick'],
  ['tenements', -172, 74.5, 3, 8, shelter, 'RAVEL ROW'],
  ['tenements', -113, -25.5, 1, 14, yardWall, 'WASH DAY', 'brickSoot'],
  ['tenements', -174, 56.5, 1, 6, hut, 'WASH HOUSE', 'brickPale'],
  ['tenements', -197, 31.5, 1, 13.4, lockups, 'STORES 1-5', 'brick'],
  ['tenements', -151.5, 56, 0, 14, yardWall, 'BRACKEN YARD', 'brickSoot'],
  ['tenements', -69, 48.5, 3, 13.6, shelter, 'GATE ROAD'],
  ['tenements', -83.5, -18.5, 0, 4.2, hut, 'RENTS', 'brick'],
  ['tenements', -181.5, 72, 0, 13.4, yardWall, 'MISSION', 'brick'],
  ['tenements', -122.4, 56.5, 1, 7, yardWall, 'DAIRY', 'brickPale'],
  ['tenements', -196.5, 53, 1, 3, hut, 'POLICE', 'timber'],
  ['tenements', -198, -49.5, 1, 13.4, lockups, 'STORES 6-10', 'brick'],
  ['tenements', -140.5, 72, 2, 9, shelter, 'CHAPEL STOP'],
  ['tenements', -118.5, 72, 2, 13.4, lockups, 'CHAPEL ROW', 'brickSoot'],
  ['rail', -93.5, -108, 0, 6.4, stock, 'DOCK 1'],
  ['rail', -91.5, -112, 1, 3.4, cases, 'KAINOS'],
  ['rail', -183.5, -229, 0, 14.4, freightCar],
  ['rail', -179, -213.5, 0, 3.4, cases, 'FRAGILE'],
  ['rail', -149, -142.5, 1, 13, stock, 'ROAD 3'],
  ['rail', -181.2, -112.28, 0, 8.4, onRoad[0]],
  ['rail', -167.5, -162, 0, 5.6, hut, 'WEIGH No.2', 'brickSoot'],
  ['rail', -78.5, -99, 1, 3.4, cases, 'KAINOS'],
  ['rail', -173, -145.5, 1, 7.6, plant('vertical-boiler', 3)],
  ['rail', -110.5, -213, 0, 6.4, substation, 'YARD SUPPLY'],
  ['rail', -181.5, -93, 0, 5.8, hut, 'TALLY OFFICE', 'timber'],
  ['rail', -77.5, -229.5, 0, 9.4, onRoad[1]],
  ['hall', 97.5, -210, 0, 5.8, hut, 'CRANE STORE', 'brickSoot'],
  ['hall', 75.5, -184, 0, 8.4, stock, 'BAY 9'],
  ['hall', 193.5, -99, 0, 6.4, substation, 'CRANE SUPPLY'],
  ['hall', 78.9, -123.5, 2, 3.4, cases, 'IRON Co.'],
  ['hall', 178.5, -227.5, 0, 4.2, hut, 'BRIDGEMAN', 'brick'],
  ['hall', 156, -190.8, 0, 3.4, cases, 'IRON Co.'],
  ['hall', 175.5, -185, 0, 8.4, stock, 'BAY 14'],
  ['hall', 194.5, -181, 0, 8.4, hopper],
  ['hall', 177.7, -125, 1, 8, plant('lancashire-boiler', 1, 1)],
  ['hall', 192, -141.5, 1, 14.4, freightCar],
  // Ends the longest street of all where the ore bridge crosses it.
  ['hall', 187, -229.2, 0, 9, yardWall, 'BUFFER No.1', 'brickSoot'],
  ['hall', 76.5, -196, 0, 5.4, plant('vertical-boiler', 2)],
  ['hall', 173, -124.5, 0, 3.4, cases, 'IRON Co.'],
  ['hall', 159, -226.5, 0, 3.4, cases, 'IRON Co.'],
  ['hall', 169.5, -231, 0, 8, stock, 'ORE BRIDGE'],
  ['hall', 78, -117.5, 0, 3.4, cases, 'FRAGILE'],
  ['hall', 192, -192, 1, 11, stock, 'BAY 17'],
  ['core', 66, -5.5, 1, 13, plant('pressure-vessel', 2, 1)],
  ['core', 192, -12.8, 1, 8.4, hopper],
  ['hall', 78.5, -113.5, 2, 3.4, cases, 'IRON Co.'],
  ['hall', 69.5, -108, 0, 8, stock, 'BAY 2'],
  ['hall', 194.5, -158, 0, 8, plant('lancashire-boiler', 1, 1)],
  ['core', 70, 33.5, 1, 13.4, lockups, 'SLAG TOOLS', 'brick'],
  ['core', 192, 21.5, 1, 3.4, cases, 'VESPER'],
  ['core', 66, -31.5, 1, 13, stock, 'VESPER'],
  ['core', 76, 52.5, 0, 3.4, cases, 'VESPER'],
  ['core', 192, 1.5, 1, 13.4, lockups, 'FITTERS', 'brickSoot'],
  ['core', 90.5, 70.5, 0, 4.2, hut, 'GAUGES', 'brick'],
  ['core', 82.5, -33, 0, 6.4, substation, 'VESPER SUPPLY'],
  ['core', 192, -37.5, 1, 8.4, hopper],
  ['core', 75, 60.5, 1, 13, plant('pressure-vessel', 2, 1)],
  ['core', 72.5, -55, 0, 7.6, plant('vertical-boiler', 3)],
  ['core', 192, 52.5, 1, 8.4, hopper],
  ['core', 200, 63.5, 1, 8, stock, 'STOVE IRON'],
  ['core', 100.5, 26, 0, 14.4, freightCar],
  ['core', 90, -38.5, 1, 5.4, plant('dust-cyclone', 2)],
  ['core', 172.5, -35, 0, 14.4, freightCar],
  ['core', 171.5, 38, 0, 9.4, tanker],
];
/** Loose dressing and floor stains where a work now stands give way to it. */
function clearGround(k: LevelKit) {
  const { level } = k,
    plots = WORKS.map(([, x, z, turn, w, build]) => {
      const deep = build === yardWall ? 0.8 : 3.6;
      return { x, z, w: turn % 2 ? deep : w, d: turn % 2 ? w : deep };
    }),
    // One dressing set shares a stem: a crate, its scrap, its cable.
    stem = (id: string) => /^.*\/(prop|dress)-\d+(?=\/|$)/.exec(id)?.[0],
    under = ({ position: p, size: s }: { position: Vec3; size: Vec3 }) =>
      plots.some(
        ({ x, z, w, d }) =>
          Math.abs(p.x - x) < (w + s.x) / 2 + 0.1 &&
          Math.abs(p.z - z) < (d + s.z) / 2 + 0.1,
      ),
    gone = new Set(
      level
        .solids!.filter((s) => under(s) && stem(s.id))
        .map((s) => stem(s.id)),
    ),
    stays = (s: { id: string }) => !gone.has(stem(s.id) ?? s.id);
  level.solids = level.solids!.filter(stays);
  level.decor = level.decor.filter(
    (s) => stays(s) && !(under(s) && stem(s.id)),
  );
  level.colliders = level.colliders.filter(stays);
  level.skins = level.skins!.filter(
    (s) => s.finish !== 'decal' || s.position.y > 0.1 || !under(s),
  );
}
export function buildYardWorks(k: LevelKit) {
  clearGround(k);
  for (const [zone, x, z, turn, w, build, text = '', wall = 'brick'] of WORKS)
    build(new Arch(k, `works/${zone}-${x}-${z}`, zone, x, z, turn), {
      w,
      text,
      wall,
    });
}
