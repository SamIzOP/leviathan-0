import type { Cue, ImpactSurface } from '@leviathan/shared';
/** Pure sample synthesis for combat sounds. Every sound is rendered once into a
 * short mono clip and replayed, so a shot costs one buffer source instead of a
 * dozen oscillators and filters, and the same code can be tested without a browser. */
export type Space = 'street' | 'alley' | 'room' | 'hall' | 'passage';
type Rand = () => number;
export function noiseSource(seed: number): Rand {
  let s = (seed ^ 0x9e3779b9) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}
/** Second-order filter (RBJ cookbook), with a cutoff that may glide. */
function filtered(
  x: Float32Array,
  rate: number,
  type: 'low' | 'high' | 'band',
  from: number,
  q = 0.7,
  to = from,
) {
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0,
    b0 = 0,
    b1 = 0,
    b2 = 0,
    a1 = 0,
    a2 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i === 0 || (to !== from && i % 32 === 0)) {
      const hz = Math.min(from * (to / from) ** (i / x.length), rate * 0.45),
        w = (2 * Math.PI * hz) / rate,
        cos = Math.cos(w),
        alpha = Math.sin(w) / (2 * q),
        a0 = 1 + alpha;
      a1 = (-2 * cos) / a0;
      a2 = (1 - alpha) / a0;
      if (type === 'band') {
        b0 = alpha / a0;
        b1 = 0;
        b2 = -b0;
      } else {
        b1 = (type === 'low' ? 1 - cos : -1 - cos) / a0;
        b0 = b2 = Math.abs(b1) / 2;
      }
    }
    const v = x[i]!,
      y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}
/** Layers are added into one clip; times are in seconds. */
class Clip {
  readonly data: Float32Array;
  constructor(
    readonly rate: number,
    seconds: number,
    private rand: Rand,
  ) {
    this.data = new Float32Array(Math.ceil(seconds * rate));
  }
  private envelope(i: number, attack: number, decay: number) {
    const t = i / this.rate;
    return t < attack
      ? t / attack
      : Math.exp((-(t - attack) / decay) * Math.LN2 * 3);
  }
  private add(layer: Float32Array, at: number, gain: number) {
    const o = Math.round(at * this.rate);
    for (let i = 0; i < layer.length && o + i < this.data.length; i++)
      this.data[o + i]! += layer[i]! * gain;
    return this;
  }
  /** Filtered noise with a decay; `decay` is the time to fall by 18 dB. */
  noise(
    type: 'low' | 'high' | 'band',
    hz: number,
    gain: number,
    decay: number,
    { at = 0, attack = 0.0004, q = 0.7, to = hz } = {},
  ) {
    const x = new Float32Array(Math.ceil((attack + decay * 3) * this.rate));
    for (let i = 0; i < x.length; i++) x[i] = this.rand();
    filtered(x, this.rate, type, hz, q, to);
    // Equal loudness whatever the bandwidth, so `gain` means the same everywhere.
    let power = 0;
    for (const v of x) power += v * v;
    const level = 0.35 / Math.sqrt(power / x.length || 1);
    for (let i = 0; i < x.length; i++)
      x[i]! *= level * this.envelope(i, attack, decay);
    return this.add(x, at, gain);
  }
  /** A tone falling from `hz` to `to`. */
  tone(
    hz: number,
    gain: number,
    decay: number,
    { at = 0, attack = 0.0008, to = hz } = {},
  ) {
    const x = new Float32Array(Math.ceil((attack + decay * 3) * this.rate));
    let phase = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / this.rate / decay;
      phase +=
        (2 * Math.PI * (to + (hz - to) * Math.exp(-2.2 * t))) / this.rate;
      x[i] = Math.sin(phase) * this.envelope(i, attack, decay);
    }
    return this.add(x, at, gain);
  }
  /** Metal on metal: a tick, then inharmonic partials of a struck part. */
  metal(hz: number, gain: number, decay: number, at = 0, ratios = PART) {
    this.noise('high', hz * 1.6, gain * 0.5, 0.004, { at });
    ratios.forEach((r, i) =>
      this.tone(
        hz * r * (1 + this.rand() * 0.015),
        gain / (i + 1.4),
        decay / (1 + i * 0.45),
        { at },
      ),
    );
    return this;
  }
  /** Soft saturation and a fixed peak; the last milliseconds fade to silence. */
  finish(peak: number, drive = 1) {
    const d = this.data;
    let most = 1e-9;
    for (const v of d) most = Math.max(most, Math.abs(v));
    let after = 1e-9;
    for (let i = 0; i < d.length; i++) {
      d[i] = drive > 1 ? Math.tanh((d[i]! / most) * drive) : d[i]! / most;
      after = Math.max(after, Math.abs(d[i]!));
    }
    const fade = Math.min(d.length, Math.round(this.rate * 0.012));
    for (let i = 0; i < d.length; i++)
      d[i]! *= (peak / after) * Math.min(1, (d.length - 1 - i) / fade);
    return d;
  }
}
const PART = [1, 1.52, 2.41, 3.63],
  PLATE = [1, 1.35, 1.83, 2.62, 3.4],
  BRASS = [1, 1.63, 2.51];
