/** Finds places where a standing player really sees each landmark 150-250 m
 * away and writes them to packages/shared/src/arch/stations.ts.
 *   npx tsx scripts/landmark-solve.ts [--write | --check] [landmark-id ...]
 * Sight lines over the colliders propose positions. The renderer then decides:
 * each view is drawn with and without the landmark, and only what changes on
 * screen counts, so fog, thin steelwork and roofs are all included.
 * --check measures the stored stations instead of searching for new ones. */
import { writeFile } from 'node:fs/promises';
import { format } from 'prettier';
import { buildFoundry } from '../packages/shared/src/foundry-redesign';
import { levelSchema } from '../packages/shared/src/level';
import { confinement } from '../packages/shared/src/confinement';
import { landmarkView } from '../packages/shared/src/arch/landmark-view';
import { STATIONS } from '../packages/shared/src/arch/stations';
import { openViewer } from './viewer-host';
const WANTED = 4,
  EYE = 1.65,
  /** Candidates drawn per landmark, at least this far apart. */
  DRAWN = 24,
  APART = 20,
  WIDTH = 1280,
  HEIGHT = 720,
  BLOCK = 4,
  FOV = 75,
  /** Metres either side of a landmark's axis; the gantry and bridge are widest. */
  HALF_WIDTH = 45,
  /** A block shows the landmark when it is this much darker or lighter (of 255);
   * the frames average about 100, so this is a contrast of roughly 5%. */
  STEP = 5,
  /** Readable: this tall on screen (degrees) and this many blocks. */
  MIN_DEGREES = 4,
  MIN_BLOCKS = 60,
  level = levelSchema.parse(buildFoundry());
type Eye = [number, number, number];
interface View {
  eye: Eye;
  zone: string;
  distance: number;
  degrees: number;
  blocks: number;
  contrast: number;
}
const zoneOf = (x: number, z: number) =>
    level.zones.find(
      ({ bounds: b }) =>
        b && x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z,
    )?.id ?? '',
  apart = (a: Eye, b: Eye) => Math.hypot(a[0] - b[0], a[2] - b[2]),
  check = process.argv.includes('--check'),
  only = process.argv.slice(2).filter((v) => !v.startsWith('--')),
  landmarks = level.landmarks!.filter(
    (l) => !only.length || only.includes(l.id),
  ),
  cameraFor = (id: string, eye: Eye) => {
    const lm = landmarks.find((l) => l.id === id)!;
    return [...eye, lm.position.x, lm.height * 0.55, lm.position.z];
  };
