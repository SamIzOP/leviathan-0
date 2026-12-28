/** Combat under load: real protocol clients that move, wall-run, fire, reload, switch
 * and reconnect with simulated latency and loss, while every message is checked.
 *   npx tsx scripts/combat-stress.ts --url ws://localhost:3000/ws --count 8 --duration 300
 * Also --lag (150 ms round trip), --loss (3 %), --jitter (0 ms), --drop (seconds between
 * forced disconnects, 7) and --report (file name in test-results).
 * Start the server with DEV_TOOLS=true: friendly fire and dummies need it. Start it
 * fresh for the first run and repeat on the same process for the warmed figures. */
import { mkdir, writeFile } from 'node:fs/promises';
import { WebSocket } from 'ws';
import {
  ACTION,
  BUTTON,
  FIRE_BUTTON,
  MOVE,
  RELOAD_KIND,
  STATUS,
  clearLine,
  combatMatches,
  combatRules,
  eyeOf,
  missionLevel,
  predictionMatches,
  stepCombatant,
  type CombatState,
  type Entity,
  type Input,
  type ServerMessage,
} from '@leviathan/shared';
import { BotClient, health, Session } from './bot-client';
import {
  facing,
  nearest,
  walk,
  wallChain,
  wallRuns,
  type Point,
  type Step,
} from './level-nav';
const args = process.argv.slice(2),
  option = (key: string, fallback: string) => {
    const i = args.indexOf(`--${key}`);
    return i < 0 ? fallback : (args[i + 1] ?? fallback);
  },
  count = Number(option('count', '8')),
  duration = Number(option('duration', '300')),
  url = option('url', 'ws://localhost:3000/ws');
const RIFLE = 1,
  SCATTERGUN = 2,
  SIDEARM = 0,
  /** Seconds without triggers or chaos at the end, so nothing is still in flight. */
  DRAIN = 4,
  /** Seconds between forced disconnects. */
  every = Number(option('drop', '7'));
const dead = (e: Entity) => !!((e.status ?? 0) & STATUS.dead),
  at = (e: Entity): Point => [e.position.x, e.position.z],
  distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// The circuit: a few wall-runs close to each other and the ways between them. Routes
// are planned before anyone connects, because a search would stall every client.
const level = missionLevel(0),
  rules = combatRules();
const walls = (() => {
  const all = wallRuns(level),
    out = [nearest(level, level.spawns[0]!.position, all)];
  while (out.length < 4) {
    const from = out.at(-1)!.start,
      rest = all.filter((w) =>
        out.every((o) => distance(o.start, w.start) > 25),
      );
    if (!rest.length) break;
    out.push(nearest(level, { x: from[0], y: 0, z: from[1] }, rest));
  }
  return out;
})();
const spawnRoutes = new Map<string, Point[]>();
for (const { position: p } of level.spawns) {
  const key = `${p.x},${p.z}`;
  if (!spawnRoutes.has(key))
    spawnRoutes.set(key, walk(level, [p.x, p.z], walls[0]!.start) ?? []);
}
const spawnRoute = (e: Entity) => {
  let best: Point[] | undefined,
    closest = 6;
  for (const [key, route] of spawnRoutes) {
    const d = distance(at(e), key.split(',').map(Number) as [number, number]);
    if (d < closest) [best, closest] = [route, d];
  }
  return best;
};

