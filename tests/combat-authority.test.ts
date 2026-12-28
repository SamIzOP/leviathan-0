import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DEV_COMBAT,
  BUTTON,
  COMBAT,
  CONFIG,
  FIRE_BUTTON,
  MODES,
  MOTION,
  STATUS,
  WEAPONS,
  combatMatches,
  decodeClient,
  encode,
  eyeOf,
  getLevel,
  hitId,
  levelWorld,
  makeEntity,
  randomSeed,
  stepCombatant,
  targetPose,
  type CombatEvent,
  type Entity,
  type Input,
  type Level,
  type ServerMessage,
  type Shot,
  type Vec3,
} from '@leviathan/shared';
import { Game, type Peer } from '../packages/server/src/game';
import {
  CombatWorld,
  makeDummy,
  type Combatant,
} from '../packages/server/src/combat-server';
import { registerFiringRange } from '../packages/shared/src/firing-range';
import { DT, slotOf, ticksOf } from './combat-rig';
type HitEvent = Extract<CombatEvent, { t: 'hit' }>;
type ShotEvent = Extract<CombatEvent, { t: 'shot' }>;
const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const FIRE = FIRE_BUTTON.fire;

/** An empty floor, optionally with boxes on it. */
function flat(id: string, boxes: { min: Vec3; max: Vec3 }[] = []): Level {
  const base = getLevel();
  return {
    ...base,
    id,
    colliders: boxes.map((b, i) => ({
      ...b,
      id: `box-${i}`,
      surface: 'concrete',
      wallRunnable: false,
      mantleable: false,
      climbable: false,
      platform: true,
    })),
    solids: [],
    skins: [],
    markers: [],
    rooms: [],
    bounds: { min: v(-300, 0, -300), max: v(300, 80, 300) },
  };
}
const combatant = (entity: Entity, player: boolean): Combatant => {
  const c: Combatant = { entity, player, set: (e) => (c.entity = e) };
  return c;
};
const shot = (over: Partial<Shot> = {}): Shot => ({
  weapon: 0,
  origin: v(0, 1.65, 0),
  yaw: 0,
  pitch: 0,
  dirs: [v(0, 0, -1)],
  seq: 0,
  burst: 0,
  ...over,
});

