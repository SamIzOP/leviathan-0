import { getLevel, type Level, type Vec3 } from '@leviathan/shared';
import { AudioManager } from '../packages/client/src/audio';
import { WorldAudio } from '../packages/client/src/world-audio';
import {
  RATE,
  bands,
  loudnessCurve,
  lufs,
  repetition,
  rms,
  round,
  truePeak,
  wav,
} from './audio-dsp';
/** Runs in a headless page (see audio-measure.ts): plays the game's own audio
 * classes into an OfflineAudioContext and measures the result. */
export const linked = new Set<AudioNode>();
let running = 0,
  created = 0;
{
  const P = AudioNode.prototype,
    connect = P.connect as (...a: unknown[]) => AudioNode,
    disconnect = P.disconnect as (...a: unknown[]) => void,
    S = AudioScheduledSourceNode.prototype,
    start = S.start,
    startBuffer = AudioBufferSourceNode.prototype.start;
  P.connect = function (this: AudioNode, ...a: unknown[]) {
    if (!linked.has(this)) created++;
    linked.add(this);
    return connect.apply(this, a);
  } as typeof P.connect;
  P.disconnect = function (this: AudioNode, ...a: unknown[]) {
    linked.delete(this);
    disconnect.apply(this, a);
  } as typeof P.disconnect;
  const track = (node: AudioScheduledSourceNode) => {
    running++;
    node.addEventListener('ended', () => running--, { once: true });
  };
  S.start = function (when) {
    track(this);
    start.call(this, when);
  };
  AudioBufferSourceNode.prototype.start = function (...a) {
    track(this);
    startBuffer.apply(this, a);
  };
}
/** The game's own mixer, built on an offline context at the default volumes. */
export async function offline(seconds: number) {
  const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE),
    Live = window.AudioContext,
    resume = c.resume.bind(c);
  c.resume = async () => {};
  window.AudioContext = function () {
    return c;
  } as unknown as typeof AudioContext;
  localStorage.clear();
  const audio = new AudioManager();
  await audio.unlock();
  window.AudioContext = Live;
  c.resume = resume;
  return { c, audio };
}
export async function render(
  c: OfflineAudioContext,
  seconds: number,
  step: number,
  tick: (t: number) => void,
) {
  for (let t = 0; t < seconds - step; t += step)
    void c.suspend(t).then(() => {
      tick(t);
      void c.resume();
    });
  const b = await c.startRendering();
  return [b.getChannelData(0), b.getChannelData(1)];
}
interface Walk {
  seconds: number;
  at: (t: number) => Vec3;
  yaw?: number;
  level?: Level;
}
async function walk({
  seconds,
  at,
  yaw = 0,
  level = getLevel('foundry-row'),
}: Walk) {
  const { c, audio } = await offline(seconds),
    world = new WorldAudio(audio, level),
    nodes: number[] = [];
  await world.loading;
  world.update(at(0));
  await new Promise((r) => setTimeout(r, 20));
  const ch = await render(c, seconds, 0.1, (t) => {
    audio.listener(at(t), yaw);
    world.update(at(t));
    if (Math.round(t * 10) % 50 === 0) nodes.push(linked.size);
  });
  world.dispose();
  return { ch, nodes };
}
export const cut = (ch: Float32Array[], from: number, to: number) =>
  ch.map((x) => x.subarray(from * RATE, to * RATE));
function measure(ch: Float32Array[]) {
  // The first seconds are the fade-in.
  const body = cut(ch, 5, ch[0]!.length / RATE),
    curve = loudnessCurve(body, 3, 1),
    mono = new Float32Array(body[0]!.length);
  for (let i = 0; i < mono.length; i++) mono[i] = body[0]![i]! + body[1]![i]!;
  return {
    lufs: round(lufs(body)),
    rmsDb: round(rms(body)),
    truePeakDb: round(truePeak(body)),
    clipped: body.reduce(
      (n, x) => n + x.reduce((k, v) => k + Number(Math.abs(v) >= 1), 0),
      0,
    ),
    shortTermRange: [round(Math.min(...curve)), round(Math.max(...curve))],
    bandsDb: bands(body),
    repetition: repetition(mono, 0.5, 30),
  };
}
export const base64 = (bytes: Uint8Array) =>
  new Promise<string>((done) => {
    const r = new FileReader();
    r.onload = () => done((r.result as string).split(',')[1]!);
    r.readAsDataURL(new Blob([bytes as BlobPart]));
  });