/** What all clients together know about the match. */
class Match extends Session {
  devTools = false;
  firing = true;
  /** Every shot and hit by its id, as sent: all clients must be told the same. */
  events = new Map<string, string>();
  shotWeapons = new Map<string, number>();
  predictedWeapons = new Map<string, number>();
  /** Last tick an operator's ammunition was replaced by the server. */
  resupplied = new Map<string, number>();
  damage = 0;
  kills = 0;
  problems = {
    duplicateEvents: 0,
    conflictingEvents: 0,
    hitsWithoutShot: 0,
    healthMismatches: 0,
  };
  private vitals = new Map<string, number>();
  private vitalsTick = 0;
  /** Health may only change by the damage that was announced. Once per tick. */
  checkHealth(m: Extract<ServerMessage, { type: 'snapshot' }>, step: number) {
    if (m.tick <= this.vitalsTick) return;
    const consecutive = m.tick - this.vitalsTick === step,
      lost = new Map<string, { amount: number; hits: number }>(),
      respawned = new Set<string>();
    for (const e of m.events ?? []) {
      if (e.t === 'respawn') respawned.add(e.player);
      if (e.t !== 'hit') continue;
      const l = lost.get(e.target) ?? { amount: 0, hits: 0 };
      l.amount += e.amount;
      l.hits++;
      lost.set(e.target, l);
      this.damage += e.amount;
      if (e.kill) this.kills++;
    }
    const next = new Map<string, number>();
    for (const e of m.entities) {
      if (e.type !== 'player' && e.type !== 'robot') continue;
      next.set(e.id, e.health);
      const before = this.vitals.get(e.id);
      if (!consecutive || !before || respawned.has(e.id)) continue;
      const l = lost.get(e.id) ?? { amount: 0, hits: 0 };
      // Announced amounts are rounded to 0.1.
      if (
        Math.abs(Math.max(0, before - l.amount) - e.health) >
        0.051 * l.hits + 1e-6
      )
        this.problems.healthMismatches++;
      if (e.health < 0) this.problems.healthMismatches++;
    }
    this.vitals = next;
    this.vitalsTick = m.tick;
  }
}

class Fighter extends BotClient {
  declare session: Match;
  /** Predicted states by input sequence, compared with the server's answers. */
  history = new Map<number, Entity>();
  modes = new Set<string>();
  reloads = new Set<number>();
  gaps: number[] = [];
  /** Shot number the server has reached for this operator. */
  fired = 0;
  matched = 0;
  movementCorrections = 0;
  combatCorrections: Record<string, number> = {};
  ammoMismatches = 0;
  ammoLeaks = 0;
  actionMismatches = 0;
  private heard = new Set<string>();
  private joining = true;
  private rejoined = false;
  private lastArrival = 0;
  private lastTick = 0;
  private account?: { rounds: number; shots: number };
  // Course
  private wall = 0;
  private route: Point[] = [];
  private chain?: { steps: Step[]; index: number; ticks: number };
  private rest = 0;
  private progress = { best: Infinity, since: 0 };
  private lost = true;

  protected override received(m: ServerMessage) {
    const { session } = this;
    if (m.type === 'hello') session.devTools = m.devTools;
    if (m.type === 'welcome') {
      this.joining = this.rejoined = true;
      this.lastArrival = 0;
    }
    if (m.type !== 'snapshot') return;
    const now = performance.now();
    if (this.lastArrival) this.gaps.push(now - this.lastArrival);
    this.lastArrival = now;
    if (m.combat) this.fired = m.combat.shots;
    for (const e of m.events ?? []) {
      if (e.t === 'pickup' || e.t === 'respawn')
        session.resupplied.set(e.player, m.tick);
      if (e.t !== 'shot' && e.t !== 'hit') continue;
      const key = e.t === 'shot' ? `shot ${e.shooter}:${e.seq}` : `hit ${e.id}`,
        wire = JSON.stringify(e),
        known = session.events.get(key);
      if (this.heard.has(key)) session.problems.duplicateEvents++;
      this.heard.add(key);
      if (known === undefined) session.events.set(key, wire);
      else if (known !== wire) session.problems.conflictingEvents++;
      if (e.t === 'shot')
        session.shotWeapons.set(`${e.shooter}:${e.seq}`, e.weapon);
      else if (
        typeof e.cause === 'number' &&
        !session.shotWeapons.has(e.id.slice(0, e.id.lastIndexOf(':')))
      )
        session.problems.hitsWithoutShot++;
    }
    // The snapshot sent on joining may fall between two broadcasts.
    if (!this.joining && this.playing)
      session.checkHealth(m, Math.round(this.tickRate / this.snapshotRate));
    this.joining = false;
  }

  protected override step(state: Entity, input: Input): Entity {
    if (dead(state)) return state;
    const out = stepCombatant(
      state,
      input,
      1 / this.tickRate,
      this.world,
      MOVE,
      rules,
    );
    for (const s of out.shots)
      this.session.predictedWeapons.set(`${this.id}:${s.seq}`, s.weapon);
    this.modes.add(out.entity.move?.mode ?? 'GROUND');
    this.reloads.add(out.entity.combat?.reloadKind ?? 0);
    this.history.set(input.seq, out.entity);
    return out.entity;
  }

