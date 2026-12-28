import { spawn, type ChildProcess } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import {
  BUTTON,
  COMBAT,
  CONFIG,
  FIRE_BUTTON,
  WEAPONS,
  decodeClient,
  decodeServer,
  randomSeed,
  type ClientMessage,
  type Input,
  type ServerMessage,
} from '@leviathan/shared';
import { decodeMessage } from '../packages/server/src/decode';
import { Game, type Peer } from '../packages/server/src/game';

const FIRE = FIRE_BUTTON.fire;
const plain: Input = {
  ...{ seq: 1, tick: 1, x: 0, z: 0, yaw: 0, pitch: 0, buttons: 0 },
};
/** A production match of two operators; every message passes the socket's decoder. */
function match() {
  let time = 1000;
  const game = new Game({ countdownMs: 0 }, () => time);
  const join = (code?: string) => {
    const peer: Peer = { id: 'p', send: () => {}, close: () => {} },
      hello = { protocol: CONFIG.protocol, name: 'Op' };
    game.handle(
      peer,
      code ? { type: 'join', code, ...hello } : { type: 'create', ...hello },
    );
    let seq = 0;
    return {
      peer,
      next: (over: Partial<Input> = {}): Input => ({
        ...plain,
        ...over,
        seq: ++seq,
      }),
      send: (inputs: Input[]) => {
        const m = decodeMessage(JSON.stringify({ type: 'inputs', inputs }));
        expect(m).not.toBeNull();
        game.handle(peer, m!);
      },
      me: () => peer.player!.entity,
      get rounds() {
        const { mag, reserve } = this.me().combat!.ammo[this.me().slot ?? 0]!;
        return mag + reserve;
      },
    };
  };
  const a = join(),
    b = join(a.peer.room!.code);
  game.begin(a.peer.room!);
  const step = () => {
    time += 1000 / CONFIG.tickRate;
    game.step();
  };
  step();
  step();
  return { game, a, b, step, combat: a.peer.room!.combat! };
}

describe('a modified client', () => {
  it('has no field or message for hits, damage, ammunition, position or spread', () => {
    const claims = {
      ...{ damage: 100, hit: 'someone', health: 100, position: plain },
      ...{ origin: { x: 0, y: 0, z: 0 }, dirs: [], seed: 1, shots: 0 },
      ...{ ammo: [{ mag: 99, reserve: 999 }], reload: 0, owned: 255, slot: 2 },
    };
    for (const [key, value] of Object.entries(claims)) {
      const raw = JSON.stringify({
        type: 'inputs',
        inputs: [{ ...plain, [key]: value }],
      });
      expect(decodeMessage(raw), key).toBeNull();
    }
    for (const type of ['hit', 'damage', 'shot', 'reload', 'pickup', 'respawn'])
      expect(decodeClient(JSON.stringify({ type, id: 'x' })), type).toBeNull();
  });
  it('fires no faster than the weapon, however many inputs it sends', () => {
    const { a, combat, step } = match(),
      random = randomSeed(3),
      seconds = 8,
      start = a.rounds;
    for (let i = 0; i < seconds * CONFIG.tickRate; i++) {
      // Twelve times the input rate, with a trigger that is pressed again and again.
      a.send(
        Array.from({ length: CONFIG.maxBatch }, () =>
          a.next({ buttons: random() < 0.5 ? FIRE : 0 }),
        ),
      );
      step();
    }
    const { shots, rejected } = combat.stats,
      { rpm, magazine } = WEAPONS[0]!;
    expect(shots).toBeGreaterThan(magazine);
    expect(shots - rejected).toBeLessThanOrEqual((seconds * rpm) / 60 + 2);
    // Every round fired left the pockets, and the reload could not be skipped.
    expect(start - a.rounds).toBe(shots);
  });
  it('moves no further by sending more inputs', () => {
    const walk = (batch: number) => {
      const { a, step } = match(),
        from = { ...a.me().position };
      for (let i = 0; i < 90; i++) {
        a.send(
          Array.from({ length: batch }, () =>
            a.next({ z: 1, buttons: BUTTON.sprint }),
          ),
        );
        step();
      }
      const to = a.me().position;
      return Math.hypot(to.x - from.x, to.z - from.z);
    };
    const honest = walk(1);
    expect(honest).toBeGreaterThan(3);
    // The two idle ticks at the start are credit it may still spend.
    expect(walk(CONFIG.maxBatch)).toBeLessThan(honest + 0.5);
  });
  it('gains nothing from old inputs with new content', () => {
    const { a, combat, step } = match(),
      sent = Array.from({ length: 10 }, () => a.next());
    a.send(sent);
    for (let i = 0; i < 12; i++) step();
    for (let i = 0; i < 20; i++) {
      a.send(sent.map((s) => ({ ...s, buttons: FIRE, z: 1 })));
      step();
    }
    expect(combat.stats.shots).toBe(0);
    expect(a.peer.player!.ack).toBe(10);
  });
  it('cannot send a shot anywhere but along a finite aim', () => {
    const { a, combat, step } = match();
    for (const [yaw, pitch] of [
      [1e300, 1e300],
      [-1e300, -40],
      [0, 90],
    ] as const) {
      for (let i = 0; i < 20; i++) {
        a.send([a.next({ yaw, pitch, x: 1e300, buttons: i ? 0 : FIRE })]);
        step();
      }
      const shot = combat.events.filter((e) => e.t === 'shot').at(-1)!;
      for (const p of [shot.origin, ...shot.ends, a.me().position])
        expect([p.x, p.y, p.z].every(Number.isFinite)).toBe(true);
    }
    expect(combat.stats.shots).toBe(3);
  });
  it('does not change what happens to the other player', () => {
    const play = (cheat: boolean) => {
      const { a, b, step } = match();
      for (let i = 0; i < 300; i++) {
        if (cheat)
          for (let k = 0; k < 2; k++)
            a.send(
              Array.from({ length: CONFIG.maxBatch }, () =>
                a.next({ view: -1e300, yaw: i, buttons: i % 2 ? FIRE : 0 }),
              ),
            );
        b.send([
          b.next({ z: 1, yaw: i / 60, buttons: i % 20 ? 0 : FIRE, weapon: 1 }),
        ]);
        step();
      }
      const { position, velocity, health, combat } = b.me();
      return {
        ...{ position, velocity, health, ack: b.peer.player!.ack },
        ...{ ammo: combat!.ammo, shots: combat!.shots },
      };
    };
    const normal = play(false);
    expect(normal.shots).toBeGreaterThan(5);
    expect(play(true)).toEqual(normal);
  });
});

