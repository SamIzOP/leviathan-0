import { BUTTON, MOVE, type MoveTuning } from './config';
import {
  aimDirection,
  eyeOf,
  muzzleBlocked,
  pelletDirections,
} from './hitscan';
import { sanitizeInput, stepPlayer } from './movement';
import type { Entity, Input, Vec3, World } from './types';
import {
  COMBAT,
  FINGERS,
  OIL,
  loadoutMask,
  weaponTable,
  type WeaponOverrides,
  type WeaponStats,
} from './weapons';

/** Combat input bits, after the movement bits (jump 1, sprint 2, crouch 4). */
export const FIRE_BUTTON = {
  fire: 8,
  ads: 16,
  reload: 32,
  oil: 64,
  fingers: 128,
} as const;
/** Public status bits on snapshot entities (never compared by movement prediction). */
export const STATUS = { dead: 1, burning: 2, oiled: 4, dummy: 8 } as const;
/** Public weapon bits on snapshot entities (`Entity.action`): aiming, reloading (`shell`
 * marks a shell-by-shell one), switching, and a muzzle held against cover. */
export const ACTION = {
  ads: 1,
  reload: 2,
  shell: 4,
  draw: 8,
  blocked: 16,
} as const;
/** `CombatState.reloadKind`. */
export const RELOAD_KIND = {
  none: 0,
  tactical: 1,
  empty: 2,
  shellStart: 3,
  shellInsert: 4,
  shellClose: 5,
} as const;
export type ReloadKind = (typeof RELOAD_KIND)[keyof typeof RELOAD_KIND];
export interface WeaponAmmo {
  mag: number;
  reserve: number;
}
/** Owner-only predicted weapon state. Timers are ticks and every field is compared
 * exactly, so the server and the client prediction stay bit-identical. */
export interface CombatState {
  slot: number;
  /** Bitmask of owned tiers (bit n = WEAPONS[n]). */
  owned: number;
  ammo: WeaponAmmo[];
  /** Ticks until weapon `cooldownSlot`, the last to fire, may fire again. Fractional:
   * see `fireInterval`. Other weapons ignore it. */
  cooldown: number;
  cooldownSlot: number;
  /** Ticks left in the current reload stage, its length, and which stage it is. */
  reload: number;
  reloadTotal: number;
  reloadKind: ReloadKind;
  /** This magazine reload has already moved its rounds. */
  inserted: boolean;
  /** Ticks left of a switch and its length: `from` goes down first (its
   * `holsterTime`), then `slot` comes up (its `drawTime`). */
  draw: number;
  drawTotal: number;
  from: number;
  ready: number;
  ads: number;
  bloom: number;
  /** Shots of the current burst (the recoil pattern index of the next one). */
  burst: number;
  /** Shots ever fired; the shot's identity. */
  shots: number;
  /** Spread and recoil salt, chosen by the server at spawn. */
  seed: number;
  buttons: number;
  /** Trigger buffer: a press shortly before the weapon is ready still fires. */
  trigger: number;
  sprintBlock: number;
  lowered: boolean;
  oil: number;
  oilCooldown: number;
  fingers: number;
}
export interface CombatRules {
  table: WeaponStats[];
  infiniteAmmo: boolean;
}
export interface Shot {
  weapon: number;
  origin: Vec3;
  /** Aim at the moment of the shot, for `shotPath`. */
  yaw: number;
  pitch: number;
  dirs: Vec3[];
  seq: number;
  /** Index in its burst, for `recoilKick`. */
  burst: number;
}
export interface Throw {
  origin: Vec3;
  velocity: Vec3;
}
/** Local feedback, each at the tick it happens; the server ignores them.
 * - `empty`: the trigger was pulled on nothing. Once per pull.
 * - `reload`: any reload begins. `reload-done`: the weapon can fire again.
 * - `mag-out`, `mag-in`, `rack`: magazine reload marks (`rack` only from empty). A
 *   shell reload plays `shell-in` for each shell and `rack` as the action closes.
 * - `switch`: the old weapon starts down. `raise`: the new one starts up.
 * - `cycle`: the scattergun's action starts to move after a shot. */
