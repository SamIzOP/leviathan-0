import { describe, expect, it } from 'vitest';
import {
  ACTION,
  COMBAT,
  FIRE_BUTTON,
  LOADOUTS,
  RELOAD_KIND,
  WEAPONS,
  WEAPON_LIMITS,
  actionBits,
  adsTicks,
  combatMatches,
  currentSpread,
  initialCombat,
  loadoutMask,
  randomSeed,
  reloadPhase,
  weaponTable,
  type Entity,
  type MoveMode,
} from '@leviathan/shared';
import { DT, Rig, STAGE, slotOf, ticksOf } from './combat-rig';
const { fire: FIRE, ads: ADS, reload: RELOAD } = FIRE_BUTTON;

describe('weapon definitions', () => {
  it('match the design brief for the three operator weapons', () => {
    const [kestrel, riveter, breaker] = WEAPONS;
    expect(kestrel).toMatchObject({
      id: 'kestrel',
      name: 'KESTREL-9',
      mode: 'semi',
      magazine: 15,
      reserveStart: 90,
      rpm: 360,
      damage: 32,
      headshot: 1.75,
      reloadTime: 1.35,
      reloadEmpty: 1.65,
      drawTime: 0.22,
      adsTime: 0.15,
      falloffStart: 35,
      range: 120,
    });
    expect(riveter).toMatchObject({
      id: 'riveter',
      name: 'RIVETER-30',
      mode: 'auto',
      magazine: 30,
      reserveStart: 180,
      rpm: 720,
      damage: 21,
      headshot: 1.6,
      reloadTime: 1.85,
      reloadEmpty: 2.25,
      drawTime: 0.32,
      adsTime: 0.2,
      falloffStart: 55,
      range: 180,
    });
    expect(breaker).toMatchObject({
      id: 'breaker',
      name: 'BREAKER-8',
      mode: 'pump',
      magazine: 8,
      reserveStart: 48,
      rpm: 90,
      pellets: 10,
      damage: 12,
      headshot: 1.25,
      reloadPerRound: 0.48,
      drawTime: 0.38,
      adsTime: 0.25,
      falloffStart: 12,
      range: 55,
    });
  });
  it('are complete, in bounds and consistent', () => {
    expect(new Set(WEAPONS.map((w) => w.id)).size).toBe(WEAPONS.length);
    for (const w of WEAPONS) {
      for (const [key, [min, max]] of Object.entries(WEAPON_LIMITS)) {
        const value = w[key as keyof typeof WEAPON_LIMITS];
        expect(value, `${w.id}.${key}`).toBeGreaterThanOrEqual(min);
        expect(value, `${w.id}.${key}`).toBeLessThanOrEqual(max);
      }
      expect(w.reserveStart).toBeLessThanOrEqual(w.reserveMax);
      const { out, in: seat, rack } = w.reloadMarks;
      expect(out).toBeLessThan(seat);
      expect(seat).toBeLessThanOrEqual(rack);
      expect(rack).toBeLessThanOrEqual(1);
      expect(w.reloadPerRound > 0 || w.reloadTime > 0).toBe(true);
      expect(w.reloadEmpty).toBeGreaterThanOrEqual(w.reloadTime);
      expect(w.spreadAds).toBeLessThan(w.spreadHip);
      expect(w.recoilPattern.length).toBeGreaterThanOrEqual(8);
      expect(w.recoilPattern[0]![0]).toBe(w.recoilPitch);
      for (const [, yaw] of w.recoilPattern)
        expect(Math.abs(yaw)).toBeLessThanOrEqual(w.recoilYaw + 1e-9);
      if (w.falloffEnd) expect(w.falloffEnd).toBeLessThanOrEqual(w.range);
    }
    for (const id of STAGE)
      expect(WEAPONS[slotOf(id)]).toMatchObject({
        moveSpeed: 1,
        adsMoveSpeed: 1,
        sprintToFire: 0,
        blocksSprint: false,
      });
  });
  it('start a mission with the three operator weapons, full magazines and reserves', () => {
    expect(LOADOUTS.mission).toEqual([...STAGE]);
    expect(loadoutMask('mission')).toBe(0b111);
    expect(loadoutMask('development')).toBe(0b11111);
    const c = initialCombat();
    expect(c.owned).toBe(0b111);
    c.ammo.forEach((a, i) =>
      expect(a).toEqual({
        mag: WEAPONS[i]!.magazine,
        reserve: WEAPONS[i]!.reserveStart,
      }),
    );
  });
  it('scale the whole recoil pattern when a live edit changes the kick', () => {
    const base = WEAPONS[1]!,
      w = weaponTable({ riveter: { recoilPitch: base.recoilPitch * 2 } })[1]!;
    w.recoilPattern.forEach(([p, y], i) => {
      expect(p).toBeCloseTo(base.recoilPattern[i]![0] * 2, 12);
      expect(y).toBe(base.recoilPattern[i]![1]);
    });
  });
});