  /** The game client's rule: keep the prediction only if every field agrees. */
  protected override reconcile(authoritative: Entity, ack: number) {
    const { combat } = authoritative,
      local = this.history.get(ack),
      resupplied = (this.session.resupplied.get(this.id) ?? 0) > this.lastTick;
    this.lastTick = this.tick;
    this.pending = this.pending.filter((i) => i.seq > ack);
    for (const seq of this.history.keys())
      if (seq <= ack) this.history.delete(seq);
    if (!this.playing || !combat || dead(authoritative)) {
      this.state = authoritative;
      this.history.clear();
      this.account = undefined;
      this.lost = true;
      return;
    }
    if (
      !!((authoritative.action ?? 0) & ACTION.reload) !== combat.reload > 0 ||
      authoritative.slot !== combat.slot
    )
      this.actionMismatches++;
    this.audit(combat, resupplied);
    if (local?.combat && !resupplied) {
      const moved = !predictionMatches(local, authoritative),
        ammo = local.combat.ammo.some(
          (a, i) =>
            a.mag !== combat.ammo[i]!.mag ||
            a.reserve !== combat.ammo[i]!.reserve,
        );
      if (ammo) this.ammoMismatches++;
      if (!moved && combatMatches(local.combat, combat)) {
        this.matched++;
        // After a reconnect the inputs in flight are gone, so replay even then.
        if (!this.rejoined) {
          const { health: hp, status } = authoritative;
          this.state = { ...this.state, health: hp, status };
          return;
        }
      } else if (moved) this.movementCorrections++;
      else
        for (const key of Object.keys(combat) as (keyof CombatState)[])
          if (key !== 'ammo' && combat[key] !== local.combat[key])
            this.combatCorrections[key] =
              (this.combatCorrections[key] ?? 0) + 1;
    }
    this.history.clear();
    const state = this.pending.reduce((s, i) => this.step(s, i), authoritative);
    if (local && !resupplied && !this.rejoined) this.miss(state);
    this.rejoined = false;
    this.state = state;
  }

  /** Rounds leave an operator's pockets one per shot and in no other way. */
  private audit(c: CombatState, resupplied: boolean) {
    const rounds = c.ammo.reduce((n, a) => n + a.mag + a.reserve, 0),
      before = this.account;
    if (
      c.ammo.some(
        (a, i) =>
          a.mag < 0 || a.reserve < 0 || a.mag > rules.table[i]!.magazine,
      ) ||
      (before &&
        !resupplied &&
        before.rounds - rounds !== c.shots - before.shots)
    )
      this.ammoLeaks++;
    this.account = { rounds, shots: c.shots };
  }

  protected override input() {
    const { seq, tick, state } = this,
      idle = { tick, view: tick, x: 0, z: 0, buttons: 0 };
    if (dead(state))
      return { ...idle, yaw: state.yaw, pitch: 0, weapon: state.slot ?? 0 };
    const weapon = this.trigger(seq + this.index * 97),
      move = this.course();
    let { x, z, yaw } = move,
      pitch = 0;
    // Off the wall-run course, look at the nearest target in sight and strafe.
    const target = !this.chain && this.target();
    if (target) {
      const eye = eyeOf(state),
        dx = target.position.x - eye.x,
        dz = target.position.z - eye.z,
        // A slow drift across the target, so fights last and some shots miss.
        drift = Math.sin(seq / 23 + this.index) * 0.035;
      const look = facing(dx, dz) + drift,
        turn = yaw - look;
      [x, z] = [
        x * Math.cos(turn) - z * Math.sin(turn),
        x * Math.sin(turn) + z * Math.cos(turn),
      ];
      yaw = look;
      pitch = Math.atan2(target.position.y + 1.1 - eye.y, Math.hypot(dx, dz));
    }
    return {
      tick,
      view: tick,
      x,
      z,
      yaw,
      pitch,
      weapon: weapon.slot,
      buttons: move.buttons | (this.session.firing ? weapon.buttons : 0),
    };
  }

  /** A 15 s drill: rifle bursts and a full reload, the scattergun with an interrupted
   * shell reload, the sidearm, and a reload cancelled by switching. */
  private trigger(seq: number) {
    const t = seq % 900,
      { fire, ads, reload } = FIRE_BUTTON,
      tap = (every: number) => (t % every < 2 ? fire : 0);
    if (t < 380)
      return {
        slot: RIFLE,
        buttons:
          (t < 260 ? fire : 0) |
          (t > 120 && t < 260 ? ads : 0) |
          (t >= 270 && t < 274 ? reload : 0),
      };
    if (t < 760)
      return {
        slot: SCATTERGUN,
        buttons:
          t < 600
            ? tap(45)
            : (t < 604 || (t > 720 && t < 724) ? reload : 0) |
              (t > 690 && t < 694 ? fire : 0),
      };
    return {
      slot: SIDEARM,
      buttons: (t < 885 ? tap(14) | ads : 0) | (t >= 890 ? reload : 0),
    };
  }