export type Cue =
  | 'empty'
  | 'reload'
  | 'mag-out'
  | 'mag-in'
  | 'rack'
  | 'shell-in'
  | 'reload-done'
  | 'switch'
  | 'raise'
  | 'cycle';
export interface CombatStep {
  entity: Entity;
  shots: Shot[];
  throws: Throw[];
  fingers?: { origin: Vec3; dir: Vec3 };
  cues: Cue[];
}
export const DEFAULT_RULES: CombatRules = {
  table: weaponTable(),
  infiniteAmmo: false,
};
export function combatRules(
  overrides?: WeaponOverrides,
  infiniteAmmo = false,
  noSpread = false,
): CombatRules {
  const table = weaponTable(overrides);
  if (noSpread)
    for (const w of table) {
      w.spreadHip = w.spreadAds = w.spreadMove = w.bloomPerShot = 0;
      w.spreadAir = w.spreadSlide = w.spreadWall = 0;
    }
  return { table, infiniteAmmo };
}
const ticks = (seconds: number, dt: number) =>
  Math.max(0, Math.round(seconds / dt));
/** Ticks between shots, not rounded to whole ticks. The binary fraction keeps repeated
 * addition exact, so a long burst cannot drift and prediction cannot disagree. */
export const fireInterval = (w: WeaponStats, dt: number) =>
  Math.max(1, Math.round((60 / w.rpm / dt) * 2 ** 20) / 2 ** 20);
export const adsTicks = (w: WeaponStats, dt: number) =>
  Math.max(1, ticks(w.adsTime, dt));
export function initialCombat(
  owned = loadoutMask('mission'),
  table: WeaponStats[] = DEFAULT_RULES.table,
  seed = 0,
): CombatState {
  return {
    slot: 0,
    owned,
    ammo: table.map((w) => ({ mag: w.magazine, reserve: w.reserveStart })),
    cooldown: 0,
    cooldownSlot: 0,
    reload: 0,
    reloadTotal: 0,
    reloadKind: RELOAD_KIND.none,
    inserted: false,
    draw: 0,
    drawTotal: 0,
    from: 0,
    ready: 0,
    ads: 0,
    bloom: 0,
    burst: 0,
    shots: 0,
    seed,
    buttons: 0,
    trigger: 0,
    sprintBlock: 0,
    lowered: false,
    oil: OIL.flaskStart,
    oilCooldown: 0,
    fingers: 0,
  };
}
export function cloneCombat(c: CombatState): CombatState {
  return { ...c, ammo: c.ammo.map((a) => ({ ...a })) };
}
export function combatMatches(a?: CombatState, b?: CombatState) {
  if (!a || !b) return a === b;
  for (const key of Object.keys(a) as (keyof CombatState)[])
    if (key !== 'ammo' && a[key] !== b[key]) return false;
  return (
    a.ammo.length === b.ammo.length &&
    a.ammo.every(
      (x, i) => x.mag === b.ammo[i]!.mag && x.reserve === b.ammo[i]!.reserve,
    )
  );
}
const hspeed = (e: Entity) => Math.hypot(e.velocity.x, e.velocity.z);
/** The weapon's cone half-angle right now, in degrees: what the next shot uses and what
 * the crosshair shows. */
