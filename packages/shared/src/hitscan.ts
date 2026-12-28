import { CONFIG, MOTION } from './config';
import type { Level } from './level';
import { METRICS } from './metrics';
import { moveMode } from './movement';
import type { Box, Entity, HitZone, Vec3, World } from './types';
import type { WeaponStats } from './weapons';

/** Pure shot geometry: aim, spread, world rays, muzzle obstruction and hit volumes. */

// --- Aim -----------------------------------------------------------------------
/** Eye height used for every authoritative shot: standing, crouched or sliding. */
export function eyeHeight(e: Entity) {
  return e.move?.mode === 'SLIDE'
    ? METRICS.slideEye
    : e.move?.crouched
      ? METRICS.crouchEye
      : METRICS.eye;
}
export const eyeOf = (e: Entity): Vec3 => ({
  x: e.position.x,
  y: e.position.y + eyeHeight(e),
  z: e.position.z,
});
export function aimDirection(yaw: number, pitch: number): Vec3 {
  const c = Math.cos(pitch);
  return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c };
}

// --- Spread --------------------------------------------------------------------
/** Deterministic per-shot randomness (same seed on server and client). */
export function shotRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function idHash(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++)
    h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** Uniform direction inside a cone of `degrees` half-angle around `dir`. */
export function spreadDirection(
  dir: Vec3,
  degrees: number,
  u: number,
  v: number,
): Vec3 {
  if (degrees <= 0) return { ...dir };
  const up =
    Math.abs(dir.y) > 0.99 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  let rx = up.y * dir.z - up.z * dir.y,
    ry = up.z * dir.x - up.x * dir.z,
    rz = up.x * dir.y - up.y * dir.x;
  const rl = Math.hypot(rx, ry, rz);
  rx /= rl;
  ry /= rl;
  rz /= rl;
  const ux = dir.y * rz - dir.z * ry,
    uy = dir.z * rx - dir.x * rz,
    uz = dir.x * ry - dir.y * rx;
  const r = Math.tan((degrees * Math.PI) / 180) * Math.sqrt(u),
    theta = 2 * Math.PI * v;
  const a = r * Math.cos(theta),
    b = r * Math.sin(theta);
  const x = dir.x + rx * a + ux * b,
    y = dir.y + ry * a + uy * b,
    z = dir.z + rz * a + uz * b,
    l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
}
/** Every pellet of one shot. `seed` is the server's salt and `shot` the shooter's shot
 * number, so both ends agree and an input cannot ask for a better result. */
export function pelletDirections(
  aim: Vec3,
  w: WeaponStats,
  spread: number,
  seed: number,
  shot: number,
): Vec3[] {
  const rand = shotRandom(seed ^ Math.imul(shot + 1, 0x9e3779b1)),
    count = Math.max(1, Math.round(w.pellets)),
    dirs: Vec3[] = [];
  if (w.pelletPattern === 'cone') {
    for (let i = 0; i < count; i++)
      dirs.push(spreadDirection(aim, spread, rand(), rand()));
    return dirs;
  }
  // One centre pellet, a third of the rest on the inner ring, the others outside.
  const inner = Math.floor((count - 1) / 3),
    turn = rand();
  for (let i = 0; i < count; i++) {
    const nudge = rand() - 0.5,
      twist = rand() - 0.5;
    const outer = i > inner,
      size = outer ? count - 1 - inner : inner;
    const radius =
      i === 0 ? 0.08 + 0.1 * nudge : (outer ? 0.92 : 0.5) + 0.12 * nudge;
    const angle =
      turn +
      (outer ? i - 1 - inner + 0.5 : i) / Math.max(1, size) +
      0.05 * twist;
    dirs.push(spreadDirection(aim, spread, radius * radius, angle));
  }
  return dirs;
}
export function falloff(w: WeaponStats, distance: number) {
  if (w.falloffEnd <= w.falloffStart || distance <= w.falloffStart) return 1;
  if (distance >= w.falloffEnd) return w.falloffMin;
  const t = (distance - w.falloffStart) / (w.falloffEnd - w.falloffStart);
  return 1 + (w.falloffMin - 1) * t;
}

