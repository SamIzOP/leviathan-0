/** Frame pacing and cost of every preset in scripted, repeatable scenarios.
 *   npx tsx scripts/optimization-perf.ts <out dir> [scenario,…] [LOW,MEDIUM,HIGH]
 *   npx tsx scripts/optimization-perf.ts table <out dir> [compare dir]
 * GAME_URL: a running build with dev tools (default http://localhost:5173), so any
 * checkout can be measured. UNCAPPED=1 drops display sync, which shows frame cost
 * beyond 60 Hz. Each run is appended to <out dir>/<preset>.json; screenshots of
 * what was measured go to <out dir>/shots. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import os from 'node:os';
import type { Browser, Page } from 'playwright';
import {
  launch,
  openWorld,
  RESOLUTION,
  url,
  waitReady,
  type GlUsage,
  type PresetName,
} from './graphics-common';
import {
  recorder,
  type Camera,
  type Frames,
  type Recording,
} from './perf-recorder';
import { click, route, SCENARIOS } from './perf-scenarios';
const round = (v: number, d = 2) => +v.toFixed(d),
  sum = (list: number[]) => list.reduce((a, b) => a + b, 0),
  mean = (list: number[]) => sum(list) / Math.max(1, list.length),
  ascending = (list: number[]) => [...list].sort((a, b) => a - b),
  quantile = (sorted: number[], f: number) =>
    round(
      sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))] ?? 0,
    ),
  spread = (list: number[]) => {
    const s = ascending(list);
    return {
      median: quantile(s, 0.5),
      p95: quantile(s, 0.95),
      p99: quantile(s, 0.99),
      worst: round(s.at(-1) ?? 0),
    };
  },
  /** Mean of the slowest share of frames, as a rate. */
  low = (sorted: number[], share: number) =>
    round(
      1000 /
        mean(sorted.slice(-Math.max(1, Math.floor(sorted.length * share)))),
      1,
    );
