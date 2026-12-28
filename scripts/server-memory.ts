/* Server memory measurements, always on server processes this script starts itself.
 *   tsx scripts/server-memory.ts stress [--runs 3] [--warm] [--dev] [--duration 181]
 *   tsx scripts/server-memory.ts cycles [--cycles 12]
 *   tsx scripts/server-memory.ts parts
 *   tsx scripts/server-memory.ts combat
 * Shared options: --root <other checkout> --port 3102 --out <file.json>
 * stress runs the unchanged scripts/bots.ts; its report decides pass or fail. With
 * --combat it runs scripts/combat-stress.ts instead, with the same 100 MB limit.
 * combat measures ticks and traffic while eight operators never stop firing. */
import { build } from 'esbuild';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { cpus, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import v8 from 'node:v8';
import vm from 'node:vm';
import { WebSocket } from 'ws';
import type * as Shared from '../packages/shared/src/index';
import type * as Server from '../packages/server/src/game';
const args = process.argv.slice(2),
  mode = args[0];
const option = (key: string, fallback: string) => {
  const i = args.indexOf(`--${key}`);
  return i < 0 ? fallback : (args[i + 1] ?? fallback);
};
const root = resolve(option('root', '.')),
  port = Number(option('port', '3102')),
  dev = args.includes('--dev'),
  combat = args.includes('--combat'),
  out = option('out', `test-results/server-memory-${mode}.json`);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const round = (n: number, digits = 2) => Number(n.toFixed(digits));
interface Sample {
  seconds: number;
  rss: number;
  heapUsed: number;
  heapTotal: number;
  external: number;
  arrayBuffers: number;
  /** Memory V8 holds for new objects; it grows with garbage, not with live data. */
  young: number;
  scavenges: number;
  resources: Record<string, number>;
}
// Preloaded into the measured server: answers each message with one sample.
const probe = `
import v8 from 'node:v8'; import vm from 'node:vm';
import { PerformanceObserver } from 'node:perf_hooks';
let scavenges = 0;
new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.detail.kind === 1) scavenges++; }).observe({ entryTypes: ['gc'] });
v8.setFlagsFromString('--expose-gc');
const gc = vm.runInNewContext('gc'), mib = (n) => Math.round(n / 10485.76) / 100;
process.on('message', (m) => {
  if (m === 'gc') { gc(); gc(); }
  const u = process.memoryUsage(), resources = {};
  for (const r of process.getActiveResourcesInfo()) resources[r] = (resources[r] ?? 0) + 1;
  process.send({ seconds: Math.round(process.uptime()), rss: mib(u.rss), heapUsed: mib(u.heapUsed),
    heapTotal: mib(u.heapTotal), external: mib(u.external), arrayBuffers: mib(u.arrayBuffers),
    young: mib(v8.getHeapSpaceStatistics().find((s) => s.space_name === 'new_space').physical_space_size),
    scavenges, resources });
});
process.channel.unref();`;
class TestServer {
  private constructor(
    private child: ChildProcess,
    private folder: string,
  ) {}
  static async start(env: Record<string, string> = {}) {
    const folder = await mkdtemp(join(tmpdir(), 'server-memory-')),
      bundle = join(folder, 'server.mjs');
    if (!dev)
      await build({
        entryPoints: [join(root, 'packages/server/src/index.ts')],
        bundle: true,
        platform: 'node',
        format: 'esm',
        external: ['bufferutil', 'utf-8-validate'],
        banner: {
          js: "import{createRequire}from'node:module';const require=createRequire(import.meta.url);",
        },
        outfile: bundle,
      });
    const child = spawn(
      process.execPath,
      [
        '--import',
        `data:text/javascript,${encodeURIComponent(probe)}`,
        ...(dev
          ? ['--import', 'tsx', 'packages/server/src/dev-entry.ts']
          : [bundle]),
      ],
      {
        cwd: root,
        env: { ...process.env, PORT: String(port), ...env },
        stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
      },
    );
    await new Promise<void>((ready, fail) => {
      child.stdout!.on('data', (d) => {
        if (String(d).includes('listening')) ready();
      });
      child.once('exit', () => fail(new Error('The server did not start')));
    });
    return new TestServer(child, folder);
  }
  sample(kind: 'now' | 'gc' = 'now') {
    return new Promise<Sample>((done) => {
      this.child.once('message', (m) => done(m as Sample));
      this.child.send(kind);
    });
  }
  async stop() {
    const gone = new Promise((r) => this.child.once('exit', r));
    this.child.kill();
    await gone;
    await rm(this.folder, { recursive: true, force: true });
  }
}
async function bots(server: TestServer, report: string) {
  const samples: Sample[] = [];
  const child = spawn(
    process.execPath,
    [
      ...['--import', 'tsx'],
      `scripts/${combat ? 'combat-stress' : 'bots'}.ts`,
      ...['--count', '8', '--chaos'],
      ...['--lag', '150', '--loss', '3', '--report', report],
      ...['--duration', option('duration', '181')],
      ...['--url', `ws://localhost:${port}/ws`],
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  let running = true;
  const finished = new Promise((r) => child.once('exit', r)).then(() => {
    running = false;
  });
  while (running) {
    samples.push(await server.sample());
    await Promise.race([finished, wait(5000)]);
  }
  const text = await readFile(`test-results/${report}.json`, 'utf8');
  const result = JSON.parse(text) as {
    pass: boolean;
    server?: { memoryMiB: number[] };
  };
  // bots.ts has this limit itself: from the start of the match to its end.
  const memory = result.server?.memoryMiB;
  if (!memory) return { report: result, samples };
  const growth = round(memory.at(-1)! - memory[0]!);
  if (growth >= 100) result.pass = false;
  return { report: result, growth, samples };
}
async function stress() {
  const runs = [];
  for (let i = 0; i < Number(option('runs', '3')); i++) {
    const server = await TestServer.start(
      combat ? { DEV_TOOLS: 'true', MATCH_MS: '3600000' } : {},
    );
    const started = await server.sample();
    // V8 gives start-up memory back after a few idle seconds. Starting the bots after
    // that gives the lowest first sample, so the hardest version of the growth check.
    await wait(12000);
    const idle = await server.sample();
    const cold = await bots(server, `server-memory-${port}`);
    const warm = args.includes('--warm')
      ? await bots(server, `server-memory-${port}`)
      : undefined;
    const live = await server.sample('gc');
    await server.stop();
    runs.push({ started, idle, cold, warm, live });
    console.log(i + 1, cold.report, warm?.report ?? '', live, cold.growth);
  }
  return {
    pass: runs.every(
      (r) => r.cold.report.pass && (r.warm?.report.pass ?? true),
    ),
    runs,
  };
}
/** One lightweight client: joins, readies up, plays and can drop and resume. */
class Client {
  ws!: WebSocket;
  token = '';
  phase = '';
  code = '';
  seq = 0;
  snapshots = 0;
  resumed = 0;
  constructor(private name: string) {}
  open(first: object) {
    this.ws = new WebSocket(`ws://localhost:${port}/ws`);
    this.ws.on('open', () => this.send(first));
    this.ws.on('message', (raw) => {
      const m = JSON.parse(String(raw)) as Shared.ServerMessage;
      if (m.type === 'ping') this.send({ type: 'pong', time: m.time });
      if (m.type === 'welcome') {
        if (this.token) this.resumed++;
        this.token = m.token;
        this.code = m.room.code;
        this.seq = m.seq;
      }
      if (m.type === 'welcome' || m.type === 'room') this.phase = m.room.phase;
      if (m.type === 'snapshot') this.snapshots++;
      if (m.type === 'error') throw new Error(m.message);
    });
  }
  send(m: object) {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }
  enter(protocol: number, code?: string) {
    const { name } = this;
    this.open(
      code
        ? { type: 'join', protocol, code, name }
        : { type: 'create', protocol, name },
    );
  }
  drop(protocol: number) {
    this.ws.terminate();
    return wait(100).then(() =>
      this.open({
        type: 'resume',
        protocol,
        code: this.code,
        token: this.token,
      }),
    );
  }
  input() {
    if (this.phase !== 'PLAYING') return;
    const seq = ++this.seq;
    this.send({
      type: 'inputs',
      inputs: [
        {
          ...{ seq, tick: seq, x: Math.sin(seq / 75), z: Math.cos(seq / 90) },
          ...{ yaw: seq / 100, pitch: 0 },
          buttons: seq % 60 === 0 ? 1 : 0,
        },
      ],
    });
  }
}
async function until(test: () => boolean, what: string) {
  for (let i = 0; !test(); i++) {
    if (i > 400) throw new Error(`Timed out: ${what}`);
    await wait(50);
  }
}
async function health() {
  const r = await fetch(`http://localhost:${port}/health`);
  return (await r.json()) as { rooms: number };
}
async function cycles() {
  const { CONFIG } = await load();
  const server = await TestServer.start({
    COUNTDOWN_MS: '200',
    EMPTY_ROOM_MS: '500',
    RECONNECT_MS: '1500',
  });
  const start = await server.sample('gc'),
    done = [];
  for (let n = 0; n < Number(option('cycles', '12')); n++) {
    const team = Array.from({ length: 8 }, (_, i) => new Client(`Op ${i}`));
    team[0]!.enter(CONFIG.protocol);
    await until(() => !!team[0]!.code, 'create');
    for (const c of team.slice(1)) c.enter(CONFIG.protocol, team[0]!.code);
    await until(() => team.every((c) => c.token), 'join');
    for (const c of team) c.send({ type: 'ready', ready: true });
    await wait(200);
    team[0]!.send({ type: 'start' });
    await until(() => team.every((c) => c.phase === 'PLAYING'), 'start');
    const clock = setInterval(() => team.forEach((c) => c.input()), 1000 / 60);
    await wait(2500);
    await Promise.all(team.slice(0, 4).map((c) => c.drop(CONFIG.protocol)));
    await until(() => team.slice(0, 4).every((c) => c.resumed === 1), 'resume');
    await wait(2500);
    const playing = await server.sample('gc');
    clearInterval(clock);
    // Half leave properly; the other half vanish and must expire by themselves.
    team.forEach((c, i) => (i % 2 ? c.send({ type: 'leave' }) : 0));
    await wait(100);
    for (const c of team) c.ws.terminate();
    for (let i = 0; (await health()).rooms; i++) {
      if (i > 100) throw new Error('The empty room was never removed');
      await wait(100);
    }
    const empty = await server.sample('gc');
    done.push({ cycle: n + 1, playing, empty });
    console.log(n + 1, 'playing', playing.heapUsed, 'empty', empty.heapUsed);
  }
  await server.stop();
  // The first cycles compile code; growth after them would be a leak.
  const first = done[Math.floor(done.length / 2)]!.empty,
    last = done.at(-1)!.empty;
  const lateGrowth = round(last.heapUsed - first.heapUsed);
  return {
    pass:
      lateGrowth < 1 &&
      JSON.stringify(first.resources) === JSON.stringify(last.resources),
    lateGrowth,
    start,
    cycles: done,
  };
}
const load = async () =>
  (await import(
    pathToFileURL(
      createRequire(join(root, 'packages/server/package.json')).resolve(
        '@leviathan/shared',
      ),
    ).href
  )) as typeof Shared;
const stats = (all: number[]) => {
  const sorted = [...all].sort((a, b) => a - b);
  return {
    mean: round(all.reduce((a, b) => a + b, 0) / all.length, 4),
    p99: round(sorted[Math.floor(all.length * 0.99)]!, 4),
    max: round(sorted.at(-1)!, 4),
  };
};
/** What each piece keeps alive, and what a tick costs, inside this process. */
async function parts() {
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc') as () => void;
  const heap = () => {
    gc();
    gc();
    return process.memoryUsage().heapUsed / 1048576;
  };
  let mark = heap();
  const cost = () => {
    const now = heap(),
      used = now - mark;
    mark = now;
    return round(used, 3);
  };
  const live: Record<string, number> = {};
  const shared = await load();
  const { Game } = (await import(
    pathToFileURL(join(root, 'packages/server/src/game.ts')).href
  )) as typeof Server;
  live.modulesAndLevels = cost();
  const level = shared.getLevel();
  shared.levelWorld(level);
  live.collisionIndex = cost();
  if ('dropVisuals' in shared) {
    shared.dropVisuals();
    live.dropVisuals = cost();
  }
  const game = new Game({ countdownMs: 0, matchMs: 1e9 });
  const bytes = { sent: 0 };
  const peer = (id: string): Server.Peer => ({
    id,
    send: (m, wire?: string) => {
      bytes.sent += (wire ?? shared.encode(m)).length;
    },
    close: () => {},
  });
  const hello = { protocol: shared.CONFIG.protocol, name: 'Op' };
  const ROOMS = 100,
    hosts = Array.from({ length: ROOMS }, (_, i) => peer(`h${i}`));
  for (const h of hosts) game.handle(h, { type: 'create', ...hello });
  live.lobbyRoomWithOnePlayer = round(cost() / ROOMS, 4);
  const team = hosts.map((h) =>
    Array.from({ length: 7 }, (_, i) => {
      const p = peer(`${h.id}-${i}`);
      game.handle(p, { type: 'join', code: h.room!.code, ...hello });
      return p;
    }),
  );
  live.extraPlayer = round(cost() / ROOMS / 7, 4);
  for (const h of hosts) game.begin(h.room!);
  live.combatWorldOfRoom = round(cost() / ROOMS, 4);
  // One room plays on with eight operators; the rest leave.
  for (const [i, h] of hosts.entries())
    if (i) for (const p of [h, ...team[i]!]) game.handle(p, { type: 'leave' });
  game.rooms = new Map([[hosts[0]!.room!.code, hosts[0]!.room!]]);
  cost();
  const room = hosts[0]!.room!,
    peers = [hosts[0]!, ...team[0]!];
  const steps: number[] = [],
    sends: number[] = [];
  const play = (ticks: number, log: boolean) => {
    for (let t = 0; t < ticks; t++) {
      for (const [i, p] of peers.entries()) {
        const seq = p.player!.received + 1;
        game.handle(p, {
          type: 'inputs',
          inputs: [
            { ...shared.traversalInput(seq, i / 8), seq, tick: game.tick },
          ],
        });
      }
      let from = performance.now();
      game.step();
      if (log) steps.push(performance.now() - from);
      if (t % 2) continue;
      from = performance.now();
      game.sendSnapshots(room);
      if (log) sends.push(performance.now() - from);
    }
  };
  play(600, false);
  live.playingRoomWithHistory = cost();
  bytes.sent = 0;
  play(18000, true);
  live.growthOver18000Ticks = cost();
  const step = stats(steps),
    send = stats(sends);
  return {
    pass: step.mean + send.mean / 2 < 1,
    liveMiB: live,
    stepMs: step,
    snapshotMs: send,
    snapshotBytes: Math.round(bytes.sent / sends.length / 8),
  };
}
/** Eight operators who never stop firing, among 16 moving dummies. */
async function firefight() {
  const shared = await load();
  const { Game } = (await import(
    pathToFileURL(join(root, 'packages/server/src/game.ts')).href
  )) as typeof Server;
  shared.dropVisuals();
  const report: Record<string, unknown> = {};
  let pass = true;
  // At a target they stop running, so one more case fires along a run through the level.
  for (const [name, weapon, fires, aims] of [
    ['riveter at targets', 1, true, true],
    ['breaker at targets', 2, true, true],
    ['kestrel at targets', 0, true, true],
    ['aiming only', 1, false, true],
    ['riveter while running', 1, true, false],
    ['running only', 1, false, false],
  ] as const) {
    let clock = 0,
      bytes = 0;
    const game = new Game(
      { devTools: true, countdownMs: 0, matchMs: 1e9 },
      () => clock,
    );
    const peers = Array.from({ length: 8 }, (_, i): Server.Peer => ({
      id: `${i}`,
      send: (m, wire?: string) => {
        bytes += (wire ?? shared.encode(m)).length;
      },
      close: () => {},
    }));
    const hello = { protocol: shared.CONFIG.protocol, name: 'Op' };
    for (const p of peers)
      game.handle(
        p,
        p === peers[0]
          ? { type: 'create', ...hello }
          : { type: 'join', code: peers[0]!.room!.code, ...hello },
      );
    const room = peers[0]!.room!,
      dev = (m: object) =>
        game.handle(peers[0]!, { type: 'dev', ...m } as Shared.ClientMessage);
    game.begin(room);
    clock++;
    game.step();
    dev({ action: 'damage-scale', value: 0.001 });
    for (const action of ['infinite-ammo', 'friendly-fire', 'moving-dummies'])
      dev({ action, enabled: true });
    for (const count of [5, 5, 5, 1]) dev({ action: 'spawn-range', count });
    const steps: number[] = [],
      sends: number[] = [];
    let shots = 0;
    for (let t = 0; t < 600 + 7200; t++) {
      clock += 1000 / 60;
      for (const [i, p] of peers.entries()) {
        const seq = p.player!.received + 1,
          input = {
            ...shared.traversalInput(seq, i / 8),
            seq,
            tick: game.tick,
          };
        Object.assign(input, { weapon, view: game.tick - 9.5 });
        // Held, for the automatic; pressed again and again, for the others.
        if (fires && (weapon === 1 || seq % 4 < 2))
          input.buttons |= shared.FIRE_BUTTON.fire;
        if (aims) {
          const me = p.player!.entity.position,
            at = room.robots[i % room.robots.length]!.position,
            dx = at.x - me.x,
            dz = at.z - me.z;
          Object.assign(input, {
            yaw: Math.atan2(-dx, -dz),
            pitch: Math.atan2(at.y - me.y - 0.6, Math.hypot(dx, dz)),
          });
        }
        game.handle(p, { type: 'inputs', inputs: [input] });
      }
      if (t === 600) {
        bytes = 0;
        shots = room.combat!.stats.shots;
      }
      let from = performance.now();
      game.step();
      if (t >= 600) steps.push(performance.now() - from);
      if (t % 2) continue;
      from = performance.now();
      game.sendSnapshots(room);
      if (t >= 600) sends.push(performance.now() - from);
    }
    const stepMs = stats(steps),
      snapshotMs = stats(sends);
    pass &&= stepMs.mean + snapshotMs.mean / 2 < 1;
    report[name] = {
      ...{ stepMs, snapshotMs },
      shotsPerSecond: round((room.combat!.stats.shots - shots) / 120, 1),
      hitsPerShot: round(
        room.combat!.stats.hits / Math.max(1, room.combat!.stats.shots),
      ),
      bytesPerSecondPerClient: Math.round(bytes / 8 / 120),
    };
  }
  return { pass, ...report };
}
const run = { stress, cycles, parts, combat: firefight }[mode ?? ''];
if (!run) throw new Error('Say stress, cycles, parts or combat');
const result = await run();
const { runs, cycles: list, ...summary } = result as Record<string, unknown>;
void runs;
void list;
console.log(JSON.stringify(summary, null, 2));
await mkdir(dirname(out), { recursive: true });
await writeFile(
  out,
  JSON.stringify(
    {
      mode,
      server: dev ? 'dev entry (tsx)' : 'production bundle',
      node: process.version,
      cpu: cpus()[0]?.model,
      unit: 'MiB unless named otherwise',
      ...result,
    },
    null,
    1,
  ),
);
process.exit(result.pass ? 0 : 1);
