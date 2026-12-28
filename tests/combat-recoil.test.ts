import { describe, expect, it } from 'vitest';
import {
  COMBAT,
  RecoilController,
  SeenIds,
  WEAPONS,
  applyDamage,
  hitId,
  recoilKick,
  type DamageEvent,
} from '@leviathan/shared';
import { STAGE, slotOf } from './combat-rig';
const DEG = Math.PI / 180;
const weapon = (id: string) => WEAPONS[slotOf(id)]!;
const still = { pitch: 0, yaw: 0 };

describe('recoil pattern', () => {
  it('is the same every time, varies by at most 8 %, and loops past its end', () => {
    for (const w of WEAPONS)
      for (let burst = 0; burst < 60; burst++) {
        const k = recoilKick(w, burst, 9, 0);
        expect(k).toEqual(recoilKick(w, burst, 9, 0));
        const n = w.recoilPattern.length;
        const [pitch, yaw] =
          w.recoilPattern[burst < n ? burst : n - 8 + ((burst - n) % 8)]!;
        expect(Math.abs(k.pitch - pitch)).toBeLessThanOrEqual(pitch * 0.0801);
        expect(Math.abs(k.yaw - yaw)).toBeLessThanOrEqual(
          Math.abs(yaw) * 0.0801,
        );
      }
  });
  it('kicks less when aimed', () => {
    for (const id of STAGE) {
      const w = weapon(id),
        hip = recoilKick(w, 0, 1, 0),
        aimed = recoilKick(w, 0, 1, 1);
      expect(aimed.pitch / hip.pitch).toBeCloseTo(w.recoilAds, 9);
    }
  });
  it('climbs straight for the first rounds of the rifle, then drifts', () => {
    const w = weapon('riveter');
    for (let i = 0; i < 4; i++)
      expect(Math.abs(w.recoilPattern[i]![1])).toBeLessThanOrEqual(0.05);
    expect(
      Math.max(...w.recoilPattern.map(([, yaw]) => Math.abs(yaw))),
    ).toBeGreaterThan(0.15);
  });
});

