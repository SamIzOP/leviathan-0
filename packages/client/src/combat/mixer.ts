import { WEAPONS, type Vec3, type World } from '@leviathan/shared';
import type { AudioManager } from '../audio';
import { assetExists } from '../world-assets';
import { spaceAt } from './acoustics';
import { SPACES, TAKES, distant, impulse, report, type Space } from './synth';
interface Voice {
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
  out: GainNode;
  priority: number;
  kind: string;
  ended: boolean;
  pending: number;
}
export interface NoiseOptions {
  type: BiquadFilterType;
  hz: number;
  to?: number;
  q?: number;
  gain: number;
  attack?: number;
  decay: number;
  delay?: number;
  rate?: number;
}
export interface ToneOptions {
  type: OscillatorType;
  hz: number;
  to?: number;
  gain: number;
  attack?: number;
  decay: number;
  delay?: number;
}
interface VoiceOptions {
  position?: Vec3;
  /** Who gives way when the pool is full: see PRIORITY. */
  priority?: number;
  /** Voices of one kind share a cap (see CAPS). */
  kind?: string;
  /** Level into the space's echo. */
  send?: number;
  /** Metres at which the level starts to fall. */
  near?: number;
}
export const MAX_VOICES = 32;
/** Undoes the make-up gain Chrome's compressor applies at these settings; measured
 * by scripts/audio-measure.ts, which fails if quiet sounds change level. */
