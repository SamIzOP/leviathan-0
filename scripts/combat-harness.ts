/** Deterministic combat harness: npm run combat:harness [-- output.json]
 *
 * 1. Plays one script through the real client loop (render frames batching 60 Hz ticks)
 *    and the real server at five render rates. Cadence, ammunition, reload timing,
 *    accepted shots and damage must not depend on the rate.
 * 2. Measures every operator weapon and compares it with its data.
 * Prints pass or fail for each check, writes JSON, and exits non-zero on any failure. */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Game, type Peer } from '../packages/server/src/game';
import { makeDummy } from '../packages/server/src/combat-server';
import {
  CONFIG,
  FIRE_BUTTON,
  RELOAD_KIND,
  RecoilController,
  WEAPONS,
  adsTicks,
  aimDirection,
  cloneCombat,
  combatMatches,
  combatRules,
  currentSpread,
  eyeOf,
  falloff,
  hitVolumes,
  initialCombat,
  levelWorld,
  loadoutMask,
  makeEntity,
  pelletDirections,
  rayShapes,
  recoilKick,
  shotPath,
  stepCombatant,
  stepWeapon,
  zoneMultiplier,
  type CombatState,
  type Cue,
  type Entity,
  type Input,
  type WeaponStats,
} from '../packages/shared/src/index';
import {
  RANGE_DISTANCES,
  registerFiringRange,
} from '../packages/shared/src/firing-range';
registerFiringRange();
const DT = 1 / CONFIG.tickRate,
  FPS = [30, 60, 120, 144, 240],
  SEED = 0x1eaf,
  { fire: FIRE, ads: ADS, reload: RELOAD } = FIRE_BUTTON,
  STAGE = [0, 1, 2],
  MISSION = loadoutMask('mission');
const round = (n: number, digits = 3) => Number(n.toFixed(digits));
const checks: { name: string; ok: boolean; detail: string }[] = [];
const check = (name: string, ok: boolean, detail: string) =>
  checks.push({ name, ok, detail });

