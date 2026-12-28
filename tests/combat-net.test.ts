import { describe, it, expect, vi } from 'vitest';
import { Game, notePing, type Peer } from '../packages/server/src/game';
import {
  COMBAT,
  CONFIG,
  FIRE_BUTTON,
  MOVE,
  STATUS,
  decodeClient,
  decodeServer,
  eyeOf,
  levelWorld,
  randomSeed,
  stepCombatant,
  type ClientMessage,
  type Entity,
  type Input,
  type ServerMessage,
  type Snapshot,
  type Vec3,
} from '@leviathan/shared';

// Entity ids seed the per-shot spread; deterministic ids make every run identical.
vi.mock('node:crypto', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:crypto')>();
  let counter = 0;
  return {
    ...actual,
    randomBytes: (size: number) => {
      const bytes = Buffer.alloc(size);
      bytes.writeUInt32BE(++counter, 0);
      return bytes;
    },
  };
});

const TICK_MS = 1000 / CONFIG.tickRate;
const SNAPSHOT_EVERY = CONFIG.tickRate / CONFIG.snapshotRate;
interface Net {
  /** Mean delay of one direction, and the largest deviation from it. */
  oneWay: number;
  jitter: number;
  /** Share of snapshots and inputs that never arrive. */
  loss: number;
  /** Cuts the link for 300 ms and resumes the session every 4 s. */
  reconnect?: boolean;
}
const TYPICAL: Net = { oneWay: 50, jitter: 15, loss: 0 };
/** Trigger presses are this many client frames apart (the KESTREL-9 needs 10 ticks). */
const PULL_EVERY = 12;
const SHOTS = 240;

/** A 15 s drill: bursts, a full reload, a reload abandoned by switching, shells loaded
 * one by one and interrupted by a shot, and quick switches. */
const DRILL = 900;
function drill(t: number): Pick<Input, 'buttons' | 'weapon'> {
  const { fire, reload } = FIRE_BUTTON,
    tap = (every: number) => (t % every < 2 ? fire : 0),
    near = (at: number) => (t >= at && t < at + 4 ? reload : 0);
  if (t < 400)
    return { weapon: 1, buttons: (t < 120 ? fire : 0) | near(130) | near(390) };
  if (t < 740)
    return {
      weapon: 2,
      buttons: (t < 600 ? tap(45) : 0) | near(610) | (t === 700 ? fire : 0),
    };
  if (t < 860) return { weapon: 0, buttons: tap(14) | near(850) };
  return { weapon: t % 20 < 10 ? 1 : 2, buttons: 0 };
}

/** One direction of a TCP-like link, never reordered. */
class Link<T> {
  private queue: { at: number; wire: string }[] = [];
  private last = 0;
  constructor(
    private rng: () => number,
    private net: Net,
  ) {}
  send(now: number, message: T) {
    const { oneWay, jitter } = this.net,
      delay = Math.max(0, oneWay + (this.rng() * 2 - 1) * jitter);
    this.last = Math.max(this.last, now + delay);
    this.queue.push({ at: this.last, wire: JSON.stringify(message) });
  }
  clear() {
    this.queue = [];
  }
  next() {
    return this.queue[0]?.at ?? Infinity;
  }
  receive(now: number) {
    const out: string[] = [];
    while (this.queue.length && this.queue[0]!.at <= now)
      out.push(this.queue.shift()!.wire);
    return out;
  }
}