describe('recoil controller', () => {
  /** Fires a rifle burst while the player moves the mouse, at one frame rate. */
  function play(
    fps: number,
    shots: number,
    look: (t: number) => { pitch: number; yaw: number },
    seconds = 4,
  ) {
    const w = weapon('riveter'),
      c = new RecoilController();
    let pitch = 0,
      yaw = 0,
      own = 0,
      fired = 0,
      peak = 0,
      worst = 0;
    const frames = Math.round(seconds * fps);
    for (let f = 0; f < frames; f++) {
      const t = f / fps;
      while (fired < shots && t >= fired * (60 / w.rpm))
        c.kick(w, recoilKick(w, fired++, 1, 0));
      const l = look(t),
        frame = { pitch: l.pitch / fps, yaw: l.yaw / fps };
      const d = c.update(1 / fps, frame, pitch + frame.pitch);
      // Settling must never oppose the hand on the mouse.
      if (fired === shots && t > shots * (60 / w.rpm) + 0.1 && frame.pitch > 0)
        worst = Math.min(worst, d.pitch);
      pitch += frame.pitch + d.pitch;
      yaw += frame.yaw + d.yaw;
      own += frame.pitch;
      peak = Math.max(peak, pitch);
    }
    return { pitch, yaw, own, peak, worst };
  }
  it('adds the kick to the real aim and returns all of it to an idle hand', () => {
    const r = play(144, 5, () => still);
    const sum = [0, 1, 2, 3, 4].reduce(
      (n, i) => n + recoilKick(weapon('riveter'), i, 1, 0).pitch,
      0,
    );
    expect(r.peak).toBeCloseTo(sum * DEG, 4);
    expect(r.pitch).toBeCloseTo(0, 9);
    expect(r.yaw).toBeCloseTo(0, 9);
  });
  it('does not drag the aim below where the player pulled it', () => {
    // Pulls down exactly as fast as the rifle climbs, then lets go of the mouse.
    const climb = 0.45 * DEG * 12;
    const r = play(144, 12, (t) => ({ pitch: t < 1 ? -climb : 0, yaw: 0 }));
    // Nothing is left to give back: the view rests where the hand left it.
    const kicked = Array.from({ length: 12 }, (_, i) =>
      recoilKick(weapon('riveter'), i, 1, 0),
    ).reduce((n, k) => n + k.pitch * DEG, 0);
    expect(r.pitch).toBeCloseTo(Math.min(0, kicked + r.own), 2);
    expect(r.pitch).toBeGreaterThan(r.own);
  });
  it('gives up at once when the player steers the other way', () => {
    // Raises the aim during the settle: it must follow the hand and nothing else.
    const r = play(240, 5, (t) => ({ pitch: t > 0.55 ? 0.2 : 0, yaw: 0 }));
    expect(r.worst).toBe(0);
    expect(r.pitch).toBeGreaterThanOrEqual(r.own - 1e-9);
  });
  it('ends in the same place at 30, 60, 120, 144 and 240 fps', () => {
    const results = [30, 60, 120, 144, 240].map((fps) =>
      play(fps, 20, () => still, 0.2 + 20 / 12),
    );
    for (const r of results) {
      expect(Math.abs(r.peak - results[4]!.peak)).toBeLessThan(0.1 * DEG);
      expect(Math.abs(r.yaw - results[4]!.yaw)).toBeLessThan(0.3 * DEG);
    }
  });
  it('does not let held fire settle by itself between rounds', () => {
    for (const id of ['riveter'])
      expect(weapon(id).recoilDelay).toBeGreaterThan(60 / weapon(id).rpm);
  });
  it('respects the pitch limit, never returns what it could not add, and resets', () => {
    const w = weapon('breaker'),
      c = new RecoilController();
    let pitch = 1.5;
    c.kick(w, recoilKick(w, 0, 1, 0));
    for (let i = 0; i < 240; i++) {
      pitch += c.update(1 / 60, still, pitch).pitch;
      expect(pitch).toBeLessThanOrEqual(1.5);
    }
    expect(pitch).toBeGreaterThan(1.49);
    c.kick(w, recoilKick(w, 0, 1, 0));
    c.reset();
    expect(c.update(1 / 60, still, 0)).toEqual({ pitch: 0, yaw: 0 });
  });
});

describe('health', () => {
  const event = (amount: number): DamageEvent => ({
    id: hitId('a', 1, 'b'),
    tick: 1,
    source: 'a',
    target: 'b',
    type: 0,
    zone: 'torso',
    crit: false,
    amount,
  });
  const max = COMBAT.maxHealth;
  it('stays inside 0…max and reports incapacitation exactly once', () => {
    expect(max).toBe(100);
    expect(applyDamage(100, max, event(32))).toEqual({
      health: 68,
      applied: 32,
      incapacitated: false,
    });
    expect(applyDamage(20, max, event(500))).toEqual({
      health: 0,
      applied: 20,
      incapacitated: true,
    });
    expect(applyDamage(0, max, event(10)).incapacitated).toBe(false);
    expect(applyDamage(900, max, event(0)).health).toBe(100);
    for (const bad of [NaN, Infinity, -50])
      expect(applyDamage(60, max, event(bad))).toEqual({
        health: 60,
        applied: 0,
        incapacitated: false,
      });
  });
  it('accepts an event id once, within a bounded memory', () => {
    const seen = new SeenIds(4);
    expect(seen.first('a:1:b')).toBe(true);
    expect(seen.first('a:1:b')).toBe(false);
    for (const id of ['2', '3', '4', '5']) expect(seen.first(id)).toBe(true);
    expect(seen.first('5')).toBe(false);
    expect(seen.first('a:1:b')).toBe(true); // long forgotten
  });
});