/** Opus in WebM, encoded in real time by the browser. */
export async function opus(ch: Float32Array[], bitrate: number) {
  const c = new AudioContext({ sampleRate: RATE });
  await c.resume();
  const b = c.createBuffer(2, ch[0]!.length, RATE);
  ch.forEach((x, i) => b.getChannelData(i).set(x));
  const s = c.createBufferSource(),
    out = c.createMediaStreamDestination(),
    parts: Blob[] = [],
    rec = new MediaRecorder(out.stream, {
      mimeType: 'audio/webm;codecs=opus',
      audioBitsPerSecond: bitrate,
    });
  s.buffer = b;
  s.connect(out);
  rec.ondataavailable = (e) => parts.push(e.data);
  const stopped = new Promise((r) => (rec.onstop = r));
  s.onended = () => rec.stop();
  rec.start();
  s.start();
  await stopped;
  await c.close();
  return base64(new Uint8Array(await new Blob(parts).arrayBuffer()));
}
const spot = (level: Level, zone: string, indoors: boolean): Vec3 => {
  const z = level.zones.find((x) => x.id === zone)!,
    room = level.rooms!.find((r) => r.zone === zone)!.bounds,
    e = z.position;
  // Twenty metres from the district's machine, where a player usually stands.
  return indoors
    ? {
        x: (room.min.x + room.max.x) / 2,
        y: 0,
        z: (room.min.z + room.max.z) / 2,
      }
    : { x: e.x + 14, y: 0, z: e.z + 14 };
};
export async function district(zone: string, seconds: number, clip: number) {
  const level = getLevel('foundry-row'),
    out = spot(level, zone, false),
    room = spot(level, zone, true),
    open = structuredClone(level),
    dry = structuredClone(level);
  open.interiors = [];
  // The district alone, without the rain, wind and machines every district has.
  dry.audio.rain = dry.audio.wind = 0;
  dry.audio.emitters = [];
  const outdoors = await walk({ seconds, at: () => out }),
    indoors = await walk({ seconds: 25, at: () => room }),
    unwalled = await walk({ seconds: 25, at: () => room, level: open }),
    own = await walk({ seconds: 45, at: () => out, level: dry }),
    { ch, nodes } = outdoors;
  return {
    metrics: {
      ...measure(ch),
      districtAloneLufs: round(lufs(cut(own.ch, 5, 45))),
      indoor: {
        lufs: measure(indoors.ch).lufs,
        withoutWallsLufs: measure(unwalled.ch).lufs,
        bandsDb: bands(cut(indoors.ch, 5, 25)),
      },
      nodes: { first: nodes[0], most: Math.max(...nodes), last: nodes.at(-1) },
    },
    wav: await base64(wav(ch)),
    sample: clip ? await opus(cut(ch, 20, 20 + clip), 32_000) : '',
  };
}
/** Loudness steps while crossing from each district to the next, and through a
 * doorway: the largest change between 0.4 s windows 0.1 s apart. */