/** The client's view of remote entities, as Renderer.push/render interpolate them. */
class Client {
  snapshots: Snapshot[] = [];
  offset = 0;
  seq = 0;
  frame = 0;
  armed = false;
  pulls = 0;
  shots = 0;
  hits = 0;
  rewinds: number[] = [];
  /** Own shot numbers and hit ids heard more than once. */
  repeats = 0;
  /** Every input made, for the drill. */
  sent: Input[] = [];
  private heard = new Set<string>();
  constructor(
    public id: string,
    public dummyId: string,
    private drilling: boolean,
  ) {}
  receive(now: number, m: ServerMessage) {
    if (m.type !== 'snapshot') return;
    for (const e of m.events ?? []) {
      if (e.t === 'shot' || e.t === 'hit') {
        const key = e.t === 'shot' ? `${e.shooter}:${e.seq}` : `hit ${e.id}`;
        if (this.heard.has(key)) this.repeats++;
        this.heard.add(key);
      }
      if (e.t === 'shot' && e.shooter === this.id) {
        this.shots++;
        if (e.flesh.some(Boolean)) this.hits++;
      }
      if (e.t === 'debug' && e.shooter === this.id)
        this.rewinds.push((e.tick - e.rewindTick) * TICK_MS);
    }
    if (this.snapshots.length && m.tick <= this.snapshots.at(-1)!.tick) return;
    const sample = now - m.time;
    this.offset = this.snapshots.length
      ? this.offset * 0.95 + sample * 0.05
      : sample;
    this.snapshots.push(m);
    if (this.snapshots.length > 60) this.snapshots.shift();
  }
  /** Interpolated remote state at `now - offset - interpolationMs`, and its tick. */
  sample(now: number, id: string): { view: number; position: Vec3 } | null {
    const latest = this.snapshots.at(-1);
    if (!latest) return null;
    const target = now - this.offset - CONFIG.interpolationMs;
    let a = this.snapshots[0]!,
      b = latest;
    for (let i = 1; i < this.snapshots.length; i++)
      if (this.snapshots[i]!.time >= target) {
        a = this.snapshots[i - 1]!;
        b = this.snapshots[i]!;
        break;
      }
    const alpha = Math.max(
      0,
      Math.min(1, (target - a.time) / Math.max(1, b.time - a.time)),
    );
    // Behind the oldest snapshot (just after a resume) there is nothing to aim at yet.
    if (target < a.time) return null;
    const from = a.entities.find((e) => e.id === id),
      to = b.entities.find((e) => e.id === id);
    if (!from || !to) return null;
    return {
      view: a.tick + (b.tick - a.tick) * alpha,
      position: {
        x: from.position.x + (to.position.x - from.position.x) * alpha,
        y: from.position.y + (to.position.y - from.position.y) * alpha,
        z: from.position.z + (to.position.z - from.position.z) * alpha,
      },
    };
  }
  /** One 60 Hz frame: aim exactly at the rendered dummy's chest, pull on schedule. */
  input(now: number): Input {
    this.frame++;
    const latest = this.snapshots.at(-1);
    const me: Entity | undefined = latest?.entities.find(
      (e) => e.id === this.id,
    );
    const target = this.sample(now, this.dummyId);
    const input: Input = {
      seq: ++this.seq,
      tick: latest?.tick ?? 0,
      x: 0,
      z: 0,
      yaw: me?.yaw ?? 0,
      pitch: 0,
      buttons: 0,
      weapon: 0,
    };
    if (me && target) {
      const eye = eyeOf(me),
        dx = target.position.x - eye.x,
        dy = target.position.y + 1 - eye.y,
        dz = target.position.z - eye.z;
      input.yaw = Math.atan2(-dx, -dz);
      input.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      input.view = target.view;
      if (this.armed && this.pulls < SHOTS && this.frame % PULL_EVERY === 0) {
        input.buttons = FIRE_BUTTON.fire;
        this.pulls++;
      }
    }
    if (this.drilling) {
      Object.assign(input, drill((this.seq - 1) % DRILL));
      this.sent.push(input);
    }
    return input;
  }
}

