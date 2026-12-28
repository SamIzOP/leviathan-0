/** Scripted inputs for the gallery, the pose sheets and the animation tests. They
 * run the real shared weapon step, so timing is the game's own. */
import {
  ACTION,
  BUTTON,
  FIRE_BUTTON,
  WEAPONS,
  combatRules,
  initialCombat,
  stepWeapon,
  type CombatRules,
  type CombatStep,
  type Entity,
  type MoveMode,
} from '@leviathan/shared';
export const TICK = 1 / 60;
interface Beat {
  buttons?: number;
  weapon?: number;
  mode?: MoveMode;
  speed?: number;
  vy?: number;
  /** Look speed, rad/s. */
  yaw?: number;
  wall?: 1 | -1;
  blocked?: boolean;
}
const F = FIRE_BUTTON.fire,
  A = FIRE_BUTTON.ads,
  R = FIRE_BUTTON.reload,
  RUN = { speed: 8.5, buttons: BUTTON.sprint };
const tap = (t: number, at: number) => t >= at && t < at + 0.05;
const SCRIPTS: Record<string, (t: number, slot: number) => Beat> = {
  idle: () => ({}),
  walk: () => ({ speed: 5 }),
  sprint: () => RUN,
  aim: (t) => ({ buttons: t > 0.1 ? A : 0 }),
  fire: (t) => ({ buttons: tap(t, 0.1) ? F : 0 }),
  burst: (t) => ({ buttons: t > 0.1 && t < 1.1 ? F : 0 }),
  aimfire: (t) => ({ buttons: t < 0.6 ? A : A | (t < 1.4 ? F : 0) }),
  reload: (t) => ({ buttons: tap(t, 0.1) ? R : 0 }),
  empty: (t) => ({ buttons: tap(t, 0.1) ? R : 0 }),
  aimreload: (t) => ({ buttons: A | (tap(t, 0.4) ? R : 0) }),
  interrupt: (t) => ({ buttons: tap(t, 0.1) ? R : tap(t, 1.3) ? F : 0 }),
  switch: (t, slot) => ({ weapon: t > 0.1 ? (slot + 1) % 3 : slot }),
  cancel: (t, slot) => ({
    buttons: tap(t, 0.1) ? R : 0,
    weapon: t > 0.7 ? (slot + 1) % 3 : slot,
  }),
  slide: (t) => (t < 0.3 ? RUN : { mode: 'SLIDE', speed: 10 }),
  wallleft: () => ({ mode: 'WALLRUN', speed: 9, wall: -1 }),
  wallright: () => ({ mode: 'WALLRUN', speed: 9, wall: 1 }),
  jump: (t) =>
    t < 0.2 || t > 0.95
      ? { speed: 6 }
      : { mode: 'AIR', speed: 6, vy: 6.5 - 18 * (t - 0.2) },
  mantle: (t) => (t < 0.2 ? { speed: 5 } : t < 0.7 ? { mode: 'MANTLE' } : {}),
  blocked: (t) => ({ blocked: t > 0.1 }),
  sprintfire: (t) => ({
    speed: 8.5,
    buttons: BUTTON.sprint | (tap(t, 0.6) ? F : 0),
  }),
  turn: (t) => ({ yaw: t < 0.6 ? 3.5 : 0 }),
};
export const scenarioNames = Object.keys(SCRIPTS);
export class ScenarioRun {
  entity: Entity;
  rules: CombatRules = combatRules();
  ads = 0;
  time = 0;
  tick = 0;
  look = { yaw: 0, pitch: 0 };
  constructor(
    public slot: number,
    public name: string,
  ) {
    const combat = initialCombat(31);
    combat.slot = slot;
    const ammo = combat.ammo[slot]!;
    if (['reload', 'aimreload', 'cancel', 'interrupt'].includes(name))
      ammo.mag = Math.ceil(ammo.mag / 2);
    if (name === 'empty') ammo.mag = 0;
    this.entity = {
      id: 'viewer',
      type: 'player',
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      health: 100,
      flags: 0,
      combat,
      slot,
    };
  }
  /** One simulation tick. */
  step(): CombatStep {
    const b = SCRIPTS[this.name]!(this.time, this.slot),
      e = this.entity,
      mode = b.mode ?? 'GROUND';
    e.velocity = { x: 0, y: b.vy ?? 0, z: -(b.speed ?? 0) };
    e.move = {
      mode,
      buttons: (b.buttons ?? 0) & BUTTON.sprint,
      airJumps: 0,
      coyote: 0,
      buffer: 0,
      crouched: false,
      slideTicks: 0,
      slideCooldown: 0,
      lockouts: [],
      mantle: null,
      wall: b.wall
        ? {
            id: 'w',
            axis: 'x',
            dir: b.wall,
            plane: 0,
            run: 1,
            ticks: 0,
            rise: 0,
          }
        : null,
    };
    this.look = { yaw: (b.yaw ?? 0) * TICK, pitch: 0 };
    const out = stepWeapon(
      { ...e.combat!, ammo: e.combat!.ammo.map((a) => ({ ...a })) },
      e,
      {
        seq: this.tick + 1,
        tick: this.tick,
        x: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        buttons: b.buttons ?? 0,
        weapon: b.weapon ?? this.slot,
      },
      TICK,
      this.rules,
    );
    this.entity = out.entity;
    if (b.blocked)
      this.entity.action = (out.entity.action ?? 0) | ACTION.blocked;
    this.tick++;
    this.time = this.tick * TICK;
    return out;
  }
  /** Seconds until the interesting part is over. */
  static length(name: string, slot: number) {
    const w = WEAPONS[slot]!;
    if (!/reload|empty|interrupt|cancel/.test(name)) return 1.6;
    return w.reloadPerRound
      ? w.reloadStart + w.reloadPerRound * w.magazine + w.reloadEnd + 0.4
      : Math.max(w.reloadTime, w.reloadEmpty) + 0.7;
  }
  /** The eased aim fraction, as combat/index.ts computes it. */
  aim(dt: number) {
    const c = this.entity.combat!,
      t = Math.min(
        1,
        c.ads / Math.max(1, Math.round(WEAPONS[c.slot]!.adsTime * 60)),
      ),
      target = t * t * (3 - 2 * t);
    this.ads += (target - this.ads) * (1 - Math.exp(-dt / 0.03));
    if (Math.abs(this.ads - target) < 1e-3) this.ads = target;
    return this.ads;
  }
}
