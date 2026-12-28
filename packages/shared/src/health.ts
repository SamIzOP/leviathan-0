import type { HitCause, HitZone } from './types';
/** One authoritative application of damage. `id` names it, so nothing (a replayed
 * input, a repeated message) can apply or show the same damage twice. */
export interface DamageEvent {
  /** Bullets use `shooter:seq:target`, see `hitId`. */
  id: string;
  tick: number;
  /** Entity ids; the source is empty for the environment. */
  source: string;
  target: string;
  /** Weapon slot, or the effect that did it. */
  type: HitCause;
  zone: HitZone;
  crit: boolean;
  amount: number;
}
export interface DamageResult {
  health: number;
  /** Damage that counted: never more than the health that was left. */
  applied: number;
  /** This event took the target from standing to 0. */
  incapacitated: boolean;
}
export const hitId = (shooter: string, seq: number, target: string) =>
  `${shooter}:${seq}:${target}`;
/** Health after an event, always within 0…max. An invalid amount changes nothing. */
export function applyDamage(
  health: number,
  max: number,
  event: DamageEvent,
): DamageResult {
  const before = Math.max(0, Math.min(max, health)),
    amount = Number.isFinite(event.amount) ? Math.max(0, event.amount) : 0,
    after = Math.max(0, before - amount);
  return {
    health: after,
    applied: before - after,
    incapacitated: before > 0 && after === 0,
  };
}
/** Remembers recent event ids: the server's duplicate guard and the client's. */
export class SeenIds {
  private ids = new Set<string>();
  constructor(private limit = 512) {}
  /** True the first time an id is offered. */
  first(id: string) {
    if (this.ids.has(id)) return false;
    this.ids.add(id);
    // Sets iterate in insertion order, so this drops the oldest.
    if (this.ids.size > this.limit)
      this.ids.delete(this.ids.values().next().value!);
    return true;
  }
  clear() {
    this.ids.clear();
  }
}
