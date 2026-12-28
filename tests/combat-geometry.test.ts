import { describe, expect, it } from 'vitest';
import {
  COMBAT,
  METRICS,
  MODES,
  MOTION,
  MUZZLE,
  WEAPONS,
  aimDirection,
  getLevel,
  hitVolumes,
  impactSurface,
  levelWorld,
  makeEntity,
  muzzleBlocked,
  muzzlePoint,
  pelletDirections,
  rayShapes,
  raycastWorld,
  shotPath,
  targetPose,
  type Box,
  type HitZone,
  type MoveMode,
  type Vec3,
  type World,
} from '@leviathan/shared';
import {
  RANGE_BOARDS,
  RANGE_BOARD_DISTANCE,
  RANGE_COVER,
  RANGE_DISTANCES,
  RANGE_STATIONS,
  RANGE_SURFACES,
  RANGE_TARGETS,
  buildFiringRange,
} from '../packages/shared/src/firing-range';
import { spatialWorld } from '../packages/shared/src/spatial-grid';
import { slotOf } from './combat-rig';
const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const DEG = Math.PI / 180;
const motion = (mode: MoveMode, extra = 0) => MODES.indexOf(mode) | extra;
const SLIDE = motion('SLIDE', MOTION.crouch | MOTION.slide);
const angle = (a: Vec3, b: Vec3) =>
  Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)) / DEG;

describe('pellets', () => {
  const breaker = WEAPONS[slotOf('breaker')]!;
  it('spread in rings: one in the middle, three around it, six outside', () => {
    const aim = aimDirection(0.7, 0.2);
    for (let shot = 0; shot < 200; shot++) {
      const angles = pelletDirections(aim, breaker, 3.4, 42, shot).map((d) =>
        angle(aim, d),
      );
      expect(angles).toHaveLength(10);
      for (const a of angles) expect(a).toBeLessThanOrEqual(3.4 + 1e-6);
      expect(angles.filter((a) => a < 0.6)).toHaveLength(1);
      expect(angles.filter((a) => a >= 1.3 && a <= 2.1)).toHaveLength(3);
      expect(angles.filter((a) => a >= 2.8)).toHaveLength(6);
    }
  });
  it('covers every side: no shot leaves a gap wider than 80 degrees outside', () => {
    for (let shot = 0; shot < 100; shot++) {
      const outer = pelletDirections(v(0, 0, -1), breaker, 3.4, 7, shot)
        .filter((d) => angle(v(0, 0, -1), d) > 2.8)
        .map((d) => Math.atan2(d.y, d.x) / DEG)
        .sort((a, b) => a - b);
      const gaps = outer.map((a, i) =>
        i ? a - outer[i - 1]! : a + 360 - outer.at(-1)!,
      );
      expect(Math.max(...gaps)).toBeLessThan(80);
    }
  });
  it('fills the cone evenly for bullets, with no bias to a side', () => {
    const w = WEAPONS[slotOf('riveter')]!;
    let x = 0,
      y = 0,
      inside = 0;
    const n = 4000;
    for (let shot = 0; shot < n; shot++) {
      const [d] = pelletDirections(v(0, 0, -1), w, 2, 99, shot);
      expect(angle(v(0, 0, -1), d!)).toBeLessThanOrEqual(2 + 1e-6);
      x += d!.x / n;
      y += d!.y / n;
      if (angle(v(0, 0, -1), d!) < 2 / Math.SQRT2) inside++;
    }
    expect(Math.hypot(x, y)).toBeLessThan(0.0015);
    expect(inside / n).toBeCloseTo(0.5, 1);
  });
});

