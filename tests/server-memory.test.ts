import { describe, expect, it } from 'vitest';
import {
  CONFIG,
  LEVELS,
  decodeClient,
  dropVisuals,
  encode,
  getLevel,
  levelWorld,
  makeEntity,
  randomSeed,
  type Level,
  type ServerMessage,
} from '@leviathan/shared';
import { decodeMessage } from '../packages/server/src/decode';
import {
  CombatWorld,
  makeDummy,
  type Combatant,
} from '../packages/server/src/combat-server';
import { levelTargets } from '../packages/server/src/dev-tools';
import { Game, type Peer } from '../packages/server/src/game';
import { registerFiringRange } from '../packages/shared/src/firing-range';

const input = {
  ...{ seq: 5, tick: 9, x: 0.5, z: -1, yaw: 1.25, pitch: 0.1, buttons: 3 },
  ...{ weapon: 1, view: 8.5 },
};
const batch = (inputs: unknown, extra = {}) =>
  JSON.stringify({ type: 'inputs', inputs, ...extra });

describe('input batches checked by hand', () => {
  it('agree with the schema on every field and every odd value', () => {
    const odd = [0, -1, 1.5, 255, 256, 1e20, null, '1', true, [], {}, -0.5];
    const cases = [
      ...[batch([]), batch([input, input]), batch(null), batch({}), batch([1])],
      batch([null]),
      batch([[]]),
      batch(Array(CONFIG.maxBatch).fill(input)),
      batch(Array(CONFIG.maxBatch + 1).fill(input)),
      batch([input], { extra: 1 }),
      batch([{ ...input, extra: 1 }]),
      batch([input]).replace('"seq"', '"__proto__":{},"seq"'),
      batch([input]).replace('0.5', '1e999'),
      batch([input]).replace(']}', '],"type":"start"}'),
      batch([input]).slice(0, -1),
      ...['{"type":"inputs"}', '{"type":"start"}', 'null', ''],
    ];
    for (const key of Object.keys(input)) {
      cases.push(batch([{ ...input, [key]: undefined }]));
      for (const value of odd) cases.push(batch([{ ...input, [key]: value }]));
    }
    for (const raw of cases)
      expect(decodeMessage(raw), raw).toEqual(decodeClient(raw));
    expect(decodeMessage(batch([input]))).not.toBeNull();
  });
});

describe('collision index', () => {
  it('returns the boxes of the touched cells in their original order', () => {
    const world = levelWorld(getLevel()),
      random = randomSeed(7),
      cell = (n: number) => Math.floor(n / 8);
    const areas = [[-1e6, -1e6, 1e6, 1e6]];
    for (let i = 0; i < 150; i++) {
      const x = random() * 560 - 280,
        z = random() * 460 - 330;
      areas.push([x, z, x + random() * 30, z + random() * 30]);
    }
    for (const [x0, z0, x1, z1] of areas as [number, number, number, number][])
      expect(
        world.query!(x0, z0, x1, z1).map((b) => world.boxes.indexOf(b)),
      ).toEqual(
        world.boxes.flatMap((b, i) =>
          cell(b.max.x) >= cell(x0) &&
          cell(b.min.x) <= cell(x1) &&
          cell(b.max.z) >= cell(z0) &&
          cell(b.min.z) <= cell(z1)
            ? [i]
            : [],
        ),
      );
  });
});

function room() {
  const clock = { now: 1000 };
  const game = new Game(
    { countdownMs: 0, reconnectMs: 5000, emptyRoomMs: 3000 },
    () => clock.now,
  );
  const wires: [ServerMessage, string | undefined][] = [];
  const join = (code?: string) => {
    const peer: Peer = {
      id: 'p',
      send: (m, wire) => wires.push([m, wire]),
      close: () => {},
    };
    const hello = { protocol: CONFIG.protocol, name: 'Op' };
    game.handle(
      peer,
      code ? { type: 'join', code, ...hello } : { type: 'create', ...hello },
    );
    return peer;
  };
  const a = join(),
    r = a.room!,
    b = join(r.code);
  game.begin(r);
  const run = (ticks: number) => {
    for (let i = 0; i < ticks; i++) {
      clock.now += 1000 / 60;
      game.step();
    }
  };
  run(2);
  return { game, r, a, b, run, wires };
}