/** A development room with one client behind `net`; `step` runs to the next event. */
function play(lagCompensation: boolean, net: Net, drilling = false) {
  let time = 1000;
  const game = new Game({ devTools: true }, () => time);
  const rng = randomSeed(0x1e7a7104);
  const down = new Link<ServerMessage>(rng, net),
    up = new Link<ClientMessage>(rng, net);
  const lost = () => rng() < net.loss;
  const connect = (): Peer => ({
    id: 'net',
    send: (m) => {
      if (m.type !== 'snapshot' || !lost()) down.send(time, m);
    },
    close: () => {},
  });
  let peer = connect();
  game.handle(peer, {
    type: 'dev-solo',
    protocol: CONFIG.protocol,
    name: 'NETTEST',
  });
  const room = peer.room!,
    me = peer.player!;
  const dev = (m: Omit<Extract<ClientMessage, { type: 'dev' }>, 'type'>) =>
    game.handle(peer, { type: 'dev', ...m });
  // One dummy 8 m ahead, strafing ±2.5 m on its sine path (~3.5 m/s peak).
  dev({ action: 'spawn-range', count: 1 });
  dev({ action: 'moving-dummies', enabled: true });
  dev({ action: 'infinite-ammo', enabled: !drilling });
  dev({ action: 'hit-debug', enabled: true });
  dev({ action: 'damage-scale', value: 0.01 }); // the dummy never dies mid-run
  dev({ action: 'lag-compensation', enabled: lagCompensation });
  expect(room.robots).toHaveLength(1);
  const client = new Client(me.id, room.robots[0]!.id, drilling),
    first = structuredClone(me.entity);
  const counts = { deadTicks: 0, resumes: 0 };
  let recent: Input[] = [],
    nextPing = time,
    nextCut = 5000,
    back = Infinity;
  let nextTick = time + TICK_MS,
    nextFrame = time + 7.3; // client frames are out of phase with server ticks
  const step = () => {
    time = Math.min(nextTick, nextFrame, up.next(), down.next());
    for (const wire of up.receive(time)) {
      const m = decodeClient(wire);
      expect(m).not.toBeNull();
      // What index.ts does with the answer to its ping.
      if (m!.type === 'pong') notePing(peer, time - m!.time);
      else game.handle(peer, m!);
    }
    for (const wire of down.receive(time)) {
      const m = decodeServer(wire);
      if (m.type === 'ping') up.send(time, { type: 'pong', time: m.time });
      if (m.type === 'welcome') client.seq = Math.max(client.seq, m.seq);
      client.receive(time, m);
    }
    if (time === nextTick) {
      game.step();
      // A dead dummy is untargetable for 2 s; those misses would not be latency.
      if ((room.robots[0]!.status ?? 0) & STATUS.dead) counts.deadTicks++;
      if (game.tick % SNAPSHOT_EVERY === 0) game.sendSnapshots(room);
      nextTick += TICK_MS;
    }
    if (time === nextFrame) {
      if (peer.player) {
        // Like the real client, each message repeats recent inputs, so a lost one
        // costs a delay and not a shot.
        recent = [...recent, client.input(time)].slice(
          net.loss ? -CONFIG.maxBatch : -1,
        );
        if (!lost()) up.send(time, { type: 'inputs', inputs: recent });
      }
      nextFrame += TICK_MS;
    }
    if (time >= nextPing) {
      down.send(time, { type: 'ping', time });
      nextPing += CONFIG.heartbeatMs;
    }
    if (net.reconnect && time >= nextCut) {
      nextCut += 4000;
      back = time + 300;
      game.disconnect(peer);
      peer = connect();
      down.clear();
      up.clear();
    }
    if (time >= back) {
      back = Infinity;
      game.resume(peer, room.code, me.token);
      client.snapshots = [];
      recent = [];
      counts.resumes++;
    }
  };
  return {
    ...{ step, client, room, me, first, counts },
    now: () => time,
    world: levelWorld(game.level(room)),
  };
}

function run(lagCompensation: boolean, net = TYPICAL) {
  const { step, client, room, counts, now } = play(lagCompensation, net);
  // Warm up: a full interpolation buffer and a steady clock offset.
  while (now() < 3000) step();
  client.armed = true;
  for (let guard = 0; client.pulls < SHOTS && guard < 2_000_000; guard++)
    step();
  // Drain: every pull's shot resolves on the server and its events reach the client.
  const drainUntil = now() + 1000;
  while (now() < drainUntil) step();
  const hitsAtServer = room.combat!.stats.hits,
    shotsAtServer = room.combat!.stats.shots;
  const mean =
    client.rewinds.reduce((s, x) => s + x, 0) /
    Math.max(1, client.rewinds.length);
  return {
    shots: client.shots,
    hits: client.hits,
    rate: client.hits / client.shots,
    meanRewindMs: mean,
    maxRewindMs: Math.max(0, ...client.rewinds),
    offsetMs: client.offset,
    server: { shots: shotsAtServer, hits: hitsAtServer },
    ...counts,
    repeats: client.repeats,
  };
}