describe('hit volumes', () => {
  const ray = (y: number, pose: { motion?: number; yaw?: number }, x = 0) =>
    rayShapes(
      v(x, y, 10),
      v(0, 0, -1),
      hitVolumes({ position: v(0, 0, 0), yaw: 0, ...pose }),
      50,
    )?.shape.zone;
  it('divide a standing target into head, torso, arms and legs', () => {
    expect(ray(1.65, {})).toBe('head');
    expect(ray(1.1, {})).toBe('torso');
    expect(ray(0.4, {})).toBe('legs');
    expect(ray(1.1, {}, 0.36)).toBe('arms');
    expect(ray(1.85, {})).toBeUndefined();
    expect(ray(1.1, {}, 0.5)).toBeUndefined();
  });
  it('drop with the posture: nothing is left at standing height', () => {
    for (const [name, m, top] of [
      ['crouch', motion('CROUCH', MOTION.crouch), 1.16],
      ['slide', SLIDE, 1.02],
      ['crouched in the air', motion('AIR', MOTION.crouch), 1.16],
    ] as const) {
      const shapes = hitVolumes({ position: v(0, 0, 0), yaw: 0, motion: m });
      expect(Math.max(...shapes.map((s) => s.max.y)), name).toBeCloseTo(top, 9);
      for (const y of [1.25, 1.45, 1.65])
        expect(ray(y, { motion: m }), name).toBeUndefined();
      expect(ray(top - 0.1, { motion: m }), name).toBe('head');
    }
  });
  it('always contain the eye they shoot from', () => {
    for (const [m, eye] of [
      [0, METRICS.eye],
      [motion('CROUCH', MOTION.crouch), METRICS.crouchEye],
      [SLIDE, METRICS.slideEye],
      [motion('WALLRUN'), METRICS.eye],
      [motion('WALLRUN', MOTION.wallRight), METRICS.eye],
    ] as const) {
      const head = hitVolumes({ position: v(0, 0, 0), yaw: 0, motion: m }).find(
        (s) => s.zone === 'head',
      )!;
      expect(head.min.y).toBeLessThan(eye);
      expect(head.max.y).toBeGreaterThan(eye);
      expect(head.min.x < 0 && head.max.x > 0).toBe(true);
      expect(head.min.z < 0 && head.max.z > 0).toBe(true);
    }
  });
  it('turn with the target', () => {
    // From the front the arms stick out sideways; from the side they do not.
    expect(ray(1.1, { yaw: 0 }, 0.4)).toBe('arms');
    expect(ray(1.1, { yaw: Math.PI / 2 }, 0.4)).toBeUndefined();
    // A sliding target's legs point where it faces (yaw 0 is -z, π/2 is -x).
    expect(ray(0.2, { motion: SLIDE, yaw: Math.PI / 2 }, -0.6)).toBe('legs');
    expect(ray(0.2, { motion: SLIDE, yaw: Math.PI / 2 }, 0.6)).toBeUndefined();
    expect(ray(0.2, { motion: SLIDE, yaw: -Math.PI / 2 }, 0.6)).toBe('legs');
  });
  it('lean away from the wall while wall-running', () => {
    const centre = (m: number, zone: HitZone) => {
      const s = hitVolumes({ position: v(0, 0, 0), yaw: 0, motion: m }).find(
        (x) => x.zone === zone,
      )!;
      return (s.min.x + s.max.x) / 2;
    };
    const right = motion('WALLRUN', MOTION.wallRight),
      left = motion('WALLRUN');
    expect(centre(right, 'head')).toBeLessThan(0);
    expect(centre(right, 'legs')).toBeGreaterThan(0);
    expect(centre(left, 'head')).toBeGreaterThan(0);
  });
});