// --- World rays ----------------------------------------------------------------
export interface RayHit {
  distance: number;
  point: Vec3;
  normal: Vec3;
  /** The box that was hit; absent for the ground plane below the level. */
  box?: Box;
}
/** Slab test; returns entry distance and the entry face normal, or null. */
export function rayBox(
  o: Vec3,
  d: Vec3,
  min: Vec3,
  max: Vec3,
  maxDistance: number,
): { t: number; normal: Vec3 } | null {
  let t0 = 0,
    t1 = maxDistance,
    axis = -1,
    sign = 0;
  for (let a = 0; a < 3; a++) {
    const k = a === 0 ? 'x' : a === 1 ? 'y' : 'z';
    const dir = d[k],
      lo = min[k],
      hi = max[k],
      p = o[k];
    if (Math.abs(dir) < 1e-12) {
      if (p < lo || p > hi) return null;
      continue;
    }
    let near = (lo - p) / dir,
      far = (hi - p) / dir,
      s = -1;
    if (near > far) {
      [near, far] = [far, near];
      s = 1;
    }
    if (near > t0) {
      t0 = near;
      axis = a;
      sign = s;
    }
    if (far < t1) t1 = far;
    if (t0 > t1) return null;
  }
  const normal = { x: 0, y: 0, z: 0 };
  if (axis === 0) normal.x = sign;
  else if (axis === 1) normal.y = sign;
  else if (axis === 2) normal.z = sign;
  return { t: t0, normal };
}
/** First static-world hit along a ray, walking the broadphase in short segments. */
export function raycastWorld(
  world: World,
  o: Vec3,
  d: Vec3,
  maxDistance: number,
): RayHit | null {
  let best: { t: number; normal: Vec3 } | null = null,
    box: Box | undefined;
  // The ground plane (world.floor) also stops rays.
  if (d.y < -1e-9) {
    const t = (world.floor - o.y) / d.y;
    if (t >= 0 && t <= maxDistance) best = { t, normal: { x: 0, y: 1, z: 0 } };
  }
  const seen = new Set<Box>(),
    STEP = 6;
  for (let s = 0; s < maxDistance; s += STEP) {
    const e = Math.min(maxDistance, s + STEP);
    if (best && best.t <= s) break;
    const ax = o.x + d.x * s,
      az = o.z + d.z * s,
      bx = o.x + d.x * e,
      bz = o.z + d.z * e;
    const boxes = world.query
      ? world.query(
          Math.min(ax, bx) - 0.01,
          Math.min(az, bz) - 0.01,
          Math.max(ax, bx) + 0.01,
          Math.max(az, bz) + 0.01,
        )
      : world.boxes;
    for (const b of boxes) {
      if (seen.has(b)) continue;
      seen.add(b);
      const hit = rayBox(o, d, b.min, b.max, best ? best.t : maxDistance);
      if (hit && (!best || hit.t < best.t)) {
        best = hit;
        box = b;
      }
    }
    if (!world.query) break;
  }
  return best
    ? {
        distance: best.t,
        point: along(o, d, best.t),
        normal: best.normal,
        ...(box ? { box } : {}),
      }
    : null;
}
const along = (o: Vec3, d: Vec3, t: number): Vec3 => ({
  x: o.x + d.x * t,
  y: o.y + d.y * t,
  z: o.z + d.z * t,
});
/** Line of sight between two points against static geometry. */
export function clearLine(world: World, a: Vec3, b: Vec3) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    l = Math.hypot(dx, dy, dz);
  if (l < 1e-6) return true;
  const hit = raycastWorld(world, a, { x: dx / l, y: dy / l, z: dz / l }, l);
  return !hit || hit.distance >= l - 0.05;
}

// --- Muzzle obstruction ----------------------------------------------------------
/** The weapon sits beside and just below the eye. Geometry within `reach` of it stops
 * a shot the eye alone would have made; farther away the crosshair is always right. */