describe('authoritative hits', () => {
  const setup = (level: Level) => {
    const world = new CombatWorld(level, DT, () => undefined);
    const shooter = combatant(makeEntity('shooter'), true);
    let now = 0;
    const fire = (targets: Combatant[], s: Partial<Shot> = {}) => {
      now += 100; // far enough apart for the wall-clock fire-rate guard
      world.fire(shooter, [shot({ seq: now, ...s })], undefined, now, [
        shooter,
        ...targets,
      ]);
      return world.events.splice(0);
    };
    return { world, shooter, fire };
  };
  it('adds every scattergun pellet into one hit per target', () => {
    const { fire } = setup(flat('auth-pellets'));
    const near = combatant(makeDummy('near', v(0, 0, -3), 0), false);
    const dirs = Array.from({ length: 10 }, (_, i) => {
      const x = (i - 4.5) * 0.015,
        l = Math.hypot(x, 0.18, 1);
      return v(x / l, -0.18 / l, -1 / l);
    });
    const events = fire([near], { weapon: 2, dirs });
    const hits = events.filter((e): e is HitEvent => e.t === 'hit');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ amount: 120, zone: 'torso', crit: false });
    expect(near.entity.health).toBe(COMBAT.dummyHealth - 120);
  });
  it('critical hits use each weapon’s multiplier and are marked', () => {
    const { fire } = setup(flat('auth-crit'));
    for (const id of ['kestrel', 'riveter', 'breaker']) {
      const w = WEAPONS[slotOf(id)]!,
        target = combatant(makeDummy(id, v(0, 0, -5), 0), false);
      const hit = fire([target], { weapon: slotOf(id) }).find(
        (e): e is HitEvent => e.t === 'hit',
      )!;
      expect(hit).toMatchObject({ zone: 'head', crit: true });
      expect(hit.amount).toBeCloseTo(w.damage * w.headshot, 1);
    }
  });
  it('cannot hit a sliding or crouched target at standing height', () => {
    const { fire } = setup(flat('auth-posture'));
    const slide = {
      ...makeDummy('slider', v(0, 0, -8), 0),
      motion: MODES.indexOf('SLIDE') | MOTION.crouch | MOTION.slide,
    };
    const target = combatant(slide, false);
    const at = (y: number) => fire([target], { origin: v(0, y, 0) });
    expect(at(1.4).some((e) => e.t === 'hit')).toBe(false);
    expect(at(0.9).some((e) => e.t === 'hit')).toBe(true);
    target.entity = { ...target.entity, motion: 0 };
    expect(at(1.4).some((e) => e.t === 'hit')).toBe(true);
  });
  it('stops a shot at a corner beside the weapon even though the eye sees past it', () => {
    const corner = { min: v(0.08, 0, -0.9), max: v(5, 3, -0.6) };
    const { fire } = setup(flat('auth-corner', [corner]));
    const target = combatant(makeDummy('seen', v(0, 0, -10), 0), false);
    const events = fire([target]);
    expect(events.some((e) => e.t === 'hit')).toBe(false);
    const event = events.find((e): e is ShotEvent => e.t === 'shot')!;
    expect(event.flesh).toEqual([false]);
    expect(event.ends[0]!.z).toBeCloseTo(-0.6, 6);
    // A target in front of the corner is still hit.
    const close = combatant(makeDummy('close', v(0, 0, -0.55), 0), false);
    expect(fire([close]).some((e) => e.t === 'hit')).toBe(true);
  });
  it('applies one damage event once, and one kill once', () => {
    const { world, shooter } = setup(flat('auth-once'));
    const target = combatant(makeDummy('t', v(0, 0, -5), 0), false);
    const hit = (id?: string, amount = 50) =>
      world.damage(
        shooter,
        target,
        amount,
        'torso',
        v(0, 1, -5),
        v(0, 1, 0),
        0,
        [],
        id,
      );
    const id = hitId('shooter', 7, 't');
    hit(id);
    hit(id);
    expect(target.entity.health).toBe(COMBAT.dummyHealth - 50);
    hit(hitId('shooter', 8, 't'), 999);
    hit(hitId('shooter', 9, 't'), 999);
    expect(target.entity.health).toBe(0);
    expect(world.events.filter((e) => e.t === 'hit' && e.kill)).toHaveLength(1);
    expect(world.events.filter((e) => e.t === 'hit')).toHaveLength(2);
  });
  it('leaves other operators unharmed unless a development room allows it', () => {
    for (const friendlyFire of [false, true]) {
      const world = new CombatWorld(flat(`auth-ff-${friendlyFire}`), DT, () =>
        friendlyFire
          ? {
              ...DEFAULT_DEV_COMBAT,
              friendlyFire,
            }
          : undefined,
      );
      const a = combatant(makeEntity('a'), true),
        b = combatant({ ...makeEntity('b'), position: v(0, 0, -5) }, true);
      world.fire(a, [shot()], undefined, 1, [a, b]);
      expect(b.entity.health).toBe(friendlyFire ? 100 - 32 * 1.75 : 100);
    }
  });
});

function room(devTools: boolean, level?: 'range') {
  let time = 1000;
  const game = new Game({ devTools, countdownMs: 0 }, () => time);
  const join = (id: string, code?: string) => {
    const messages: ServerMessage[] = [];
    const peer: Peer = {
      id,
      send: (m) => messages.push(m),
      close: () => {},
    };
    if (devTools && !code)
      game.handle(peer, {
        type: 'dev-solo',
        protocol: CONFIG.protocol,
        name: `OP-${id}`,
        ...(level ? { level } : {}),
      });
    else
      game.handle(
        peer,
        code
          ? { type: 'join', protocol: CONFIG.protocol, name: `OP-${id}`, code }
          : { type: 'create', protocol: CONFIG.protocol, name: `OP-${id}` },
      );
    let seq = 0;
    const send = (over: Partial<Input> = {}) => {
      const input: Input = {
        seq: ++seq,
        tick: game.tick + 1,
        x: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        buttons: 0,
        ...over,
      };
      const m = decodeClient(encode({ type: 'inputs', inputs: [input] }));
      if (m) game.handle(peer, m);
      return input;
    };
    return { peer, messages, send, me: () => peer.player!.entity };
  };
  const step = () => {
    time += 1000 / 60;
    game.step();
  };
  return { game, join, step };
}