export async function transitions() {
  const level = getLevel('foundry-row'),
    steps = (ch: Float32Array[], from: number, to: number) => {
      const curve = loudnessCurve(cut(ch, from, to), 0.4, 0.1);
      let step = 0;
      for (let i = 1; i < curve.length; i++)
        step = Math.max(step, Math.abs(curve[i]! - curve[i - 1]!));
      return {
        maxStepDb: round(step),
        rangeDb: round(Math.max(...curve) - Math.min(...curve)),
      };
    },
    /** Largest sample-to-sample jump against the clip's usual one: a click. */
    click = (ch: Float32Array[], from: number, to: number) => {
      let most = 0,
        sum = 0,
        n = 0;
      for (const x of cut(ch, from, to))
        for (let i = 1; i < x.length; i++) {
          const d = Math.abs(x[i]! - x[i - 1]!);
          most = Math.max(most, d);
          sum += d * d;
          n++;
        }
      return round(most / Math.sqrt(sum / n));
    },
    zones = level.zones.map((z) => z.id),
    out: Record<string, unknown> = {};
  for (let i = 0; i < zones.length; i++) {
    const a = zones[i]!,
      b = zones[(i + 1) % zones.length]!,
      // The same place throughout: only the district changes.
      p = spot(level, a, false),
      moved = structuredClone(level),
      za = moved.zones.find((z) => z.id === a)!,
      zb = moved.zones.find((z) => z.id === b)!,
      away = { ...p, x: p.x + 0.5 };
    zb.bounds = {
      min: { ...away, x: p.x + 0.2, y: -9, z: p.z - 9 },
      max: { x: p.x + 9, y: 40, z: p.z + 9 },
    };
    moved.zones = [zb, za];
    const { ch } = await walk({
      seconds: 22,
      at: (t) => (t < 10 ? p : away),
      level: moved,
    });
    out[`${a}>${b}`] = {
      ...steps(ch, 9.5, 19),
      steady: steps(ch, 5, 9.5),
      click: click(ch, 9.5, 19),
    };
  }
  const room = level.rooms![0]!.bounds,
    x = (room.min.x + room.max.x) / 2;
  const door = await walk({
    seconds: 22,
    at: (t) => ({
      x,
      y: 0,
      z: room.max.z + (t < 10 ? 2 : 2 - Math.min(6, (t - 10) * 6)),
    }),
  });
  out.doorway = {
    ...steps(door.ch, 9.5, 19),
    steady: steps(door.ch, 5, 9.5),
    click: click(door.ch, 9.5, 19),
  };
  return out;
}
/** One emitter, nothing else: level against distance and left/right balance. */
export async function spatial() {
  const level = structuredClone(getLevel('foundry-row'));
  level.audio.rain = level.audio.wind = 0;
  level.zones = [];
  level.interiors = [];
  level.audio.emitters = [
    { kind: 'machinery', position: { x: 0, y: 0, z: 0 }, gain: 0.08 },
  ];
  const at = async (p: Vec3, yaw = 0) => {
      const { ch } = await walk({ seconds: 6, at: () => p, yaw, level });
      return cut(ch, 2, 6);
    },
    distance: Record<string, number> = {};
  for (const d of [4, 16, 32, 64, 128, 256])
    distance[d] = round(rms(await at({ x: 0, y: 0, z: d })));
  const balance = async (p: Vec3, yaw = 0) => {
    const ch = await at(p, yaw);
    return round(rms([ch[1]!]) - rms([ch[0]!]));
  };
  return {
    rmsByDistance: distance,
    // Positive: louder in the right ear.
    rightMinusLeftDb: {
      sourceOnRight: await balance({ x: -20, y: 0, z: 0 }),
      sourceOnLeft: await balance({ x: 20, y: 0, z: 0 }),
      ahead: await balance({ x: 0, y: 0, z: 20 }),
      turnedLeftSourceAhead: await balance({ x: 20, y: 0, z: 0 }, Math.PI / 2),
      turnedRightSourceLeft: await balance({ x: 0, y: 0, z: 20 }, -Math.PI / 2),
    },
  };
}
/** Live nodes across many district changes and level replays, in real time. */
export async function growth(replays: number) {
  window.dispatchEvent(new Event('blur'));
  const audio = new AudioManager();
  await audio.unlock();
  const level = getLevel('foundry-row'),
    wait = (ms: number) => new Promise((r) => setTimeout(r, ms)),
    idle = { nodes: linked.size, sources: running },
    counts: Record<string, number>[] = [];
  const before = created;
  for (let i = 0; i < replays; i++) {
    const world = new WorldAudio(audio, level);
    await world.loading;
    world.update(spot(level, 'entrance', false));
    await wait(60);
    for (let k = 0; k < 40; k++) {
      const z = level.zones[k % level.zones.length]!;
      audio.listener(z.position, 0);
      world.update(z.position);
      await wait(10);
    }
    const nodes = linked.size,
      sources = running;
    world.dispose();
    // Until the last fade has ended, on the audio clock.
    const from = audio.context!.currentTime,
      limit = performance.now() + 8000;
    while (linked.size > idle.nodes && performance.now() < limit)
      await wait(20);
    counts.push({
      nodes,
      sources,
      after: linked.size,
      releasedWithin: round(audio.context!.currentTime - from, 2),
    });
  }
  await audio.context!.close();
  return {
    idle,
    replays: counts,
    sourcesLeft: running - idle.sources,
    nodesCreatedPerReplay: Math.round((created - before) / replays),
  };
}
Object.assign(window, { bench: { district, transitions, spatial, growth } });
