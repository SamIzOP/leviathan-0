import type { ImpactSurface, RangeTarget } from './hitscan';
import { levelSchema, registerLevel, type Collider, type Level } from './level';
import type { Vec3 } from './types';
import { WEAPONS } from './weapons';
/** Development-only firing range. Imported only by development entry points and tests,
 * never by the shared index, so production bundles and mission lists do not contain it.
 *
 * Plan (operators face -z from the preparation area at z > 0; the firing line is z = 0):
 *   x -60…-26  recoil wall, spread board, then the slide lane
 *   x -24…24   distance targets, moving targets to the right, towers and low targets left
 *   x  26…60   corner and low-cover bay, surface panels, then the wall-run lane */
export const FIRING_RANGE_ID = 'firing-range';
const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
/** Metres from the firing line to each marked static target. */
export const RANGE_DISTANCES = [5, 10, 20, 30, 50, 75, 100, 150] as const;
/** Each distance has its own column, so no target hides another. */
const column = (index: number) => -14 + index * 4;
export interface RangeStation {
  id: string;
  kind:
    'weapon' | 'ammo' | 'timing' | 'recoil' | 'spread' | 'surfaces' | 'cover';
  label: string;
  /** Where the operator stands, and how close counts as being there. */
  position: Vec3;
  radius: number;
  /** Weapon id handed out by a 'weapon' pad. */
  weapon?: string;
}
/** Flat test faces. Both look towards +z, `distance` metres from their station. */
export const RANGE_BOARDS = {
  recoil: { id: 'range-recoil-wall', centre: v(-33, 4, -10), w: 12, h: 8 },
  spread: { id: 'range-spread-board', centre: v(-49, 2.5, -10), w: 7, h: 5 },
} as const;
export const RANGE_BOARD_DISTANCE = 10;
export const RANGE_STATIONS: readonly RangeStation[] = [
  ...WEAPONS.map((w, i): RangeStation => ({
    id: `pad-${w.id}`,
    kind: 'weapon',
    label: w.name,
    position: v(-8 + i * 4, 0, 8),
    radius: 1.2,
    weapon: w.id,
  })),
  ...[-20, 12, 28].map((x, i): RangeStation => ({
    id: `ammo-${i}`,
    kind: 'ammo',
    label: 'AMMUNITION',
    position: v(x, 0, 8),
    radius: 1.4,
  })),
  {
    id: 'timing',
    kind: 'timing',
    label: 'TIMING',
    position: v(-12, 0, 8),
    radius: 1.2,
  },
  {
    id: 'recoil',
    kind: 'recoil',
    label: 'RECOIL WALL 10 M',
    position: v(-33, 0, 0),
    radius: 1.2,
  },
  {
    id: 'spread',
    kind: 'spread',
    label: 'SPREAD BOARD 10 M',
    position: v(-49, 0, 0),
    radius: 1.2,
  },
  {
    id: 'cover',
    kind: 'cover',
    label: 'CORNER AND LOW COVER',
    position: v(36, 0, 2),
    radius: 1.2,
  },
  {
    id: 'surfaces',
    kind: 'surfaces',
    label: 'SURFACES',
    position: v(43, 0, -20),
    radius: 1.2,
  },
];
/** One panel per impact surface. The collider surface is the nearest level material;
 * `impactSurface` reads rubber, machinery and water from the id. */
const PANELS: readonly [ImpactSurface, Collider['surface']][] = [
  ['steel', 'metal'],
  ['concrete', 'concrete'],
  ['brick', 'brick'],
  ['wood', 'wood'],
  ['glass', 'glass'],
  ['rubber', 'asphalt'],
  ['asphalt', 'asphalt'],
  ['water', 'glass'],
  ['machinery', 'metal'],
];
export const RANGE_SURFACES = PANELS.map(([surface], i) => ({
  surface,
  id: `range-panel-${surface}`,
  centre: v(31 + i * 3, 1.25, -27.8),
}));
const still = (
  id: string,
  x: number,
  y: number,
  z: number,
  crouched = false,
): RangeTarget => ({
  id,
  position: v(x, y, z),
  // Facing the firing line: yaw 0 looks along -z.
  yaw: Math.PI,
  ...(crouched ? { crouched } : {}),
});
const moving = (
  id: string,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'y' | 'z',
  amplitude: number,
  period: number,
  phase = 0,
): RangeTarget => ({
  ...still(id, x, y, z),
  path: { axis, amplitude, period, phase },
});
const TOWERS = [
  { x: -20, z: -20, top: 3 },
  { x: -20, z: -40, top: 6 },
] as const;
/** Cover heights: clear from either posture; the eye clears it but the weapon does not
 * when crouched; the same when standing. */
