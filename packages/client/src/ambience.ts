import { randomSeed, type Level, type Vec3 } from '@leviathan/shared';
/** One-shot sounds, all synthesised. `clank` rings like struck metal, `creak`
 * groans under load, `release` is a burst of steam or air. */
export type Voice =
  | 'clank'
  | 'chain'
  | 'creak'
  | 'drip'
  | 'release'
  | 'thud'
  | 'horn'
  | 'gust'
  | 'spark'
  | 'debris';
interface Cue {
  voice: Voice;
  /** Shortest and longest pause, in seconds. */
  every: readonly [number, number];
  gain: number;
  /** Pitch or filter centre. */
  hz: number;
  /** Metres from the listener. */
  at: readonly [number, number];
}
interface Bed {
  hz: number;
  q: number;
  gain: number;
}
export interface Soundscape {
  /** Bands of moving air, water and rain. */
  beds: readonly Bed[];
  /** Steady machine tones. */
  hums: readonly { hz: number; gain: number; beat?: number }[];
  cues: readonly Cue[];
  /** Share of every cue sent to the hall reverb. */
  echo: number;
}
export const SOUNDSCAPES: Record<string, Soundscape> = {
  entrance: {
    beds: [
      { hz: 2600, q: 0.5, gain: 0.05 }, // rain on paving
      { hz: 420, q: 2.4, gain: 0.07 }, // wind in the gate steelwork
    ],
    hums: [{ hz: 55, gain: 0.006 }],
    cues: [
      { voice: 'clank', every: [7, 19], gain: 0.05, hz: 520, at: [10, 30] },
      { voice: 'creak', every: [11, 26], gain: 0.04, hz: 610, at: [8, 25] },
      { voice: 'gust', every: [9, 21], gain: 0.07, hz: 500, at: [15, 40] },
      { voice: 'horn', every: [70, 140], gain: 0.035, hz: 196, at: [90, 130] },
    ],
    echo: 0.12,
  },
  tenements: {
    beds: [
      { hz: 300, q: 3.2, gain: 0.09 }, // wind between the blocks
      { hz: 1500, q: 0.6, gain: 0.03 },
    ],
    hums: [],
    cues: [
      { voice: 'drip', every: [1.2, 4.5], gain: 0.045, hz: 1500, at: [5, 16] },
      { voice: 'creak', every: [8, 20], gain: 0.05, hz: 330, at: [8, 28] },
      { voice: 'debris', every: [9, 24], gain: 0.04, hz: 1100, at: [8, 26] },
      { voice: 'thud', every: [30, 70], gain: 0.04, hz: 70, at: [70, 120] },
    ],
    echo: 0.18,
  },
  rail: {
    beds: [
      { hz: 3600, q: 0.8, gain: 0.05 }, // rain on sheet iron
      { hz: 190, q: 3.5, gain: 0.09 }, // wind across open containers
    ],
    hums: [],
    cues: [
      { voice: 'creak', every: [6, 17], gain: 0.07, hz: 210, at: [12, 40] },
      { voice: 'chain', every: [8, 22], gain: 0.045, hz: 1900, at: [8, 26] },
      { voice: 'clank', every: [16, 44], gain: 0.07, hz: 260, at: [40, 90] },
      { voice: 'thud', every: [24, 60], gain: 0.06, hz: 55, at: [60, 110] },
    ],
    echo: 0.1,
  },
  pumps: {
    beds: [
      { hz: 900, q: 0.7, gain: 0.07 }, // running water
      { hz: 5200, q: 1.1, gain: 0.02 }, // leaking steam
    ],
    hums: [
      { hz: 50, gain: 0.018, beat: 1.7 },
      { hz: 147, gain: 0.006, beat: 0.4 },
    ],
    cues: [
      { voice: 'release', every: [7, 18], gain: 0.05, hz: 4200, at: [10, 32] },
      { voice: 'clank', every: [9, 23], gain: 0.045, hz: 180, at: [8, 30] },
      { voice: 'drip', every: [1.5, 5], gain: 0.04, hz: 900, at: [5, 15] },
    ],
    echo: 0.22,
  },
  slag: {
    beds: [
      { hz: 62, q: 1.2, gain: 0.2 }, // rumble under the breakers
      { hz: 240, q: 5, gain: 0.08 }, // wind over the stacks
    ],
    hums: [{ hz: 31, gain: 0.02, beat: 0.23 }],
    cues: [
      { voice: 'clank', every: [6, 16], gain: 0.04, hz: 780, at: [6, 24] },
      { voice: 'debris', every: [8, 22], gain: 0.07, hz: 420, at: [12, 40] },
      { voice: 'release', every: [15, 36], gain: 0.045, hz: 700, at: [25, 60] },
    ],
    echo: 0.08,
  },
  hall: {
    beds: [
      { hz: 130, q: 1.6, gain: 0.1 }, // air moving in the great shed
      { hz: 1900, q: 0.5, gain: 0.018 },
    ],
    hums: [{ hz: 41, gain: 0.01, beat: 0.15 }],
    cues: [
      { voice: 'chain', every: [7, 19], gain: 0.05, hz: 1300, at: [10, 34] },
      { voice: 'creak', every: [9, 23], gain: 0.08, hz: 120, at: [15, 45] },
      { voice: 'thud', every: [18, 46], gain: 0.08, hz: 48, at: [40, 90] },
      { voice: 'drip', every: [2, 7], gain: 0.05, hz: 1150, at: [6, 22] },
    ],
    echo: 0.75,
  },
  core: {
    beds: [
      { hz: 85, q: 3, gain: 0.17 }, // the furnace throat
      { hz: 640, q: 1.5, gain: 0.03 }, // cooling water
    ],
    hums: [
      { hz: 36, gain: 0.024, beat: 0.11 },
      { hz: 100, gain: 0.009, beat: 0.9 }, // busbars
      { hz: 200, gain: 0.004 },
    ],
    cues: [
      { voice: 'spark', every: [4, 13], gain: 0.03, hz: 5200, at: [8, 24] },
      { voice: 'release', every: [12, 30], gain: 0.07, hz: 2100, at: [18, 50] },
      { voice: 'horn', every: [34, 80], gain: 0.04, hz: 311, at: [50, 100] },
      { voice: 'clank', every: [13, 34], gain: 0.05, hz: 150, at: [20, 60] },
    ],
    echo: 0.35,
  },
};
export interface Sounding extends Cue {
  offset: Vec3;
  /** 0-1, varies pitch and length so no two are alike. */
  roll: number;
}
/** When each cue of a district sounds next. Seeded, irregular and bounded: a
 * late frame plays a cue once instead of catching up. */