export function currentSpread(
  w: WeaponStats,
  c: CombatState,
  entity: Entity,
  dt: number,
): number {
  const ads = Math.min(1, c.ads / adsTicks(w, dt)),
    mode = entity.move?.mode;
  const speed = Math.min(1, hspeed(entity) / MOVE.sprint);
  const moving = w.spreadBySpeed
    ? w.spreadMove * Math.min(1, speed + (mode === 'AIR' ? 0.5 : 0))
    : mode === 'AIR' || mode === 'MANTLE'
      ? w.spreadAir
      : mode === 'SLIDE'
        ? w.spreadSlide
        : mode === 'WALLRUN'
          ? w.spreadWall
          : w.spreadMove * speed;
  return (
    w.spreadHip +
    (w.spreadAds - w.spreadHip) * ads +
    (moving + c.bloom) * (1 - (1 - w.adsSpreadScale) * ads)
  );
}
/** Reload progress for animation, HUD and audio: the stage, 0 to 1 through it, whether a
 * magazine reload has moved its rounds, and whether the magazine is out of the weapon. */
export function reloadPhase(c: CombatState, w: WeaponStats) {
  const kind = c.reload > 0 ? c.reloadKind : RELOAD_KIND.none,
    t = kind ? 1 - c.reload / Math.max(1, c.reloadTotal) : 0;
  const magazine = kind === RELOAD_KIND.tactical || kind === RELOAD_KIND.empty;
  return {
    kind,
    t,
    inserted: magazine && c.inserted,
    out: magazine && !c.inserted && t >= w.reloadMarks.out,
  };
}
/** Public ACTION bits of a weapon state (`blocked` needs the world, see stepCombatant). */
export function actionBits(c: CombatState, w: WeaponStats, dt: number) {
  return (
    (c.ads * 2 >= adsTicks(w, dt) ? ACTION.ads : 0) |
    (c.reload > 0 ? ACTION.reload : 0) |
    (c.reload > 0 && w.reloadPerRound > 0 ? ACTION.shell : 0) |
    (c.draw > 0 ? ACTION.draw : 0)
  );
}
/** Speed-scaled tunings are cached so the slowdown hook allocates nothing per tick. */
const scaledTunes = new WeakMap<MoveTuning, Map<number, MoveTuning>>();
export function weaponTuning(tune: MoveTuning, factor: number): MoveTuning {
  if (factor === 1) return tune;
  let byFactor = scaledTunes.get(tune);
  if (!byFactor) scaledTunes.set(tune, (byFactor = new Map()));
  let scaled = byFactor.get(factor);
  if (!scaled) {
    scaled = {
      ...tune,
      walk: tune.walk * factor,
      sprint: tune.sprint * factor,
      crouch: tune.crouch * factor,
    };
    byFactor.set(factor, scaled);
  }
  return scaled;
}
const MOVE_BITS = BUTTON.jump | BUTTON.sprint | BUTTON.crouch;
/** One authoritative/predicted tick: weapon hooks on the input, the unchanged
 * movement step, then the weapon step. Dead entities are not stepped. */
export function stepCombatant(
  state: Entity,
  input: Input,
  dt: number,
  world: World,
  tune: MoveTuning = MOVE,
  rules: CombatRules = DEFAULT_RULES,
  diagnose?: Parameters<typeof stepPlayer>[5],
): CombatStep {
  const c = cloneCombat(state.combat ?? initialCombat(undefined, rules.table));
  const w = rules.table[c.slot]!;
  const held = input.buttons,
    fire = !!(held & FIRE_BUTTON.fire),
    ads = !!(held & FIRE_BUTTON.ads);
  const sprinting =
    state.move?.mode === 'GROUND' &&
    !!(held & BUTTON.sprint) &&
    hspeed(state) > tune.walk + 0.25;
  // `lowered` is only a pose, except that a weapon with `sprintToFire` must come up.
  const busy = fire || ads || c.sprintBlock > 0;
  if (sprinting && !busy) c.lowered = true;
  else if (c.lowered && busy) {
    c.lowered = false;
    c.ready = Math.max(c.ready, ticks(w.sprintToFire, dt));
  }
  if (!sprinting) c.lowered = false;
  // Slowdown hook of the prototype weapons: movement simply sees sprint released, on
  // the ground only. The operators' weapons leave the input untouched.
  const grounded =
    state.move?.mode === 'GROUND' || state.move?.mode === 'CROUCH';
  const moveInput: Input =
    w.blocksSprint && busy && grounded
      ? { ...input, buttons: held & ~BUTTON.sprint & 0xff }
      : input;
  const factor =
    w.moveSpeed * (c.ads * 2 >= adsTicks(w, dt) ? w.adsMoveSpeed : 1);
  const moved = stepPlayer(
    state,
    moveInput,
    dt,
    world,
    weaponTuning(tune, Math.round(factor * 1000) / 1000),
    diagnose,
  );
  const out = stepWeapon(c, moved, input, dt, rules);
  if (muzzleBlocked(world, out.entity)) out.entity.action! |= ACTION.blocked;
  return out;
}
/** Server receive path: the movement sanitiser masks to movement bits, so combat
 * bits, the wanted slot and the lag-compensation view tick are restored here. */