  private target() {
    const eye = eyeOf(this.state);
    let best: Entity | undefined,
      closest = 45;
    for (const e of this.snapshot?.entities ?? []) {
      if ((e.type !== 'player' && e.type !== 'robot') || e.id === this.id)
        continue;
      const d = Math.hypot(e.position.x - eye.x, e.position.z - eye.z);
      if (dead(e) || d > closest || d < 1) continue;
      const chest = { ...e.position, y: e.position.y + 1.1 };
      if (clearLine(this.world, eye, chest)) [best, closest] = [e, d];
    }
    return best;
  }

  /** Runs from wall to wall and wall-runs each one, as movement input. */
  private course() {
    const s = this.state,
      m = s.move,
      wall = walls[this.wall]!;
    if (this.lost) {
      // Spawned, respawned or adopted: start the circuit from here.
      this.lost = false;
      this.chain = undefined;
      const known = spawnRoute(s);
      if (known) this.wall = 0;
      this.plan(known ?? walk(level, at(s), wall.start));
    }
    if (this.chain) {
      const { steps } = this.chain,
        now = steps[this.chain.index]!;
      if (this.chain.ticks >= now.max || (m && reached(now.until, s))) {
        this.chain.index++;
        this.chain.ticks = 0;
      }
      const step = steps[this.chain.index];
      if (step) {
        this.chain.ticks++;
        const { x = 0, z = 0, yaw = 0, buttons = 0 } = step.input;
        return { x, z, yaw, buttons };
      }
      this.chain = undefined;
      this.wall = (this.wall + 1) % walls.length;
      this.plan(walk(level, at(s), walls[this.wall]!.start));
    }
    const next = this.route[0];
    if (!next) {
      // At the start of the run-up: stand still, face the wall, go.
      if (this.rest++ < 24) return { x: 0, z: 0, yaw: wall.yaw, buttons: 0 };
      this.rest = 0;
      this.chain = {
        steps: wallChain(wall.yaw, wall.side),
        index: 0,
        ticks: 0,
      };
      return { x: 0, z: 1, yaw: wall.yaw, buttons: BUTTON.sprint };
    }
    const left = distance(at(s), next),
      yaw = facing(next[0] - s.position.x, next[1] - s.position.z);
    if (left < 0.6) {
      this.route.shift();
      this.progress = { best: Infinity, since: this.seq };
    } else if (left < this.progress.best - 0.5)
      this.progress = { best: left, since: this.seq };
    else if (this.seq - this.progress.since > 150) {
      // Knocked off the route: look for another way, and jump out if there is none.
      this.progress = { best: Infinity, since: this.seq };
      const again = walk(level, at(s), wall.start);
      if (again) this.route = again;
      else return { x: 1, z: 1, yaw: yaw + 2, buttons: BUTTON.jump };
    }
    const t = this.seq % 210,
      room = left > 9;
    return {
      x: 0,
      z: 1,
      yaw,
      buttons:
        (left > 2.5 ? BUTTON.sprint : 0) |
        (room && t < 30 ? BUTTON.crouch : 0) |
        ((room && t >= 100 && t < 104) || (t >= 118 && t < 122 && room)
          ? BUTTON.jump
          : 0),
    };
  }
  private plan(route?: Point[]) {
    this.route = [...(route ?? [])];
    this.progress = { best: Infinity, since: this.seq };
    this.rest = 0;
  }
}
type Condition = (s: Entity, m: Entity['move']) => boolean;
const conditions = new Map<string, Condition>();
function reached(until: string, s: Entity) {
  let test = conditions.get(until);
  if (!test) {
    test = new Function('s', 'm', `return ${until}`) as Condition;
    conditions.set(until, test);
  }
  return test(s, s.move);
}