interface Pause {
  start: number;
  ms: number;
  major: boolean;
}
/** Garbage collection pauses on the page's main thread, in page time. */
function pauses(trace: Buffer, start: number): Pause[] {
  const { traceEvents: events } = JSON.parse(trace.toString()) as {
    traceEvents: {
      name: string;
      ph: string;
      ts: number;
      dur?: number;
      pid: number;
      tid: number;
    }[];
  };
  const sync = events.find((e) => e.name === 'qa-sync');
  assert(sync, 'the trace has no start mark');
  return events
    .filter(
      (e) =>
        e.ph === 'X' &&
        ['MinorGC', 'MajorGC'].includes(e.name) &&
        e.pid === sync.pid &&
        e.tid === sync.tid,
    )
    .map((e) => ({
      start: start + (e.ts - sync.ts) / 1000,
      ms: round((e.dur ?? 0) / 1000),
      major: e.name === 'MajorGC',
    }));
}
function summarise(r: Recording, gc: Pause[]) {
  const f = r.frames,
    n = f.dt.length,
    all = f.dt.map((_, i) => i),
    sorted = ascending(f.dt),
    total = sum(f.dt),
    ends: number[] = [];
  let end = r.start;
  for (const dt of f.dt) ends.push((end += dt));
  const known = f.gpu.filter((v) => v >= 0),
    // Time a frame needs without waiting for the display: the slower processor.
    cost = all.map((i) => Math.max(f.cpu[i]! + f.timer[i]!, f.gpu[i]!)),
    during = (list: { start: number; ms: number }[], i: number) =>
      round(
        sum(
          list
            .filter(
              (g) => g.start < ends[i]! && g.start + g.ms > ends[i]! - f.dt[i]!,
            )
            .map((g) => g.ms),
        ),
      ),
    inRun = gc.filter((g) => g.start >= r.start && g.start < end),
    worst = [...all].sort((a, b) => f.dt[b]! - f.dt[a]!).slice(0, 12),
    // Where along the scenario time goes: one row per 2.5 % of it.
    PARTS = 40,
    parts = Array.from({ length: PARTS }, (_, p) => {
      const inside = all.filter(
          (i) =>
            Math.min(
              PARTS - 1,
              Math.floor(((ends[i]! - r.start) / total) * PARTS),
            ) === p,
        ),
        pick = (key: keyof Omit<Frames, 'at'>) => inside.map((i) => f[key][i]!);
      if (!inside.length) return [];
      return [
        {
          position: f.at[inside[inside.length >> 1]!]!.map((v) => round(v, 0)),
          fps: round(1000 / mean(pick('dt')), 1),
          worstMs: round(Math.max(...pick('dt'))),
          cpuMs: quantile(ascending(pick('cpu')), 0.5),
          gpuMs: quantile(ascending(pick('gpu').filter((v) => v >= 0)), 0.5),
          drawCalls: Math.max(...pick('draws')),
          triangles: Math.round(Math.max(...pick('triangles'))),
        },
      ];
    }).flat();
  return {
    seconds: round(total / 1000),
    frames: n,
    averageFps: round((n / total) * 1000, 1),
    low1PctFps: low(sorted, 0.01),
    // With fewer frames this would describe a single one.
    low01PctFps: n >= 2000 ? low(sorted, 0.001) : null,
    frameMs: spread(f.dt),
    slowFrames: {
      over20ms: f.dt.filter((v) => v > 20).length,
      over34ms: f.dt.filter((v) => v > 34).length,
      over50ms: f.dt.filter((v) => v > 50).length,
    },
    cpuMs: spread(f.cpu),
    timerMs: spread(f.timer),
    gpuMs: { ...spread(known), samples: known.length },
    costMs: spread(cost),
    drawCalls: spread(f.draws),
    triangles: spread(f.triangles),
    instances: spread(f.instances),
    programsLinked: sum(f.links),
    textureUploads: sum(f.uploads),
    bufferMiB: round(sum(f.bufferKiB) / 1024),
    programs: r.programs,
    materials: r.materials,
    geometries: r.geometries,
    textures: r.textures,
    heapMiB: r.heapMiB.map((v) => round(v, 1)),
    mouseMovesBlocked: r.mouseMoves,
    longTasks: {
      count: r.longTasks.length,
      totalMs: round(sum(r.longTasks.map((l) => l.ms)), 0),
      worstMs: round(Math.max(0, ...r.longTasks.map((l) => l.ms)), 0),
    },
    gc: {
      count: inRun.length,
      major: inRun.filter((g) => g.major).length,
      totalMs: round(sum(inRun.map((g) => g.ms))),
      worstMs: Math.max(0, ...inRun.map((g) => g.ms)),
    },
    worst: worst.map((i) => ({
      second: round((ends[i]! - r.start) / 1000),
      ms: round(f.dt[i]!),
      cpuMs: round(f.cpu[i]!),
      timerMs: round(f.timer[i]!),
      gpuMs: round(f.gpu[i]!),
      gcMs: during(gc, i),
      longTaskMs: during(r.longTasks, i),
      drawCalls: f.draws[i]!,
      triangles: Math.round(f.triangles[i]!),
      programsLinked: f.links[i]!,
      textureUploads: f.uploads[i]!,
      bufferKiB: round(f.bufferKiB[i]!, 0),
      position: f.at[i]!.map((v) => round(v, 1)),
    })),
    parts,
  };
}
type Summary = ReturnType<typeof summarise>;
interface Startup {
  readyMs: number;
  levelMs: number;
  heapMiB: number;
  longTasks: number;
  longTaskMs: number;
  worstTaskMs: number;
}
interface Run extends Summary {
  date: string;
  synced: boolean;
  camera: 'review' | 'player';
  startup?: Startup;
}
interface Report {
  preset: string;
  machine: Record<string, unknown>;
  scenarios: Record<string, Run[]>;
  console: string[];
}
const synced = process.env.UNCAPPED !== '1';
if (synced)
  process.env.CHROME_ARGS ??=
    '--enable-gpu --use-angle=d3d11 --enable-precise-memory-info';