export function sanitizeCombatInput(i: Input): Input {
  const clean: Input = { ...sanitizeInput(i), buttons: i.buttons & 0xff };
  if (i.weapon !== undefined)
    clean.weapon = Math.max(0, Math.min(15, Math.floor(i.weapon)));
  if (i.view !== undefined && Number.isFinite(i.view)) clean.view = i.view;
  else delete clean.view;
  return clean;
}
/** The weapon half of a tick, on the post-movement entity. */
export function stepWeapon(
  c: CombatState,
  e: Entity,
  input: Input,
  dt: number,
  rules: CombatRules,
): CombatStep {
  const out: CombatStep = {
    entity: e,
    shots: [],
    throws: [],
    cues: [],
  };
  const prev = c.buttons,
    held = input.buttons;
  const pressed = (bit: number) => !!(held & bit) && !(prev & bit);
  c.buttons = held & ~MOVE_BITS & 0xff;
  // Timers. The cooldown may pass below zero: that remainder belongs to a shot fired on
  // this very tick and is dropped at the end of the step otherwise.
  const cooling = c.cooldown;
  if (c.cooldown > 0) c.cooldown--;
  if (c.ready > 0) c.ready--;
  if (c.sprintBlock > 0) c.sprintBlock--;
  if (c.oilCooldown > 0) c.oilCooldown--;
  if (c.trigger > 0) c.trigger--;
  c.fingers = Math.min(
    FINGERS.charge,
    c.fingers + FINGERS.passivePerSecond * dt,
  );
  stepSwitch(c, input.weapon, dt, rules, out.cues);
  const w = rules.table[c.slot]!,
    ammo = c.ammo[c.slot]!,
    interval = fireInterval(w, dt),
    aimTicks = adsTicks(w, dt),
    own = c.cooldownSlot === c.slot;
  c.ads =
    held & FIRE_BUTTON.ads && !c.draw
      ? Math.min(aimTicks, c.ads + 1)
      : Math.max(0, Math.min(aimTicks, c.ads) - 1);
  c.bloom = Math.max(0, c.bloom - w.bloomRecover * dt);
  if (
    w.mode === 'pump' &&
    !c.draw &&
    own &&
    cooling > interval * COMBAT.cyclePoint &&
    c.cooldown <= interval * COMBAT.cyclePoint
  )
    out.cues.push('cycle');
  // Reload: R starts it; an empty trigger pull or the last round starts it by itself.
  const canReload = () =>
    !c.reload &&
    !c.draw &&
    ammo.mag < w.magazine &&
    (ammo.reserve > 0 || rules.infiniteAmmo);
  if (pressed(FIRE_BUTTON.reload) && canReload())
    startReload(c, w, dt, out.cues);
  if (c.reload > 0) stepReload(c, w, dt, rules, out.cues);
  // Trigger. A press is honoured once even if it comes slightly early.
  if (pressed(FIRE_BUTTON.fire))
    c.trigger = ticks(COMBAT.triggerBufferSeconds, dt);
  const wantsShot =
    c.trigger > 0 || (w.mode === 'auto' && !!(held & FIRE_BUTTON.fire));
  const able = (c.cooldown <= 0 || !own) && !c.draw && !c.ready;
  if (wantsShot && able && w.reloadPerRound > 0 && ammo.mag > 0) endReload(c);
  let fired = false;
  if (wantsShot && able && !c.reload) {
    if (ammo.mag <= 0) {
      if (c.trigger > 0) out.cues.push('empty');
      c.trigger = 0;
      if (canReload()) startReload(c, w, dt, out.cues);
    } else {
      fired = true;
      if (!rules.infiniteAmmo) ammo.mag--;
      c.trigger = 0;
      c.cooldown = own ? c.cooldown + interval : interval;
      c.cooldownSlot = c.slot;
      c.sprintBlock = ticks(COMBAT.sprintBlockSeconds, dt);
      out.shots.push({
        weapon: c.slot,
        origin: eyeOf(e),
        yaw: input.yaw,
        pitch: input.pitch,
        dirs: pelletDirections(
          aimDirection(input.yaw, input.pitch),
          w,
          currentSpread(w, c, e, dt),
          c.seed,
          c.shots,
        ),
        seq: c.shots,
        burst: c.burst,
      });
      c.shots++;
      c.burst++;
      c.bloom = Math.min(w.bloomMax, c.bloom + w.bloomPerShot);
      if (!ammo.mag && canReload()) startReload(c, w, dt, out.cues);
    }
  }
  if (!fired && c.cooldown <= 0) {
    // Idle: no remainder survives, and the burst ends once the spread has settled.
    c.cooldown = 0;
    if (!c.bloom) c.burst = 0;
  }
  if (pressed(FIRE_BUTTON.oil) && c.oil > 0 && !c.oilCooldown) {
    c.oil--;
    c.oilCooldown = ticks(OIL.cooldown, dt);
    const d = aimDirection(input.yaw, input.pitch),
      o = eyeOf(e);
    out.throws.push({
      origin: o,
      velocity: {
        x: d.x * OIL.throwSpeed + e.velocity.x * 0.5,
        y: d.y * OIL.throwSpeed + OIL.throwUp,
        z: d.z * OIL.throwSpeed + e.velocity.z * 0.5,
      },
    });
  }
  if (pressed(FIRE_BUTTON.fingers) && c.fingers >= FINGERS.charge) {
    c.fingers = 0;
    out.fingers = {
      origin: eyeOf(e),
      dir: aimDirection(input.yaw, input.pitch),
    };
  }
  out.entity = {
    ...e,
    combat: c,
    slot: c.slot,
    action: actionBits(c, w, dt),
  };
  return out;
}
/** Switching: the input names the wanted slot. A weapon moves down and up at fixed rates
 * and turns round from wherever it is, so no sequence of switches gains time. The
 * cooldown keeps running for its own weapon; going to another weapon, firing it and
 * coming back takes longer than any weapon's interval (tested). */