describe('fire timing', () => {
  it('holds any rate exactly over time, with gaps of whole ticks either side of it', () => {
    for (const rpm of [360, 450, 700, 720, 850, 1000, 1111]) {
      const r = new Rig('riveter', true, rpm).run(36_000, FIRE);
      const exact = 3600 / rpm,
        gaps = r.shots.slice(1).map((s, i) => s.tick - r.shots[i]!.tick);
      expect(Math.min(...gaps), `${rpm}`).toBeGreaterThanOrEqual(
        Math.floor(exact),
      );
      expect(Math.max(...gaps), `${rpm}`).toBeLessThanOrEqual(Math.ceil(exact));
      // Ten minutes of held fire: within one shot of the ideal count.
      expect(Math.abs(r.shots.length - 36_000 / exact)).toBeLessThanOrEqual(1);
    }
  });
  it('never banks time: after any pause the next shots are a full interval apart', () => {
    for (const pause of [0, 1, 2, 3, 7, 600]) {
      const r = new Rig('riveter', true, 1000);
      r.run(20, FIRE).run(pause).run(20, FIRE);
      const ticks = r.shots.map((s) => s.tick);
      for (let i = 1; i < ticks.length; i++)
        expect(ticks[i]! - ticks[i - 1]!).toBeGreaterThanOrEqual(3);
      // Any four shots take at least three exact intervals (10.8 ticks), rounded down.
      for (let i = 3; i < ticks.length; i++)
        expect(ticks[i]! - ticks[i - 3]!).toBeGreaterThanOrEqual(10);
    }
  });
  it('fires a semi-automatic once per pull and an automatic until release', () => {
    expect(new Rig('kestrel').run(120, FIRE).shots).toHaveLength(1);
    expect(new Rig('breaker').run(120, FIRE).shots).toHaveLength(1);
    const auto = new Rig('riveter').run(26, FIRE);
    expect(auto.shots).toHaveLength(6);
    auto.run(120);
    expect(auto.shots).toHaveLength(6);
  });
  it('honours a press made just before the weapon is ready, exactly once', () => {
    for (const id of STAGE) {
      const r = new Rig(id);
      r.step(FIRE);
      const interval = 3600 / r.w.rpm;
      r.run(interval - 4);
      r.step(FIRE);
      r.run(200);
      expect(r.shots, id).toHaveLength(2);
      expect(r.shots[1]!.tick - r.shots[0]!.tick, id).toBe(interval);
      // A press much too early is forgotten.
      const early = new Rig('breaker');
      early.step(FIRE);
      early.step();
      early.step(FIRE);
      early.run(200);
      expect(early.shots).toHaveLength(1);
    }
  });
  it('numbers every shot once and fires the right number of pellets', () => {
    const r = new Rig('breaker');
    for (let i = 0; i < 5; i++) {
      r.step(FIRE);
      r.run(45);
    }
    expect(r.shots.map((s) => s.seq)).toEqual([0, 1, 2, 3, 4]);
    for (const s of r.shots) expect(s.dirs).toHaveLength(10);
    // The action moves 0.2 s after each shot.
    expect(r.at('cycle')).toEqual(r.shots.map((s) => s.tick + 12));
  });
});