/** Positions with a sight line to the landmark, best first, spread out. */
function candidates(id: string): Eye[] {
  if (check) return STATIONS[id] ?? [];
  const lm = landmarks.find((l) => l.id === id)!,
    rated = ground
      .filter((p) => {
        const d = Math.hypot(p.x - lm.position.x, p.z - lm.position.z);
        return d >= 150 && d <= 250;
      })
      .map((p) => {
        const eye = { x: p.x, y: p.y + EYE, z: p.z },
          v = landmarkView(level, id, eye);
        return {
          eye: [eye.x, Math.round(eye.y * 100) / 100, eye.z] as Eye,
          score: v.visibleSamples / v.distance,
          seen: v.visibleSamples,
        };
      })
      .filter((c) => c.seen >= 2)
      .sort((a, b) => b.score - a.score),
    out: Eye[] = [];
  for (const c of rated)
    if (out.length < DRAWN && out.every((e) => apart(e, c.eye) >= APART))
      out.push(c.eye);
  return out;
}
/** Every camera's brightness blocks, in a world without `omit`. */
async function draw(cameras: number[][], omit?: string) {
  const viewer = await openViewer({
    width: WIDTH,
    height: HEIGHT,
    query: { preset: 'MEDIUM', ...(omit ? { omit } : {}) },
  });
  try {
    const out: Buffer[] = [];
    for (const c of cameras)
      out.push(
        Buffer.from(
          await viewer.page.evaluate(
            (p) => Reflect.get(window, 'viewer').blocks(p) as string,
            c,
          ),
          'base64',
        ),
      );
    if (viewer.errors.length) throw new Error(viewer.errors.join('\n'));
    return out;
  } finally {
    await viewer.close();
  }
}
function measure(id: string, eye: Eye, a: Buffer, b: Buffer): View {
  const lm = landmarks.find((l) => l.id === id)!,
    across = WIDTH / BLOCK,
    down = HEIGHT / BLOCK,
    focal = down / 2 / Math.tan((FOV * Math.PI) / 360),
    distance = Math.hypot(eye[0] - lm.position.x, eye[2] - lm.position.z),
    elevation = (y: number) => Math.atan2(y - eye[1], distance),
    /** Screen row of a point this high on the landmark's axis. */
    row = (y: number) =>
      down / 2 - Math.tan(elevation(y) - elevation(lm.height * 0.55)) * focal,
    // Only where the landmark itself stands: its shadow changes the view too.
    top = row(lm.height + 2),
    foot = row(0),
    side = (HALF_WIDTH / distance) * focal,
    rows = new Set<number>();
  let blocks = 0,
    sum = 0;
  a.forEach((v, i) => {
    const change = Math.abs(v - b[i]!);
    if (change < STEP) return;
    const y = Math.floor(i / across);
    if (y < top || y > foot || Math.abs((i % across) - across / 2) > side)
      return;
    blocks++;
    sum += change;
    rows.add(y);
  });
  return {
    eye,
    zone: zoneOf(eye[0], eye[2]),
    distance,
    // Rows that show it, not the span: a hidden middle does not count.
    degrees: (rows.size / focal) * (180 / Math.PI),
    blocks,
    contrast: blocks ? sum / blocks : 0,
  };
}
const ground = check
    ? []
    : confinement(level).positions.filter(
        (p) => p.x % 4 === 0 && p.z % 4 === 0 && Math.abs(p.y) <= 0.6,
      ),
  jobs = landmarks.map((lm) => ({ id: lm.id, eyes: candidates(lm.id) })),
  queue = [...jobs],
  without = new Map<string, Buffer[]>(),
  whole = draw(jobs.flatMap((j) => j.eyes.map((e) => cameraFor(j.id, e))));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let j = queue.shift(); j; j = queue.shift())
      without.set(
        j.id,
        await draw(
          j.eyes.map((e) => cameraFor(j.id, e)),
          j.id,
        ),
      );
  }),
);
const frames = await whole,
  stations: Record<string, Eye[]> = {};
let next = 0,
  failed = false;
for (const { id, eyes } of jobs) {
  const views = eyes.map((e, i) =>
      measure(id, e, frames[next + i]!, without.get(id)![i]!),
    ),
    good = views
      .filter((v) => v.degrees >= MIN_DEGREES && v.blocks >= MIN_BLOCKS)
      .sort((a, b) => b.blocks * b.contrast - a.blocks * a.contrast),
    picked: View[] = [];
  next += eyes.length;
  // Spread the picks: another district first, then at least 40 m apart.
  for (const spread of [true, false])
    for (const v of good)
      if (
        picked.length < WANTED &&
        picked.every((p) => apart(p.eye, v.eye) >= 40) &&
        !(spread && picked.some((p) => p.zone === v.zone))
      )
        picked.push(v);
  stations[id] = picked.map((v) => v.eye);
  if (picked.length < 2 || (check && good.length < eyes.length)) failed = true;
  console.log(
    `${id.padEnd(16)} readable from ${good.length} of ${eyes.length} drawn positions: ${(check || process.env.ALL ? views : picked).map((v) => `${v.zone} (${v.eye[0]},${v.eye[2]}) ${Math.round(v.distance)} m, ${v.degrees.toFixed(1)} deg, ${v.blocks} blocks, contrast ${v.contrast.toFixed(0)}`).join(' | ') || 'NONE'}`,
  );
}
if (process.argv.includes('--write') && !only.length)
  await writeFile(
    'packages/shared/src/arch/stations.ts',
    await format(
      `/** Eye positions a player can stand at, each 150-250 m from its landmark with a
 * clear view of it. Generated by scripts/landmark-solve.ts --write. */
export const STATIONS: Record<string, [number, number, number][]> = ${JSON.stringify(stations)};`,
      { parser: 'typescript', singleQuote: true },
    ),
  );
process.exit(failed ? 1 : 0);
