/** Render cost of the environment: every review station plus a walk along the
 * whole intended route, looking four ways every 12 m.
 *   npx tsx scripts/environment-perf.ts <label> [other checkout]
 * Env: PRESET=LOW|MEDIUM|HIGH, SOFTWARE=1 (software rasteriser), NO_ASSETS=1.
 * Writes docs/environment/perf/<label>.json. */
import { mkdir, writeFile } from 'node:fs/promises';
import { getLevel } from '../packages/shared/src/level';
import { STATIONS } from './environment-stations';
import { openViewer } from './viewer-host';
type Cost = { drawCalls: number; triangles: number };
const [label, root] = process.argv.slice(2);
if (!label) throw new Error('usage: environment-perf <label> [checkout]');
const preset = process.env.PRESET ?? 'LOW',
  software = !!process.env.SOFTWARE,
  [width, height] = preset === 'LOW' ? [1280, 720] : [1920, 1080],
  path = getLevel().criticalPath!,
  walk = path.slice(1).flatMap((b, i) => {
    const a = path[i]!,
      length = Math.hypot(b.x - a.x, b.z - a.z);
    return Array.from({ length: Math.ceil(length / 12) }, (_, k) => {
      const t = (k * 12) / length,
        x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t;
      return [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].map(([dx, dz]) => [x, 1.65, z, x + dx! * 10, 3, z + dz! * 10]);
    }).flat();
  }),
  spread = (list: number[]) => {
    const sorted = [...list].sort((a, b) => a - b),
      at = (p: number) =>
        Math.round(sorted[Math.floor((sorted.length - 1) * p)]! * 100) / 100;
    return { median: at(0.5), p95: at(0.95), max: at(1) };
  };
const { page, errors, close } = await openViewer({
  width: width!,
  height: height!,
  root,
  software,
  noAssets: !!process.env.NO_ASSETS,
  query: { preset },
});
try {
  const cost = (cameras: number[][]) =>
      page.evaluate(
        (list) =>
          list.map((c) => Reflect.get(window, 'viewer').shot(c) as Cost),
        cameras,
      ),
    stations = Object.entries(STATIONS),
    fixed = await cost(stations.map(([, p]) => p)),
    // The software rasteriser needs seconds per frame: stations only.
    route = software ? [] : await cost(walk),
    ms: number[] = [];
  for (const [name, p] of stations)
    if (!software || name.endsWith('p1'))
      ms.push(
        await page.evaluate(
          ([c, n]) =>
            Reflect.get(window, 'viewer').time(
              c as number[],
              n as number,
            ) as number,
          [p, software ? 3 : 40] as const,
        ),
      );
  const all = [...fixed, ...route],
    heaviest = route.reduce(
      (best, c, i) => (c.triangles > (route[best]?.triangles ?? 0) ? i : best),
      0,
    ),
    report = {
      label,
      preset,
      resolution: [width, height],
      software,
      views: all.length,
      drawCalls: spread(all.map((c) => c.drawCalls)),
      triangles: spread(all.map((c) => c.triangles)),
      frameMs: spread(ms),
      heaviestRouteCamera: walk[heaviest],
      stations: Object.fromEntries(stations.map(([n], i) => [n, fixed[i]])),
      world: await page.evaluate(() => {
        const s = Reflect.get(window, 'viewer').stats();
        return {
          architecture: s.architecture,
          zoneTextureMiB: s.zoneTextureMiB,
          geometries: s.geometries,
          textures: s.textures,
        };
      }),
      errors,
    };
  await mkdir('docs/environment/perf', { recursive: true });
  await writeFile(
    `docs/environment/perf/${label}.json`,
    JSON.stringify(report, null, 2) + '\n',
  );
  console.log(JSON.stringify({ ...report, stations: undefined }));
  if (errors.length) process.exitCode = 1;
} finally {
  await close();
}