// --- 1. Render-rate independence ---------------------------------------------------
/** What the player does, by wall time. Clicks are faster than any semi-automatic. */
function hands(w: WeaponStats, t: number) {
  const pull = (from: number, to: number) =>
    t >= from &&
    t < to &&
    (w.mode === 'auto' || (t - from) % (1 / 12) < 1 / 24);
  return (
    (pull(0.5, 1.54) || pull(6, 20) ? FIRE : 0) |
    (t >= 2 && t < 2.1 ? RELOAD : 0) |
    ADS
  );
}
const SCRIPT_SECONDS = 26;
function play(slot: number, fps: number) {
  let time = 1000;
  const game = new Game({ devTools: true }, () => time);
  const peer: Peer = { id: 'harness', send: () => {}, close: () => {} };
  game.handle(peer, {
    type: 'dev-solo',
    protocol: CONFIG.protocol,
    name: 'HARNESS',
    level: 'range',
  });
  const room = peer.room!,
    player = peer.player!;
  // Tiny damage keeps the target standing for the whole script.
  game.handle(peer, { type: 'dev', action: 'damage-scale', value: 0.001 });
  room.robots = [makeDummy('target', { x: -2, y: 0, z: -10 }, Math.PI)];
  const combat = {
    ...initialCombat(MISSION, undefined, SEED),
    slot,
    from: slot,
  };
  player.entity = {
    ...player.entity,
    position: { x: -2, y: 0, z: 0 },
    yaw: 0,
    combat,
    slot,
  };
  let client: Entity = structuredClone(player.entity);
  const world = levelWorld(room.combat!.level),
    rules = room.combat!.rules(),
    w = WEAPONS[slot]!;
  // Aim at the middle of the torso.
  const pitch = -Math.atan2(eyeOf(client).y - 1.15, 10);
  const shots: number[] = [],
    reloads: number[] = [];
  let seq = 0,
    firstShot = 0,
    reloadFrom = 0,
    accumulator = 0,
    nextTick = 1 / 60,
    down = false,
    latched = 0;
  const history = new Map<number, CombatState>();
  let mismatches = 0;
  const frames = Math.ceil(SCRIPT_SECONDS * fps);
  for (let frame = 1; frame <= frames; frame++) {
    const t = frame / fps;
    // The server keeps its own clock between frames.
    while (nextTick < t - 1e-9) {
      time = 1000 + nextTick * 1000;
      game.step();
      nextTick += 1 / 60;
      const mine = history.get(player.ack);
      // The server alone awards ability charge for damage; snapshots carry it back.
      const theirs = player.entity.combat!;
      if (mine && !combatMatches({ ...mine, fingers: theirs.fingers }, theirs))
        mismatches++;
    }
    const held = hands(w, t);
    // input.ts latches a press until the next command, however short it was.
    if (held & FIRE && !down) latched |= FIRE;
    down = !!(held & FIRE);
    accumulator += 1 / fps;
    const batch: Input[] = [];
    while (accumulator >= DT - 1e-9) {
      accumulator -= DT;
      const input: Input = {
        seq: ++seq,
        tick: seq,
        x: 0,
        z: 0,
        yaw: 0,
        pitch,
        buttons: held | latched,
        weapon: slot,
      };
      latched = 0;
      batch.push(input);
      const out = stepCombatant(client, input, DT, world, undefined, rules);
      client = out.entity;
      history.set(seq, client.combat!);
      if (out.shots.length) {
        firstShot ||= t;
        shots.push(seq);
      }
      for (const cue of out.cues) {
        if (cue === 'reload') reloadFrom = seq;
        if (cue === 'reload-done') reloads.push(seq - reloadFrom + 1);
      }
    }
    if (batch.length)
      game.handle(peer, {
        type: 'inputs',
        inputs: batch.slice(-CONFIG.maxBatch),
      });
  }
  for (let i = 0; i < 30; i++) {
    time += 1000 / 60;
    game.step();
  }
  const stats = room.combat!.stats;
  return {
    fps,
    shots: shots.length,
    gaps: shots.slice(1).map((s, i) => s - shots[i]!),
    firstShotMs: round(firstShot * 1000 - 500, 1),
    reloadTicks: reloads,
    ammo: { ...client.combat!.ammo[slot]! },
    serverAmmo: { ...player.entity.combat!.ammo[slot]! },
    accepted: stats.shots - stats.rejected,
    rejected: stats.rejected,
    damage: round((200 - room.robots[0]!.health) / 0.001, 2),
    mismatches,
  };
}
const rates: Record<string, ReturnType<typeof play>[]> = {};
for (const slot of STAGE) {
  const w = WEAPONS[slot]!,
    runs = FPS.map((fps) => play(slot, fps));
  rates[w.id] = runs;
  const same = (name: string, pick: (r: (typeof runs)[number]) => unknown) => {
    const values = runs.map((r) => JSON.stringify(pick(r)));
    check(
      `${w.id}: ${name} is the same at ${FPS.join(', ')} fps`,
      new Set(values).size === 1,
      new Set(values).size === 1
        ? values[0]!.slice(0, 80)
        : values.join(' | ').slice(0, 300),
    );
  };
  same('shot count', (r) => r.shots);
  // Within one trigger window; a click lands on the first tick of its frame.
  same('cadence', (r) => r.gaps.filter((g) => g < 60));
  same('ammunition', (r) => r.ammo);
  same('reload length (ticks)', (r) => r.reloadTicks);
  same('damage accepted by the server', (r) => r.damage);
  check(
    `${w.id}: the server accepts every predicted shot and agrees on the state`,
    runs.every(
      (r) =>
        r.accepted === r.shots &&
        r.rejected === 0 &&
        r.mismatches === 0 &&
        JSON.stringify(r.ammo) === JSON.stringify(r.serverAmmo),
    ),
    runs.map((r) => `${r.fps}: ${r.accepted}/${r.shots}`).join(', '),
  );
  check(
    `${w.id}: the first shot leaves within two frames or ticks of the press`,
    runs.every((r) => r.firstShotMs <= (2 * 1000) / Math.min(r.fps, 60) + 0.1),
    runs.map((r) => `${r.fps}: ${r.firstShotMs} ms`).join(', '),
  );
}
// Recoil is client-side, once per frame: the climb must not depend on the frame rate.
const climb = FPS.map((fps) => {
  const w = WEAPONS[1]!,
    c = new RecoilController();
  let pitch = 0,
    peak = 0,
    fired = 0;
  for (let f = 0; f < fps * 4; f++) {
    while (fired < 20 && f / fps >= (fired * 60) / w.rpm)
      c.kick(w, recoilKick(w, fired++, SEED, 0));
    pitch += c.update(1 / fps, { pitch: 0, yaw: 0 }, pitch).pitch;
    peak = Math.max(peak, pitch);
  }
  return {
    fps,
    peakDegrees: round((peak * 180) / Math.PI),
    restDegrees: round((pitch * 180) / Math.PI),
  };
});
check(
  'recoil climb over 20 rifle rounds agrees within 0.1 degrees',
  Math.max(...climb.map((c) => c.peakDegrees)) -
    Math.min(...climb.map((c) => c.peakDegrees)) <=
    0.1,
  climb.map((c) => `${c.fps}: ${c.peakDegrees}`).join(', '),
);
check(
  'recoil returns to the starting aim',
  climb.every((c) => Math.abs(c.restDegrees) < 0.01),
  climb.map((c) => `${c.fps}: ${c.restDegrees}`).join(', '),
);