describe('shot path', () => {
  const eye = v(0, METRICS.eye, 0);
  const world = (...boxes: Box[]): World =>
    spatialWorld(0, [{ min: v(-50, -1, -200), max: v(50, 0, 50) }, ...boxes]);
  const wall = (z: number, x0 = -5, x1 = 5, top = 4): Box => ({
    id: 'wall',
    min: v(x0, 0, z - 0.3),
    max: v(x1, top, z),
  });
  const straight = (w: World, at = eye, yaw = 0, pitch = 0, range = 100) =>
    shotPath(w, at, yaw, pitch, aimDirection(yaw, pitch), range);
  it('stops at the nearest solid and names what it hit', () => {
    const p = straight(world(wall(-10), wall(-6)));
    expect(p.end.z).toBeCloseTo(-6, 9);
    expect(p).toMatchObject({ blocked: false, normal: { x: 0, y: 0, z: 1 } });
    expect(p.box?.id).toBe('wall');
    const open = straight(world());
    expect(open).toMatchObject({ distance: 100, normal: null, blocked: false });
  });
  it('passes through an opening and hits what is behind it', () => {
    const w = world(
      wall(-6, -5, -0.6),
      wall(-6, 0.6, 5),
      { min: v(-0.6, 2, -6.3), max: v(0.6, 4, -6) },
      wall(-12),
    );
    expect(straight(w).end.z).toBeCloseTo(-12, 9);
    // Just past the jamb the same aim stops at the wall.
    expect(straight(w, v(0.7, METRICS.eye, 0)).end.z).toBeCloseTo(-6, 9);
  });
  it('is not blocked by the wall it is aimed at, however close', () => {
    for (const gap of [0.42, 0.6, 1, 2])
      for (const yaw of [-0.6, 0, 0.6]) {
        const p = straight(world(wall(-gap)), eye, yaw);
        expect(p.blocked, `${gap} m, yaw ${yaw}`).toBe(false);
        expect(p.end.z).toBeCloseTo(-gap, 6);
      }
  });
  it('is stopped by a corner the eye can see past but the weapon cannot', () => {
    // The wall's edge lies between the eye and the weapon at its right side.
    const p = straight(world(wall(-0.6, 0.08, 5), wall(-10)));
    expect(p.blocked).toBe(true);
    expect(p.end.z).toBeCloseTo(-0.6, 6);
    expect(p.distance).toBeLessThan(0.7);
    // The same corner on the left is clear, and so is one beyond the weapon's reach.
    expect(straight(world(wall(-0.6, -5, -0.08), wall(-10))).blocked).toBe(
      false,
    );
    expect(
      straight(world(wall(-MUZZLE.reach - 0.6, 0.08, 5), wall(-10))).blocked,
    ).toBe(false);
  });
  it('is stopped by cover between the eye and the weapon, and clears lower cover', () => {
    const cover = (top: number) => world(wall(-0.6, -2, 2, top), wall(-10));
    expect(straight(cover(1.6)).blocked).toBe(true);
    expect(straight(cover(1.5)).blocked).toBe(false);
    const crouched = v(0, METRICS.crouchEye, 0);
    expect(straight(cover(1.05), crouched).blocked).toBe(true);
    expect(straight(cover(0.98), crouched).blocked).toBe(false);
  });
  it('fires up and down from an elevated position', () => {
    const down = straight(world(), v(0, 9, 0), 0, -45 * DEG);
    expect(down.end).toMatchObject({ y: 0 });
    expect(down.end.z).toBeCloseTo(-9, 6);
    const roof = world({ min: v(-9, 5, -9), max: v(9, 5.2, 9) });
    expect(straight(roof, eye, 0, 80 * DEG).end.y).toBeCloseTo(5, 6);
  });
  it('holds the weapon to the right of and below the eye at every yaw', () => {
    for (const yaw of [0, 1, 2.5, 4]) {
      const m = muzzlePoint(eye, yaw, 0, 0),
        right = v(Math.cos(yaw), 0, -Math.sin(yaw));
      expect((m.x - eye.x) * right.x + (m.z - eye.z) * right.z).toBeCloseTo(
        MUZZLE.right,
        9,
      );
      expect(m.y).toBeCloseTo(eye.y - MUZZLE.down, 9);
    }
    const e = { ...makeEntity('m'), position: v(0, 0, 0) };
    expect(muzzleBlocked(world(wall(-0.6, 0.08, 5)), e)).toBe(true);
    expect(muzzleBlocked(world(wall(-0.6)), e)).toBe(false);
  });
  it('agrees with a brute-force search of the real level', () => {
    const level = getLevel(),
      w = levelWorld(level),
      brute: World = { floor: w.floor, boxes: w.boxes };
    for (let i = 0; i < 60; i++) {
      const o = v(Math.sin(i * 7) * 60, 1.6 + (i % 5) * 3, 40 - i * 4),
        d = aimDirection(i * 0.9, Math.sin(i) * 0.5);
      const a = raycastWorld(w, o, d, 180),
        b = raycastWorld(brute, o, d, 180);
      expect(a?.distance ?? -1).toBeCloseTo(b?.distance ?? -1, 9);
    }
  });
});