describe('reloading', () => {
  const total = (r: Rig) => r.c.ammo.reduce((n, a) => n + a.mag + a.reserve, 0);
  it('takes the briefed time from a partial and from an empty magazine', () => {
    for (const id of ['kestrel', 'riveter']) {
      const r = new Rig(id);
      r.ammo.mag = 4;
      r.step(RELOAD);
      expect(r.c.reloadKind).toBe(RELOAD_KIND.tactical);
      r.run(400);
      expect(r.at('reload-done')[0]! - r.at('reload')[0]! + 1).toBe(
        ticksOf(r.w.reloadTime),
      );
      expect(r.names()).toEqual(['reload', 'mag-out', 'mag-in', 'reload-done']);
      const e = new Rig(id);
      e.ammo.mag = 0;
      e.step(RELOAD);
      expect(e.c.reloadKind).toBe(RELOAD_KIND.empty);
      e.run(400);
      expect(e.at('reload-done')[0]! - e.at('reload')[0]! + 1).toBe(
        ticksOf(e.w.reloadEmpty),
      );
      expect(e.names()).toEqual([
        'reload',
        'mag-out',
        'mag-in',
        'rack',
        'reload-done',
      ]);
    }
  });
  it('loads shells one by one: start, 0.48 s each, then the action closes', () => {
    const r = new Rig('breaker');
    r.ammo.mag = 5;
    r.step(RELOAD);
    expect(r.c.reloadKind).toBe(RELOAD_KIND.shellStart);
    r.run(400);
    const start = r.at('reload')[0]! - 1,
      each = ticksOf(0.48);
    expect(r.at('shell-in')).toEqual(
      [1, 2, 3].map((n) => start + ticksOf(r.w.reloadStart) + each * n),
    );
    expect(r.at('reload-done')[0]).toBe(
      start + ticksOf(r.w.reloadStart) + each * 3 + ticksOf(r.w.reloadEnd),
    );
    expect(r.ammo).toEqual({ mag: 8, reserve: 45 });
  });
  it('waits for the action to cycle before the first shell', () => {
    const r = new Rig('breaker');
    r.ammo.mag = 1;
    r.step(FIRE);
    expect(r.c.reloadKind).toBe(RELOAD_KIND.shellStart);
    expect(r.c.reload).toBe(40);
  });
  it('moves nothing when cancelled before the magazine seats, and keeps the rounds after', () => {
    for (const after of [false, true]) {
      const r = new Rig('riveter');
      r.ammo.mag = 10;
      const seat = Math.round(ticksOf(r.w.reloadTime) * r.w.reloadMarks.in);
      r.step(RELOAD);
      r.run(seat - (after ? 1 : 2));
      expect(reloadPhase(r.c, r.w).inserted).toBe(after);
      r.step(0, 0);
      expect(r.c).toMatchObject({ reload: 0, reloadKind: 0, inserted: false });
      expect(r.c.ammo[1]).toEqual(
        after ? { mag: 30, reserve: 160 } : { mag: 10, reserve: 180 },
      );
    }
  });
  it('loads what is left when the reserve is short', () => {
    const r = new Rig('riveter');
    r.c.ammo[1] = { mag: 3, reserve: 5 };
    r.step(RELOAD);
    r.run(200);
    expect(r.ammo).toEqual({ mag: 8, reserve: 0 });
    r.step(RELOAD);
    expect(r.c.reload).toBe(0);
    const s = new Rig('breaker');
    s.c.ammo[2] = { mag: 0, reserve: 2 };
    s.step(RELOAD);
    s.run(400);
    expect(s.ammo).toEqual({ mag: 2, reserve: 0 });
    expect(s.names().at(-1)).toBe('reload-done');
  });
  it('ignores repeated reload input', () => {
    const r = new Rig('kestrel');
    r.ammo.mag = 1;
    for (let i = 0; i < 81; i++) r.step(i % 2 ? 0 : RELOAD);
    expect(r.at('reload')).toHaveLength(1);
    expect(r.ammo).toEqual({ mag: 15, reserve: 76 });
  });
  it('clicks once per pull on a completely empty weapon, never while held', () => {
    for (const id of STAGE) {
      const r = new Rig(id);
      r.c.ammo[r.c.slot] = { mag: 0, reserve: 0 };
      r.run(120, FIRE);
      expect(r.names(), id).toEqual(['empty']);
      r.run(3);
      r.run(60, FIRE);
      expect(r.names(), id).toEqual(['empty', 'empty']);
      expect(r.shots).toHaveLength(0);
    }
  });
  it('blocks the trigger during a magazine reload and resumes held automatic fire', () => {
    const r = new Rig('riveter');
    r.ammo.mag = 2;
    r.run(ticksOf(2.25) + 60, FIRE);
    const done = r.at('reload-done')[0]!;
    expect(r.shots.filter((s) => s.tick < done)).toHaveLength(2);
    expect(r.shots.filter((s) => s.tick >= done).length).toBeGreaterThan(5);
  });
  it('conserves ammunition through ten minutes of random input on every weapon', () => {
    const rng = randomSeed(77);
    const r = new Rig('kestrel'),
      start = total(r);
    let buttons = 0,
      slot = 0;
    for (let i = 0; i < 36_000; i++) {
      if (rng() < 0.2) buttons ^= FIRE;
      if (rng() < 0.05) buttons ^= ADS;
      if (rng() < 0.08) buttons ^= RELOAD;
      if (rng() < 0.012) slot = Math.floor(rng() * WEAPONS.length);
      r.step(buttons, slot);
      expect(total(r)).toBe(start - r.shots.length);
      for (const [k, a] of r.c.ammo.entries())
        if (a.mag < 0 || a.reserve < 0 || a.mag > WEAPONS[k]!.magazine)
          throw new Error(`slot ${k}: ${a.mag} / ${a.reserve}`);
    }
    expect(r.shots.length).toBeGreaterThan(200);
  });
});

