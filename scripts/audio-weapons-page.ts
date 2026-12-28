import { WEAPONS, type Vec3 } from '@leviathan/shared';
import { CombatAudio } from '../packages/client/src/combat/audio';
import { MAX_VOICES } from '../packages/client/src/combat/mixer';
import {
  SPACES,
  TAKES,
  distant,
  handling,
  impulse,
  report,
  strike,
  type Space,
} from '../packages/client/src/combat/synth';
import {
  RATE,
  apart,
  bands,
  loudnessCurve,
  profile,
  round,
  truePeak,
  wav,
} from './audio-dsp';
import { base64, cut, linked, offline, opus, render } from './audio-page';
/** Weapon sounds through the game's own mixer, offline. See audio-measure.ts. */
const IDS = WEAPONS.map((w) => w.id),
  ORIGIN = { x: 0, y: 0, z: 0 };
async function play(
  seconds: number,
  tick: (sound: CombatAudio, t: number) => void,
  {
    space = 'street' as Space,
    step = 1 / 60,
    volumes = undefined as undefined | number,
  } = {},
) {
  const { c, audio } = await offline(seconds);
  if (volumes !== undefined)
    for (const bus of ['master', 'sfx'] as const) audio.volume(bus, volumes);
  audio.listener(ORIGIN, 0);
  const sound = new CombatAudio(audio);
  sound.space = space;
  sound.listen(undefined, ORIGIN, 0);
  let voices = 0,
    nodes = 0;
  const ch = await render(c, seconds, step, (t) => {
    tick(sound, t);
    voices = Math.max(voices, sound.active);
    nodes = Math.max(nodes, linked.size);
  });
  return { ch, voices, nodes };
}
/** One sound, a moment after the start so its attack is whole. */
const once = (
  seconds: number,
  run: (s: CombatAudio) => void,
  options?: { space: Space },
) => {
  const fire = { left: 1 };
  return play(
    seconds,
    (s, t) => {
      if (t > 0.2 && fire.left-- > 0) run(s);
    },
    options,
  );
};
/** Calls `run` once per listed time. */
const at = (times: number[], run: (i: number) => void) => {
  let next = 0;
  return (t: number) => {
    while (next < times.length && t >= times[next]!) run(next++);
  };
};
const every = (interval: number, from: number, to: number) =>
  Array.from(
    { length: Math.floor((to - from) / interval + 1e-6) },
    (_, i) => from + i * interval,
  );
const loudest = (ch: Float32Array[], window = 0.4) =>
  round(Math.max(...loudnessCurve(ch, window, 0.05)));
const clipped = (ch: Float32Array[]) =>
  ch.reduce(
    (n, x) => n + x.reduce((k, v) => k + Number(Math.abs(v) >= 0.999), 0),
    0,
  );