function stepSwitch(
  c: CombatState,
  want: number | undefined,
  dt: number,
  rules: CombatRules,
  cues: Cue[],
) {
  const holster = (slot = c.from) => ticks(rules.table[slot]!.holsterTime, dt),
    raise = (slot: number) =>
      Math.max(1, ticks(rules.table[slot]!.drawTime, dt));
  if (c.draw > 0) c.draw--;
  const gone = c.drawTotal - c.draw;
  if (
    want !== undefined &&
    want !== c.slot &&
    !!rules.table[want] &&
    c.owned & (1 << want)
  ) {
    endReload(c);
    c.trigger = 0;
    c.bloom = 0;
    c.burst = 0;
    if (c.draw > 0 && c.from !== c.slot && gone < holster()) {
      if (want === c.from) {
        // Changed their mind before it was away: bring it back up from where it is.
        c.drawTotal = raise(want);
        c.draw = Math.max(1, Math.ceil((c.drawTotal * gone) / holster()));
      } else {
        c.draw = holster() - gone + raise(want);
        c.drawTotal = holster() + raise(want);
      }
    } else {
      // Up, or part of the way up: only that part has to come down again.
      const up = Math.max(0, 1 - c.draw / raise(c.slot)),
        down = holster(c.slot);
      c.from = c.slot;
      c.drawTotal = down + raise(want);
      c.draw = Math.min(down, Math.max(1, Math.ceil(down * up))) + raise(want);
    }
    c.slot = want;
    cues.push('switch');
  } else if (c.drawTotal > 0) {
    if (c.from !== c.slot && gone === Math.max(1, holster()))
      cues.push('raise');
    if (!c.draw) {
      c.drawTotal = 0;
      c.from = c.slot;
    }
  }
}
function setStage(c: CombatState, kind: ReloadKind, length: number) {
  c.reloadKind = kind;
  c.reload = c.reloadTotal = Math.max(1, length);
}
function endReload(c: CombatState) {
  c.reload = c.reloadTotal = 0;
  c.reloadKind = RELOAD_KIND.none;
  c.inserted = false;
}
function startReload(c: CombatState, w: WeaponStats, dt: number, cues: Cue[]) {
  c.inserted = false;
  if (w.reloadPerRound > 0)
    // Shells wait for the action to finish cycling the last shot.
    setStage(
      c,
      RELOAD_KIND.shellStart,
      Math.max(
        ticks(w.reloadStart, dt),
        c.cooldownSlot === c.slot ? Math.ceil(c.cooldown) : 0,
      ),
    );
  else if (c.ammo[c.slot]!.mag > 0)
    setStage(c, RELOAD_KIND.tactical, ticks(w.reloadTime, dt));
  else setStage(c, RELOAD_KIND.empty, ticks(w.reloadEmpty, dt));
  cues.push('reload');
}
/** One tick of a reload. Rounds move here and nowhere else: once per magazine at its
 * `in` mark, or one per finished shell. Cancelling earlier moves nothing. */