describe('impact surfaces', () => {
  const level = getLevel(),
    world = levelWorld(level);
  it('names all nine on the range panels', () => {
    const range = buildFiringRange(),
      w = levelWorld(range);
    expect(RANGE_SURFACES).toHaveLength(9);
    for (const p of RANGE_SURFACES) {
      const hit = raycastWorld(
        w,
        v(p.centre.x, 1.4, p.centre.z + 5),
        v(0, 0, -1),
        20,
      )!;
      expect(hit.box!.id).toBe(p.id);
      expect(impactSurface(range, hit.box, hit.point)).toBe(p.surface);
    }
  });
  it('reads materials, props, windows and flooded yards from the real level', () => {
    const seen = new Map<string, number>();
    const props = new Map(
      (level.solids ?? []).flatMap((s) =>
        s.colliderIds.map((id) => [id, `${s.prop} ${s.fallback}`] as const),
      ),
    );
    for (const b of world.boxes) {
      const centre = v(
          (b.min.x + b.max.x) / 2,
          b.max.y,
          (b.min.z + b.max.z) / 2,
        ),
        s = impactSurface(level, b, centre),
        prop = props.get(b.id!) ?? '';
      seen.set(s, (seen.get(s) ?? 0) + 1);
      if (/prop\.(generator|lathe|compressor)/.test(prop))
        expect(s, prop).toBe('machinery');
      if (/tire|tyre/.test(prop)) expect(s, prop).toBe('rubber');
      if (/^sunken-\d+$/.test(b.id!)) expect(s).toBe('water');
    }
    for (const s of ['steel', 'concrete', 'brick', 'wood', 'asphalt'])
      expect(seen.get(s), s).toBeGreaterThan(0);
    for (const s of ['machinery', 'rubber', 'water'])
      expect(seen.get(s), s).toBeGreaterThan(0);
    // A shot at a real window reports glass although the collider is a wall.
    const window = level.skins!.find(
      (s) => s.finish === 'window' && s.tile === 'sash',
    )!;
    expect(impactSurface(level, world.boxes[0], window.position)).toBe('glass');
    const boards = level.skins!.find(
      (s) => s.finish === 'window' && s.tile === 'sashBoarded',
    )!;
    expect(impactSurface(level, world.boxes[0], boards.position)).toBe('wood');
  });
});

