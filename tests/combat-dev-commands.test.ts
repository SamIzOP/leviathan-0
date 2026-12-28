import { describe, expect, it } from 'vitest';
import {
  COMBAT,
  CONFIG,
  RELOAD_KIND,
  STATUS,
  WEAPONS,
  cloneCombat,
  targetPose,
  type ClientMessage,
  type CombatState,
} from '@leviathan/shared';
import { registerFiringRange } from '../packages/shared/src/firing-range';
import {
  Game,
  latencyOf,
  notePing,
  type Peer,
} from '../packages/server/src/game';
type Dev = Omit<Extract<ClientMessage, { type: 'dev' }>, 'type'>;
/** A solo developer room on the firing range. */
function range() {
  registerFiringRange();
  let time = 1000;
  const game = new Game({ devTools: true }, () => time);
  const errors: string[] = [];
  const peer: Peer = {
    id: 'dev',
    send: (m) => {
      if (m.type === 'error') errors.push(m.message);
    },
    close: () => {},
  };
  const { protocol } = CONFIG;
  game.handle(peer, {
    type: 'dev-solo',
    protocol,
    name: 'TESTER',
    level: 'range',
  });
  const room = peer.room!,
    me = peer.player!;
  return {
    game,
    peer,
    room,
    me,
    errors,
    combat: () => room.combat!,
    dev: (m: Dev) => game.handle(peer, { type: 'dev', ...m }),
    step: (n = 1) => {
      for (let i = 0; i < n; i++) {
        time += 1000 / 60;
        game.step();
      }
    },
    edit: (change: Partial<CombatState>) => {
      me.entity = {
        ...me.entity,
        combat: { ...cloneCombat(me.entity.combat!), ...change },
      };
    },
    target: (id: string) => room.robots.find((e) => e.id === id)!,
    hurt: (id: string, amount: number) => {
      const target = {
        entity: room.robots.find((e) => e.id === id)!,
        player: false,
        set: (e: (typeof room.robots)[number]) => {
          room.robots = room.robots.map((x) => (x.id === id ? e : x));
        },
      };
      const at = target.entity.position;
      room.combat!.damage(undefined, target, amount, 'torso', at, at, 0, []);
    },
  };
}
describe('rewind limit', () => {
  it('follows the latency the server measured, up to the fixed cap', () => {
    const r = range(),
      ms = (ping?: number) =>
        Math.round(((1000 - r.combat().rewindTick(0, 1000, ping)) * 1000) / 60);
    expect(ms(0)).toBe(150);
    expect(ms(20)).toBeCloseTo(167, 0);
    for (const ping of [50, 100, 5000, undefined])
      expect(ms(ping)).toBe(COMBAT.maxRewindMs);
    // A claim inside the limit is used as it is, fractions included.
    expect(r.combat().rewindTick(995.5, 1000, 0)).toBe(995.5);
  });
  it('reads the round trip from the connection, so a new link starts unmeasured', () => {
    const r = range();
    notePing(r.peer, 42);
    expect(r.game.view(r.room).players[0]!.ping).toBe(42);
    const next: Peer = { id: 'next', send: () => {}, close: () => {} };
    r.game.resume(next, r.room.code, r.me.token);
    expect(r.game.view(r.room).players[0]!.ping).toBe(0);
    expect(latencyOf(r.me.peer)).toBeUndefined();
  });
  it('ignores one late answer but follows a lasting rise', () => {
    const peer: Peer = { id: 'p', send: () => {}, close: () => {} },
      after = (ms: number) => {
        notePing(peer, ms);
        return latencyOf(peer);
      };
    expect([20, 22, 21, 900, 20, 21].map(after)).toEqual([
      ...[20, 20, 21, 22, 21, 21],
    ]);
    // Heartbeats are 2 s apart, so fair hits are limited for at most two of them.
    expect([180, 185].map(after)).toEqual([21, 180]);
  });
});
describe('combat developer commands', () => {
  it('refills or resets only the weapon in hand, from the live table', () => {
    const r = range(),
      slot = 1,
      id = WEAPONS[slot]!.id;
    r.dev({ action: 'weapon-tune', weaponId: id, stats: { magazine: 17 } });
    const spent = () =>
        WEAPONS.map(() => ({ mag: 1, reserve: 2 })) as CombatState['ammo'],
      busy = {
        ...{ slot, reload: 9, reloadTotal: 20, inserted: true },
        ...{ reloadKind: RELOAD_KIND.tactical, cooldown: 3, bloom: 1 },
        ...{ burst: 4, shots: 31 },
      },
      idle = {
        ...{ reload: 0, reloadTotal: 0, inserted: false },
        reloadKind: RELOAD_KIND.none,
      },
      combat = () => r.me.entity.combat!;
    r.edit({ ...busy, ammo: spent() });
    const { seed } = combat();
    r.dev({ action: 'refill-magazine' });
    expect(combat()).toMatchObject(idle);
    expect(combat().ammo[slot]).toEqual({ mag: 17, reserve: 2 });
    r.dev({ action: 'refill-reserve' });
    expect(combat().ammo[slot]!.reserve).toBe(WEAPONS[slot]!.reserveMax);
    r.edit({ ...busy, ammo: spent() });
    r.dev({ action: 'reset-weapon' });
    expect(combat()).toMatchObject({
      ...idle,
      ...{ cooldown: 0, bloom: 0, burst: 0, shots: 31, seed },
    });
    expect(combat().ammo[slot]).toEqual({
      mag: 17,
      reserve: WEAPONS[slot]!.reserveStart,
    });
    combat().ammo.forEach((a, i) => {
      if (i !== slot) expect(a).toEqual({ mag: 1, reserve: 2 });
    });
    expect(r.errors).toEqual([]);
  });
  it('removes spread in the rules the simulation uses, for this room only', () => {
    const r = range(),
      spread = () => r.combat().rules().table[1]!.spreadHip;
    expect(spread()).toBeGreaterThan(0);
    r.dev({ action: 'no-spread', enabled: true });
    expect(spread()).toBe(0);
    expect(range().combat().rules().table[1]!.spreadHip).toBeGreaterThan(0);
  });
  it('isolates damage: the hit is reported in full and the target stays up', () => {
    const r = range();
    r.hurt('range-010', 50);
    r.dev({ action: 'isolated-damage', enabled: true });
    r.combat().events = [];
    r.hurt('range-010', 5000);
    expect(r.combat().events).toMatchObject([
      { t: 'hit', target: 'range-010', kill: false },
    ]);
    expect(r.target('range-010')).toMatchObject({
      health: COMBAT.dummyHealth,
      status: STATUS.dummy,
    });
    r.dev({ action: 'isolated-damage', enabled: false });
    r.hurt('range-010', 5000);
    expect(r.target('range-010').health).toBe(0);
  });
  it('resets fallen and burning targets', () => {
    const r = range();
    r.hurt('range-010', 5000);
    r.hurt('range-020', 30);
    r.combat().statusOf('range-020').burning = 500;
    r.step();
    r.dev({ action: 'reset-targets' });
    r.step(5);
    for (const id of ['range-010', 'range-020'])
      expect(r.target(id)).toMatchObject({
        health: COMBAT.dummyHealth,
        status: STATUS.dummy,
      });
  });
  it('changes the pace of moving targets without a jump', () => {
    const r = range(),
      script = r.combat().level.targets!.find((t) => t.id === 'move-near')!,
      x = () => r.target('move-near').position.x;
    r.step(30);
    let last = x();
    const fastest = () => {
      let most = 0;
      for (let i = 0; i < 300; i++) {
        r.step();
        most = Math.max(most, Math.abs(x() - last));
        last = x();
      }
      return most;
    };
    const normal = fastest();
    r.dev({ action: 'target-speed', value: 0 });
    expect(fastest()).toBe(0);
    expect(r.target('move-near').velocity.x).toBeCloseTo(0, 9);
    r.dev({ action: 'target-speed', value: 3 });
    expect(fastest()).toBeCloseTo(normal * 3, 1);
    expect(r.target('move-near').position).toEqual(
      targetPose(script, r.combat().targetClock).position,
    );
  });
  it('brings an incapacitated host back through the normal respawn', () => {
    const r = range();
    r.dev({ action: 'recover-self' });
    expect(r.me.entity.health).toBe(COMBAT.maxHealth);
    r.dev({ action: 'hurt-self', value: 10 });
    r.step();
    expect((r.me.entity.status ?? 0) & STATUS.dead).toBeTruthy();
    r.dev({ action: 'recover-self' });
    r.step();
    expect(r.me.entity).toMatchObject({ health: COMBAT.maxHealth, status: 0 });
  });
});
