/** Signal measurements used by the audio scripts. Plain arithmetic on Float32
 * samples, so the same code runs in the page and in a unit test. */
export const RATE = 48_000;
const db = (power: number) => 10 * Math.log10(Math.max(power, 1e-12));
export const round = (v: number, digits = 1) => Number(v.toFixed(digits));
/** In-place radix-2 FFT. */
export function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1,
      cos = new Float64Array(half),
      sin = new Float64Array(half);
    for (let k = 0; k < half; k++) {
      cos[k] = Math.cos((-2 * Math.PI * k) / size);
      sin[k] = Math.sin((-2 * Math.PI * k) / size);
    }
    for (let i = 0; i < n; i += size)
      for (let k = 0; k < half; k++) {
        const a = i + k,
          b = a + half,
          x = re[b]! * cos[k]! - im[b]! * sin[k]!,
          y = re[b]! * sin[k]! + im[b]! * cos[k]!;
        re[b] = re[a]! - x;
        im[b] = im[a]! - y;
        re[a] = re[a]! + x;
        im[a] = im[a]! + y;
      }
  }
}
function biquad(x: Float32Array, b: number[], a: number[]) {
  const out = new Float32Array(x.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!,
      y = b[0]! * v + b[1]! * x1 + b[2]! * x2 - a[0]! * y1 - a[1]! * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}
/** ITU-R BS.1770 K-weighting for 48 kHz. */
const weighted = (x: Float32Array) =>
  biquad(
    biquad(
      x,
      [1.53512485958697, -2.69169618940638, 1.19839281085285],
      [-1.69065929318241, 0.73248077421585],
    ),
    [1, -2, 1],
    [-1.99004745483398, 0.99007225036621],
  );
/** K-weighted loudness of windows of `seconds`, one every `hop` seconds. */
export function loudnessCurve(
  ch: Float32Array[],
  seconds: number,
  hop: number,
) {
  const k = ch.map(weighted),
    size = Math.round(seconds * RATE),
    step = Math.round(hop * RATE),
    out: number[] = [];
  for (let s = 0; s + size <= ch[0]!.length; s += step) {
    let power = 0;
    for (const x of k)
      for (let i = s; i < s + size; i++) power += (x[i]! * x[i]!) / size;
    out.push(-0.691 + db(power));
  }
  return out;
}
/** Integrated loudness with the BS.1770 absolute and relative gates. */
export function lufs(ch: Float32Array[]) {
  const mean = (list: number[]) =>
      list.length
        ? db(list.reduce((s, v) => s + 10 ** (v / 10), 0) / list.length)
        : -120,
    blocks = loudnessCurve(ch, 0.4, 0.1).filter((v) => v > -70),
    gate = mean(blocks) - 10;
  return mean(blocks.filter((v) => v > gate));
}
export function rms(ch: Float32Array[]) {
  let power = 0;
  for (const x of ch)
    for (const v of x) power += (v * v) / (x.length * ch.length);
  return db(power);
}
/** Peak between the samples: 4x windowed-sinc interpolation near the maxima. */
export function truePeak(ch: Float32Array[]) {
  let peak = 0;
  for (const x of ch) {
    let sample = 0;
    for (const v of x) sample = Math.max(sample, Math.abs(v));
    peak = Math.max(peak, sample);
    for (let i = 12; i < x.length - 12; i++) {
      if (Math.abs(x[i]!) < sample * 0.6) continue;
      for (let f = 0.25; f < 1; f += 0.25) {
        let v = 0;
        for (let k = -11; k <= 12; k++) {
          const t = f - k,
            w = 0.5 + 0.5 * Math.cos((Math.PI * t) / 13);
          v += x[i + k]! * ((Math.sin(Math.PI * t) / (Math.PI * t)) * w);
        }
        peak = Math.max(peak, Math.abs(v));
      }
    }
  }
  return 20 * Math.log10(Math.max(peak, 1e-6));
}
export const BANDS = {
  sub: [20, 60],
  low: [60, 250],
  lowMid: [250, 1000],
  mid: [1000, 2500],
  presence: [2500, 6000],
  high: [6000, 20000],
} as const;
/** Mean power spectrum (Hann, 50 % overlap); one long window for short clips. */
export function spectrum(ch: Float32Array[], size = 8192) {
  const out = new Float64Array(size / 2),
    n = ch[0]!.length;
  let frames = 0;
  for (const x of ch)
    for (let s = 0; s === 0 || s + size <= n; s += size / 2) {
      const re = new Float64Array(size),
        im = new Float64Array(size);
      for (let i = 0; i < size && s + i < n; i++)
        re[i] = x[s + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
      fft(re, im);
      for (let k = 0; k < size / 2; k++) out[k]! += re[k]! ** 2 + im[k]! ** 2;
      frames++;
    }
  for (let k = 0; k < out.length; k++) out[k]! /= frames;
  return out;
}
/** Share of the energy per band in dB relative to the whole. */
export function bands(ch: Float32Array[], size = 8192) {
  const s = spectrum(ch, size),
    hz = RATE / size,
    total = s.reduce((a, b) => a + b, 0) || 1e-12;
  return Object.fromEntries(
    Object.entries(BANDS).map(([name, [lo, hi]]) => {
      let sum = 0;
      for (let k = Math.ceil(lo / hz); k < hi / hz && k < s.length; k++)
        sum += s[k]!;
      return [name, round(db(sum / total))];
    }),
  );
}
/** Strongest repetition of the waveform itself between two lags: 1 is an exact
 * loop, noise that never repeats stays near 0. */
export function repetition(x: Float32Array, from: number, to: number) {
  const step = 4,
    rate = RATE / step,
    n = Math.floor(x.length / step);
  let size = 1;
  while (size < n * 2) size <<= 1;
  const re = new Float64Array(size),
    im = new Float64Array(size);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < step; k++) re[i]! += x[i * step + k]! / step;
  fft(re, im);
  // Flatten the spectrum: otherwise one steady tone counts as a repetition.
  for (let i = 0; i < size; i++) {
    const p = re[i]! ** 2 + im[i]! ** 2;
    re[i] = p > 0 ? Math.sqrt(p) : 0;
    im[i] = 0;
  }
  const smooth = 256,
    sum = new Float64Array(size + 1);
  for (let i = 0; i < size; i++) sum[i + 1] = sum[i]! + re[i]!;
  for (let i = 0; i < size; i++) {
    const a = Math.max(0, i - smooth),
      b = Math.min(size, i + smooth + 1),
      f = (i / size) * rate,
      band = Math.min(f, rate - f);
    re[i] =
      band < 60 || band > 5000
        ? 0
        : Math.min(
            20,
            re[i]! / Math.max(1e-12, (sum[b]! - sum[a]!) / (b - a)),
          ) ** 2;
  }
  fft(re, im);
  let best = 0,
    lag = 0;
  for (let i = Math.round(from * rate); i < to * rate && i < n; i++) {
    const v = (Math.abs(re[i]!) / re[0]!) * (n / (n - i));
    if (v > best) {
      best = v;
      lag = i / rate;
    }
  }
  return { correlation: round(best, 3), lag: round(lag, 2) };
}
export function wav(ch: Float32Array[]) {
  const frames = ch[0]!.length,
    out = new DataView(new ArrayBuffer(44 + frames * ch.length * 2)),
    text = (at: number, s: string) =>
      [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  out.setUint32(4, 36 + frames * ch.length * 2, true);
  text(8, 'WAVEfmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, ch.length, true);
  out.setUint32(24, RATE, true);
  out.setUint32(28, RATE * ch.length * 2, true);
  out.setUint16(32, ch.length * 2, true);
  out.setUint16(34, 16, true);
  text(36, 'data');
  out.setUint32(40, frames * ch.length * 2, true);
  for (let i = 0; i < frames; i++)
    ch.forEach((x, c) =>
      out.setInt16(
        44 + (i * ch.length + c) * 2,
        Math.max(-1, Math.min(1, x[i]!)) * 32767,
        true,
      ),
    );
  return new Uint8Array(out.buffer);
}
/** Third-octave levels, each clip against its own loudest band. */
export function profile(x: Float32Array) {
  const s = spectrum([x], 32768),
    hz = RATE / 32768,
    out: number[] = [];
  for (let f = 40; f < 16_000; f *= 2 ** (1 / 3)) {
    let sum = 0;
    for (let k = Math.ceil(f / hz); k < (f * 2 ** (1 / 3)) / hz; k++)
      sum += s[k]!;
    out.push(10 * Math.log10(sum + 1e-12));
  }
  const top = Math.max(...out);
  return out.map((v) => Math.max(-50, v - top));
}
/** RMS difference of two profiles, dB. */
export const apart = (a: number[], b: number[]) =>
  round(Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]!) ** 2, 0) / a.length));
