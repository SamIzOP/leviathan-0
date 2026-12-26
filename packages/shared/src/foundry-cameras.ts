import { STATIONS } from './arch/stations';
import type { Level } from './level';
import { v } from './level-kit';
/** Fixed viewpoints for inspection, screenshots and the perf scripts. */
export function reviewCameras(level: Level) {
  level.cameras.composition = { position: v(0, 9, 82), target: v(0, 26, -12) };
  level.cameras.spawn = { position: v(0, 1.65, 81), target: v(0, 4, 10) };
  level.cameras.stacks = { position: v(-35, 1.65, -50), target: v(0, 65, -12) };
  level.cameras.wallrun = {
    position: v(-197, 1.65, 8),
    target: v(-197, 2, -38),
  };
  level.cameras.tunnel = {
    position: v(-49, 0.9, -183),
    target: v(-49, 0.8, -156),
  };
  level.cameras.boundary = {
    position: v(-193, 1.65, 55),
    target: v(-208, 25, 55),
  };
  for (const room of level.rooms!.slice(0, 3))
    level.cameras[`inside-${room.id}`] = {
      position: v(
        (room.bounds.min.x + room.bounds.max.x) / 2,
        1.65,
        room.bounds.max.z - 2,
      ),
      target: v(room.bounds.max.x - 2, 1.6, room.bounds.min.z + 2),
    };
  // Review viewpoints face each district's actual equipment and circulation.
  const review: Record<
    string,
    [number, number, number, number, number, number]
  > = {
    'entrance-player': [0, 1.65, 76, 0, 14, 15],
    'tenements-player': [-190, 1.65, 60, -138, 15, 0],
    'rail-player': [-190, 1.65, -155, -130, 18, -140],
    'pumps-player': [40, 1.65, -135, 27, 25, -180],
    'slag-player': [-35, 1.65, -30, 0, 35, -12],
    'hall-player': [185, 1.65, -220, 153, 12, -170],
    'core-player': [185, 1.65, 60, 115, 25, 45],
    'rail-high': [-178, 26, -175, -145, 0, -198],
    'pumps-high': [45, 26, -140, 10, 2, -204],
    'slag-high': [-36, 26, -90, 0, 0, -56],
    'hall-high': [175, 22, -212, 145, 10, -150],
    'core-high': [185, 22, 65, 115, 16, 25],
    stairs: [-170, 1.65, -214, -160, 0, -195],
  };
  // Dressing review: three fixed stations for each named play area
  // (street = entrance, roofs = tenements, yard = rail, stacks = slag/pumps,
  // hall = hall/core).
  Object.assign(review, {
    'dress-street-1': [0, 1.65, 80, 0, 4, 40],
    'dress-street-2': [51, 1.65, 11, 37, 0.6, 25],
    'dress-street-3': [-20, 12, 75, 10, 0, 40],
    'dress-roofs-1': [-116, 20, 16, -150, 15, -40],
    'dress-roofs-2': [-176, 16.6, -33, -128, 18, 0],
    'dress-roofs-3': [-95, 26, -30, -140, 16, -10],
    'dress-yard-1': [-151, 1.65, -147, -159, 0.6, -165],
    'dress-yard-2': [-190, 1.65, -170, -150, 3, -190],
    'dress-yard-3': [-120, 18, -150, -170, 0, -180],
    'dress-stacks-1': [-30, 1.65, -40, 0, 30, -10],
    'dress-stacks-2': [-8, 1.65, -243, -30, 3, -222],
    'dress-stacks-3': [50, 22, -100, 10, 0, -60],
    'dress-hall-1': [160, 1.65, -110, 168, 1, -128],
    'dress-hall-2': [143, 1.65, -159, 157, 0.6, -145],
    'dress-hall-3': [85, 1.65, 10, 72, 1, 24],
  } satisfies typeof review);
  for (const [name, p] of Object.entries(review))
    level.cameras[name] = {
      position: v(p[0], p[1], p[2]),
      target: v(p[3], p[4], p[5]),
    };
  level.cameras.van = level.cameras['entrance-player']!;
  level.cameras.containers = level.cameras['rail-high']!;
  level.cameras.hall = level.cameras['hall-player']!;
  level.cameras.puddle = level.cameras['pumps-player']!;
  // Ground-reachable positions where scripts/landmark-solve.ts proved each
  // landmark readable; tests/environment.test.ts re-checks them.
  for (const lm of level.landmarks!) {
    const p = STATIONS[lm.id]?.[0];
    if (p)
      level.cameras[`landmark-${lm.id}`] = {
        position: v(...p),
        target: v(lm.position.x, lm.height * 0.7, lm.position.z),
      };
  }
}