/** A stranger that sends malformed combat input must be thrown out. */
const rejectsMalformed = () =>
  new Promise<boolean>((resolve) => {
    const ws = new WebSocket(url),
      input = { seq: 1, tick: 0, x: 0, z: 1, yaw: 0, pitch: 0, buttons: 8 };
    ws.on('open', () => {
      for (const bad of [
        { ...input, weapon: 99 },
        { ...input, buttons: 4096 },
        { ...input, yaw: null },
        { ...input, damage: 100 },
      ])
        ws.send(JSON.stringify({ type: 'inputs', inputs: [bad] }));
    });
    ws.on('close', (code) => resolve(code === 1008));
    ws.on('error', () => resolve(false));
    setTimeout(() => {
      resolve(false);
      ws.terminate();
    }, 5000).unref();
  });

const match = new Match(
  url,
  count,
  Number(option('lag', '150')),
  Number(option('loss', '3')),
  Number(option('jitter', '0')),
);
const before = await health(url),
  bots: Fighter[] = [];
for (let i = 0; i < count; i++) {
  const bot = new Fighter(i, match);
  bots.push(bot);
  await bot.join();
}
const host = bots[0]!;
for (let i = 0; host.room?.phase !== 'PLAYING' && i < 300; i++)
  await new Promise((r) => setTimeout(r, 100));
if (host.room?.phase !== 'PLAYING')
  throw new Error(match.failure || 'The match did not start');
console.log(
  `Room ${match.code}: ${count} clients, ${duration} s, ${match.lag} ms RTT, ${match.loss} % loss, server up ${Math.round(before.uptime)} s`,
);
if (match.devTools)
  host.send({ type: 'dev', action: 'friendly-fire', enabled: true });
else console.log('Development tools are off: nothing can be damaged.');
const started = performance.now(),
  seconds = () => (performance.now() - started) / 1000,
  first = await health(url),
  memory: number[] = [first.memory];
let last = first,
  dropped = 0,
  nextDrop = every,
  nextTargets = 3,
  nextSample = 10;
while (seconds() < duration && !match.failure) {
  await new Promise((r) => setTimeout(r, 250));
  const t = seconds(),
    ending = t > duration - DRAIN;
  match.firing = !ending;
  if (t >= nextDrop && !ending) {
    nextDrop += every;
    const victim = bots[dropped % count]!;
    if (victim.ws?.readyState === WebSocket.OPEN) {
      victim.ws.terminate();
      dropped++;
    }
  }
  if (t >= nextTargets && !ending && match.devTools) {
    nextTargets += 15;
    host.send({ type: 'dev', action: 'clear-dummies' });
    host.send({ type: 'dev', action: 'spawn-range', count: 5 });
  }
  if (t >= nextSample) {
    nextSample += 10;
    last = await health(url);
    memory.push(last.memory);
    console.log(
      JSON.stringify({
        seconds: Math.round(t),
        memoryMiB: Math.round(last.memory / 1048576),
        shots: match.shotWeapons.size,
        damage: Math.round(match.damage),
        kills: match.kills,
        reconnects: match.reconnects,
        ...match.problems,
      }),
    );
  }
}
const malformedRejected = await rejectsMalformed();
last = await health(url);
const played = seconds();
for (const b of bots) b.stop();

const sum = (f: (b: Fighter) => number) => bots.reduce((n, b) => n + f(b), 0),
  quantile = (list: number[], q: number) => {
    const sorted = [...list].sort((a, b) => a - b);
    return +(sorted[Math.floor(q * (sorted.length - 1))] ?? 0).toFixed(3);
  },
  mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length,
  mib = (bytes: number) => +(bytes / 1048576).toFixed(1);
const fired = sum((b) => b.fired),
  accepted = match.shotWeapons.size,
  errors = bots.flatMap((b) => b.errors),
  gaps = bots.flatMap((b) => b.gaps),
  // The heap grows to its working size first, so the first third is warm-up.
  third = Math.ceil(memory.length / 3),
  growth = mean(memory.slice(-third)) - mean(memory.slice(third, 2 * third)),
  byWeapon = [...match.shotWeapons.values()].reduce<Record<string, number>>(
    (all, slot) => {
      const id = rules.table[slot]!.id;
      all[id] = (all[id] ?? 0) + 1;
      return all;
    },
    {},
  ),
  modes = [...new Set(bots.flatMap((b) => [...b.modes]))],
  reloads = new Set(bots.flatMap((b) => [...b.reloads])),
  combatCorrections: Record<string, number> = {};
for (const b of bots)
  for (const [key, n] of Object.entries(b.combatCorrections))
    combatCorrections[key] = (combatCorrections[key] ?? 0) + n;
