import { mkdir, writeFile } from 'node:fs/promises';
import { launch, url, waitReady } from './graphics-common';
// How long a player waits, from page open and again for every replay, and how
// long the main thread is held. Run against a production build with dev tools:
// GAME_URL=http://localhost:3103 tsx scripts/load-bench.ts <label> [runs]
// Writes docs/perf/optimization/load-<label>.json; start-up and replay apart.
const label = process.argv[2] ?? 'run',
  runs = Number(process.argv[3] ?? 3),
  out = 'docs/perf/optimization';
interface Span {
  /** Loading screen shown, and first playable frame, ms after page open. */
  shown: number;
  ready: number;
  /** [ms after shown, progress value]. */
  progress: [number, number][];
}
interface Recorder {
  spans: Span[];
  tasks: [number, number][];
}
/** Watches the page's own loading screen, so it needs no hook in the game. */
function record() {
  const w = window as unknown as {
      __load: Recorder;
      __name: unknown;
      testSocket: WebSocket;
    },
    log: Recorder = (w.__load = { spans: [], tasks: [] });
  w.__name = (f: unknown) => f;
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      log.tasks.push([Math.round(e.startTime), Math.round(e.duration)]);
  }).observe({ type: 'longtask', buffered: true });
  let open: Span | undefined;
  new MutationObserver(() => {
    const now = Math.round(performance.now()),
      screen = document.querySelector<HTMLElement>('.world-loading'),
      value = screen?.querySelector('progress')?.value ?? 0;
    if (screen && !screen.hidden && !open)
      log.spans.push((open = { shown: now, ready: 0, progress: [] }));
    if (open && open.progress.at(-1)?.[1] !== value)
      open.progress.push([now - open.shown, +value.toFixed(2)]);
    if (open && screen?.hidden) {
      open.ready = now;
      open = undefined;
    }
  }).observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['hidden', 'value'],
  });
  const Native = window.WebSocket;
  window.WebSocket = class extends Native {
    constructor(u: string | URL, p?: string | string[]) {
      super(u, p);
      w.testSocket = this;
    }
  };
}
const summary = (span: Span, tasks: [number, number][], from: number) => {
  const held = tasks.filter(([at, ms]) => at + ms > from && at < span.ready);
  return {
    waitMs: span.ready - from,
    worldMs: span.ready - span.shown,
    longestTaskMs: Math.max(0, ...held.map(([, ms]) => ms)),
    // What is over 50 ms of each long task: the page cannot respond meanwhile.
    blockedMs: held.reduce((sum, [, ms]) => sum + ms - 50, 0),
    longTasks: held.map(([at, ms]) => [at - from, ms]),
    progress: span.progress,
  };
};
const browser = await launch(),
  startup: ReturnType<typeof summary>[] = [],
  replay: ReturnType<typeof summary>[] = [];
let gpu = '';
try {
  for (let i = 0; i < runs; i++) {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript(() =>
      localStorage.setItem('graphics', JSON.stringify({ quality: 'MEDIUM' })),
    );
    await context.addInitScript(record);
    const page = await context.newPage();
    await page.goto(`${url}/?solo=1&name=TESTER`);
    await waitReady(page);
    const read = () =>
      page.evaluate(
        () => (window as unknown as { __load: Recorder }).__load,
      ) as Promise<Recorder>;
    await page.waitForTimeout(300);
    let log = await read();
    startup.push(summary(log.spans[0]!, log.tasks, 0));
    gpu ||= await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')!,
        info = gl.getExtension('WEBGL_debug_renderer_info')!;
      return String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    });
    for (let n = 1; n <= 2; n++) {
      const kept = page.evaluate(
        () =>
          new Promise<number>((done) => {
            // From the first frame of the new match to its first ready frame.
            let gone = false,
              back = 0;
            const look = () => {
              const l = (
                window as never as {
                  leviathan?: {
                    world?: { ready: boolean };
                    predicted?: unknown;
                  };
                }
              ).leviathan;
              if (!l?.world) gone = true;
              else if (gone) back ||= performance.now();
              if (back && l?.world?.ready && l.predicted)
                done(Math.round(performance.now() - back));
              else requestAnimationFrame(look);
            };
            look();
          }),
      );
      await page.evaluate(() => {
        const ws = (window as unknown as { testSocket: WebSocket }).testSocket;
        ws.send(JSON.stringify({ type: 'dev', action: 'end' }));
        ws.send(JSON.stringify({ type: 'vote', vote: 'REPLAY' }));
      });
      const wait = await kept;
      await page.waitForTimeout(300);
      log = await read();
      const now = await page.evaluate(() => Math.round(performance.now())),
        // A renderer that keeps the world shows no loading screen at all.
        span = log.spans[n] ?? {
          shown: now - 300 - wait,
          ready: now - 300,
          progress: [],
        };
      replay.push(summary(span, log.tasks, span.shown));
    }
    await context.close();
    console.log(
      `run ${i + 1}: start-up ${startup.at(-1)!.waitMs} ms, replay ${replay.at(-1)?.waitMs ?? 0} ms`,
    );
  }
} finally {
  await browser.close();
}
const median = (list: number[]) =>
    [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0,
  middle = (list: ReturnType<typeof summary>[]) => ({
    samples: list.length,
    waitMs: median(list.map((s) => s.waitMs)),
    worldMs: median(list.map((s) => s.worldMs)),
    longestTaskMs: median(list.map((s) => s.longestTaskMs)),
    blockedMs: median(list.map((s) => s.blockedMs)),
  }),
  report = {
    label,
    gpu,
    preset: 'MEDIUM',
    resolution: '1920x1080',
    median: { startup: middle(startup), replay: middle(replay) },
    startup,
    replay,
  };
await mkdir(out, { recursive: true });
await writeFile(
  `${out}/load-${label}.json`,
  JSON.stringify(report, null, 2) + '\n',
);
console.log(JSON.stringify(report.median, null, 2));