const LIMITER_TRIM = 0.89;
/** Never more of these at once; the oldest of the kind gives way. */
const CAPS: Record<string, number> = { remote: 16, impact: 7, casing: 4 };
export const PRIORITY = { casing: 0, impact: 1, remote: 2, world: 3, own: 4 };
/** Echo level per space: a street gives little back, a duct almost everything. */
const RETURN: Record<Space, number> = {
  street: 0.45,
  alley: 0.7,
  room: 0.6,
  hall: 0.95,
  passage: 0.9,
};
interface Echo {
  input: GainNode;
  convolver: ConvolverNode;
  output: GainNode;
}
/** The combat mix of one audio context. */
interface Mix {
  context: AudioContext;
  bus: GainNode;
  echoes: [Echo, Echo];
  noise: AudioBuffer;
  crackle: AudioBuffer;
  clips: Map<string, AudioBuffer>;
  /** Clips still to render, one per frame, so the first shot never waits. */
  queue: (() => void)[];
}
/** Voices, spaces and the shared limiter under the combat sounds. */
export class CombatMixer {
  voices: Voice[] = [];
  space: Space = 'street';
  private mix?: Mix;
  private echo = 0;
  private spaceDue = 0;
  private ears: Vec3 = { x: 0, y: 0, z: 0 };
  private files = new Map<string, string>();
  constructor(public audio: AudioManager) {
    // Optional recordings: asset-manifest.json `combat.*` keys replace synthesis.
    void fetch('/asset-manifest.json')
      .then((r) => r.json())
      .then(async (m: { audio?: Record<string, string> }) => {
        for (const [key, path] of Object.entries(m.audio ?? {}))
          if (key.startsWith('combat.') && (await assetExists(path)))
            this.files.set(key.slice(7), path);
      })
      .catch(() => {});
  }
  protected get context() {
    const c = this.audio.context;
    return c && this.audio.gains.sfx && c.state !== 'closed' ? c : undefined;
  }
  protected count(name: string) {
    const key = 'combat.' + name;
    this.audio.events[key] = (this.audio.events[key] ?? 0) + 1;
  }
  protected setup(c: AudioContext): Mix {
    if (this.mix?.context === c) return this.mix;
    const bus = c.createGain(),
      limiter = c.createDynamicsCompressor(),
      trim = c.createGain();
    // Eight rifles at once are pressed under the ceiling instead of clipping.
    limiter.threshold.value = -3;
    limiter.knee.value = 4;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.12;
    // The node adds its own make-up gain; take it back so quiet sounds keep their level.
    trim.gain.value = LIMITER_TRIM;
    bus.connect(limiter);
    limiter.connect(trim);
    trim.connect(this.audio.gains.sfx!);
    const echo = (level: number): Echo => {
      const input = c.createGain(),
        convolver = c.createConvolver(),
        output = c.createGain();
      input.gain.value = level;
      input.connect(convolver);
      convolver.connect(output);
      output.connect(bus);
      return { input, convolver, output };
    };
    const noise = c.createBuffer(1, c.sampleRate, c.sampleRate),
      d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Crackle: low rumble plus sparse decaying pops (2 s loop).
    const crackle = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      e = crackle.getChannelData(0);
    let low = 0,
      popGain = 0;
    for (let i = 0; i < e.length; i++) {
      low += (Math.random() * 2 - 1 - low) * 0.02;
      if (Math.random() < 34 / c.sampleRate)
        popGain = 0.3 + Math.random() * 0.7;
      e[i] = low * 1.6 + (Math.random() * 2 - 1) * popGain * 0.55;
      popGain *= 0.993;
    }
    const mix: Mix = (this.mix = {
      context: c,
      bus,
      echoes: [echo(1), echo(0)],
      noise,
      crackle,
      clips: new Map(),
      queue: [],
    });
    this.voices = [];
    this.echo = 0;
    this.load(mix, mix.echoes[0], this.space);
    for (const w of WEAPONS.slice(0, 3)) {
      for (let i = 0; i < TAKES; i++)
        mix.queue.push(() => this.report(mix, w.id, i));
      mix.queue.push(() => this.far(mix, w.id));
    }
    for (const s of SPACES) mix.queue.push(() => this.impulses(mix, s));
    return mix;
  }
  // --- Clips ---------------------------------------------------------------------
  /** A rendered clip, or the recording that replaces it once decoded. */
  protected clip(
    mix: Mix,
    key: string,
    make: (rate: number) => Float32Array[],
  ) {
    let b = mix.clips.get(key);
    if (b) return b;
    const channels = make(mix.context.sampleRate);
    b = mix.context.createBuffer(
      channels.length,
      channels[0]!.length,
      mix.context.sampleRate,
    );
    channels.forEach((x, i) => b!.getChannelData(i).set(x));
    mix.clips.set(key, b);
    // `fire.riveter.2` falls back to the recording for `fire.riveter`.
    const path =
      this.files.get(key) ?? this.files.get(key.replace(/\.\d+$/, ''));
    if (path)
      void fetch(path)
        .then((r) => r.arrayBuffer())
        .then((data) => mix.context.decodeAudioData(data))
        .then((recorded) => {
          mix.clips.set(key, recorded);
          this.audio.assetsPlayed++;
        })
        .catch(() => {
          /* keep the synthesis */
        });
    return b;
  }
  protected report = (mix: Mix, id: string, take: number) =>
    this.clip(mix, `fire.${id}.${take}`, (r) => [report(id, take, r)]);
  protected far = (mix: Mix, id: string) =>
    this.clip(mix, `distant.${id}`, (r) => [distant(id, r)]);
  private impulses = (mix: Mix, space: Space) =>
    this.clip(mix, `space.${space}`, (r) => [
      impulse(space, 0, r),
      impulse(space, 1, r),
    ]);
  private load(mix: Mix, echo: Echo, space: Space) {
    echo.convolver.buffer = this.impulses(mix, space);
    const t = mix.context.currentTime;
    echo.output.gain.cancelScheduledValues(t);
    echo.output.gain.setValueAtTime(RETURN[space], t);
  }
  /** Once a frame: where the ears are, and which space answers the shots. */
  listen(world: World | undefined, eye: Vec3, now: number) {
    this.ears = { x: eye.x, y: eye.y, z: eye.z };
    const c = this.context;
    if (!c) return;
    const mix = this.setup(c);
    mix.queue.shift()?.();
    if (!world || now < this.spaceDue) return;
    this.spaceDue = now + 300;
    const space = spaceAt(world, eye);
    if (space === this.space) return;
    this.space = space;
    // The old space keeps its tail; new shots go to the other convolver. Its own
    // tail must have died before it is loaded again, hence the wait.
    this.spaceDue = now + 1600;
    const old = mix.echoes[this.echo]!,
      next = mix.echoes[(this.echo = 1 - this.echo)]!,
      t = c.currentTime;
    this.load(mix, next, space);
    old.input.gain.setTargetAtTime(0, t, 0.05);
    old.output.gain.setTargetAtTime(0, t + 0.6, 0.2);
    next.input.gain.setTargetAtTime(1, t, 0.05);
  }
  // --- Voices --------------------------------------------------------------------
  /** One voice: an output gain (optionally through a panner) into the limiter. A
   * full pool drops its least important, oldest voice, or this one. */
  protected voice(
    c: AudioContext,
    gain: number,
    {
      position,
      priority = position ? PRIORITY.world : PRIORITY.own,
      kind = '',
      send = 0,
      near = 5,
    }: VoiceOptions = {},
  ) {
    const mix = this.setup(c),
      cap = CAPS[kind];
    if (cap && this.voices.filter((v) => v.kind === kind).length >= cap)
      this.kill(this.voices.find((v) => v.kind === kind)!);
    if (this.voices.length >= MAX_VOICES) {
      let weakest = this.voices[0]!;
      for (const v of this.voices)
        if (v.priority < weakest.priority) weakest = v;
      if (weakest.priority > priority) return;
      this.kill(weakest);
    }
    const out = c.createGain();
    out.gain.value = gain;
    const v: Voice = {
      sources: [],
      nodes: [out],
      out,
      priority,
      kind,
      ended: false,
      pending: 0,
    };
    let last: AudioNode = out;
    if (position) {
      const pan = c.createPanner();
      // Head-related filtering is kept for what must be located: gunfire, blasts.
      pan.panningModel = priority >= PRIORITY.remote ? 'HRTF' : 'equalpower';
      pan.distanceModel = 'inverse';
      pan.refDistance = near;
      pan.rolloffFactor = 1.1;
      pan.maxDistance = 400;
      pan.positionX.value = position.x;
      pan.positionY.value = position.y;
      pan.positionZ.value = position.z;
      out.connect(pan);
      v.nodes.push(pan);
      last = pan;
    }
    last.connect(mix.bus);
    if (send) {
      const g = c.createGain();
      g.gain.value = send;
      last.connect(g);
      for (const e of mix.echoes) g.connect(e.input);
      v.nodes.push(g);
    }
    this.voices.push(v);
    return { v, out, mix };
  }
  /** Fade a voice out over a few milliseconds; its nodes go when its sources end. */
  protected kill(v: Voice) {
    const i = this.voices.indexOf(v);
    if (i >= 0) this.voices.splice(i, 1);
    if (v.ended) return;
    v.ended = true;
    const now = v.out.context.currentTime;
    v.out.gain.setTargetAtTime(0, now, 0.004);
    for (const s of v.sources) s.stop(now + 0.03);
  }
  protected track(
    v: Voice,
    source: AudioScheduledSourceNode,
    end: number,
    c: AudioContext,
  ) {
    v.sources.push(source);
    v.pending++;
    source.stop(c.currentTime + end);
    source.onended = () => {
      source.disconnect();
      if (--v.pending > 0) return;
      for (const n of v.nodes) n.disconnect();
      v.ended = true;
      const i = this.voices.indexOf(v);
      if (i >= 0) this.voices.splice(i, 1);
    };
  }
  /** Play one clip into a voice. */
  protected play(
    c: AudioContext,
    v: Voice,
    out: AudioNode,
    buffer: AudioBuffer,
    rate = 1,
    gain = 1,
  ) {
    const s = c.createBufferSource();
    s.buffer = buffer;
    s.playbackRate.value = rate;
    if (gain === 1) s.connect(out);
    else {
      const g = c.createGain();
      g.gain.value = gain;
      s.connect(g);
      g.connect(out);
      v.nodes.push(g);
    }
    s.start();
    this.audio.fallbacksPlayed++;
    this.track(v, s, buffer.duration / rate + 0.02, c);
  }
  protected distance(p: Vec3) {
    return Math.hypot(p.x - this.ears.x, p.y - this.ears.y, p.z - this.ears.z);
  }
  protected noiseBurst(
    c: AudioContext,
    v: Voice,
    out: AudioNode,
    o: NoiseOptions,
  ) {
    const t = c.currentTime + (o.delay ?? 0);
    const s = c.createBufferSource();
    s.buffer = this.setup(c).noise;
    s.loop = true;
    s.playbackRate.value = o.rate ?? 0.9 + Math.random() * 0.2;
    const f = c.createBiquadFilter();
    f.type = o.type;
    f.frequency.setValueAtTime(o.hz, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.decay);
    f.Q.value = o.q ?? 0.8;
    const g = c.createGain();
    const attack = o.attack ?? 0.002;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + o.decay);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    v.nodes.push(f, g);
    s.start(t, Math.random() * 0.8);
    this.track(v, s, (o.delay ?? 0) + attack + o.decay + 0.03, c);
  }
  protected tone(c: AudioContext, v: Voice, out: AudioNode, o: ToneOptions) {
    const t = c.currentTime + (o.delay ?? 0);
    const s = c.createOscillator();
    s.type = o.type;
    s.frequency.setValueAtTime(o.hz, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + o.decay);
    const g = c.createGain();
    const attack = o.attack ?? 0.002;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + o.decay);
    s.connect(g);
    g.connect(out);
    v.nodes.push(g);
    s.start(t);
    this.track(v, s, (o.delay ?? 0) + attack + o.decay + 0.03, c);
  }
}