/** Milliseconds until 90 % of the energy has passed. */
function length(x: Float32Array) {
  const total = x.reduce((s, v) => s + v * v, 0);
  let sum = 0,
    i = 0;
  for (; i < x.length && sum < total * 0.9; i++) sum += x[i]! ** 2;
  return round((i / RATE) * 1000, 0);
}
export async function clips() {
  const out: Record<string, unknown> = {},
    takes = Object.fromEntries(
      IDS.map((id) => [
        id,
        Array.from({ length: TAKES }, (_, i) => report(id, i, RATE)),
      ]),
    ),
    profiles = Object.fromEntries(
      IDS.map((id) => [id, takes[id]!.map(profile)]),
    );
  for (const id of IDS) {
    const x = takes[id]![0]!;
    out[id] = {
      energy90Ms: length(x),
      bandsDb: bands([x], 32768),
      takesApartDb: apart(profiles[id]![0]!, profiles[id]![1]!),
    };
  }
  const pairs: Record<string, number> = {};
  for (let a = 0; a < 3; a++)
    for (let b = a + 1; b < 3; b++)
      pairs[`${IDS[a]}/${IDS[b]}`] = Math.min(
        ...profiles[IDS[a]!]!.flatMap((p) =>
          profiles[IDS[b]!]!.map((q) => apart(p, q)),
        ),
      );
  let slowest = 0;
  const time = (run: () => unknown) => {
    const t = performance.now();
    run();
    slowest = Math.max(slowest, performance.now() - t);
  };
  for (const id of IDS) {
    time(() => report(id, 1, RATE));
    time(() => distant(id, RATE));
    time(() => handling(id, 'cycle', RATE));
  }
  for (const s of SPACES) time(() => impulse(s, 0, RATE));
  time(() => strike('glass', 0, RATE));
  return {
    weapons: out,
    thirdOctaveApartDb: pairs,
    slowestClipMs: round(slowest),
  };
}
export async function levels() {
  const out: Record<string, unknown> = {};
  for (const [slot, id] of IDS.entries()) {
    const interval = 60 / WEAPONS[slot]!.rpm,
      single = await once(2.5, (s) => s.fire(slot)),
      run = every(interval, 0, 3),
      fire = { now: undefined as undefined | ((t: number) => void) },
      sustained = await play(3, (s, t) => {
        fire.now ??= at(run, () => s.fire(slot));
        fire.now(t);
      });
    out[id] = {
      shotLufs: loudest(single.ch),
      shotPeakDb: round(truePeak(single.ch)),
      sustainedLufs: loudest(sustained.ch, 1),
      sustainedPeakDb: round(truePeak(sustained.ch)),
      sustainedBandsDb: bands(sustained.ch),
      voices: sustained.voices,
    };
  }
  return out;
}
export async function crowd(volumes?: number) {
  // Seven rifles around the listener and the listener's own, slightly out of step.
  const spots: Vec3[] = Array.from({ length: 7 }, (_, i) => ({
      x: Math.sin((i * Math.PI) / 3.5) * (4 + i * 2),
      y: 1.5,
      z: Math.cos((i * Math.PI) / 3.5) * (4 + i * 2),
    })),
    guns = [undefined, ...spots].map((p, i) => ({
      p,
      times: every(1 / 12, 0.1 + i * 0.009, 4),
      next: 0,
    }));
  let shots = 0;
  const { ch, voices, nodes } = await play(
    6,
    (s, t) => {
      for (const g of guns)
        while (g.next < g.times.length && t >= g.times[g.next]!) {
          g.next++;
          shots++;
          s.fire(1, g.p);
          if (g.p && g.next % 2) s.impact('steel', g.p);
          if (!g.p) s.casing(false, { x: 1, y: 0, z: 0 });
        }
    },
    { space: 'hall', ...(volumes === undefined ? {} : { volumes }) },
  );
  return {
    shots,
    truePeakDb: round(truePeak(ch)),
    clippedSamples: clipped(ch),
    lufs: loudest(ch, 1),
    mostVoices: voices,
    voiceLimit: MAX_VOICES,
    mostNodes: nodes,
    nodesAfterwards: linked.size,
  };
}
export async function spatial() {
  const distance: Record<string, number> = {},
    ear = async (p: Vec3) => {
      const { ch } = await once(1.2, (s) => s.fire(1, p));
      return round(loudest([ch[1]!]) - loudest([ch[0]!]));
    };
  for (const d of [3, 10, 25, 50, 100, 170]) {
    const { ch } = await once(1.5, (s) => s.fire(1, { x: 0, y: 0, z: -d }));
    distance[d] = loudest(ch);
  }
  return {
    shotLufsByDistance: distance,
    rightMinusLeftDb: {
      right: await ear({ x: 12, y: 0, z: 0 }),
      left: await ear({ x: -12, y: 0, z: 0 }),
      ahead: await ear({ x: 0, y: 0, z: -12 }),
    },
  };
}
/** The scattergun in each space: how long until the tail is 25 dB down. */
export async function spaces() {
  const out: Record<string, unknown> = {};
  for (const space of SPACES) {
    const { ch } = await once(3.5, (s) => s.fire(2), { space }),
      curve = loudnessCurve(ch, 0.1, 0.02),
      top = Math.max(...curve),
      from = curve.indexOf(top),
      down = curve.findIndex((v, i) => i > from && v < top - 25);
    out[space] = {
      shotLufs: loudest(ch),
      tailMs: down < 0 ? null : Math.round((down - from) * 20),
      bandsDb: bands(cut(ch, 0.5, 1.5)),
    };
  }
  return out;
}
/** Quiet sounds must pass the limiter at their own level. */
export async function unity() {
  const { c, audio } = await offline(1);
  for (const bus of ['master', 'sfx'] as const) audio.volume(bus, 1);
  const sound = new CombatAudio(audio);
  sound.listen(undefined, ORIGIN, 0);
  const tone = c.createOscillator(),
    g = c.createGain(),
    mix = Reflect.get(sound, 'mix') as { bus: AudioNode };
  tone.frequency.value = 1000;
  g.gain.value = 0.05;
  tone.connect(g);
  g.connect(mix.bus);
  tone.start();
  const x = (await c.startRendering()).getChannelData(0).subarray(RATE / 2);
  return round(20 * Math.log10(Math.max(...x) / 0.05), 2);
}
type Step = (s: CombatAudio) => void;
/** Kestrel, rifle burst, scattergun, reloads: what a player would hear in turn. */
export async function demo() {
  const steps: [number, (s: CombatAudio) => void][] = [
    ...[0, 0.35, 0.7].map(
      (t) => [t, (s: CombatAudio) => s.fire(0)] as [number, Step],
    ),
    [1.3, (s) => s.cue('mag-out', 0)],
    [1.85, (s) => s.cue('mag-in', 0)],
    [2.15, (s) => s.cue('rack', 0)],
    ...every(1 / 12, 3, 4).map(
      (t) => [t, (s: CombatAudio) => s.fire(1)] as [number, Step],
    ),
    [4.5, (s) => s.cue('mag-out', 1)],
    [5.2, (s) => s.cue('mag-in', 1)],
    [5.6, (s) => s.cue('rack', 1)],
    [6.5, (s) => s.fire(2)],
    [6.72, (s) => s.cue('cycle', 2)],
    [7.6, (s) => s.fire(2)],
    [7.82, (s) => s.cue('cycle', 2)],
    [8.8, (s) => s.cue('shell-in', 2)],
    [9.28, (s) => s.cue('shell-in', 2)],
    ...every(1 / 12, 10.2, 10.8).map(
      (t) =>
        [t, (s: CombatAudio) => s.fire(1, { x: 60, y: 0, z: -60 })] as [
          number,
          Step,
        ],
    ),
  ];
  let next = 0;
  const { ch } = await play(12, (s, t) => {
    while (next < steps.length && t >= steps[next]![0]) steps[next++]![1](s);
  });
  return { wav: await base64(wav(ch)), sample: await opus(ch, 48_000) };
}
Object.assign(window, {
  bench: { clips, levels, crowd, spatial, spaces, unity, demo },
});