describe('switching', () => {
  it('puts the old weapon away, then raises the new one for its equip time', () => {
    for (const [from, to] of [
      ['kestrel', 'riveter'],
      ['riveter', 'breaker'],
      ['breaker', 'kestrel'],
    ] as const) {
      const r = new Rig(from),
        b = WEAPONS[slotOf(to)]!,
        away = ticksOf(r.w.holsterTime);
      r.step(0, slotOf(to));
      expect(r.c.from).toBe(slotOf(from));
      r.run(200, FIRE);
      expect(r.at('switch')).toEqual([1]);
      expect(r.at('raise')).toEqual([1 + away]);
      if (to === 'riveter')
        expect(r.shots[0]!.tick).toBe(1 + away + ticksOf(b.drawTime));
      expect(r.c.from).toBe(slotOf(to));
      expect(r.c.drawTotal).toBe(0);
    }
  });
  it('keeps each weapon’s ammunition while it is away', () => {
    const r = new Rig('kestrel');
    r.step(FIRE);
    r.run(120, 0, 1);
    r.step(FIRE);
    r.run(120, 0, 2);
    r.step(FIRE);
    r.run(120, 0, 0);
    expect(r.c.ammo.slice(0, 3)).toEqual([
      { mag: 14, reserve: 90 },
      { mag: 29, reserve: 180 },
      { mag: 7, reserve: 48 },
    ]);
  });
  it('brings a half-lowered weapon straight back up', () => {
    const r = new Rig('breaker');
    r.step(0, 0);
    r.run(3);
    r.step(0, 2);
    expect(r.c.slot).toBe(2);
    expect(r.c.draw).toBeLessThan(ticksOf(0.38));
    r.run(r.c.draw);
    r.step(FIRE);
    expect(r.shots).toHaveLength(1);
  });
  it('limits a swap after a scattergun shot only by holster and equip', () => {
    for (const to of ['kestrel', 'riveter'] as const) {
      const r = new Rig('breaker');
      r.step(FIRE);
      r.step(0, slotOf(to));
      const from = r.tick;
      while (r.shots.length < 2) r.step(FIRE & -(r.tick % 2), slotOf(to));
      const least = ticksOf(0.28) + ticksOf(WEAPONS[slotOf(to)]!.drawTime);
      expect(r.shots[1]!.tick - from).toBeGreaterThanOrEqual(least);
      // One more tick at most: the trigger here is pressed on every other tick.
      expect(r.shots[1]!.tick - from).toBeLessThanOrEqual(least + 1);
    }
  });
  it('keeps the cooldown for the weapon that fired when it comes straight back', () => {
    for (let away = 1; away < 20; away++) {
      const r = new Rig('breaker', true);
      r.step(FIRE);
      r.run(away, 0, 0);
      while (r.shots.length < 2) r.step(FIRE & -(r.tick % 2), 2);
      expect(r.shots[1]!.weapon).toBe(2);
      expect(r.shots[1]!.tick - r.shots[0]!.tick).toBeGreaterThanOrEqual(40);
    }
  });
  it('takes longer to fire another weapon in between than any fire interval', () => {
    for (const a of WEAPONS)
      for (const b of WEAPONS)
        if (a !== b)
          expect(
            ticksOf(a.holsterTime) +
              ticksOf(b.drawTime) +
              ticksOf(b.holsterTime) +
              ticksOf(a.drawTime),
            `${a.id} ${b.id}`,
          ).toBeGreaterThanOrEqual(3600 / a.rpm);
  });
  it('gives no weapon a faster equip for changing direction half way', () => {
    // Every tick of dithering between two weapons, then settle on one.
    for (let first = 1; first < 40; first++)
      for (let second = 1; second < 6; second++) {
        const r = new Rig('breaker', true);
        r.run(first, 0, 1).run(second, 0, 2);
        r.step(0, 1);
        while (r.c.draw) r.step(0, 1);
        r.step(FIRE, 1);
        expect(r.shots).toHaveLength(1);
        expect(r.tick - 1).toBeGreaterThanOrEqual(
          ticksOf(0.28) + ticksOf(0.32),
        );
      }
  });
  it.each([5, 6, 7, 8])(
    'cannot beat a fire rate by switching (seed %i)',
    (seed) => {
      const rng = randomSeed(seed);
      const r = new Rig('breaker', true);
      let slot = 2,
        buttons = 0;
      for (let i = 0; i < 20_000; i++) {
        if (rng() < 0.05 * (seed - 4))
          slot = rng() < 0.6 ? 2 : Math.floor(rng() * 5);
        buttons = rng() < 0.5 ? FIRE : 0;
        r.step(buttons, slot);
      }
      for (const [k, w] of WEAPONS.entries()) {
        const ticks = r.shots.filter((s) => s.weapon === k).map((s) => s.tick);
        for (let i = 1; i < ticks.length; i++)
          expect(ticks[i]! - ticks[i - 1]!, w.id).toBeGreaterThanOrEqual(
            Math.floor(3600 / w.rpm),
          );
      }
      expect(r.shots.length).toBeGreaterThan(100);
    },
  );
  it('ignores weapons that do not exist or are not owned', () => {
    const r = new Rig('kestrel');
    r.c.owned = 0b111;
    for (const bad of [3, 4, 5, 15, -1, NaN, 0.5]) {
      r.step(0, bad);
      expect(r.c.slot).toBe(0);
      expect(r.c.draw).toBe(0);
    }
    expect(r.cues).toEqual([]);
  });
});