export const MUZZLE = {
  right: 0.16,
  down: 0.1,
  forward: 0.55,
  reach: 1.3,
} as const;
/** Where the weapon is held, `forward` metres along the aim (0 = the shoulder). */
export function muzzlePoint(
  eye: Vec3,
  yaw: number,
  pitch: number,
  forward: number = MUZZLE.forward,
): Vec3 {
  const d = aimDirection(yaw, pitch);
  return {
    x: eye.x + Math.cos(yaw) * MUZZLE.right + d.x * forward,
    y: eye.y - MUZZLE.down + d.y * forward,
    z: eye.z - Math.sin(yaw) * MUZZLE.right + d.z * forward,
  };
}
export interface ShotPath {
  /** Where the bullet stops in the static world, or its end at full range. */
  end: Vec3;
  /** That stop measured along the eye ray: nothing farther can be hit. */
  distance: number;
  /** Struck face; null when the bullet ran out of range. */
  normal: Vec3 | null;
  box?: Box;
  /** Something near the weapon stopped the shot, not what the crosshair is on. */
  blocked: boolean;
}
/** One bullet against the static world: the eye finds the target point, then the line
 * from the shoulder to that point must be clear near the weapon. */
export function shotPath(
  world: World,
  eye: Vec3,
  yaw: number,
  pitch: number,
  dir: Vec3,
  range: number,
): ShotPath {
  const hit = raycastWorld(world, eye, dir, range),
    distance = hit ? hit.distance : range,
    target = hit ? hit.point : along(eye, dir, range),
    from = muzzlePoint(eye, yaw, pitch, 0);
  const dx = target.x - from.x,
    dy = target.y - from.y,
    dz = target.z - from.z,
    l = Math.hypot(dx, dy, dz);
  if (l > 1e-6) {
    const near = raycastWorld(
      world,
      from,
      { x: dx / l, y: dy / l, z: dz / l },
      Math.min(l, MUZZLE.reach),
    );
    if (near && near.distance < l - 0.05) {
      const p = near.point;
      return {
        end: p,
        distance: Math.max(
          0,
          Math.min(
            distance,
            (p.x - eye.x) * dir.x +
              (p.y - eye.y) * dir.y +
              (p.z - eye.z) * dir.z,
          ),
        ),
        normal: near.normal,
        box: near.box,
        blocked: true,
      };
    }
  }
  return {
    end: target,
    distance,
    normal: hit?.normal ?? null,
    box: hit?.box,
    blocked: false,
  };
}
/** True when a shot straight down the crosshair would strike something beside or below
 * the weapon first (corner, low cover). */
export function muzzleBlocked(world: World, e: Entity) {
  return shotPath(
    world,
    eyeOf(e),
    e.yaw,
    e.pitch,
    aimDirection(e.yaw, e.pitch),
    12,
  ).blocked;
}

