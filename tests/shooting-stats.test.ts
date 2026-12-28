import { describe, expect, it } from 'vitest';
import {
  FIRE_BUTTON,
  WEAPONS,
  cloneCombat,
  type CombatEvent,
} from '@leviathan/shared';
import { ShootingStats } from '../packages/client/src/combat/shooting-stats';
import { DT, Rig, STAGE, slotOf } from './combat-rig';
/** Plays inputs through the shared step and feeds the measurements. */
function measure(id: string) {
  const rig = new Rig(id),
    stats = new ShootingStats();
  stats.reset(0);
  const run = (ticks: number, buttons = 0, weapon?: number) => {
    for (let i = 0; i < ticks; i++)
      stats.step(rig.step(buttons, weapon), rig.rules, DT);
  };
  // Settle the first tick so the weapon in hand is known.
  run(1);
  return { rig, stats, run };
}
const hit = (amount: number, zone: 'head' | 'torso', n: number) =>
  ({
    t: 'hit',
    id: `me:${n}:t`,
    source: 'me',
    target: 't',
    amount,
    zone,
    crit: zone === 'head',
    kill: false,
    at: { x: 0, y: 0, z: 0 },
    from: { x: 0, y: 0, z: 0 },
    cause: 1,
  }) satisfies CombatEvent;
const shot = (seq: number, flesh: boolean[], shooter = 'me') =>
  ({
    t: 'shot',
    shooter,
    seq,
    weapon: 1,
    origin: { x: 0, y: 0, z: 0 },
    ends: flesh.map(() => ({ x: 0, y: 0, z: 0 })),
    flesh,
    normals: flesh.map(() => null),
  }) satisfies CombatEvent;

describe('shooting measurements', () => {
  it('measure the briefed rate, reload, switch and aim times', () => {
    const { rig, stats, run } = measure('riveter');
    run(100, FIRE_BUTTON.fire);
    expect(stats.rpm).toBeCloseTo(720, 6);
    run(60);
    run(1, FIRE_BUTTON.reload);
    run(200);
    expect(stats.reload).toBeCloseTo(1.85, 6);
    run(60, FIRE_BUTTON.ads);
    expect(stats.aim).toBeCloseTo(0.2, 6);
    run(60);
    run(100, 0, 2);
    expect(rig.c.slot).toBe(2);
    expect(stats.swap).toBeCloseTo(0.6, 1);
    // Another weapon starts its own measurements.
    expect([stats.rpm, stats.reload, stats.aim]).toEqual(
      Array(3).fill(undefined),
    );
    // An aim that was let go half way is not a measurement.
    stats.aim = undefined;
    run(6, FIRE_BUTTON.ads);
    run(3);
    run(30, FIRE_BUTTON.ads);
    expect(stats.aim).toBeUndefined();
  });
  it('counts accepted, refused and foreign shots, pellets, zones and damage', () => {
    const { rig, stats, run } = measure('riveter');
    run(16, FIRE_BUTTON.fire);
    const fired = rig.shots.length;
    expect(stats.predicted).toBe(fired);
    const say = (e: CombatEvent) => stats.confirm(e, 'me', rig.rules, DT);
    for (let i = 0; i < fired - 1; i++) say(shot(i, [i % 2 === 0]));
    say(shot(0, [true], 'someone'));
    say(hit(21, 'torso', 0));
    expect(say(hit(33.6, 'head', 2))).toBe(true);
    stats.authority(rig.c.shots);
    expect(stats).toMatchObject({
      confirmed: fired - 1,
      rejected: 1,
      hits: 2,
      criticals: 1,
      zones: { torso: 1, head: 1 },
    });
    expect(stats.accuracy).toBeCloseTo(
      Math.ceil((fired - 1) / 2) / (fired - 1),
      9,
    );
    expect(stats.damagePerShot).toBeCloseTo(27.3, 9);
    // Damage over the string plus its last interval.
    expect(stats.dps).toBeCloseTo(54.6 / ((fired * 60) / 720), 6);
    const next = cloneCombat(rig.c).shots;
    stats.reset(next);
    say(shot(next - 1, [true]));
    stats.authority(next);
    expect(stats.confirmed + stats.rejected + stats.pellets).toBe(0);
    expect(stats.rpm).toBeUndefined();
    expect(stats.dps).toBeUndefined();
  });
  it('agrees with the data for every operator weapon', () => {
    for (const id of STAGE) {
      const w = WEAPONS[slotOf(id)]!,
        { rig, stats, run } = measure(id);
      for (let i = 0; i < 400 && rig.ammo.mag > 2; i++)
        run(1, i % 2 || w.mode === 'auto' ? FIRE_BUTTON.fire : 0);
      expect(stats.rpm, id).toBeCloseTo(w.rpm, 0);
    }
  });
});