describe('aiming and spread', () => {
  const moving = (mode: MoveMode, speed: number): Entity => {
    const r = new Rig('kestrel').e;
    return {
      ...r,
      velocity: { x: speed, y: 0, z: 0 },
      move: { ...r.move!, mode },
    };
  };
  it('reaches full aim after exactly the aim time and falls back as fast', () => {
    for (const id of STAGE) {
      const r = new Rig(id),
        full = ticksOf(r.w.adsTime);
      expect(adsTicks(r.w, DT)).toBe(full);
      r.run(full - 1, ADS);
      expect(r.c.ads).toBe(full - 1);
      r.run(20, ADS);
      expect(r.c.ads).toBe(full);
      r.run(full);
      expect(r.c.ads).toBe(0);
    }
  });
  it('drops the aim during a switch and takes it up again afterwards', () => {
    const r = new Rig('riveter').run(30, ADS);
    r.step(ADS, 0);
    r.run(12, ADS);
    expect(r.c.ads).toBe(0);
    r.run(40, ADS);
    expect(r.c.ads).toBe(ticksOf(0.15));
  });
  it('keeps hip fire useful in every traversal state and aiming precise', () => {
    for (const id of STAGE) {
      const r = new Rig(id),
        still = currentSpread(r.w, r.c, moving('GROUND', 0), DT);
      expect(still).toBeCloseTo(r.w.spreadHip, 12);
      for (const [mode, speed] of [
        ['GROUND', 5],
        ['GROUND', 8],
        ['SLIDE', 10],
        ['AIR', 9],
        ['WALLRUN', 9],
      ] as const) {
        const hip = currentSpread(r.w, r.c, moving(mode, speed), DT);
        expect(hip, `${id} ${mode}`).toBeGreaterThan(still);
        // Never twice the standing cone, and never wider than a torso at 8 m (0.27 m
        // half width) for the bullet weapons.
        expect(hip, `${id} ${mode}`).toBeLessThan(still * 2);
        if (r.w.pellets === 1)
          expect(8 * Math.tan((hip * Math.PI) / 180)).toBeLessThan(0.34);
        const aimed = currentSpread(
          r.w,
          { ...r.c, ads: adsTicks(r.w, DT) },
          moving(mode, speed),
          DT,
        );
        expect(aimed, `${id} ${mode}`).toBeLessThan(hip * 0.8);
      }
    }
  });
  it('leaves the prototype weapons exactly as they were', () => {
    for (const id of ['longline', 'slag']) {
      const r = new Rig(id);
      for (const mode of [
        'GROUND',
        'AIR',
        'SLIDE',
        'WALLRUN',
        'CROUCH',
      ] as const)
        for (const speed of [0, 2, 5, 8, 12])
          for (const ads of [0, 3, adsTicks(r.w, DT)])
            for (const bloom of [0, 1.3]) {
              // The rule before this stage, written out.
              const share = Math.min(1, ads / adsTicks(r.w, DT)),
                move = Math.min(1, speed / 8) + (mode === 'AIR' ? 0.5 : 0),
                was =
                  r.w.spreadHip +
                  (r.w.spreadAds - r.w.spreadHip) * share +
                  bloom +
                  r.w.spreadMove * Math.min(1, move);
              expect(
                currentSpread(
                  r.w,
                  { ...r.c, ads, bloom },
                  moving(mode, speed),
                  DT,
                ),
              ).toBeCloseTo(was, 12);
            }
    }
  });
  it('opens gradually under sustained fire, is capped, and settles', () => {
    const r = new Rig('riveter', true),
      spread = () => currentSpread(r.w, r.c, moving('GROUND', 0), DT);
    const seen: number[] = [];
    for (let i = 0; i < 150; i++) {
      const before = spread();
      if (r.step(FIRE).shots.length) seen.push(before);
    }
    expect(seen[0]).toBeCloseTo(r.w.spreadHip, 9);
    // The opening burst of five stays within 0.4 degrees; a long one opens up.
    expect(seen[4]! - seen[0]!).toBeLessThan(0.5);
    expect(seen[14]! - seen[0]!).toBeGreaterThan(0.8);
    expect(Math.max(...seen)).toBeLessThanOrEqual(
      r.w.spreadHip + r.w.bloomMax + 1e-9,
    );
    r.run(ticksOf(r.w.bloomMax / r.w.bloomRecover) + 1);
    expect(r.c.bloom).toBe(0);
    expect(r.c.burst).toBe(0);
  });
  it('derives identical pellets from the same state and new ones from another salt', () => {
    const shoot = (seed: number) => {
      const r = new Rig('breaker');
      r.c.seed = seed;
      return r.step(FIRE).shots[0]!.dirs;
    };
    expect(shoot(1)).toEqual(shoot(1));
    expect(shoot(1)).not.toEqual(shoot(2));
  });
});