// --- Hit volumes -------------------------------------------------------------------
export interface HitShape {
  zone: HitZone;
  min: Vec3;
  max: Vec3;
  /** Yaw applied to the box around a vertical axis at (x, z). */
  turn?: { x: number; z: number; yaw: number };
  /** Weak points carry their own multiplier. */
  multiplier?: number;
}
/** What a replicated entity already carries; no extra state is needed for hits. */
export interface HitPose {
  position: Vec3;
  yaw: number;
  /** MOTION bits: posture, slide and wall side. */
  motion?: number;
}
type Volume = readonly [
  zone: HitZone,
  /** Centre to the right, centre towards the back, half width, half depth. */
  x: number,
  z: number,
  w: number,
  d: number,
  bottom: number,
  top: number,
];
const STAND: readonly Volume[] = [
  ['head', 0, 0, 0.2, 0.22, 1.46, 1.8],
  ['torso', 0, 0, 0.27, 0.2, 0.85, 1.46],
  ['arms', -0.35, -0.08, 0.08, 0.24, 0.82, 1.42],
  ['arms', 0.35, -0.08, 0.08, 0.24, 0.82, 1.42],
  ['legs', 0, 0, 0.25, 0.2, 0, 0.85],
];
const CROUCH: readonly Volume[] = [
  ['head', 0, 0, 0.2, 0.22, 0.82, 1.16],
  ['torso', 0, 0.04, 0.27, 0.24, 0.38, 0.82],
  ['arms', -0.35, -0.08, 0.08, 0.26, 0.4, 0.8],
  ['arms', 0.35, -0.08, 0.08, 0.26, 0.4, 0.8],
  ['legs', 0, 0, 0.28, 0.34, 0, 0.38],
];
/** Leaning back with the legs stretched out in front. */
const SLIDE: readonly Volume[] = [
  ['head', 0, 0.12, 0.2, 0.22, 0.68, 1.02],
  ['torso', 0, 0.06, 0.27, 0.3, 0.22, 0.68],
  ['arms', -0.35, 0, 0.08, 0.28, 0.24, 0.64],
  ['arms', 0.35, 0, 0.08, 0.28, 0.24, 0.64],
  ['legs', 0, -0.42, 0.25, 0.4, 0, 0.36],
];
/** Sideways lean while wall-running, by zone: head away from the wall, feet on it. */
const LEAN = { head: 0.14, torso: 0.06, arms: 0.06, legs: -0.1 } as const;
/** Head, torso, arms and legs for the posture the entity is in, turned with its yaw. */
export function hitVolumes(pose: HitPose): HitShape[] {
  const motion = pose.motion ?? 0,
    mode = moveMode(motion),
    p = pose.position;
  const volumes =
    mode === 'SLIDE'
      ? SLIDE
      : motion & MOTION.crouch || mode === 'CROUCH'
        ? CROUCH
        : STAND;
  const away = mode !== 'WALLRUN' ? 0 : motion & MOTION.wallRight ? -1 : 1;
  const turn = { x: p.x, z: p.z, yaw: pose.yaw };
  return volumes.map(([zone, vx, vz, w, d, bottom, top]) => {
    const x = p.x + vx + away * LEAN[zone as keyof typeof LEAN],
      z = p.z + vz;
    return {
      zone,
      min: { x: x - w, y: p.y + bottom, z: z - d },
      max: { x: x + w, y: p.y + top, z: z + d },
      turn,
    };
  });
}
/** Nearest shape along a ray. A head or weak point wins a tie at a shared face. */
export function rayShapes(
  o: Vec3,
  d: Vec3,
  shapes: HitShape[],
  maxDistance: number,
): { shape: HitShape; distance: number } | null {
  let best: { shape: HitShape; distance: number } | null = null;
  for (const shape of shapes) {
    let from = o,
      dir = d;
    if (shape.turn) {
      // Turn the ray into the box's frame instead of turning the box.
      const { x, z, yaw } = shape.turn,
        cos = Math.cos(yaw),
        sin = Math.sin(yaw),
        rx = o.x - x,
        rz = o.z - z;
      from = { x: x + rx * cos - rz * sin, y: o.y, z: z + rx * sin + rz * cos };
      dir = { x: d.x * cos - d.z * sin, y: d.y, z: d.x * sin + d.z * cos };
    }
    const hit = rayBox(
      from,
      dir,
      shape.min,
      shape.max,
      best ? best.distance : maxDistance,
    );
    if (
      hit &&
      (!best ||
        hit.t < best.distance - 1e-6 ||
        shape.zone === 'head' ||
        shape.zone === 'weak')
    )
      best = { shape, distance: hit.t };
  }
  return best;
}
export function zoneMultiplier(w: WeaponStats, shape: HitShape) {
  return shape.multiplier ?? (shape.zone === 'head' ? w.headshot : 1);
}

// --- Development targets --------------------------------------------------------------
export type RangeTarget = NonNullable<Level['targets']>[number];
/** A scripted target at a tick: a sine along one axis, never affected by play. */
export function targetPose(
  target: RangeTarget,
  tick: number,
): { position: Vec3; velocity: Vec3; yaw: number } {
  const position = { ...target.position },
    velocity = { x: 0, y: 0, z: 0 },
    path = target.path;
  if (path) {
    const rate = (2 * Math.PI) / path.period,
      angle = rate * (tick / CONFIG.tickRate) + 2 * Math.PI * path.phase;
    position[path.axis] += Math.sin(angle) * path.amplitude;
    velocity[path.axis] = Math.cos(angle) * path.amplitude * rate;
  }
  return { position, velocity, yaw: target.yaw };
}

