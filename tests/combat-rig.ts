import {
  ALL_WEAPONS,
  CONFIG,
  WEAPONS,
  cloneCombat,
  combatRules,
  initialCombat,
  makeEntity,
  stepWeapon,
  type CombatRules,
  type CombatState,
  type Cue,
  type Entity,
  type Input,
  type Shot,
} from '@leviathan/shared';
export const DT = 1 / CONFIG.tickRate;
export const slotOf = (id: string) => {
  const slot = WEAPONS.findIndex((w) => w.id === id);
  if (slot < 0) throw new Error(`no weapon ${id}`);
  return slot;
};
export const ticksOf = (seconds: number) =>
  Math.max(0, Math.round(seconds / DT));
export const STAGE = ['kestrel', 'riveter', 'breaker'] as const;
/** The weapon half of the shared step, one input at a time. */
export class Rig {
  c: CombatState;
  e: Entity = makeEntity('rig');
  tick = 0;
  cues: { tick: number; cue: Cue }[] = [];
  shots: (Shot & { tick: number })[] = [];
  rules: CombatRules;
  constructor(id: string, infiniteAmmo = false, rpm?: number) {
    this.rules = combatRules(rpm ? { [id]: { rpm } } : undefined, infiniteAmmo);
    const slot = slotOf(id);
    this.c = {
      ...initialCombat(ALL_WEAPONS, this.rules.table, 1234),
      slot,
      from: slot,
    };
  }
  get w() {
    return this.rules.table[this.c.slot]!;
  }
  get ammo() {
    return this.c.ammo[this.c.slot]!;
  }
  step(buttons = 0, weapon?: number, over: Partial<Input> = {}) {
    this.tick++;
    const out = stepWeapon(
      cloneCombat(this.c),
      this.e,
      {
        seq: 0,
        tick: 0,
        x: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        buttons,
        ...(weapon === undefined ? {} : { weapon }),
        ...over,
      },
      DT,
      this.rules,
    );
    this.c = out.entity.combat!;
    for (const cue of out.cues) this.cues.push({ tick: this.tick, cue });
    for (const shot of out.shots) this.shots.push({ ...shot, tick: this.tick });
    return out;
  }
  run(n: number, buttons = 0, weapon?: number) {
    for (let i = 0; i < n; i++) this.step(buttons, weapon);
    return this;
  }
  names() {
    return this.cues.map((c) => c.cue);
  }
  at(cue: Cue) {
    return this.cues.filter((c) => c.cue === cue).map((c) => c.tick);
  }
}