describe('lag-compensated hits over a jittery 100 ms link', () => {
  it('lands shots on a strafing dummy at least 95% of the time with compensation on', () => {
    const on = run(true),
      off = run(false);
    const line = (label: string, r: ReturnType<typeof run>) =>
      `${label}: shots=${r.shots} hits=${r.hits} rate=${(r.rate * 100).toFixed(1)}% ` +
      `mean rewind=${r.meanRewindMs.toFixed(1)} ms (max ${r.maxRewindMs.toFixed(1)} ms), ` +
      `clock offset=${r.offsetMs.toFixed(1)} ms`;
    console.log(
      `[combat-net] RTT ${TYPICAL.oneWay * 2} ms ± ${TYPICAL.jitter} ms each way, ` +
        `interpolation ${CONFIG.interpolationMs} ms\n` +
        `  ${line('lag compensation ON ', on)}\n  ${line('lag compensation OFF', off)}`,
    );
    for (const r of [on, off]) {
      // One shot per trigger pull, and the client heard about exactly what the
      // server resolved.
      expect(r.shots).toBe(SHOTS);
      expect(r.server).toEqual({ shots: r.shots, hits: r.hits });
      expect(r.deadTicks).toBe(0);
    }
    expect(on.rate).toBeGreaterThanOrEqual(0.95);
    expect(on.rate - off.rate).toBeGreaterThanOrEqual(0.3);
    // The rewind covers most of the view latency (about 226 ms here) and stops at the
    // 200 ms cap; the difference is under 10 cm on this target.
    expect(on.meanRewindMs).toBeGreaterThan(TYPICAL.oneWay * 2);
    expect(on.maxRewindMs).toBeLessThanOrEqual(COMBAT.maxRewindMs + 1e-6);
    expect(off.meanRewindMs).toBe(0);
  });
});

describe('lag compensation across link conditions', () => {
  const link = (rtt: number, jitter = 0, loss = 0, reconnect = false): Net => ({
    ...{ oneWay: rtt / 2, jitter, loss, reconnect },
  });
  const cases: [string, Net, number][] = [
    // name, link, lowest accepted hit rate for a player who aims where they see
    ['0 ms', link(0), 0.95],
    ['50 ms', link(50), 0.95],
    ['100 ms', link(100), 0.95],
    ['150 ms', link(150), 0],
    ['200 ms', link(200), 0],
    ['300 ms', link(300), 0],
    ['100 ms, jitter 40 ms', link(100, 40), 0.9],
    ['100 ms, 5% loss', link(100, 15, 0.05), 0.9],
    ['200 ms, jitter 40 ms', link(200, 40), 0],
    ['200 ms, 5% loss', link(200, 15, 0.05), 0],
    ['100 ms, reconnects', link(100, 15, 0, true), 0.9],
  ];
  it.each(cases)('%s', (name, net, floor) => {
    const r = run(true, net),
      rtt = net.oneWay * 2;
    console.log(
      `[combat-net] ${name}: ${r.hits}/${r.shots} hit, ` +
        `mean rewind ${r.meanRewindMs.toFixed(0)}, max ${r.maxRewindMs.toFixed(0)} ms`,
    );
    expect(r.rate).toBeGreaterThanOrEqual(floor);
    expect(r.repeats).toBe(0);
    // Never past the cap, nor past what the measured latency can explain.
    expect(r.maxRewindMs).toBeLessThanOrEqual(
      Math.min(COMBAT.maxRewindMs, rtt + net.jitter * 2 + 150) + TICK_MS / 2,
    );
    if (net.reconnect) expect(r.resumes).toBeGreaterThan(5);
  });
  it.each(cases.filter(([, net]) => !net.reconnect))(
    'loses no shot, reload or weapon switch: %s',
    (name, net) => {
      const { step, client, room, me, first, world } = play(true, net, true),
        rules = room.combat!.rules();
      while (me.ack < 2 * DRILL) step();
      // The same inputs without a network between them.
      const counts = { shots: 0, reloads: 0, switches: 0 };
      let alone = first;
      for (const input of client.sent.slice(0, me.ack)) {
        const before = alone.combat!,
          out = stepCombatant(
            alone,
            input,
            1 / CONFIG.tickRate,
            world,
            MOVE,
            rules,
          );
        alone = out.entity;
        counts.shots += out.shots.length;
        if (alone.combat!.slot !== before.slot) counts.switches++;
        if (before.reload > 0 && alone.combat!.reload === 0) counts.reloads++;
      }
      const { shots, rejected } = room.combat!.stats;
      console.log(
        `[combat-net] drill, ${name}: ${shots} shots, ${rejected} refused, ` +
          `${counts.reloads} reloads, ${counts.switches} switches`,
      );
      // Reloads finished, interrupted or abandoned.
      expect(counts).toEqual({ shots: 60, reloads: 6, switches: 14 });
      // The special charges from damage dealt, which only the server knows.
      const { fingers } = me.entity.combat!;
      expect(me.entity.combat).toEqual({ ...alone.combat, fingers });
      expect(shots).toBe(counts.shots);
      expect(client.repeats).toBe(0);
      // A late burst of inputs may bring a shot sooner than the weapon allows.
      expect(rejected).toBeLessThanOrEqual(shots * 0.01);
    },
  );
});