export class CueClock {
  private due = new Map<string, number>();
  private rng: () => number;
  constructor(seed: number) {
    this.rng = randomSeed(seed);
  }
  poll(zone: string, now: number): Sounding[] {
    const out: Sounding[] = [];
    SOUNDSCAPES[zone]?.cues.forEach((cue, i) => {
      const key = `${zone}/${i}`,
        [lo, hi] = cue.every,
        pause = () => lo + this.rng() * (hi - lo),
        due = this.due.get(key);
      if (due === undefined || now - due > hi) {
        this.due.set(key, now + pause() * 0.6);
        return;
      }
      if (now < due) return;
      const angle = this.rng() * Math.PI * 2,
        far = cue.at[0] + this.rng() * (cue.at[1] - cue.at[0]);
      out.push({
        ...cue,
        offset: {
          x: Math.cos(angle) * far,
          y: this.rng() * Math.min(12, far * 0.4),
          z: Math.sin(angle) * far,
        },
        roll: this.rng(),
      });
      this.due.set(key, now + pause());
    });
    return out;
  }
}
const MAX_VOICES = 12,
  FADE = 1.6;
/** Plays the soundscape of the district the player is in. */
export class Ambience {
  zone = '';
  voices = 0;
  private nodes: AudioNode[] = [];
  private sources: (AudioBufferSourceNode | OscillatorNode)[] = [];
  private zones = new Map<string, GainNode>();
  private bus: BiquadFilterNode;
  private echo: ConvolverNode;
  private noise: AudioBuffer;
  private clock: CueClock;
  private rng: () => number;
  constructor(
    private c: AudioContext,
    output: AudioNode,
    private level: Level,
  ) {
    this.rng = randomSeed(level.seed + 811);
    this.clock = new CueClock(level.seed + 812);
    // Coprime-length loops, read at different speeds, never line up audibly.
    this.noise = this.buffer(11);
    this.bus = c.createBiquadFilter();
    this.bus.type = 'lowpass';
    this.bus.frequency.value = 16_000;
    this.bus.connect(output);
    this.echo = c.createConvolver();
    this.echo.buffer = this.buffer(2.8, 2.6);
    this.echo.connect(this.bus);
    this.nodes.push(this.bus, this.echo);
    for (const [zone, scape] of Object.entries(SOUNDSCAPES)) {
      const out = c.createGain();
      out.gain.value = 0;
      out.connect(this.bus);
      this.zones.set(zone, out);
      this.nodes.push(out);
      scape.beds.forEach((bed, i) => this.bed(bed, i, out));
      for (const hum of scape.hums) this.hum(hum, out);
    }
  }
  /** Noise, optionally dying away over `decay` seconds (a room's echo). */
  private buffer(seconds: number, decay = 0) {
    const b = this.c.createBuffer(
        1,
        Math.floor(this.c.sampleRate * seconds),
        this.c.sampleRate,
      ),
      data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] =
        (this.rng() * 2 - 1) *
        (decay ? Math.exp((-6.9 * i) / this.c.sampleRate / decay) : 0.6);
    return b;
  }
  private wobble(target: AudioParam, hz: number, depth: number) {
    const lfo = this.c.createOscillator(),
      amount = this.c.createGain();
    lfo.frequency.value = hz;
    amount.gain.value = depth;
    lfo.connect(amount);
    amount.connect(target);
    lfo.start();
    this.sources.push(lfo);
    this.nodes.push(lfo, amount);
  }
  private bed(bed: Bed, i: number, out: AudioNode) {
    const source = this.c.createBufferSource(),
      filter = this.c.createBiquadFilter(),
      gain = this.c.createGain();
    source.buffer = this.noise;
    source.loop = true;
    source.playbackRate.value = 0.83 + i * 0.29 + this.rng() * 0.08;
    filter.type = 'bandpass';
    filter.frequency.value = bed.hz;
    filter.Q.value = bed.q;
    gain.gain.value = bed.gain;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    // Slow, unrelated swells keep it from sounding like a loop.
    this.wobble(filter.frequency, 0.031 + this.rng() * 0.05, bed.hz * 0.22);
    this.wobble(gain.gain, 0.017 + this.rng() * 0.04, bed.gain * 0.4);
    source.start(0, this.rng() * 10);
    this.sources.push(source);
    this.nodes.push(source, filter, gain);
  }
  private hum(
    { hz, gain, beat }: { hz: number; gain: number; beat?: number },
    out: AudioNode,
  ) {
    const source = this.c.createOscillator(),
      volume = this.c.createGain();
    source.type = 'triangle';
    source.frequency.value = hz;
    volume.gain.value = gain;
    source.connect(volume);
    volume.connect(out);
    if (beat) this.wobble(volume.gain, beat, gain * 0.35);
    source.start();
    this.sources.push(source);
    this.nodes.push(source, volume);
  }
  update(position: Vec3, interior: boolean) {
    const now = this.c.currentTime,
      zone =
        this.level.zones.find(
          ({ bounds: b }) =>
            b &&
            position.x >= b.min.x &&
            position.x <= b.max.x &&
            position.z >= b.min.z &&
            position.z <= b.max.z,
        )?.id ?? this.zone;
    if (zone !== this.zone) {
      this.zone = zone;
      for (const [id, out] of this.zones)
        out.gain.setTargetAtTime(id === zone ? 1 : 0, now, FADE);
    }
    // Walls take the top off everything outside.
    this.bus.frequency.setTargetAtTime(interior ? 1400 : 16_000, now, 0.4);
    for (const cue of this.clock.poll(zone, now))
      if (this.voices < MAX_VOICES)
        this.play(cue, position, SOUNDSCAPES[zone]!.echo, interior);
  }
  private play(cue: Sounding, from: Vec3, echo: number, interior: boolean) {
    const { c } = this,
      t = c.currentTime,
      out = c.createGain(),
      pan = c.createPanner(),
      send = c.createGain(),
      made: AudioNode[] = [out, pan, send],
      pitch = cue.hz * (0.82 + cue.roll * 0.4);
    pan.panningModel = 'HRTF';
    pan.distanceModel = 'inverse';
    pan.refDistance = 12;
    pan.rolloffFactor = 0.9;
    pan.positionX.value = from.x + cue.offset.x;
    pan.positionY.value = from.y + cue.offset.y;
    pan.positionZ.value = from.z + cue.offset.z;
    out.connect(pan);
    pan.connect(this.bus);
    send.gain.value = Math.min(1, echo + (interior ? 0.2 : 0)) * 0.5;
    pan.connect(send);
    send.connect(this.echo);
    let last: AudioScheduledSourceNode | undefined,
      end = 0;
    /** One partial or noise band with a sharp or slow start. */
    const strike = (
      hz: number,
      gain: number,
      start: number,
      attack: number,
      decay: number,
      noise = 0,
      glide = 1,
    ) => {
      const volume = c.createGain(),
        s = t + start,
        stop = s + attack + decay;
      let source: AudioBufferSourceNode | OscillatorNode;
      if (noise) {
        source = c.createBufferSource();
        source.buffer = this.noise;
        source.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = noise;
        filter.frequency.setValueAtTime(hz, s);
        filter.frequency.exponentialRampToValueAtTime(hz * glide, stop);
        source.connect(filter);
        filter.connect(volume);
        made.push(filter);
        source.start(s, cue.roll * 9);
      } else {
        source = c.createOscillator();
        source.frequency.setValueAtTime(hz, s);
        source.frequency.exponentialRampToValueAtTime(hz * glide, stop);
        source.connect(volume);
        source.start(s);
      }
      volume.gain.setValueAtTime(0.0001, s);
      volume.gain.exponentialRampToValueAtTime(gain, s + attack);
      volume.gain.exponentialRampToValueAtTime(0.0001, stop);
      volume.connect(out);
      source.stop(stop);
      made.push(source, volume);
      if (stop > end) {
        end = stop;
        last = source;
      }
    };
    const g = cue.gain;
    switch (cue.voice) {
      case 'clank': // stiff-bar partials
        for (const [ratio, level, ring] of [
          [1, 1, 1.6],
          [2.76, 0.6, 1],
          [5.4, 0.35, 0.5],
          [8.93, 0.2, 0.25],
        ] as const)
          strike(pitch * ratio, g * level, 0, 0.003, ring);
        break;
      case 'chain':
        for (let i = 0, s = 0; i < 5 + cue.roll * 6; i++) {
          strike(pitch * (1 + (i % 3) * 0.27), g * 0.5, s, 0.002, 0.12);
          s += 0.05 + ((i * 7) % 5) * 0.03;
        }
        break;
      case 'creak':
        for (let i = 0; i < 9 + cue.roll * 10; i++)
          strike(pitch * (1 + i * 0.03), g, i * 0.07, 0.01, 0.09, 14, 1.06);
        break;
      case 'drip':
        strike(pitch, g, 0, 0.002, 0.09, 0, 1.7);
        if (cue.roll > 0.6)
          strike(pitch * 1.3, g * 0.5, 0.13, 0.002, 0.07, 0, 1.5);
        break;
      case 'release':
        strike(pitch, g, 0, 0.06, 1.2 + cue.roll * 1.8, 0.8, 0.6);
        break;
      case 'thud':
        strike(pitch, g * 2, 0, 0.008, 1.1, 0, 0.6);
        strike(pitch * 4, g, 0, 0.004, 0.5, 1, 0.5);
        break;
      case 'horn': // two falling notes, far off
        strike(pitch, g, 0, 0.35, 1.6, 0, 0.97);
        strike(pitch * 1.5, g * 0.4, 0, 0.35, 1.4, 0, 0.97);
        strike(pitch * 0.84, g, 2, 0.35, 1.9, 0, 0.96);
        break;
      case 'gust':
        strike(pitch, g, 0, 1.4, 2.6, 3, 1.5);
        break;
      case 'spark':
        for (let i = 0; i < 3 + cue.roll * 5; i++)
          strike(pitch, g, i * 0.045 * (1 + ((i * 3) % 4)), 0.001, 0.03, 2);
        break;
      case 'debris':
        for (let i = 0; i < 4 + cue.roll * 6; i++)
          strike(
            pitch * (0.7 + ((i * 5) % 7) * 0.12),
            g / (1 + i * 0.25),
            i * 0.09 + ((i * 3) % 4) * 0.03,
            0.002,
            0.1,
            3,
          );
    }
    this.voices++;
    const done = () => {
      this.voices--;
      made.forEach((n) => n.disconnect());
    };
    if (last) last.onended = done;
    else done();
  }
  dispose() {
    for (const s of this.sources) s.stop();
    this.nodes.forEach((n) => n.disconnect());
    this.sources = [];
    this.nodes = [];
  }
}