/** Reports recorded close to the weapon, by weapon id. */
const REPORT: Record<string, (c: Clip) => Float32Array> = {
  // Short and precise: a dry crack, a tight body and the slide coming home.
  kestrel: (c) =>
    c
      .noise('high', 3800, 1, 0.016)
      .noise('band', 1500, 1.15, 0.045, { q: 0.9, to: 900 })
      .tone(230, 0.75, 0.04, { to: 130 })
      .noise('band', 2600, 0.24, 0.05, { at: 0.012, q: 0.8 })
      .metal(3100, 0.13, 0.03, 0.036)
      .metal(2350, 0.17, 0.035, 0.074)
      .finish(0.8, 2.2),
  // A rivet gun: hard punch, hollow body, the bolt slamming before the next round.
  riveter: (c) =>
    c
      .noise('high', 5200, 0.7, 0.011)
      .noise('band', 640, 1.5, 0.05, { q: 0.9, to: 380 })
      .tone(140, 1, 0.055, { to: 66 })
      .noise('band', 2100, 0.42, 0.03, { q: 1.2 })
      .metal(1240, 0.3, 0.03, 0.021, PLATE)
      .metal(1720, 0.2, 0.024, 0.05)
      .finish(0.8, 2),
  // Low and long: a chest thump under a wide blast that darkens as it dies.
  breaker: (c) =>
    c
      .noise('high', 2200, 0.55, 0.022)
      .noise('low', 2600, 1.9, 0.2, { to: 260, attack: 0.001 })
      .tone(105, 1.25, 0.2, { to: 48, attack: 0.002 })
      .noise('band', 420, 1.3, 0.15, { q: 0.7, to: 200 })
      .metal(520, 0.12, 0.07, 0.03, PLATE)
      .finish(0.98, 2.4),
  longline: (c) =>
    c
      .noise('high', 4600, 1.4, 0.02)
      .noise('band', 1150, 0.9, 0.06, { q: 0.8, to: 500 })
      .tone(120, 1, 0.09, { to: 46 })
      .noise('low', 800, 0.4, 0.4, { at: 0.02, attack: 0.02, to: 220 })
      .metal(1900, 0.1, 0.05, 0.05)
      .finish(0.92, 2),
  slag: (c) =>
    c
      .tone(96, 1.6, 0.24, { to: 34, attack: 0.003 })
      .noise('low', 620, 0.8, 0.22, { to: 140, attack: 0.002 })
      .noise('band', 520, 0.3, 0.2, { q: 1.2, to: 1700, attack: 0.02 })
      .metal(410, 0.16, 0.1, 0.02, PLATE)
      .finish(0.95, 1.6),
};
const LENGTH: Record<string, number> = {
  kestrel: 0.26,
  riveter: 0.24,
  breaker: 0.85,
  longline: 0.95,
  slag: 0.75,
};
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const clip = (rate: number, seconds: number, key: string) =>
  new Clip(rate, seconds, noiseSource(hash(key)));