async function startup(page: Page): Promise<Startup> {
  return page.evaluate(() => {
    const long = Reflect.get(window, '__perf').longTasks as { ms: number }[];
    return {
      readyMs: Math.round(performance.now()),
      levelMs: Math.round(Reflect.get(window, 'leviathan').world.loadedAt),
      heapMiB: Math.round(
        (performance as never as { memory: { usedJSHeapSize: number } }).memory
          .usedJSHeapSize / 1048576,
      ),
      longTasks: long.length,
      longTaskMs: Math.round(long.reduce((a, l) => a + l.ms, 0)),
      worstTaskMs: Math.round(Math.max(0, ...long.map((l) => l.ms))),
    };
  });
}
async function measurePreset(
  browser: Browser,
  preset: PresetName,
  names: string[],
  report: Report,
  out: string,
) {
  const { page, errors } = await openWorld(
    browser,
    preset,
    RESOLUTION[preset],
    async (p) => {
      await p.addInitScript(recorder);
    },
  );
  const measure = async (
    name: string,
    seconds: number,
    cameras?: Camera[],
    extra: Partial<Run> = {},
  ) => {
    await browser.startTracing(page, {
      categories: ['devtools.timeline', 'v8', 'blink.user_timing'],
    });
    const r = (await page.evaluate(
      ({ seconds, cameras }) =>
        Reflect.get(window, '__perf').record(seconds, cameras),
      { seconds, cameras },
    )) as Recording;
    const s = summarise(r, pauses(await browser.stopTracing(), r.start));
    assert(
      !/SwiftShader|Basic Render/i.test(r.gpu),
      `software rendering: ${r.gpu}`,
    );
    report.machine = {
      browser: `Chromium ${browser.version()} headless`,
      gpu: r.gpu,
      cpu: os.cpus()[0]!.model.trim(),
      memoryGiB: Math.round(os.totalmem() / 2 ** 30),
      canvas: r.canvas,
      internalResolution: r.internalResolution,
    };
    (report.scenarios[name] ??= []).push({
      date: new Date().toISOString(),
      synced,
      camera: cameras ? 'review' : 'player',
      ...extra,
      ...s,
    });
    console.log(
      `${preset} ${name}: ${s.averageFps} fps, 1% low ${s.low1PctFps}, p99 ${s.frameMs.p99}, worst ${s.frameMs.worst} ms, cpu ${s.cpuMs.median}, gpu ${s.gpuMs.median}, draws ${s.drawCalls.median}`,
    );
  };
  if (names.includes('startup')) {
    await measure('cold-start', 5, undefined, { startup: await startup(page) });
    await page.reload();
    await waitReady(page);
    await measure('warm-start', 5, undefined, { startup: await startup(page) });
  }
  // The first pass over the map uploads and compiles; it is its own result.
  if (names.some((n) => n !== 'startup'))
    await measure('first-pass', 10, route(10));
  for (const name of names) {
    const s = SCENARIOS[name];
    if (!s) continue;
    const inputs = s.inputs?.(),
      cameras = s.cameras?.();
    await page.evaluate(() => {
      Reflect.get(window, 'leviathanTest').clear();
      Reflect.get(window, 'leviathan').worldDebug.camera('player');
    });
    await click(page, 'RESET PLAYER');
    await s.before?.(page);
    const pending = measure(name, s.seconds, cameras);
    if (inputs?.length)
      await page.evaluate(
        (steps) => Reflect.get(window, 'leviathanTest').inject(steps),
        inputs.map((i) => ({ ...i, ticks: 1 })),
      );
    await pending;
    if (cameras) {
      const [x, y, z, tx, ty, tz] = cameras[cameras.length >> 1]!;
      await page.evaluate(
        ([p, t]) => Reflect.get(window, 'leviathan').worldDebug.view(p, t),
        [
          { x, y, z },
          { x: tx, y: ty, z: tz },
        ],
      );
      await page.waitForTimeout(400);
    }
    await page.screenshot({
      path: `${out}/shots/${preset.toLowerCase()}-${name}.jpg`,
      type: 'jpeg',
      quality: 80,
    });
    await s.after?.(page);
  }
  const usage = (await page.evaluate(() =>
      Reflect.get(window, '__gl').usage(),
    )) as GlUsage,
    cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.collectGarbage');
  const { usedSize } = (await cdp.send('Runtime.getHeapUsage')) as {
    usedSize: number;
  };
  Object.assign(report.machine, {
    textureMiB: round(usage.textureMiB, 1),
    geometryMiB: round(usage.bufferMiB, 1),
    retainedHeapMiB: round(usedSize / 1048576, 1),
    shaderPrograms: usage.programs,
  });
  report.console = [...new Set([...report.console, ...errors])];
}
async function run(out: string, names: string[], presets: PresetName[]) {
  await mkdir(`${out}/shots`, { recursive: true });
  for (const name of names)
    assert(name === 'startup' || SCENARIOS[name], `unknown scenario ${name}`);
  for (const preset of presets) {
    const file = `${out}/${preset.toLowerCase()}.json`,
      report: Report = await readFile(file, 'utf8').then(JSON.parse, () => ({
        preset,
        machine: {},
        scenarios: {},
        console: [],
      }));
    // A fresh browser per preset keeps shader, texture and heap state separate.
    const browser = await launch();
    try {
      await measurePreset(browser, preset, names, report, out);
    } finally {
      await browser.close();
      await writeFile(file, JSON.stringify(report, null, 1) + '\n');
    }
  }
}
/** Markdown, one row per scenario with its median run; two directories are shown
 * side by side. */