// --- 2. Weapon measurements --------------------------------------------------------
class Bench {
  c: CombatState;
  tick = 0;
  shots: number[] = [];
  cues: { tick: number; cue: Cue }[] = [];
  entity = makeEntity('bench');
  constructor(
    public slot: number,
    public infinite = false,
  ) {
    this.c = { ...initialCombat(MISSION, undefined, SEED), slot, from: slot };
  }
  step(buttons: number, weapon = this.slot) {
    this.tick++;
    const out = stepWeapon(
      cloneCombat(this.c),
      this.entity,
      { seq: 0, tick: 0, x: 0, z: 0, yaw: 0, pitch: 0, buttons, weapon },
      DT,
      combatRules(undefined, this.infinite),
    );
    this.c = out.entity.combat!;
    if (out.shots.length) this.shots.push(this.tick);
    for (const cue of out.cues) this.cues.push({ tick: this.tick, cue });
  }
  /** Fastest possible trigger finger: held, or pressed on every other tick. */
  hold(ticks: number, extra = 0) {
    const auto = WEAPONS[this.slot]!.mode === 'auto';
    for (let i = 0; i < ticks; i++)
      this.step((auto || i % 2 === 0 ? FIRE : 0) | extra);
  }
  first(cue: Cue) {
    return this.cues.find((c) => c.cue === cue)?.tick ?? NaN;
  }
}
const seconds = (ticks: number) => round(ticks * DT, 4);
/** Share of bullets that hit a standing target, aimed at the middle of its torso with
 * the recoil fully controlled, over five full magazines of continuous fire. */