describe('a modified client on the real socket', () => {
  const port = 20000 + (process.pid % 20000),
    url = `ws://localhost:${port}/ws`;
  let server: ChildProcess;
  const sockets: WebSocket[] = [];
  beforeAll(async () => {
    server = spawn(
      process.execPath,
      ['--import', 'tsx', 'packages/server/src/index.ts'],
      {
        env: { ...process.env, PORT: `${port}`, DEV_TOOLS: 'true' },
        stdio: ['ignore', 'pipe', 'inherit'],
      },
    );
    await new Promise<void>((ready, fail) => {
      server.stdout!.on('data', () => ready());
      server.once('exit', () => fail(new Error('The server did not start')));
    });
  }, 60000);
  afterAll(() => {
    for (const s of sockets) s.terminate();
    server.kill();
  });
  /** Joins a room of its own; `pong` decides when the server's pings are answered. */
  const client = (pong: (answer: () => void) => void = (answer) => answer()) =>
    new Promise<{
      ws: WebSocket;
      send: (m: ClientMessage) => void;
      messages: ServerMessage[];
      closed: Promise<number>;
    }>((ready, fail) => {
      const ws = new WebSocket(url),
        messages: ServerMessage[] = [],
        send = (m: ClientMessage) => {
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
        },
        closed = new Promise<number>((done) => ws.once('close', done));
      sockets.push(ws);
      ws.once('error', fail);
      ws.once('open', () =>
        send({ type: 'dev-solo', protocol: CONFIG.protocol, name: 'TESTER' }),
      );
      ws.on('message', (raw) => {
        const m = decodeServer(String(raw));
        messages.push(m);
        if (m.type === 'ping') pong(() => send({ type: 'pong', time: m.time }));
        if (m.type === 'welcome') ready({ ws, send, messages, closed });
      });
    });
  const input = (over: object = {}) =>
    JSON.stringify({ type: 'inputs', inputs: [{ ...plain, ...over }] });
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  it('is cut off for malformed, oversized or too many messages, alone', async () => {
    const honest = await client();
    const code = async (attack: (ws: WebSocket) => void) => {
      const c = await client();
      attack(c.ws);
      return c.closed;
    };
    expect(
      await code((ws) => {
        for (const bad of ['{', input({ damage: 100 }), input({ yaw: null })])
          ws.send(bad);
      }),
    ).toBe(1008);
    expect(
      await code((ws) =>
        ws.send(input({ x: '0'.repeat(CONFIG.maxMessageBytes) })),
      ),
    ).toBe(1009);
    expect(
      await code((ws) => {
        for (let i = 0; i <= CONFIG.maxMessagesPerSecond * 2; i++)
          ws.send(input({ seq: i + 1 }));
      }),
    ).toBe(1008);
    const before = honest.messages.length;
    await wait(500);
    expect(honest.ws.readyState).toBe(WebSocket.OPEN);
    expect(honest.messages.length).toBeGreaterThan(before);
  }, 30000);
  it('widens its rewind to the fixed cap at most by holding back pongs', async () => {
    const rewinds = async (delay: number) => {
      const c = await client((answer) => setTimeout(answer, delay));
      c.send({ type: 'dev', action: 'hit-debug', enabled: true });
      c.send({ type: 'dev', action: 'infinite-ammo', enabled: true });
      // Claims to see the start of the match, over four heartbeats.
      const end = Date.now() + 4 * CONFIG.heartbeatMs;
      for (let seq = 1; Date.now() < end; seq++) {
        const buttons = seq % 20 ? 0 : FIRE;
        c.send({
          type: 'inputs',
          inputs: [{ ...plain, seq, view: 0, buttons }],
        });
        await wait(16);
      }
      c.ws.close();
      return c.messages.flatMap((m) =>
        m.type === 'snapshot'
          ? (m.events ?? []).flatMap((e) =>
              e.t === 'debug'
                ? [((e.tick - e.rewindTick) * 1000) / CONFIG.tickRate]
                : [],
            )
          : [],
      );
    };
    const [honest, held] = await Promise.all([rewinds(0), rewinds(1500)]);
    console.log(
      `[combat-cheat] longest rewind: prompt pongs ${Math.max(...honest).toFixed(0)} ms, ` +
        `pongs held back 1.5 s ${Math.max(...held).toFixed(0)} ms`,
    );
    expect(held.length).toBeGreaterThan(10);
    expect(Math.max(...held)).toBeCloseTo(COMBAT.maxRewindMs);
    // Before the first answer (here at once) only the cap applies.
    expect(honest.at(-1)).toBeLessThan(COMBAT.maxRewindMs);
  }, 30000);
});