export const known = (id: string) => (REPORT[id] ? id : 'riveter');
/** Takes of each report; playing them in turn keeps a burst from sounding pasted. */
export const TAKES = 4;
export function report(id: string, take: number, rate: number) {
  const key = known(id);
  return REPORT[key]!(clip(rate, LENGTH[key]!, `${key}${take}`));
}
/** The same weapon from far away: no crack, no mechanics, a soft-edged boom. */
export function distant(id: string, rate: number) {
  const key = known(id),
    low = { kestrel: 210, riveter: 125, breaker: 78 }[key] ?? 95,
    size = { kestrel: 0.1, riveter: 0.13, breaker: 0.32 }[key] ?? 0.28;
  return clip(rate, size * 4, `${key}-far`)
    .noise('band', low * 4.2, 1, size, { q: 0.6, to: low * 2, attack: 0.004 })
    .tone(low, 0.8, size * 0.9, { to: low * 0.55, attack: 0.005 })
    .noise('low', low * 5, 0.4, size * 1.4, { at: size * 0.5, attack: 0.03 })
    .finish(0.8);
}
/** How heavy a weapon's parts sound: pitch of its metal, weight of its thuds. */
const BUILD: Record<string, { hz: number; weight: number }> = {
  kestrel: { hz: 2700, weight: 0.3 },
  riveter: { hz: 1650, weight: 0.6 },
  breaker: { hz: 950, weight: 1 },
  longline: { hz: 1400, weight: 0.7 },
  slag: { hz: 700, weight: 1.1 },
};
/** Handling sounds: one per simulation cue. */
export function handling(id: string, cue: Cue, rate: number) {
  const { hz, weight } = BUILD[known(id)]!,
    c = clip(rate, 0.42, `${id}/${cue}`),
    thud = (gain: number, at = 0) =>
      c.tone(150 / (0.6 + weight), gain * weight, 0.05, { at, to: 70 });
  switch (cue) {
    case 'empty': // the striker falls on nothing
      c.metal(hz * 1.5, 0.8, 0.014).metal(hz * 1.1, 0.3, 0.012, 0.018);
      return c.finish(0.34);
    case 'reload': // a hand closes on the weapon
      c.noise('band', 900, 0.6, 0.06, { attack: 0.012, q: 0.6 });
      c.metal(hz * 0.9, 0.25, 0.02, 0.05);
      return c.finish(0.2);
    case 'mag-out': // catch, then the magazine sliding free
      c.metal(hz * 1.3, 0.6, 0.018);
      c.noise('band', hz, 0.55, 0.09, { at: 0.02, attack: 0.03, to: hz * 0.6 });
      return c.finish(0.36);
    case 'mag-in': // slides up the well and seats
      c.noise('band', hz * 0.7, 0.35, 0.05, { attack: 0.03, to: hz });
      c.metal(hz * 0.8, 0.9, 0.03, 0.065, PLATE).metal(
        hz * 1.4,
        0.4,
        0.016,
        0.085,
      );
      thud(1.1, 0.065);
      return c.finish(0.5);
    case 'rack': // back, stop, home
      c.noise('band', hz * 1.1, 0.4, 0.05, { attack: 0.02 });
      c.metal(hz * 1.05, 0.6, 0.025, 0.055).metal(
        hz * 0.8,
        1,
        0.035,
        0.15,
        PLATE,
      );
      thud(1, 0.15);
      return c.finish(0.52);
    case 'cycle': // the scattergun's heavy action, both strokes
      c.noise('band', hz * 1.3, 0.55, 0.07, { attack: 0.03, to: hz * 0.8 });
      c.metal(hz * 0.95, 0.8, 0.05, 0.08, PLATE);
      c.noise('band', hz, 0.45, 0.06, { at: 0.17, attack: 0.03, to: hz * 1.5 });
      c.metal(hz * 0.75, 1.1, 0.06, 0.25, PLATE);
      thud(0.8, 0.08);
      thud(1.3, 0.25);
      return c.finish(0.6);
    case 'shell-in': // hull scrapes in, the stop clicks over it
      c.noise('band', 1300, 0.6, 0.05, { attack: 0.02, to: 700 });
      c.metal(hz * 1.7, 0.5, 0.018, 0.07);
      c.tone(190, 0.7, 0.035, { at: 0.07, to: 110 });
      return c.finish(0.42);
    case 'reload-done':
      c.metal(hz * 1.2, 0.5, 0.02);
      return c.finish(0.22);
    case 'switch': // cloth and sling
      c.noise('band', 1500, 0.6, 0.09, { attack: 0.03, q: 0.5, to: 700 });
      c.metal(hz * 1.1, 0.2, 0.02, 0.05);
      return c.finish(0.2);
    case 'raise':
      c.noise('band', 800, 0.5, 0.08, { attack: 0.02, q: 0.5, to: 1500 });
      c.metal(hz, 0.5, 0.03, 0.07);
      thud(0.4, 0.07);
      return c.finish(0.28);
  }
}
/** A bullet arriving. Two takes per surface. */
export function strike(surface: ImpactSurface, take: number, rate: number) {
  const c = clip(rate, 0.5, `${surface}${take}`),
    k = 1 + (take - 0.5) * 0.16;
  switch (surface) {
    case 'steel':
      c.noise('high', 4200, 0.7, 0.01).metal(1850 * k, 1, 0.12, 0, PLATE);
      return c.finish(0.6);
    case 'machinery': // thin panel over something hollow
      c.metal(740 * k, 1, 0.09, 0, PLATE).metal(2300 * k, 0.4, 0.04, 0.012);
      c.tone(170, 0.6, 0.06, { to: 110 });
      return c.finish(0.6);
    case 'concrete':
      c.noise('band', 1500 * k, 1, 0.03, { q: 0.6, to: 700 });
      c.noise('high', 3500, 0.35, 0.07, { at: 0.02, attack: 0.01 });
      c.tone(210, 0.5, 0.025, { to: 120 });
      return c.finish(0.5);
    case 'brick':
      c.noise('band', 950 * k, 1, 0.035, { q: 0.7, to: 500 });
      c.noise('band', 2400, 0.35, 0.08, { at: 0.03, attack: 0.012, q: 0.5 });
      return c.finish(0.5);
    case 'asphalt':
      c.noise('band', 620 * k, 1, 0.03, { q: 0.6, to: 350 });
      c.noise('band', 1900, 0.25, 0.05, { at: 0.02, attack: 0.01 });
      return c.finish(0.42);
    case 'wood':
      c.tone(390 * k, 1, 0.035, { to: 300 }).tone(830 * k, 0.5, 0.02);
      c.noise('band', 1700, 0.6, 0.02, { q: 0.8 });
      return c.finish(0.5);
    case 'rubber':
      c.tone(135 * k, 1, 0.05, { to: 80 });
      c.noise('low', 420, 0.7, 0.04);
      return c.finish(0.42);
    case 'glass': // the crack, then splinters
      c.noise('high', 5200, 0.9, 0.018);
      for (let i = 0; i < 9; i++)
        c.metal(
          (3100 + ((i * 7) % 9) * 480) * k,
          0.4 / (1 + i * 0.2),
          0.04,
          i * 0.021 + ((i * i) % 5) * 0.009,
          BRASS,
        );
      return c.finish(0.5);
    case 'water': // a slap and the drops falling back
      c.noise('band', 900, 1, 0.06, { q: 0.5, to: 380, attack: 0.003 });
      for (let i = 0; i < 5; i++)
        c.tone((700 + i * 190) * k, 0.2, 0.03, {
          at: 0.07 + i * 0.045,
          to: 1500 + i * 160,
        });
      return c.finish(0.48);
  }
}
/** Spent cases landing: small brass, or the scattergun's plastic hull. */
export function casing(hull: boolean, take: number, rate: number) {
  const c = clip(rate, 0.4, `case${hull}${take}`),
    k = 1 + take * 0.07;
  for (const [at, g] of [
    [0, 1],
    [0.09 + take * 0.02, 0.5],
    [0.15 + take * 0.02, 0.28],
  ] as const)
    if (hull) {
      c.tone(620 * k, g, 0.02, { at, to: 480 });
      c.metal(2100 * k, g * 0.25, 0.015, at);
    } else c.metal(4300 * k, g, 0.07, at, BRASS);
  return c.finish(0.3);
}
/** What a space adds after a shot. `echoes` are single returns off far walls. */
const SPACE: Record<
  Space,
  {
    seconds: number;
    /** Time to fall by 60 dB. */
    decay: number;
    /** Cutoff at the start and at the end. */
    hz: readonly [number, number];
    /** Seconds before the first reflection, and spacing of the early ones. */
    first: number;
    gap: number;
    early: number;
    echoes: readonly (readonly [at: number, gain: number])[];
    diffuse: number;
  }