function accuracy(
  w: WeaponStats,
  slot: number,
  distance: number,
  stance: 'aimed' | 'hip' | 'running' | 'airborne',
) {
  const target = hitVolumes({
    position: { x: 0, y: 0, z: -distance },
    yaw: Math.PI,
  });
  const shooter: Entity = {
      ...makeEntity('shooter'),
      position: { x: 0, y: 0, z: 0 },
    },
    eye = eyeOf(shooter),
    pitch = -Math.atan2(eye.y - 1.15, distance);
  if (stance === 'running') shooter.velocity = { x: 8, y: 0, z: 0 };
  if (stance === 'airborne') {
    shooter.velocity = { x: 8, y: 0, z: 0 };
    shooter.move = { ...shooter.move!, mode: 'AIR' };
  }
  const bench = new Bench(slot, true);
  const open = { floor: -1000, boxes: [] };
  let pellets = 0,
    hits = 0,
    damage = 0;
  for (let magazine = 0; magazine < 5; magazine++) {
    let shot = 0;
    const c = {
      ...bench.c,
      ads: stance === 'aimed' ? adsTicks(w, DT) : 0,
      bloom: 0,
    };
    for (; shot < w.magazine; shot++) {
      const dirs = pelletDirections(
        aimDirection(0, pitch),
        w,
        currentSpread(w, c, shooter, DT),
        SEED,
        magazine * w.magazine + shot,
      );
      for (const d of dirs) {
        pellets++;
        const path = shotPath(open, eye, 0, pitch, d, w.range);
        const hit = rayShapes(eye, d, target, path.distance);
        if (!hit) continue;
        hits++;
        damage +=
          w.damage * falloff(w, hit.distance) * zoneMultiplier(w, hit.shape);
      }
      c.bloom = Math.max(
        0,
        Math.min(w.bloomMax, c.bloom + w.bloomPerShot) -
          (w.bloomRecover * 60) / w.rpm,
      );
    }
  }
  return {
    hitRate: round(hits / pellets),
    damagePerShot: round(damage / (5 * w.magazine), 1),
  };
}
const weapons: Record<string, unknown> = {};
for (const slot of STAGE) {
  const w = WEAPONS[slot]!;
  const near = (
    name: string,
    measured: number,
    wanted: number,
    unit = 's',
    // Whole ticks: half a tick of rounding, plus one between shell stages.
    tolerance = DT / 2 + 1e-9,
  ) =>
    check(
      `${w.id}: ${name}`,
      Math.abs(measured - wanted) <= tolerance,
      `${round(measured, 4)} ${unit}, data ${round(wanted, 4)} ${unit}`,
    );
  const rate = new Bench(slot, true);
  rate.hold(36_000);
  const rpm =
    ((rate.shots.length - 1) * 3600) / (rate.shots.at(-1)! - rate.shots[0]!);
  near('fire rate over ten minutes', rpm, w.rpm, 'rpm', w.rpm * 0.0005);
  const reload = (mag: number) => {
    const b = new Bench(slot);
    b.c.ammo[slot]!.mag = mag;
    b.step(RELOAD);
    const kind = b.c.reloadKind;
    for (let i = 0; i < 900; i++) b.step(0);
    return {
      kind,
      seconds: seconds(b.first('reload-done') - b.first('reload') + 1),
      ammo: b.c.ammo[slot]!,
      shells: b.cues.filter((c) => c.cue === 'shell-in').map((c) => c.tick),
    };
  };
  const partial = reload(w.magazine - 1),
    empty = reload(0);
  const shells = w.reloadPerRound > 0;
  if (shells) {
    near(
      'one shell',
      seconds(empty.shells[1]! - empty.shells[0]!),
      w.reloadPerRound,
    );
    near(
      'full reload, shell by shell',
      empty.seconds,
      w.reloadStart + w.magazine * w.reloadPerRound + w.reloadEnd,
      's',
      DT * (w.magazine / 2 + 1),
    );
  } else {
    near('tactical reload', partial.seconds, w.reloadTime);
    near('empty reload', empty.seconds, w.reloadEmpty);
    check(
      `${w.id}: reload kinds`,
      partial.kind === RELOAD_KIND.tactical && empty.kind === RELOAD_KIND.empty,
      `${partial.kind}, ${empty.kind}`,
    );
  }
  check(
    `${w.id}: a full reload moves exactly one magazine`,
    empty.ammo.mag === w.magazine &&
      empty.ammo.reserve === w.reserveStart - w.magazine,
    JSON.stringify(empty.ammo),
  );
  const switches = Object.fromEntries(
    STAGE.filter((s) => s !== slot).map((from) => {
      const b = new Bench(from);
      b.step(0, slot);
      const start = b.tick;
      while (b.c.draw) b.step(0, slot);
      const time = seconds(b.tick - start);
      near(
        `switch from ${WEAPONS[from]!.id}`,
        time,
        WEAPONS[from]!.holsterTime + w.drawTime,
        's',
        DT + 1e-9,
      );
      return [WEAPONS[from]!.id, time];
    }),
  );
  const aim = new Bench(slot);
  while (aim.c.ads < adsTicks(w, DT)) aim.step(ADS);
  near('aim transition', seconds(aim.tick), w.adsTime);
  const perShot = w.damage * w.pellets,
    interval = 60 / w.rpm;
  // Sustained: one minute with reloads, starting from a full magazine.
  const minute = new Bench(slot);
  minute.c.ammo[slot]!.reserve = 9999;
  minute.hold(3600);
  const needed = Math.ceil(100 / perShot);
  const byDistance = Object.fromEntries(
    RANGE_DISTANCES.map((d) => [
      `${d} m`,
      Object.fromEntries(
        (['aimed', 'hip', 'running', 'airborne'] as const).map((s) => [
          s,
          d > w.range
            ? { hitRate: 0, damagePerShot: 0 }
            : accuracy(w, slot, d, s),
        ]),
      ),
    ]),
  ) as Record<string, Record<string, { hitRate: number }>>;
  check(
    `${w.id}: aiming beats the hip at 30 m`,
    byDistance['30 m']!.aimed!.hitRate > byDistance['30 m']!.hip!.hitRate,
    `${byDistance['30 m']!.aimed!.hitRate} against ${byDistance['30 m']!.hip!.hitRate}`,
  );
  check(
    `${w.id}: running and airborne hip fire stay useful at 10 m`,
    byDistance['10 m']!.running!.hitRate > 0.5 &&
      byDistance['10 m']!.airborne!.hitRate > 0.5,
    `${byDistance['10 m']!.running!.hitRate}, ${byDistance['10 m']!.airborne!.hitRate}`,
  );
  weapons[w.id] = {
    rpm: round(rpm),
    reloadSeconds: shells
      ? {
          oneShell: seconds(empty.shells[1]! - empty.shells[0]!),
          full: empty.seconds,
        }
      : { tactical: partial.seconds, empty: empty.seconds },
    switchToSeconds: switches,
    aimSeconds: seconds(aim.tick),
    damagePerShot: { torso: perShot, head: round(perShot * w.headshot, 1) },
    damagePerSecond: {
      firing: round(perShot / interval, 1),
      withReloads: round((minute.shots.length * perShot) / 60, 1),
    },
    shotsToStop100: needed,
    secondsToStop100: round((needed - 1) * interval),
    byDistance,
  };
}

// --- Report --------------------------------------------------------------------------
const failed = checks.filter((c) => !c.ok);
for (const c of checks)
  console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}  (${c.detail})`);
const file = process.argv[2] ?? 'docs/perf/combat/harness.json';
await mkdir(dirname(file), { recursive: true });
await writeFile(
  file,
  `${JSON.stringify(
    {
      passed: checks.length - failed.length,
      failed: failed.length,
      tickRate: CONFIG.tickRate,
      checks,
      weapons,
      renderRates: Object.fromEntries(
        Object.entries(rates).map(([id, runs]) => [
          id,
          runs.map(({ gaps, ...r }) => ({
            ...r,
            gapTicks: [Math.min(...gaps), Math.max(...gaps)],
          })),
        ]),
      ),
      recoil: climb,
    },
    null,
    2,
  )}\n`,
);
console.log(
  `\n${failed.length ? 'FAILED' : 'PASSED'}: ${checks.length - failed.length} of ${checks.length} checks. ${file}`,
);
if (failed.length) process.exitCode = 1;