describe('replication', () => {
  it('survives the wire exactly: every field compares equal after JSON', () => {
    const r = new Rig('riveter', false, 1000);
    for (let i = 0; i < 200; i++) {
      r.step(i % 60 < 40 ? FIRE | ADS : RELOAD, i > 150 ? 2 : 1);
      expect(combatMatches(JSON.parse(JSON.stringify(r.c)), r.c)).toBe(true);
    }
    for (const key of Object.keys(r.c) as (keyof typeof r.c)[]) {
      const other = structuredClone(r.c);
      if (key === 'ammo') other.ammo[1]!.mag++;
      else (other as unknown as Record<string, unknown>)[key] = 'different';
      expect(combatMatches(other, r.c), key).toBe(false);
    }
  });
  it('publishes aiming, reloading, shell loading and switching as bits', () => {
    const r = new Rig('breaker');
    const bits = () => actionBits(r.c, r.w, DT);
    expect(bits()).toBe(0);
    r.run(20, ADS);
    expect(bits()).toBe(ACTION.ads);
    r.ammo.mag = 2;
    r.step(RELOAD);
    expect(bits() & (ACTION.reload | ACTION.shell)).toBe(
      ACTION.reload | ACTION.shell,
    );
    r.step(0, 0);
    expect(bits() & ACTION.draw).toBe(ACTION.draw);
    expect(bits() & ACTION.reload).toBe(0);
    expect(COMBAT.maxRewindMs).toBe(200);
  });
});