> = {
  street: {
    seconds: 1.8,
    decay: 1.7,
    hz: [3200, 420],
    first: 0.035,
    gap: 0.03,
    early: 5,
    echoes: [
      [0.16, 0.6],
      [0.31, 0.42],
      [0.52, 0.25],
    ],
    diffuse: 0.35,
  },
  alley: {
    seconds: 1.1,
    decay: 0.85,
    hz: [5200, 900],
    first: 0.009,
    gap: 0.0135,
    early: 22,
    echoes: [],
    diffuse: 0.3,
  },
  room: {
    seconds: 0.6,
    decay: 0.5,
    hz: [6500, 1500],
    first: 0.005,
    gap: 0.004,
    early: 14,
    echoes: [],
    diffuse: 0.7,
  },
  hall: {
    seconds: 3,
    decay: 3,
    hz: [4200, 480],
    first: 0.028,
    gap: 0.021,
    early: 10,
    echoes: [
      [0.11, 0.5],
      [0.23, 0.35],
    ],
    diffuse: 0.75,
  },
  passage: {
    seconds: 1.4,
    decay: 1.15,
    hz: [2100, 520],
    first: 0.006,
    gap: 0.0062,
    early: 40,
    echoes: [],
    diffuse: 0.45,
  },
};
export const SPACES = Object.keys(SPACE) as Space[];
/** One ear of a space's impulse response. */
export function impulse(space: Space, ear: number, rate: number) {
  const s = SPACE[space],
    rand = noiseSource(hash(space + ear)),
    out = new Float32Array(Math.ceil(s.seconds * rate)),
    fall = (t: number) => 10 ** ((-3 * t) / s.decay),
    put = (at: number, gain: number, width: number) => {
      const o = Math.round(at * rate),
        n = Math.round(width * rate);
      for (let i = 0; i < n && o + i < out.length; i++)
        out[o + i]! += rand() * gain * (1 - i / n);
    };
  for (let i = 0; i < out.length; i++) {
    const t = i / rate - s.first;
    if (t > 0)
      out[i] = rand() * s.diffuse * 0.3 * fall(t) * Math.min(1, t / 0.03);
  }
  for (let i = 0; i < s.early; i++) {
    const t = s.first + s.gap * (i + rand() * 0.25);
    put(t, fall(t) * 0.8 ** (i / Math.max(1, s.early / 6)), 0.0011);
  }
  for (const [at, gain] of s.echoes)
    put(at * (1 + rand() * 0.04), gain * 0.7, 0.02);
  filtered(out, rate, 'low', s.hz[0], 0.6, s.hz[1]);
  if (space === 'passage') {
    // A duct answers at its own few pitches.
    const ring = filtered(out.slice(), rate, 'band', 230, 5);
    for (let i = 0; i < out.length; i++) out[i]! += ring[i]! * 2.2;
  }
  const fade = Math.round(rate * 0.05);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i]! *= i / fade;
  return out;
}