async function table(dirs: string[]) {
  for (const [preset, size] of Object.entries(RESOLUTION)) {
    const reports: Report[] = [];
    for (const d of dirs)
      reports.push(
        JSON.parse(await readFile(`${d}/${preset.toLowerCase()}.json`, 'utf8')),
      );
    console.log(`\n### ${preset}, ${size.join(' × ')}\n`);
    console.log(
      '| Scenario | Avg fps | 1 % low | 0.1 % low | Median ms | P95 | P99 | Worst | CPU ms | GPU ms | Draws | Triangles, max | GC, worst ms |\n' +
        '| --- |' +
        ' ---: |'.repeat(12),
    );
    const names = new Set(reports.flatMap((r) => Object.keys(r.scenarios)));
    for (const name of names)
      for (const kind of [true, false]) {
        const picked = reports.map((r) => {
          const runs = (r.scenarios[name] ?? [])
            .filter((x) => x.synced === kind)
            .sort((a, b) => a.averageFps - b.averageFps);
          return runs[runs.length >> 1];
        });
        if (!picked.some(Boolean)) continue;
        const cells = (
          [
            (s) => s.averageFps,
            (s) => s.low1PctFps,
            (s) => s.low01PctFps,
            (s) => s.frameMs.median,
            (s) => s.frameMs.p95,
            (s) => s.frameMs.p99,
            (s) => s.frameMs.worst,
            (s) => round(s.cpuMs.median + s.timerMs.median),
            (s) => s.gpuMs.median,
            (s) => s.drawCalls.median,
            (s) => s.triangles.worst,
            (s) => s.gc.worstMs,
          ] as ((s: Run) => number | null)[]
        ).map((f) =>
          picked
            .map((s) => (s && f(s)?.toLocaleString('en')) ?? '–')
            .join(' → '),
        );
        console.log(
          `| ${name}${kind ? '' : ' (uncapped)'} | ${cells.join(' | ')} |`,
        );
      }
  }
}
const [first, second, third] = process.argv.slice(2);
assert(first, 'usage: optimization-perf <out dir> [scenarios] [presets]');
if (first === 'table')
  await table([second, third].filter((d): d is string => !!d));
else {
  console.log(`measuring ${url}`);
  await run(
    first,
    (second ?? ['startup', ...Object.keys(SCENARIOS)].join()).split(','),
    (third ?? 'LOW,MEDIUM,HIGH').split(',') as PresetName[],
  );
}