const report = {
  date: new Date().toISOString(),
  clients: count,
  seconds: +played.toFixed(1),
  roundTripMs: match.lag,
  lossPercent: match.loss,
  jitterMs: match.jitter,
  serverUptimeAtStart: Math.round(before.uptime),
  shots: {
    fired,
    accepted,
    rejected: fired - accepted,
    byWeapon,
    wrongWeapon: [...match.shotWeapons].filter(
      ([key, slot]) => (match.predictedWeapons.get(key) ?? slot) !== slot,
    ).length,
    unpredicted: [...match.shotWeapons.keys()].filter(
      (key) => !match.predictedWeapons.has(key),
    ).length,
  },
  damage: {
    events: match.events.size - accepted,
    total: Math.round(match.damage),
    kills: match.kills,
  },
  problems: {
    ...match.problems,
    ammunitionMismatches: sum((b) => b.ammoMismatches),
    ammunitionLeaks: sum((b) => b.ammoLeaks),
    actionMismatches: sum((b) => b.actionMismatches),
  },
  prediction: {
    matched: sum((b) => b.matched),
    movementCorrections: sum((b) => b.movementCorrections),
    // `fingers` charges from damage, which only the server knows.
    combatCorrections,
    errorP95: quantile(errors, 0.95),
    errorP99: quantile(errors, 0.99),
    errorMax: quantile(errors, 1),
  },
  server: {
    ticksPerSecond: +(
      (last.tick - first.tick) /
      (last.uptime - first.uptime)
    ).toFixed(2),
    snapshotGapMs: {
      median: quantile(gaps, 0.5),
      p99: quantile(gaps, 0.99),
      worst: quantile(gaps, 1),
    },
    memoryMiB: memory.map(mib),
    growthMiB: mib(growth),
  },
  bytesPerSecondPerClient: {
    down: Math.round(sum((b) => b.bytesIn) / count / played),
    up: Math.round(sum((b) => b.bytesOut) / count / played),
  },
  reconnects: { forced: dropped, completed: match.reconnects },
  snapshotComparisons: match.comparisons,
  modes,
  malformedRejected,
  failure: match.failure,
};
const checks: Record<string, boolean> = {
  'no protocol failure': !report.failure,
  'every client saw the same world': match.comparisons > 0 || count < 2,
  'no unexpected disconnect': match.reconnects === dropped && dropped > 0,
  'all three weapons fired': [RIFLE, SCATTERGUN, SIDEARM].every(
    (slot) => byWeapon[rules.table[slot]!.id]! > 0,
  ),
  'tactical, empty and shell reloads ran': [
    RELOAD_KIND.tactical,
    RELOAD_KIND.empty,
    RELOAD_KIND.shellInsert,
  ].every((kind) => reloads.has(kind)),
  'slid, jumped and wall-ran': ['SLIDE', 'AIR', 'WALLRUN'].every((mode) =>
    modes.includes(mode),
  ),
  'damage was dealt': !match.devTools || report.damage.events > 0,
  'no duplicate, conflicting or unexplained event': Object.values(
    match.problems,
  ).every((n) => n === 0),
  'ammunition agrees': !report.problems.ammunitionMismatches,
  'ammunition is conserved': !report.problems.ammunitionLeaks,
  'weapon and reload state agree':
    !report.problems.actionMismatches && !report.shots.wrongWeapon,
  // Catch-up after a stall may bunch a shot or two; honest clients see no more.
  'under 1 % of shots rejected':
    report.shots.rejected >= 0 && report.shots.rejected <= fired * 0.01,
  'prediction error P95 under 0.25 m': report.prediction.errorP95 < 0.25,
  'server holds its tick rate':
    report.server.ticksPerSecond > host.tickRate * 0.98,
  'memory settles': memory.length < 6 || growth < 40 * 1048576,
  'malformed input is thrown out': malformedRejected,
};
const pass = Object.values(checks).every(Boolean);
await mkdir('test-results', { recursive: true });
await writeFile(
  `test-results/${option('report', `combat-stress-${count}`)}.json`,
  JSON.stringify({ ...report, checks, pass }, null, 2),
);
console.log(JSON.stringify(report, null, 2));
for (const [name, ok] of Object.entries(checks))
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
console.log(pass ? 'PASS combat stress' : 'FAIL combat stress');
process.exit(pass ? 0 : 1);
