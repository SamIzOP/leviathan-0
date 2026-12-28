import {
  WEAPONS,
  type Cue,
  type ImpactSurface,
  type Vec3,
} from '@leviathan/shared';
import {
  CombatMixer,
  PRIORITY,
  type NoiseOptions,
  type ToneOptions,
} from './mixer';
import { TAKES, casing, handling, known, strike } from './synth';
/** Level of the shooter's own weapon, and how much of it the space returns. */
const MIX: Record<string, { gain: number; send: number }> = {
  kestrel: { gain: 0.9, send: 0.22 },
  riveter: { gain: 0.8, send: 0.24 },
  breaker: { gain: 1, send: 0.7 },
  longline: { gain: 0.9, send: 0.6 },
  slag: { gain: 0.9, send: 0.45 },
};
/** Shots nearer than this are heard close up, beyond `far` only as a boom. */
const NEAR = 25,
  DISTANT = 75;
/** Procedural combat sounds (no files needed): layered weapon reports, handling,
 * impacts, cases, explosions, the fire crackle loop, Fingers of God hum and thunder.
 * World sounds are spatialised; local weapon sounds are not. Everything passes one
 * limiter. Every path is a no-op until the AudioManager has a context (first click). */
export class CombatAudio extends CombatMixer {
  private take = 0;
  private crackle?: {
    source: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
    pan: PannerNode;
    silentSince: number;
  };
  private lastHum = -1e9;
  // --- Weapons -------------------------------------------------------------------
  /** Weapon fire. Local shots are non-spatial; remote ones sit at the shooter and
   * turn from a close report into a distant boom. */
  fire(weapon: number, position?: Vec3) {
    this.count('fire.' + weapon);
    const c = this.context;
    if (!c) return;
    const id = known(WEAPONS[weapon]?.id ?? ''),
      { gain, send } = MIX[id]!,
      far = position ? this.distance(position) : 0,
      away = Math.max(0, Math.min(1, (far - NEAR) / (DISTANT - NEAR)));
    const voice = this.voice(c, gain * (0.92 + Math.random() * 0.12), {
      position,
      // Your own gun is never cut short by somebody else's; nearer ones win.
      priority: position ? PRIORITY.remote + (1 - away) * 0.5 : PRIORITY.own,
      kind: position ? 'remote' : 'own',
      send: send * (1 + away),
      near: 7,
    });
    if (!voice) return;
    const { v, out, mix } = voice;
    // Another take each time, a hair faster or slower: a burst, not a loop.
    this.take = (this.take + 1 + Number(Math.random() < 0.3)) % TAKES;
    const rate = 0.975 + Math.random() * 0.05;
    let into: AudioNode = out;
    if (far > 12) {
      // Air takes the edge off first.
      const air = c.createBiquadFilter();
      air.frequency.value = Math.max(1400, 18_000 * Math.exp(-far / 45));
      air.connect(out);
      v.nodes.push(air);
      into = air;
    }
    if (away < 1)
      this.play(c, v, into, this.report(mix, id, this.take), rate, 1 - away);
    if (away > 0) this.play(c, v, into, this.far(mix, id), rate, away * 1.6);
  }
  /** Weapon handling, driven by the simulation's cues. */
  cue(cue: Cue, weapon = 0, position?: Vec3) {
    this.count(cue);
    const c = this.context;
    if (!c) return;
    const id = known(WEAPONS[weapon]?.id ?? ''),
      voice = this.voice(c, position ? 0.9 : 0.75, {
        position,
        priority: position ? PRIORITY.impact : PRIORITY.own,
        kind: position ? 'impact' : 'own',
        send: 0.08,
        near: 2.5,
      });
    if (!voice) return;
    const { v, out, mix } = voice;
    this.play(
      c,
      v,
      out,
      this.clip(mix, `cue.${id}.${cue}`, (r) => [handling(id, cue, r)]),
      0.97 + Math.random() * 0.06,
    );
  }
  /** A bullet striking the world. */
  impact(surface: ImpactSurface, at: Vec3) {
    this.count('impact.' + surface);
    const c = this.context;
    if (!c || this.distance(at) > 60) return;
    const voice = this.voice(c, 0.6, {
      position: at,
      priority: PRIORITY.impact,
      kind: 'impact',
      send: 0.12,
      near: 4,
    });
    if (!voice) return;
    const take = Number(Math.random() < 0.5);
    this.play(
      c,
      voice.v,
      voice.out,
      this.clip(voice.mix, `impact.${surface}.${take}`, (r) => [
        strike(surface, take, r),
      ]),
      0.92 + Math.random() * 0.16,
    );
  }
  /** A spent case touching down. */
  casing(hull: boolean, at: Vec3) {
    this.count('casing');
    const c = this.context;
    if (!c || this.distance(at) > 9) return;
    const voice = this.voice(c, 0.34, {
      position: at,
      priority: PRIORITY.casing,
      kind: 'casing',
      near: 1.6,
    });
    if (!voice) return;
    const take = Math.floor(Math.random() * 3),
      name = hull ? 'hull' : 'brass';
    this.play(
      c,
      voice.v,
      voice.out,
      this.clip(voice.mix, `casing.${name}.${take}`, (r) => [
        casing(hull, take, r),
      ]),
      0.94 + Math.random() * 0.14,
    );
  }
  /** Hit feedback: tick (body), ping (head) or a two-tone kill confirm. */
  hit(kind: 'body' | 'head' | 'kill') {
    this.count('hit.' + kind);
    const c = this.context;
    if (!c) return;
    const voice = this.voice(c, 0.5);
    if (!voice) return;
    const { v, out } = voice;
    const tn = (o: ToneOptions) => this.tone(c, v, out, o);
    if (kind === 'body')
      tn({ type: 'sine', hz: 1850, gain: 0.25, decay: 0.035 });
    else if (kind === 'head') {
      tn({ type: 'sine', hz: 2650, to: 2500, gain: 0.3, decay: 0.12 });
      tn({ type: 'triangle', hz: 5300, gain: 0.08, decay: 0.06 });
    } else {
      tn({ type: 'triangle', hz: 880, gain: 0.32, decay: 0.09 });
      tn({ type: 'triangle', hz: 1320, gain: 0.32, decay: 0.16, delay: 0.07 });
      this.noiseBurst(c, v, out, {
        type: 'highpass',
        hz: 5000,
        gain: 0.06,
        decay: 0.08,
      });
    }
  }
  damage(amount: number) {
    this.count('damage');
    const c = this.context;
    if (!c) return;
    const voice = this.voice(c, Math.min(1, 0.45 + amount / 60));
    if (!voice) return;
    const { v, out } = voice;
    this.tone(c, v, out, {
      type: 'sine',
      hz: 95,
      to: 48,
      gain: 0.7,
      decay: 0.16,
    });
    this.noiseBurst(c, v, out, {
      type: 'lowpass',
      hz: 420,
      gain: 0.35,
      decay: 0.12,
    });
  }
  pickup(local: boolean, position?: Vec3) {
    this.count('pickup');
    const c = this.context;
    if (!c) return;
    const voice = this.voice(c, local ? 0.4 : 0.25, {
      position: local ? undefined : position,
    });
    if (!voice) return;
    const { v, out } = voice;
    this.tone(c, v, out, { type: 'sine', hz: 880, gain: 0.3, decay: 0.12 });
    this.tone(c, v, out, {
      type: 'sine',
      hz: 1320,
      gain: 0.26,
      decay: 0.2,
      delay: 0.08,
    });
  }
  /** Spatial world events. */
  blast(kind: 'slag' | 'flask' | 'fingers', at: Vec3) {
    this.count('blast.' + kind);
    const c = this.context;
    if (!c) return;
    const voice = this.voice(c, 1, { position: at, send: 0.5, near: 9 });
    if (!voice) return;
    const { v, out } = voice;
    const n = (o: NoiseOptions) => this.noiseBurst(c, v, out, o);
    const tn = (o: ToneOptions) => this.tone(c, v, out, o);
    if (kind === 'slag') {
      n({ type: 'highpass', hz: 1500, gain: 0.35, decay: 0.06 });
      n({
        type: 'lowpass',
        hz: 1100,
        to: 160,
        gain: 0.95,
        attack: 0.004,
        decay: 1.1,
      });
      tn({ type: 'sine', hz: 62, to: 30, gain: 0.9, decay: 0.55 });
    } else if (kind === 'flask') {
      n({ type: 'highpass', hz: 2600, gain: 0.4, decay: 0.12 });
      n({ type: 'bandpass', hz: 420, q: 1, gain: 0.35, decay: 0.2 });
      for (let i = 0; i < 4; i++)
        tn({
          type: 'sine',
          hz: 2600 + Math.random() * 2600,
          gain: 0.08,
          decay: 0.05 + Math.random() * 0.07,
          delay: 0.02 + i * 0.035,
        });
    } else {
      n({ type: 'highpass', hz: 2200, gain: 0.5, decay: 0.08 });
      n({
        type: 'lowpass',
        hz: 700,
        to: 110,
        gain: 1,
        attack: 0.01,
        decay: 1.7,
      });
      tn({ type: 'sine', hz: 46, to: 26, gain: 0.9, decay: 0.9 });
      n({
        type: 'bandpass',
        hz: 300,
        to: 90,
        q: 0.7,
        gain: 0.3,
        attack: 0.15,
        decay: 1.4,
        delay: 0.1,
      });
    }
  }
  ignite(at: Vec3) {
    this.count('ignite');
    const c = this.context;
    if (!c) return;
    const voice = this.voice(c, 0.8, { position: at, send: 0.2 });
    if (!voice) return;
    const { v, out } = voice;
    this.noiseBurst(c, v, out, {
      type: 'bandpass',
      hz: 240,
      to: 1600,
      q: 0.9,
      gain: 0.6,
      attack: 0.06,
      decay: 0.45,
    });
    this.noiseBurst(c, v, out, {
      type: 'lowpass',
      hz: 300,
      gain: 0.3,
      attack: 0.03,
      decay: 0.5,
    });
  }
  /** Fingers of God telegraph hum, once per strike volley. */
  hum(at: Vec3, seconds: number, now: number) {
    if (now - this.lastHum < 600) return;
    this.lastHum = now;
    this.count('hum');
    const c = this.context;
    if (!c) return;
    const d = Math.max(0.3, Math.min(2.5, seconds));
    const voice = this.voice(c, 0.6, { position: at });
    if (!voice) return;
    const { v, out } = voice;
    const t = c.currentTime;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(180, t);
    f.frequency.exponentialRampToValueAtTime(1600, t + d);
    f.Q.value = 6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + d * 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.12);
    f.connect(g);
    g.connect(out);
    v.nodes.push(f, g);
    for (const hz of [49, 98.5, 147]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(hz, t);
      o.frequency.linearRampToValueAtTime(hz * 1.06, t + d);
      o.connect(f);
      o.start(t);
      this.track(v, o, d + 0.15, c);
    }
  }
  /** Calling the strike (local): a rising shimmer. */
  call() {
    this.count('call');
    const c = this.context;
    if (!c) return;
    const voice = this.voice(c, 0.4);
    if (!voice) return;
    const { v, out } = voice;
    this.tone(c, v, out, {
      type: 'triangle',
      hz: 660,
      to: 1320,
      gain: 0.25,
      attack: 0.05,
      decay: 0.4,
    });
    this.tone(c, v, out, {
      type: 'sine',
      hz: 990,
      to: 1980,
      gain: 0.15,
      attack: 0.05,
      decay: 0.45,
      delay: 0.05,
    });
  }
  /** One crackle loop; its gain follows the nearest fire. */
  fires(distance: number, at: Vec3, now: number) {
    const c = this.context;
    if (!c) return;
    const target = Number.isFinite(distance)
      ? 0.22 * Math.pow(Math.max(0, 1 - Math.max(0, distance) / 26), 1.5)
      : 0;
    if (!this.crackle && target > 0.001) {
      const source = c.createBufferSource();
      source.buffer = this.setup(c).crackle;
      source.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 90;
      const gain = c.createGain();
      gain.gain.value = 0;
      const pan = c.createPanner();
      pan.panningModel = 'equalpower';
      pan.distanceModel = 'inverse';
      pan.refDistance = 8;
      pan.rolloffFactor = 0.6;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(pan);
      pan.connect(this.setup(c).bus);
      source.start();
      this.crackle = { source, filter, gain, pan, silentSince: 0 };
      this.count('crackle');
    }
    const k = this.crackle;
    if (!k) return;
    k.gain.gain.setTargetAtTime(target, c.currentTime, 0.25);
    if (Number.isFinite(distance)) {
      k.pan.positionX.value = at.x;
      k.pan.positionY.value = at.y;
      k.pan.positionZ.value = at.z;
    }
    if (target > 0.001) k.silentSince = 0;
    else if (!k.silentSince) k.silentSince = now;
    else if (now - k.silentSince > 2000) this.stopCrackle();
  }
  private stopCrackle() {
    const k = this.crackle;
    if (!k) return;
    this.crackle = undefined;
    const now = k.gain.context.currentTime;
    k.gain.gain.setTargetAtTime(0, now, 0.05);
    k.source.stop(now + 0.3);
    k.source.onended = () => {
      k.source.disconnect();
      k.filter.disconnect();
      k.gain.disconnect();
      k.pan.disconnect();
    };
  }
  get active() {
    return this.voices.length + (this.crackle ? 1 : 0);
  }
  reset() {
    for (const v of [...this.voices]) this.kill(v);
    this.stopCrackle();
  }
}