function stepReload(
  c: CombatState,
  w: WeaponStats,
  dt: number,
  rules: CombatRules,
  cues: Cue[],
) {
  const ammo = c.ammo[c.slot]!,
    more = () =>
      ammo.mag < w.magazine && (ammo.reserve > 0 || rules.infiniteAmmo),
    load = (rounds: number) => {
      const take = rules.infiniteAmmo ? rounds : Math.min(rounds, ammo.reserve);
      ammo.mag += take;
      if (!rules.infiniteAmmo) ammo.reserve -= take;
    };
  c.reload--;
  if (c.reloadKind <= RELOAD_KIND.empty) {
    const gone = c.reloadTotal - c.reload,
      mark = (share: number) => Math.max(1, Math.round(c.reloadTotal * share));
    if (gone === mark(w.reloadMarks.out)) cues.push('mag-out');
    if (!c.inserted && gone >= mark(w.reloadMarks.in)) {
      load(Math.max(0, w.magazine - ammo.mag));
      c.inserted = true;
      cues.push('mag-in');
    }
    if (c.reloadKind === RELOAD_KIND.empty && gone === mark(w.reloadMarks.rack))
      cues.push('rack');
  } else if (!c.reload) {
    if (c.reloadKind === RELOAD_KIND.shellInsert) {
      load(1);
      cues.push('shell-in');
    }
    if (c.reloadKind !== RELOAD_KIND.shellClose) {
      if (more())
        setStage(c, RELOAD_KIND.shellInsert, ticks(w.reloadPerRound, dt));
      else {
        setStage(c, RELOAD_KIND.shellClose, ticks(w.reloadEnd, dt));
        cues.push('rack');
      }
      return;
    }
  }
  if (!c.reload) {
    endReload(c);
    cues.push('reload-done');
  }
}
