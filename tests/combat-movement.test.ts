import { describe, expect, it } from 'vitest';
import {
  BUTTON,
  FIRE_BUTTON,
  MOVE,
  cloneCombat,
  getLevel,
  initialCombat,
  levelWorld,
  loadoutMask,
  makeEntity,
  randomSeed,
  spawnEntity,
  stepCombatant,
  stepPlayer,
  traversalInput,
  type Entity,
  type Input,
  type MoveMode,
  type World,
} from '@leviathan/shared';
import { buildMovementLab } from '../packages/shared/src/movement-lab';
import { DT, STAGE, slotOf } from './combat-rig';
/** Bare movement next to a fully busy operator: firing, aiming, reloading, switching. */
function compare(
  world: World,
  start: Entity,
  ticks: number,
  slots: readonly number[],
  move: (tick: number, s: Entity) => Partial<Input>,
) {
  let bare: Entity = structuredClone(start),
    armed: Entity = {
      ...structuredClone(start),
      combat: {
        ...initialCombat(loadoutMask('development')),
        slot: slots[0]!,
        from: slots[0]!,
      },
    };
  const modes = new Set<MoveMode>();
  const did = { shots: 0, aimed: 0, reloads: 0, switches: 0, changed: 0 };
  for (let tick = 0; tick < ticks; tick++) {
    const base: Input = {
      seq: tick + 1,
      tick,
      x: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      buttons: 0,
      ...move(tick, bare),
    };
    const busy =
      (tick % 50 < 34 && tick % 3 ? FIRE_BUTTON.fire : 0) |
      (tick % 90 < 45 ? FIRE_BUTTON.ads : 0) |
      (tick % 130 === 60 ? FIRE_BUTTON.reload : 0);
    bare = stepPlayer(bare, base, DT, world, MOVE);
    const out = stepCombatant(
      armed,
      {
        ...base,
        buttons: base.buttons | busy,
        weapon: slots[Math.floor(tick / 240) % slots.length],
      },
      DT,
      world,
    );
    armed = out.entity;
    // Endless ammunition for the test's sake; the weapon logic itself runs in full.
    armed.combat = cloneCombat(armed.combat!);
    for (const a of armed.combat.ammo) a.reserve = 90;
    modes.add(bare.move!.mode);
    did.shots += out.shots.length;
    if (armed.combat.ads) did.aimed++;
    did.reloads += out.cues.filter((c) => c === 'reload').length;
    did.switches += out.cues.filter((c) => c === 'switch').length;
    const same =
      Object.is(bare.position.x, armed.position.x) &&
      Object.is(bare.position.y, armed.position.y) &&
      Object.is(bare.position.z, armed.position.z) &&
      Object.is(bare.velocity.x, armed.velocity.x) &&
      Object.is(bare.velocity.y, armed.velocity.y) &&
      Object.is(bare.velocity.z, armed.velocity.z) &&
      bare.flags === armed.flags &&
      bare.motion === armed.motion &&
      JSON.stringify(bare.move) === JSON.stringify(armed.move);
    if (!same) did.changed++;
  }
  return { modes, did };
}
const STAGE_SLOTS = STAGE.map(slotOf);

describe('combat never touches movement', () => {
  it('is bit-identical over the traversal routine on the mission level', () => {
    const level = getLevel(),
      world = levelWorld(level);
    for (const phase of [0, 0.3, 0.7]) {
      const { did, modes } = compare(
        world,
        spawnEntity('runner', 0, level),
        2160,
        STAGE_SLOTS,
        (tick) => {
          const { x, z, yaw, buttons } = traversalInput(tick, phase);
          return { x, z, yaw, buttons };
        },
      );
      expect(did.changed, `phase ${phase}`).toBe(0);
      expect(did.shots).toBeGreaterThan(50);
      expect(did.reloads).toBeGreaterThan(3);
      expect(did.switches).toBeGreaterThan(5);
      for (const m of ['GROUND', 'SLIDE', 'AIR'] as const)
        expect(modes).toContain(m);
    }
  });
  it('is bit-identical in the Movement Lab in every movement state', () => {
    const world = levelWorld(buildMovementLab()),
      reached = new Set<MoveMode>();
    let shots = 0;
    for (let run = 0; run < 12; run++) {
      const rng = randomSeed(900 + run);
      // Half the runs start beside the long wall, half in front of the ledges.
      const wall = run % 2 === 0;
      let yaw = 0,
        buttons = 0,
        x = 0;
      const { did, modes } = compare(
        world,
        {
          ...makeEntity('lab'),
          position: wall
            ? { x: -36.4, y: 0, z: 18 }
            : { x: -35 + (run % 7) * 5, y: 0, z: 58 },
        },
        900,
        STAGE_SLOTS,
        (tick) => {
          if (tick % 150 === 149) yaw += (rng() - 0.5) * 2.4;
          if (tick % 20 === 0) {
            buttons =
              (rng() < 0.85 ? BUTTON.sprint : 0) |
              (rng() < 0.45 ? BUTTON.jump : 0) |
              (rng() < 0.2 ? BUTTON.crouch : 0);
            x = wall && tick < 150 ? -0.4 : rng() < 0.3 ? rng() * 2 - 1 : 0;
          }
          return { x, z: 1, yaw, buttons };
        },
      );
      expect(did.changed, `run ${run}`).toBe(0);
      shots += did.shots;
      for (const m of modes) reached.add(m);
    }
    expect([...reached].sort()).toEqual(
      ['AIR', 'CROUCH', 'GROUND', 'MANTLE', 'SLIDE', 'WALLRUN'].sort(),
    );
    expect(shots).toBeGreaterThan(300);
  });
  it('still lets the prototype weapons slow the operator through their data', () => {
    const level = getLevel();
    const { did } = compare(
      levelWorld(level),
      spawnEntity('heavy', 0, level),
      360,
      [slotOf('longline')],
      () => ({ z: 1, buttons: BUTTON.sprint }),
    );
    expect(did.changed).toBeGreaterThan(100);
  });
});