describe('server state clean-up', () => {
  it('sends the same bytes as encoding each snapshot whole', () => {
    const { game, r, wires } = room();
    r.combat!.events.push({ t: 'respawn', player: 'x' });
    wires.length = 0;
    game.sendSnapshots(r);
    expect(wires).toHaveLength(2);
    for (const [message, wire] of wires) {
      expect(message).toHaveProperty('events');
      expect(wire).toBe(encode(message));
    }
  });
  it('forgets a player who left but not one who may still resume', () => {
    const { game, r, a, b, run } = room();
    const combat = r.combat!,
      [stays, leaves] = [a.player!, b.player!];
    for (const { id } of [stays, leaves])
      combat.shotTokens.set(id, { tokens: 1, tick: 0 });
    game.disconnect(a);
    run(60);
    expect(combat.shotTokens.size).toBe(2);
    game.handle(b, { type: 'leave' });
    run(60);
    expect([...combat.shotTokens.keys()]).toEqual([stays.id]);
    expect([...combat.status.keys()]).toEqual([stays.id]);
    const back: Peer = { id: 'back', send: () => {}, close: () => {} };
    game.resume(back, r.code, stays.token);
    expect(back.player).toBe(stays);
  });
  it('releases an abandoned room at once and its code after the grace time', () => {
    const { game, r, a, b, run } = room();
    game.disconnect(a);
    game.disconnect(b);
    run(5 * 60 + 1);
    expect(r.players).toHaveLength(0);
    expect(r.combat).toBeUndefined();
    run(3 * 60 + 1);
    expect(game.rooms.size).toBe(0);
  });
});

// Last: it changes the levels of this test process for good, as the server does.
describe('dropVisuals', () => {
  let fights = 0;
  /** 300 shots from the spawns at the level's own targets and some dummies. */
  const fight = (level: Level) => {
    // A new id, so that nothing is taken from an index built earlier.
    const own = { ...level, id: `${level.id}-${++fights}` },
      world = new CombatWorld(own, 1 / CONFIG.tickRate, () => undefined),
      random = randomSeed(11),
      targets = levelTargets(own),
      shooter: Combatant = {
        entity: makeEntity('shooter'),
        player: true,
        set: () => {},
      };
    for (let i = 0; i < 300; i++) {
      const { x, y, z } = own.spawns[i % own.spawns.length]!.position,
        origin = { x, y: y + 1.65, z },
        target =
          targets[i % (targets.length + 1)] ??
          makeDummy(
            'dummy',
            { x: x + random() * 8 - 4, y, z: z + random() * 8 - 4 },
            random() * 6,
          ),
        dir = {
          x: target.position.x - x + random() * 0.4 - 0.2,
          y: target.position.y - y - random() * 1.2,
          z: target.position.z - z,
        },
        length = Math.hypot(dir.x, dir.y, dir.z),
        yaw = Math.atan2(-dir.x, -dir.z);
      const dirs = [
        { x: dir.x / length, y: dir.y / length, z: dir.z / length },
      ];
      world.fire(
        shooter,
        [{ ...{ weapon: 0, origin, yaw, pitch: 0 }, dirs, seq: i, burst: 0 }],
        undefined,
        i * 100,
        [shooter, { entity: target, player: false, set: () => {} }],
      );
    }
    return structuredClone(world.events);
  };

  it('leaves the simulation and every shot exactly as the client has them', () => {
    registerFiringRange();
    const shots = () =>
      [...Object.keys(LEVELS), 'range'].map((id) => fight(getLevel(id)));
    const used = (id: string) => {
      const l = getLevel(id);
      return {
        ...{ id: l.id, seed: l.seed, bounds: l.bounds, killY: l.killY },
        ...{ colliders: l.colliders, spawns: l.spawns, markers: l.markers },
        ...{ rooms: l.rooms, weather: l.weather, zones: l.zones },
        ...{ routes: l.routes, encounters: l.encounters, gates: l.gates },
        world: levelWorld(l),
      };
    };
    const ids = Object.keys(LEVELS),
      before = ids.map(used),
      copy = structuredClone(before.map(({ world, ...l }) => [l, world.boxes]));
    expect(getLevel().skins!.length).toBeGreaterThan(0);
    const fired = shots();
    for (const events of fired)
      for (const t of ['shot', 'hit'])
        expect(events.some((e) => e.t === t)).toBe(true);
    dropVisuals();
    expect(shots()).toEqual(fired);
    const after = ids.map(used);
    expect(after.map(({ world, ...l }) => [l, world.boxes])).toEqual(copy);
    after.forEach((l, i) => expect(l.world).toBe(before[i]!.world));
    for (const id of [...ids, 'range']) {
      expect(getLevel(id).skins).toBeUndefined();
      expect(getLevel(id).decor).toHaveLength(0);
    }
  });
});