export const RANGE_COVER = [0.9, 1.05, 1.6] as const;
export const RANGE_TARGETS: readonly RangeTarget[] = [
  ...RANGE_DISTANCES.map((d, i) =>
    still(`range-${String(d).padStart(3, '0')}`, column(i), 0, -d),
  ),
  moving('move-near', 20, 0, -15, 'x', 2.5, 4),
  moving('move-fast', 20, 0, -30, 'x', 3, 2.5, 0.25),
  moving('move-depth', 21.5, 0, -45, 'z', 6, 6),
  moving('move-lift', 18, 1.5, -60, 'y', 1.5, 3),
  ...TOWERS.map((t) => still(`high-${t.top}`, t.x, t.top, t.z)),
  still('low-12', -16.6, 0, -12, true),
  still('low-25', -16.6, 0, -25, true),
  ...RANGE_COVER.map((_, i) => still(`cover-${i}`, 36 + i * 4, 0, -12)),
  still('corner', 30.5, 0, -12),
  still('slide-end', -40, 0, -66),
  still('slide-side', -31, 0, -52),
  ...[-52, -62, -72].map((z, i) => still(`run-${i}`, 46, 0, z)),
];
export function buildFiringRange(): Level {
  const colliders: Collider[] = [],
    decor: Level['decor'] = [];
  const box = (
    id: string,
    min: Vec3,
    max: Vec3,
    surface: Collider['surface'],
    flags: { run?: boolean; platform?: boolean; mantle?: boolean } = {},
  ) =>
    colliders.push({
      id,
      min,
      max,
      surface,
      platform: !!flags.platform,
      wallRunnable: !!flags.run,
      mantleable: !!flags.mantle,
      climbable: false,
    });
  const sign = (
    id: string,
    text: string,
    x: number,
    y: number,
    z: number,
    w = 2.4,
  ) =>
    decor.push({
      id: `sign-${id}`,
      kind: 'box',
      position: v(x, y, z),
      size: v(w, w / 4, 0.02),
      surface: 'metal',
      text,
    });
  const line = (id: string, x: number, z: number, w: number, d = 0.12) =>
    decor.push({
      id: `line-${id}`,
      kind: 'box',
      position: v(x, 0.006, z),
      size: v(w, 0.012, d),
      surface: 'concrete',
      color: '#c9b458',
    });
  box('range-ground', v(-62, -0.5, -172), v(62, 0, 26), 'concrete', {
    platform: true,
  });
  // Enclosure and backstop.
  box('range-wall-n', v(-62, 0, -172), v(62, 12, -170), 'concrete');
  box('range-wall-s', v(-62, 0, 24), v(62, 8, 26), 'concrete');
  box('range-wall-w', v(-62, 0, -170), v(-60, 8, 24), 'concrete');
  box('range-wall-e', v(60, 0, -170), v(62, 8, 24), 'concrete');
  for (const side of [-1, 1] as const)
    box(
      `range-berm-${side < 0 ? 'w' : 'e'}`,
      v(side < 0 ? -26 : 24, 0, -170),
      v(side < 0 ? -24 : 26, 6, -3),
      'concrete',
    );
  // Main range: firing line, lane dividers, and a line and sign at every distance.
  line('firing', 0, 0, 48, 0.25);
  for (let i = 0; i <= RANGE_DISTANCES.length; i++)
    box(
      `range-divider-${i}`,
      v(column(i) - 2.05, 0, -1.8),
      v(column(i) - 1.95, 1.1, -0.3),
      'metal',
    );
  RANGE_DISTANCES.forEach((d, i) => {
    line(`${d}`, 0, -d, 48);
    sign(`${d}`, `${d} M`, column(i), 2.7, -d - 0.5, d < 50 ? 2.4 : 3.8);
    sign(`lane-${d}`, `${d} M`, column(i), 0.75, -0.25);
  });
  for (const t of TOWERS)
    box(
      `range-tower-${t.top}`,
      v(t.x - 1.5, 0, t.z - 1.5),
      v(t.x + 1.5, t.top, t.z + 1.5),
      'metal',
      { platform: true },
    );
  // Flat boards for recoil and spread, 10 m from their stations.
  for (const b of Object.values(RANGE_BOARDS))
    box(
      b.id,
      v(b.centre.x - b.w / 2, b.centre.y - b.h / 2, b.centre.z - 0.4),
      v(b.centre.x + b.w / 2, b.centre.y + b.h / 2, b.centre.z),
      b.id === RANGE_BOARDS.spread.id ? 'wood' : 'concrete',
    );
  // Slide lane: a 10 m run-up and a 4 m tunnel that only a crouched hull fits under.
  box('range-slide-west', v(-43, 0, -36), v(-42, 1.6, -32), 'concrete');
  box('range-slide-east', v(-38, 0, -36), v(-37, 1.6, -32), 'concrete');
  box('range-slide-roof', v(-43, 1.2, -36), v(-37, 1.6, -32), 'concrete', {
    platform: true,
  });
  line('slide', -40, -20, 5);
  sign('slide', 'SLIDE LANE', -40, 2.2, -31.9);
  // Corner and low cover: every target stands 12 m past the firing line.
  box('range-corner', v(31, 0, -1.4), v(33.5, 3, -1), 'brick');
  sign('corner', 'CORNER', 32.25, 2.6, -0.9);
  RANGE_COVER.forEach((h, i) => {
    const x = 36 + i * 4;
    box(`range-cover-${i}`, v(x - 1, 0, -1.4), v(x + 1, h, -0.9), 'concrete', {
      platform: true,
    });
    sign(`cover-${i}`, `COVER ${h.toFixed(2)} M`, x, 0.45, -0.85);
  });
  PANELS.forEach(([surface, material], i) => {
    const c = RANGE_SURFACES[i]!.centre;
    box(
      `range-panel-${surface}`,
      v(c.x - 1.2, 0, c.z - 0.2),
      v(c.x + 1.2, 2.5, c.z),
      material,
    );
    sign(`panel-${surface}`, surface.toUpperCase(), c.x, 2.9, c.z);
  });
  // Wall-run lane: a 40 m wall on the left of a runner, targets out to the right.
  box('range-run-wall', v(30, 0, -84), v(31, 6, -44), 'brick', { run: true });
  line('run', 33, -40, 5);
  sign('run', 'WALL-RUN LANE', 30.5, 6.5, -43.9);
  for (const s of RANGE_STATIONS) {
    const p = s.position;
    decor.push({
      id: `pad-${s.id}`,
      kind: 'box',
      position: v(p.x, 0.02, p.z),
      size: v(s.radius * 1.6, 0.04, s.radius * 1.6),
      surface: 'metal',
      color: s.kind === 'ammo' ? '#8a6a3a' : '#4f6b73',
    });
    // Behind the pad, so the plate never stands between an operator and a target.
    sign(s.id, s.label, p.x, 0.5, p.z + s.radius + 0.4);
  }
  const level: Level = {
    id: FIRING_RANGE_ID,
    name: 'Firing Range',
    seed: 7707,
    bounds: { min: v(-62, -14, -172), max: v(62, 60, 26) },
    killY: -8,
    colliders,
    gates: [],
    zones: [],
    buildings: [],
    spawns: [-3, -1, 1, 3].map((x) => ({
      position: v(x, 0, 15),
      yaw: 0,
      type: 'player' as const,
    })),
    // The existing ammo crates do the refilling.
    markers: RANGE_STATIONS.filter((s) => s.kind === 'ammo').map((s) => ({
      id: s.id,
      zone: 'range',
      position: s.position,
      kind: 'ammo' as const,
    })),
    targets: RANGE_TARGETS.map((t) => ({ ...t })),
    decor,
    lights: [-150, -100, -50, 0].flatMap((z) =>
      [-40, 0, 40].map((x) => ({ position: v(x, 11, z), intensity: 0.6 })),
    ),
    interiors: [],
    weather: { rain: 0, wind: v(0.5, 0, 0.1), wetness: 0.1 },
    atmosphere: {
      fog: 0.0008,
      heightFog: 0.001,
      exposure: 1,
      sky: '#cbd2d4',
      horizon: '#9aa6ab',
      tint: '#b9c4c9',
      smoke: 0,
    },
    audio: { rain: 0, wind: 0.02, distantInterval: [60, 90], emitters: [] },
    cameras: {
      spawn: { position: v(0, 1.65, 15), target: v(0, 1.4, -30) },
      overview: { position: v(0, 45, 40), target: v(0, 0, -50) },
    },
  };
  return levelSchema.parse(level);
}
let registered = false;
export function registerFiringRange() {
  if (!registered) registerLevel(buildFiringRange());
  registered = true;
}