describe('sessions', () => {
  it('starts a production mission with the three weapons, and nobody can take a fourth', () => {
    const r = room(false),
      a = r.join('A'),
      b = r.join('B', a.peer.room!.code);
    for (const p of [a, b])
      r.game.handle(p.peer, { type: 'ready', ready: true });
    r.game.handle(a.peer, { type: 'start' });
    r.step();
    r.step();
    expect(a.peer.room!.phase).toBe('PLAYING');
    expect(a.me().combat!.owned).toBe(0b111);
    for (let i = 0; i < 60; i++) {
      a.send({ weapon: 3, buttons: FIRE });
      r.step();
    }
    expect(a.me().combat!.slot).toBe(0);
    for (let i = 0; i < 60; i++) {
      a.send({ weapon: 2 });
      r.step();
    }
    expect(a.me().combat!.slot).toBe(2);
    // Development controls and the firing range do not exist here.
    const before = structuredClone(a.me().combat);
    for (const m of [
      { type: 'dev', action: 'refill-ammo' },
      { type: 'dev', action: 'infinite-ammo', enabled: true },
      { type: 'dev', action: 'give-all-weapons' },
      { type: 'dev', action: 'friendly-fire', enabled: true },
      {
        type: 'dev-solo',
        protocol: CONFIG.protocol,
        name: 'OP-X',
        level: 'range',
      },
    ] as const) {
      r.game.handle(a.peer, m);
      expect(a.messages.at(-1)).toMatchObject({ type: 'error' });
    }
    expect(a.me().combat).toEqual(before);
    expect(a.peer.room!.combat!.rules().infiniteAmmo).toBe(false);
  });
  it('opens the firing range only after a development entry has registered it', () => {
    expect(room(true, 'range').join('A').peer.room).toBeUndefined();
    registerFiringRange();
    const a = room(true, 'range').join('A');
    expect(a.peer.room!.phase).toBe('PLAYING');
    expect(a.peer.room!.combat!.level.id).toBe('firing-range');
    expect(a.peer.room!.combat!.pickups).toHaveLength(3);
  });
  it('stands the range targets up, moves the scripted ones and resets them', () => {
    registerFiringRange();
    const r = room(true, 'range'),
      a = r.join('A'),
      targets = a.peer.room!.combat!.level.targets!,
      robots = () => a.peer.room!.robots,
      of = (id: string) => robots().find((e) => e.id === id)!;
    expect(robots().map((e) => e.id)).toEqual(targets.map((t) => t.id));
    expect(of('low-12').motion).toBe(MOTION.crouch);
    expect(of('range-010').motion).toBe(0);
    for (let i = 0; i < 40; i++) r.step();
    for (const t of targets)
      expect(of(t.id).position, t.id).toEqual(
        targetPose(t, r.game.tick).position,
      );
    expect(of('move-near').position).not.toEqual(
      targets.find((t) => t.id === 'move-near')!.position,
    );
    // Hand-spawned dummies come and go beside them.
    const dev = (action: 'spawn-range' | 'clear-dummies') =>
      r.game.handle(a.peer, { type: 'dev', action });
    a.peer.player!.entity = {
      ...a.me(),
      position: { x: 0, y: 0, z: 2 },
    };
    dev('spawn-range');
    expect(robots().length).toBeGreaterThan(targets.length);
    dev('clear-dummies');
    expect(robots()).toHaveLength(targets.length);
    // Three critical hits put the 10 m target down; it stands up again, unmoved.
    const goal = of('range-010').position;
    a.peer.player!.entity = {
      ...a.me(),
      position: { x: goal.x, y: 0, z: goal.z + 6 },
    };
    const down = () => ((of('range-010').status ?? 0) & STATUS.dead) !== 0;
    for (let i = 0; i < 400 && !down(); i++) {
      a.send({ buttons: i % 12 ? 0 : FIRE, yaw: 0, pitch: -0.03 });
      r.step();
    }
    expect(down()).toBe(true);
    for (let i = 0; i < 60 * COMBAT.dummyResetSeconds + 2; i++) r.step();
    expect(of('range-010')).toMatchObject({
      health: COMBAT.dummyHealth,
      status: STATUS.dummy,
      position: goal,
    });
  });
  it('salts every operator and spawn separately and keeps numbering shots', () => {
    const r = room(true),
      a = r.join('A');
    const seed = a.me().combat!.seed;
    a.send({ buttons: FIRE });
    r.step();
    expect(a.me().combat!.shots).toBe(1);
    r.game.handle(a.peer, { type: 'dev', action: 'restart' });
    expect(a.me().combat!.shots).toBe(1);
    expect(a.me().combat!.seed).not.toBe(seed);
    // The salt is not something an input can carry.
    expect(
      decodeClient(
        JSON.stringify({
          type: 'inputs',
          inputs: [
            {
              seq: 9,
              tick: 9,
              x: 0,
              z: 0,
              yaw: 0,
              pitch: 0,
              buttons: 8,
              seed: 1,
            },
          ],
        }),
      ),
    ).toBeNull();
  });
  it('fires once for a repeated input', () => {
    const r = room(true),
      a = r.join('A');
    const input = a.send({ buttons: FIRE });
    r.step();
    for (let i = 0; i < 5; i++) {
      r.game.handle(a.peer, { type: 'inputs', inputs: [input, input] });
      r.step();
    }
    expect(a.peer.room!.combat!.stats.shots).toBe(1);
    expect(a.me().combat!.ammo[0]!.mag).toBe(14);
  });
  it('predicts exactly what the server computes, through every action', () => {
    const r = room(true),
      a = r.join('A'),
      rng = randomSeed(31);
    const world = levelWorld(r.game.level(a.peer.room!)),
      rules = a.peer.room!.combat!.rules();
    let client = structuredClone(a.me()),
      buttons = 0,
      weapon = 0;
    for (let i = 0; i < 1500; i++) {
      if (rng() < 0.2) buttons ^= FIRE;
      if (rng() < 0.05) buttons ^= FIRE_BUTTON.ads;
      if (rng() < 0.03) buttons ^= FIRE_BUTTON.reload;
      if (rng() < 0.05) buttons ^= BUTTON.jump;
      if (rng() < 0.05) buttons ^= BUTTON.sprint;
      if (rng() < 0.01) weapon = Math.floor(rng() * 5);
      const input = a.send({
        buttons,
        weapon,
        z: 1,
        yaw: 1 + Math.sin(i / 50),
      });
      // The client's own copy crosses the wire as JSON, like a snapshot does.
      client = stepCombatant(
        JSON.parse(JSON.stringify(client)),
        input,
        DT,
        world,
        undefined,
        rules,
      ).entity;
      r.step();
      expect(combatMatches(client.combat, a.me().combat), `tick ${i}`).toBe(
        true,
      );
      expect(a.me().action).toBe(client.action);
    }
    expect(client.combat!.shots).toBeGreaterThan(30);
  });
  it('keeps the weapon state through a disconnect in the middle of a reload', () => {
    const r = room(true),
      a = r.join('A');
    a.send({ buttons: FIRE });
    r.step();
    a.send({ buttons: FIRE_BUTTON.reload });
    r.step();
    const welcome = a.messages.find((m) => m.type === 'welcome')!;
    const before = structuredClone(a.me().combat!);
    expect(before.reload).toBeGreaterThan(0);
    const code = a.peer.room!.code,
      player = a.peer.player!;
    r.game.disconnect(a.peer);
    for (let i = 0; i < 200; i++) r.step();
    expect(player.entity.combat).toEqual(before);
    const messages: ServerMessage[] = [];
    const again: Peer = {
      id: 'again',
      send: (m) => messages.push(m),
      close: () => {},
    };
    r.game.handle(again, {
      type: 'resume',
      protocol: CONFIG.protocol,
      token: (welcome as { token: string }).token,
      code,
    });
    expect(again.player).toBe(player);
    const snapshot = messages.find((m) => m.type === 'snapshot') as {
      combat?: unknown;
    };
    expect(snapshot.combat).toEqual(before);
    let seq = player.ack;
    for (let i = 0; i < 100; i++) {
      r.game.handle(again, {
        type: 'inputs',
        inputs: [
          { seq: ++seq, tick: 1, x: 0, z: 0, yaw: 0, pitch: 0, buttons: 0 },
        ],
      });
      r.step();
    }
    expect(player.entity.combat!.ammo[0]).toEqual({ mag: 15, reserve: 89 });
  });
  it('incapacitates at 0, ignores input until recovery, then restores full health', () => {
    const r = room(true),
      a = r.join('A');
    for (let i = 0; i < 4; i++)
      r.game.handle(a.peer, { type: 'dev', action: 'hurt-self', value: 1 });
    expect(a.me().health).toBe(0);
    expect(a.me().status! & STATUS.dead).toBeTruthy();
    const at = { ...a.me().position },
      shots = a.peer.room!.combat!.stats.shots;
    for (let i = 0; i < 60; i++) {
      a.send({ z: 1, buttons: i % 2 ? FIRE : 0 });
      r.step();
    }
    expect(a.me().position).toEqual(at);
    expect(a.peer.room!.combat!.stats.shots).toBe(shots);
    for (let i = 0; i < ticksOf(COMBAT.respawnSeconds); i++) {
      a.send();
      r.step();
    }
    expect(a.me().health).toBe(COMBAT.maxHealth);
    expect((a.me().status ?? 0) & STATUS.dead).toBe(0);
  });
  it('rejects malformed combat input without disturbing anyone else', () => {
    const r = room(true),
      a = r.join('A');
    r.game.handle(a.peer, { type: 'dev', action: 'lobby' });
    const b = r.join('B', a.peer.room!.code);
    r.game.handle(a.peer, { type: 'dev', action: 'restart' });
    const base = {
      seq: 1,
      tick: 1,
      x: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      buttons: FIRE,
    };
    const raw = (input: string) =>
      decodeClient(`{"type":"inputs","inputs":[${input}]}`);
    expect(raw(JSON.stringify(base))).not.toBeNull();
    for (const bad of [
      JSON.stringify({ ...base, yaw: null }),
      JSON.stringify(base).replace('"yaw":0', '"yaw":1e999'),
      JSON.stringify({ ...base, pitch: 'up' }),
      JSON.stringify({ ...base, view: 'yesterday' }),
      JSON.stringify(base).replace('}', ',"view":1e999}'),
      JSON.stringify({ ...base, buttons: 8.5 }),
      JSON.stringify({ ...base, buttons: -1 }),
      JSON.stringify({ ...base, weapon: 99 }),
      JSON.stringify({ ...base, seq: -4 }),
      '[]',
      '7',
      '{"seq":1',
    ])
      expect(raw(bad), bad).toBeNull();
    // Absurd but well-formed views are only claims: they resolve inside the window.
    for (const view of [-1e300, 1e300, 0, 12.75]) {
      b.send({ view, buttons: FIRE });
      a.send();
      r.step();
      b.send({ view });
      a.send();
      r.step();
    }
    for (const p of [a, b]) {
      const { x, y, z } = p.me().position;
      expect([x, y, z].every(Number.isFinite)).toBe(true);
    }
    expect(eyeOf(a.me()).y).toBeGreaterThan(1);
  });
});