describe('firing range', () => {
  const level = buildFiringRange(),
    world = levelWorld(level);
  it('marks every briefed distance with a target in clear sight of its lane', () => {
    expect(RANGE_DISTANCES).toEqual([5, 10, 20, 30, 50, 75, 100, 150]);
    for (const d of RANGE_DISTANCES) {
      const t = RANGE_TARGETS.find(
        (x) => x.id === `range-${String(d).padStart(3, '0')}`,
      )!;
      expect(t.position.z).toBe(-d);
      expect(level.decor.some((x) => x.text === `${d} M`)).toBe(true);
      const eye = v(t.position.x, METRICS.eye, 0),
        reach = shotPath(world, eye, 0, 0, v(0, 0, -1), 200);
      expect(reach.distance, `${d} m`).toBeGreaterThan(d);
      // Nothing scripted ever crosses the measuring lanes.
      for (const m of RANGE_TARGETS.filter((x) => x.path))
        for (let tick = 0; tick < 720; tick += 5)
          expect(
            Math.abs(targetPose(m, tick).position.x - t.position.x),
          ).toBeGreaterThan(1);
    }
  });
  it('has pads for every weapon, ammunition crates, boards, cover and lanes', () => {
    const of = (kind: string) => RANGE_STATIONS.filter((s) => s.kind === kind);
    expect(of('weapon').map((s) => s.weapon)).toEqual(WEAPONS.map((w) => w.id));
    expect(level.markers!.filter((m) => m.kind === 'ammo')).toHaveLength(
      of('ammo').length,
    );
    for (const board of ['recoil', 'spread'] as const) {
      const s = of(board)[0]!,
        hit = raycastWorld(
          world,
          { ...s.position, y: METRICS.eye },
          v(0, 0, -1),
          40,
        )!;
      expect(hit.box!.id).toBe(RANGE_BOARDS[board].id);
      expect(hit.distance).toBeCloseTo(RANGE_BOARD_DISTANCE, 6);
    }
    expect(level.colliders.some((c) => c.wallRunnable)).toBe(true);
    // Every station and spawn is a place an operator can stand.
    for (const p of [
      ...RANGE_STATIONS.map((s) => s.position),
      ...level.spawns.map((s) => s.position),
    ])
      expect(
        level.colliders.filter(
          (c) =>
            c.max.y > 0.05 &&
            c.min.x < p.x + 0.4 &&
            c.max.x > p.x - 0.4 &&
            c.min.z < p.z + 0.4 &&
            c.max.z > p.z - 0.4,
        ),
      ).toEqual([]);
  });
  it('has cover that the eye clears but the weapon does not, in each posture', () => {
    const over = (eye: number) =>
      RANGE_COVER.map((_, i) => {
        const x = RANGE_TARGETS.find((t) => t.id === `cover-${i}`)!.position.x,
          at = v(x, eye, -0.5),
          forward = v(0, 0, -1),
          seen = raycastWorld(world, at, forward, 50)!.distance > 12,
          { blocked } = shotPath(world, at, 0, 0, forward, 50);
        return !seen ? 'hidden' : blocked ? 'obstructed' : 'clear';
      });
    expect(over(METRICS.eye)).toEqual(['clear', 'clear', 'obstructed']);
    expect(over(METRICS.crouchEye)).toEqual(['clear', 'obstructed', 'hidden']);
  });
  it('moves targets on fixed, repeatable paths with matching velocity', () => {
    const paths = RANGE_TARGETS.filter((t) => t.path);
    expect(new Set(paths.map((t) => t.path!.axis))).toEqual(
      new Set(['x', 'y', 'z']),
    );
    for (const t of paths) {
      const axis = t.path!.axis,
        ticks = t.path!.period * 60;
      expect(targetPose(t, 17)).toEqual(targetPose(t, 17));
      expect(targetPose(t, ticks).position[axis]).toBeCloseTo(
        targetPose(t, 0).position[axis],
        9,
      );
      for (const n of [3, 40, 77]) {
        const step =
          targetPose(t, n + 0.5).position[axis] -
          targetPose(t, n - 0.5).position[axis];
        expect(step * 60).toBeCloseTo(targetPose(t, n).velocity[axis], 2);
        expect(targetPose(t, n).position.y).toBeGreaterThanOrEqual(-1e-9);
      }
    }
    expect(RANGE_TARGETS.filter((t) => t.position.y >= 3)).not.toHaveLength(0);
    expect(RANGE_TARGETS.filter((t) => t.crouched)).not.toHaveLength(0);
    expect(COMBAT.dummyHealth).toBeGreaterThan(0);
  });
});
