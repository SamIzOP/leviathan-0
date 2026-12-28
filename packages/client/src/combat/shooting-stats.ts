import {
  adsTicks,
  type CombatEvent,
  type CombatRules,
  type CombatStep,
  type HitZone,
  type Vec3,
} from '@leviathan/shared';
/** Shots further apart than this start a new string for rate and DPS. */
const STRING_GAP = 60;
type Hit = Extract<CombatEvent, { t: 'hit' }>;
/** Measures what the weapon really does: rate, reload, switch and aim times from the
 * predicted ticks; accepted shots, accuracy and damage from the server's events. */
export class ShootingStats {
  private tick = 0;
  /** First shot number that counts. */
  private from = 0;
  private slot = -1;
  private shots: { first: number; last: number; count: number } | null = null;
  private stringDamage = 0;
  private reloadAt = 0;
  private switchAt = 0;
  private aimAt = 0;
  private ads = 0;
  predicted = 0;
  confirmed = 0;
  rejected = 0;
  pellets = 0;
  pelletHits = 0;
  hits = 0;
  criticals = 0;
  damage = 0;
  zones: Partial<Record<HitZone, number>> = {};
  /** Seconds and rounds per minute; undefined until measured. */
  rpm?: number;
  reload?: number;
  swap?: number;
  aim?: number;
  dps?: number;
  last?: { at: Vec3; zone: HitZone; amount: number; crit: boolean };
  /** Start again. `shots` is the shot number the next shot will carry. */
  reset(shots = 0) {
    Object.assign(this, new ShootingStats());
    this.from = shots;
  }
  /** One predicted tick, after the shared step. */
  step(out: CombatStep, rules: CombatRules, dt: number) {
    const c = out.entity.combat;
    if (!c) return;
    this.tick++;
    const w = rules.table[c.slot]!;
    if (c.slot !== this.slot) {
      // Measurements describe one weapon; the shot counters run on.
      this.slot = c.slot;
      this.shots = null;
      this.rpm = this.reload = this.aim = this.dps = undefined;
      this.pellets = this.pelletHits = this.hits = this.criticals = 0;
      this.damage = 0;
      this.zones = {};
    }
    for (let i = 0; i < out.shots.length; i++) {
      this.predicted++;
      // A shot interrupts a shell reload: that one was never completed.
      this.reloadAt = 0;
      const s = this.shots;
      if (s && this.tick - s.last <= STRING_GAP) {
        s.last = this.tick;
        s.count++;
        this.rpm = ((s.count - 1) * 60) / ((s.last - s.first) * dt);
      } else {
        this.shots = { first: this.tick, last: this.tick, count: 1 };
        this.stringDamage = 0;
      }
    }
    for (const cue of out.cues) {
      if (cue === 'reload') this.reloadAt = this.tick;
      else if (cue === 'reload-done' && this.reloadAt) {
        this.reload = (this.tick - this.reloadAt + 1) * dt;
        this.reloadAt = 0;
      } else if (cue === 'switch') {
        this.switchAt = this.tick;
        this.reloadAt = 0;
      }
    }
    if (this.switchAt && !c.draw) {
      this.swap = (this.tick - this.switchAt) * dt;
      this.switchAt = 0;
    }
    // Only a rise that starts from the hip and is never let go counts.
    if (c.ads < this.ads || !c.ads) this.aimAt = 0;
    else if (!this.ads) this.aimAt = this.tick;
    if (this.aimAt && c.ads === adsTicks(w, dt)) {
      this.aim = (this.tick - this.aimAt + 1) * dt;
      this.aimAt = 0;
    }
    this.ads = c.ads;
  }
  /** An authoritative event. Returns true if it is one of this player's weapon hits. */
  confirm(e: CombatEvent, localId: string, rules: CombatRules, dt: number) {
    if (e.t === 'shot' && e.shooter === localId && e.seq >= this.from) {
      this.confirmed++;
      // A shot still on its way when the weapon changed is not this weapon's.
      if (e.weapon === this.slot) {
        this.pellets += e.flesh.length;
        this.pelletHits += e.flesh.filter(Boolean).length;
      }
    }
    if (e.t !== 'hit' || e.source !== localId || e.cause !== this.slot)
      return false;
    this.hit(e);
    const s = this.shots,
      w = rules.table[e.cause];
    // One shot has no rate.
    if (s && s.count > 1 && w)
      this.dps =
        this.stringDamage / ((s.last - s.first) * dt + 60 / Math.max(1, w.rpm));
    return true;
  }
  private hit(e: Hit) {
    this.hits++;
    if (e.crit) this.criticals++;
    this.damage += e.amount;
    this.stringDamage += e.amount;
    this.zones[e.zone] = (this.zones[e.zone] ?? 0) + 1;
    this.last = { at: e.at, zone: e.zone, amount: e.amount, crit: e.crit };
  }
  /** The server's own shot counter: what it processed but never announced, it refused. */
  authority(shots: number) {
    this.rejected = Math.max(0, shots - this.from - this.confirmed);
  }
  get accuracy() {
    return this.pellets ? this.pelletHits / this.pellets : undefined;
  }
  get damagePerShot() {
    return this.hits ? this.damage / this.hits : undefined;
  }
}