// --- Impact surfaces (cosmetic) ---------------------------------------------------------
export type ImpactSurface =
  | 'steel'
  | 'concrete'
  | 'brick'
  | 'wood'
  | 'glass'
  | 'rubber'
  | 'asphalt'
  | 'water'
  | 'machinery';
const RUBBER = /tire|tyre|rubber|conveyor/,
  MACHINERY =
    /machin|generator|lathe|pump|compressor|press\b|transformer|winch|forklift|hammer|boiler|exchanger|valve|electrical|gauge|motor|turbine|crane-cab|aircon/,
  // The flooded yards.
  WATER = /^sunken-\d+$/,
  // Test panels name their own surface.
  NAMED = /[-/](water|rubber|machinery)$/,
  GLASS = /^(sash|grid|pair|ribbon|skylight)(?!.*Boarded)/,
  BOARDS = /Boarded|plankDoor/;
interface SurfaceIndex {
  props: Map<string, string>;
  windows: Map<string, NonNullable<Level['skins']>>;
}
const surfaces = new WeakMap<Level, SurfaceIndex>();
const CELL = 4;
const cellOf = (x: number, z: number) =>
  `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
function surfaceIndex(level: Level): SurfaceIndex {
  let index = surfaces.get(level);
  if (index) return index;
  index = { props: new Map(), windows: new Map() };
  for (const s of level.solids ?? []) {
    const name = `${s.prop ?? ''} ${s.fallback ?? ''}`;
    if (name !== ' ') for (const id of s.colliderIds) index.props.set(id, name);
  }
  for (const s of level.skins ?? []) {
    if (s.finish !== 'window') continue;
    const cell = cellOf(s.position.x, s.position.z),
      list = index.windows.get(cell);
    if (list) list.push(s);
    else index.windows.set(cell, [s]);
  }
  surfaces.set(level, index);
  return index;
}
/** Window tile painted on the wall at a point, if any (windows are not colliders). */
function windowAt(index: SurfaceIndex, p: Vec3) {
  for (let x = -1; x <= 1; x++)
    for (let z = -1; z <= 1; z++)
      for (const s of index.windows.get(
        cellOf(p.x + x * CELL, p.z + z * CELL),
      ) ?? []) {
        const across = s.turn % 2 ? p.z - s.position.z : p.x - s.position.x,
          depth = s.turn % 2 ? p.x - s.position.x : p.z - s.position.z;
        if (
          Math.abs(across) <= s.size.x / 2 &&
          Math.abs(p.y - s.position.y) <= s.size.y / 2 &&
          Math.abs(depth) <= 0.35
        )
          return s.tile ?? '';
      }
  return undefined;
}
/** What a bullet struck. Presentation only: it never changes damage. */
export function impactSurface(
  level: Level,
  box: Box | undefined,
  point: Vec3,
): ImpactSurface {
  const index = surfaceIndex(level),
    id = box?.id ?? '';
  const named = NAMED.exec(id);
  if (named) return named[1] as ImpactSurface;
  if (WATER.test(id)) return 'water';
  const prop = index.props.get(id) ?? '';
  if (RUBBER.test(prop)) return 'rubber';
  if (MACHINERY.test(prop)) return 'machinery';
  const tile = windowAt(index, point);
  if (tile !== undefined) {
    if (GLASS.test(tile)) return 'glass';
    if (BOARDS.test(tile)) return 'wood';
    if (/steel|shutter|louvre/.test(tile)) return 'steel';
  }
  switch (box?.surface) {
    case 'metal':
      return 'steel';
    case 'concrete':
    case 'brick':
    case 'wood':
    case 'glass':
    case 'asphalt':
      return box.surface;
    default:
      return 'concrete';
  }
}
