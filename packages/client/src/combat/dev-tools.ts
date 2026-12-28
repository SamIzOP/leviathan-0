import {
  WEAPONS,
  adsTicks,
  currentSpread,
  impactSurface,
  reloadPhase,
  type CombatEvent,
  type CombatRules,
  type Entity,
  type Level,
} from '@leviathan/shared';
import type { DevPanel } from '../dev-panel';
import type { InputReader } from '../input';
import type { CombatClient } from './index';
export interface CombatDevFrame {
  playing: boolean;
  predicted?: Entity;
  rules: CombatRules;
  level?: Level;
  lastDebug?: Extract<CombatEvent, { t: 'debug' }>;
  tickSeconds: number;
}
const STAGES = ['NONE', 'TACTICAL', 'EMPTY', 'OPENING', 'SHELL', 'CLOSING'];
const n = (value: number | undefined, digits = 2) =>
  value === undefined ? '—' : value.toFixed(digits);
/** The COMBAT section of the developer panel and its live readout. Anything that
 * changes the simulation is a server command; the rest is local presentation. */
export class CombatDevTools {
  private readout = document.createElement('pre');
  private due = 0;
  constructor(
    private panel: DevPanel,
    private combat: CombatClient,
    private input: InputReader,
  ) {
    this.readout.id = 'combat-debug';
    this.readout.hidden = true;
    document.body.append(this.readout);
    panel.combat = () => this.build();
  }
  /** Take a weapon in hand, asking for it first if it is not owned. */
  equip(slot: number) {
    if (!(this.input.owned & (1 << slot))) {
      this.panel.command('give-weapon', { weapon: slot });
      this.input.owned |= 1 << slot;
    }
    this.input.selectSlot(slot);
  }
  resetStats(shots = 0) {
    this.combat.shooting.reset(shots);
  }
  private build() {
    const { panel, combat } = this,
      saved = (panel.preferences.combat ??= {}),
      section = panel.section('COMBAT');
    const equip = document.createElement('div');
    equip.className = 'dev-presets';
    WEAPONS.forEach((w, i) =>
      equip.append(
        panel.button(`${i + 1} ${w.id.toUpperCase()}`, `Equip ${w.name}.`, () =>
          this.equip(i),
        ),
      ),
    );
    section.append(equip);
    for (const [label, title, action] of [
      [
        'REFILL MAGAZINE',
        'Fill the magazine of the weapon in hand.',
        'refill-magazine',
      ],
      [
        'REFILL RESERVE',
        'Fill the reserve of the weapon in hand.',
        'refill-reserve',
      ],
      [
        'RESET CURRENT WEAPON',
        'Starting ammunition, no reload, cooldown or bloom.',
        'reset-weapon',
      ],
      [
        'RESET TARGETS',
        'Stand every target up again with full health.',
        'reset-targets',
      ],
      [
        'RECOVER NOW',
        'End your own incapacitation without waiting.',
        'recover-self',
      ],
    ] as const)
      section.append(panel.button(label, title, () => panel.command(action)));
    section.append(
      panel.button('SPAWN RANGE TARGETS', 'Five targets ahead of you.', () =>
        panel.command('spawn-range', { count: 5 }),
      ),
      panel.button('CLEAR IMPACT DECALS', 'Remove every bullet mark.', () =>
        combat.clearDecals(),
      ),
      panel.button('CLEAR PARTICLES', 'Remove live sparks and smoke.', () =>
        combat.clearParticles(),
      ),
      panel.button(
        'RESET STATISTICS',
        'Start the shooting measurements again.',
        () => this.resetStats(this.shots),
      ),
    );
    const state = panel.state?.combat;
    for (const [key, label, title, on] of [
      [
        'no-spread',
        'DISABLE SPREAD',
        'Every shot leaves exactly along the aim, on the server too.',
        state?.noSpread,
      ],
      [
        'isolated-damage',
        'ISOLATED DAMAGE TEST',
        'Targets report damage but keep full health.',
        state?.isolatedDamage,
      ],
    ] as const)
      panel.checkbox(section, label, title, `combat-${key}`, !!on, (v) =>
        panel.command(key, { enabled: v }),
      );
    const local = (
      key: 'diagnostics' | 'damage' | 'noRecoil',
      label: string,
      title: string,
      apply: (on: boolean) => void,
      initial = false,
    ) => {
      const on = saved[key] ?? initial;
      apply(on);
      panel.checkbox(section, label, title, `combat-${key}`, on, (v) => {
        saved[key] = v;
        panel.save();
        apply(v);
      });
    };
    local(
      'noRecoil',
      'DISABLE RECOIL',
      'Shots no longer move your view.',
      (on) => {
        combat.noRecoil = on;
        combat.settle();
      },
    );
    local(
      'damage',
      'DAMAGE NUMBERS',
      'Show confirmed damage over targets.',
      (on) => (combat.damageNumbers = on),
      true,
    );
    local(
      'diagnostics',
      'COMBAT DIAGNOSTICS',
      'Live weapon, network and effect readout.',
      () => {},
    );
    panel.slider(
      section,
      'TARGET SPEED',
      'combat-target-speed',
      0,
      3,
      0.25,
      state?.targetSpeed ?? 1,
      'Pace of the scripted range targets; 0 stops them.',
      (v) => panel.command('target-speed', { value: v }),
    );
  }
  /** Next shot number, so a reset ignores shots still on their way. */
  private shots = 0;
  frame(now: number, f: CombatDevFrame) {
    this.shots = f.predicted?.combat?.shots ?? 0;
    const show = f.playing && !!this.panel.preferences.combat?.diagnostics;
    if (this.readout.hidden === show) this.readout.hidden = !show;
    if (!show || now < this.due) return;
    this.due = now + 100;
    this.readout.textContent = this.text(f);
  }
  private text({
    predicted,
    rules,
    level,
    lastDebug,
    tickSeconds,
  }: CombatDevFrame) {
    const c = predicted?.combat;
    if (!predicted || !c) return 'NO WEAPON STATE';
    const w = rules.table[c.slot]!,
      ammo = c.ammo[c.slot]!,
      s = this.combat.shooting,
      fx = this.combat.stats(),
      recoil = this.combat.recoilOffset,
      phase = reloadPhase(c, w),
      path = this.combat.lastPaths[0],
      state = c.draw
        ? 'SWITCHING'
        : phase.kind
          ? 'RELOADING'
          : c.cooldown > 0 && c.cooldownSlot === c.slot
            ? 'CYCLING'
            : ammo.mag
              ? 'READY'
              : 'EMPTY',
      ms = (ticks: number) => (ticks * tickSeconds * 1000).toFixed(0);
    return [
      `WEAPON ${w.name}  ID ${w.id}  SLOT ${c.slot + 1}`,
      `STATE ${state}  AMMO ${ammo.mag} / ${ammo.reserve}`,
      `COOLDOWN ${ms(Math.max(0, c.cooldown))} MS (SLOT ${c.cooldownSlot + 1})  SHOT ${c.shots}  BURST ${c.burst}`,
      `RELOAD ${STAGES[phase.kind]} ${(phase.t * 100).toFixed(0)} %${phase.inserted ? ' SEATED' : phase.out ? ' OUT' : ''}`,
      `SPREAD ${n(currentSpread(w, c, predicted, tickSeconds))}°  BLOOM ${n(c.bloom)}°  AIM ${((100 * c.ads) / adsTicks(w, tickSeconds)).toFixed(0)} %`,
      `RECOIL OFFSET ${n(recoil.pitch)}° UP  ${n(recoil.yaw)}° RIGHT`,
      `SHOTS PREDICTED ${s.predicted}  CONFIRMED ${s.confirmed}  REJECTED ${s.rejected}`,
      `HITS ${s.hits}  CRITICAL ${s.criticals}  ACCURACY ${s.accuracy === undefined ? '—' : `${(s.accuracy * 100).toFixed(0)} %`}`,
      `LAST SURFACE ${path?.normal && level ? impactSurface(level, path.box, path.end).toUpperCase() : 'NONE'}${path?.blocked ? ' (MUZZLE BLOCKED)' : ''}  AT ${path ? `${n(path.end.x, 1)} ${n(path.end.y, 1)} ${n(path.end.z, 1)}  ${n(path.distance, 1)} M` : '—'}`,
      `LAST HIT ${s.last ? `${s.last.zone.toUpperCase()} ${s.last.amount.toFixed(1)}  AT ${n(s.last.at.x, 1)} ${n(s.last.at.y, 1)} ${n(s.last.at.z, 1)}` : '—'}`,
      lastDebug
        ? `HITBOX TICK ${lastDebug.rewindTick.toFixed(1)} OF ${lastDebug.tick}  COMPENSATION ${ms(lastDebug.tick - lastDebug.rewindTick)} MS`
        : 'HITBOX TICK — (TURN ON SHOT RAYS OR HISTORICAL VOLUMES)',
      `PARTICLES ${fx.particles ?? 0}  DECALS ${fx.decals ?? 0}  VOICES ${fx.voices ?? 0}`,
    ].join('\n');
  }
}
