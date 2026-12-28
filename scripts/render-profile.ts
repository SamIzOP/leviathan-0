import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Page } from 'playwright';
import { getLevel } from '../packages/shared/src/level';
import {
  launch,
  openWorld,
  RESOLUTION,
  type PresetName,
} from './graphics-common';
// Frame-by-frame profile tied to the place on the route, so that "this view is
// expensive" can be told apart from "this frame hitched".
//   tsx scripts/render-profile.ts <out.json> <PRESET> steps [views]
//     the same fixed views every run, uncapped: GPU time per pass, CPU, triangles
//   tsx scripts/render-profile.ts <out.json> <PRESET> move <m/s> <seconds> [turns/s]
//     real-time travel along the route; every frame interval is kept
// TRACE=1 adds main-thread events (GC, long tasks, compiles). BASE_URL also
// profiles a second build in the same session, alternating: A B B A.
const [out = 'profile.json', preset = 'MEDIUM', mode = 'steps', ...rest] =
  process.argv.slice(2);
/** Three.js announces every renderer and scene to its devtools hook. */
export function probe() {
  const w = window as never as Record<string, unknown>,
    hook = new EventTarget(),
    seen: unknown[] = [];
  w.__THREE_DEVTOOLS__ = hook;
  const P = WebGL2RenderingContext.prototype,
    getExtension = P.getExtension as (name: string) => unknown;
  let ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
  // One TIME_ELAPSED query can run at a time: the game's own timer stands down.
  P.getExtension = function (this: WebGL2RenderingContext, name: string) {
    if (name !== 'EXT_disjoint_timer_query_webgl2')
      return getExtension.call(this, name) as never;
    ext ??= getExtension.call(this, name) as never;
    return null as never;
  } as never;
  const frames: Record<string, unknown>[] = [];
  let frame: { passes: Record<string, number>; [k: string]: unknown } = {
      passes: {},
    },
    waiting: { q: WebGLQuery; into: Record<string, number>; name: string }[] =
      [];
  const p = {
    seen,
    frames,
    split: true,
    next() {
      frame = { passes: {} };
      frames.push(frame);
      return frame;
    },
    pending: () => waiting.length,
  };
  hook.addEventListener('observe', (e) => {
    const r = (e as CustomEvent).detail as {
      isWebGLRenderer?: boolean;
      getContext(): WebGL2RenderingContext;
      getRenderTarget(): unknown;
      render(s: unknown, c: unknown): void;
      info: { render: { calls: number; triangles: number } };
    };
    seen.push(r);
    if (!r.isWebGLRenderer) return;
    const gl = r.getContext(),
      render = r.render.bind(r);
    gl.getExtension('EXT_disjoint_timer_query_webgl2');
    let depth = 0;
    r.render = (scene, camera) => {
      const s = scene as {
          children: { material?: { uniforms?: Record<string, unknown> } }[];
        },
        u = s.children[0]?.material?.uniforms,
        name = !u
          ? 'scene'
          : u.samples
            ? 'ao'
            : u.steps
              ? 'shafts'
              : u.first
                ? 'bloom'
                : u.tAO
                  ? 'composite'
                  : u.tImage
                    ? 'finish'
                    : 'other';
      waiting = waiting.filter(({ q, into, name }) => {
        if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return true;
        into[name] =
          (into[name] ?? 0) + gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q);
        return false;
      });
      const q = ext && !depth ? gl.createQuery() : null;
      if (q) gl.beginQuery(ext!.TIME_ELAPSED_EXT, q);
      depth++;
      const calls = r.info.render.calls,
        triangles = r.info.render.triangles,
        t = performance.now();
      render(scene, camera);
      depth--;
      if (q) {
        gl.endQuery(ext!.TIME_ELAPSED_EXT);
        waiting.push({ q, into: frame.passes, name });
      }
      if (name === 'scene') {
        // Twice on HIGH: the puddles' mirror image, then the view.
        frame.sceneCpu =
          ((frame.sceneCpu as number) ?? 0) + performance.now() - t;
        frame.calls =
          ((frame.calls as number) ?? 0) + r.info.render.calls - calls;
        frame.triangles =
          ((frame.triangles as number) ?? 0) +
          r.info.render.triangles -
          triangles;
      }
    };
  });
  // Two builds share one browser: the one not being measured stands still.
  const raf = window.requestAnimationFrame.bind(window),
    held: FrameRequestCallback[] = [];
  let paused = false;
  window.requestAnimationFrame = (cb) => (paused ? held.push(cb) : raf(cb));
  w.__pause = (on: boolean) => {
    paused = on;
    if (!on) for (const cb of held.splice(0)) raf(cb);
  };
  w.__probe = p;
}
const path = getLevel().criticalPath!.map((p) => [p.x, p.y + 1.65, p.z]);
export interface Frame {
  d: number;
  ms: number;
  cpu: number;
  sceneCpu: number;
  calls: number;
  triangles: number;
  passes: Record<string, number>;
}
export async function run(
  page: Page,
  mode: string,
  args: number[],
  record: boolean,
) {
  return page.evaluate(
    async ({ path, mode, args, record }) => {
      const w = window as never as {
        leviathan: { worldDebug: { view(p: object, t: object): void } };
        __gl: { cpuMs: number[] };
        __probe: {
          next(): Record<string, number>;
          pending(): number;
          frames: Record<string, number>[];
        };
      };
      const view = w.leviathan.worldDebug.view,
        at = [0];
      for (let i = 1; i < path.length; i++)
        at.push(
          at[i - 1]! +
            Math.hypot(
              ...[0, 1, 2].map((k) => path[i]![k]! - path[i - 1]![k]!),
            ),
        );
      const total = at.at(-1)!;
      const point = (d: number) => {
        d = Math.min(total, Math.max(0, d));
        let i = 1;
        while (i < at.length - 1 && at[i]! < d) i++;
        const k = (d - at[i - 1]!) / Math.max(1e-6, at[i]! - at[i - 1]!),
          [x, y, z] = [0, 1, 2].map(
            (n) => path[i - 1]![n]! + (path[i]![n]! - path[i - 1]![n]!) * k,
          ) as [number, number, number];
        return { x, y, z };
      };
      const [a = 300, b = 60, turns = 0] = args,
        start = performance.now();
      let last = start,
        n = 0;
      w.__probe.frames.length = 0;
      for (;;) {
        const now = await new Promise<number>((r) =>
          requestAnimationFrame(() => r(performance.now())),
        );
        const previous = w.__probe.frames.at(-1);
        if (previous) {
          previous.ms = now - last;
          previous.cpu = Math.max(...w.__gl.cpuMs.slice(-3));
        }
        last = now;
        let d: number, turn: number;
        if (mode === 'steps') {
          if (n >= a) break;
          d = (n / a) * total;
          turn = 0;
        } else {
          const t = (now - start) / 1000;
          if (t > b) break;
          d = (t * a) % total;
          turn = t * turns * Math.PI * 2;
        }
        const f = w.__probe.next(),
          p = point(d),
          ahead = point(d + 14),
          yaw = Math.atan2(ahead.x - p.x, ahead.z - p.z) + turn;
        f.d = d;
        view(
          p,
          turns
            ? {
                x: p.x + Math.sin(yaw) * 14,
                y: p.y + 1.5,
                z: p.z + Math.cos(yaw) * 14,
              }
            : { ...ahead, y: ahead.y + 1.5 },
        );
        n++;
      }
      for (let i = 0; i < 90 && w.__probe.pending(); i++)
        await new Promise((r) => requestAnimationFrame(r));
      return record ? (w.__probe.frames as unknown[]) : [];
    },
    { path, mode, args, record },
  ) as Promise<Frame[]>;
}
export const pause = (page: Page, on: boolean) =>
  page.evaluate(
    (on) => (Reflect.get(window, '__pause') as (on: boolean) => void)(on),
    on,
  );
const q = (values: number[], f: number) => {
  const s = [...values].sort((a, b) => a - b);
  return +(s[Math.min(s.length - 1, Math.floor(f * s.length))] ?? 0).toFixed(2);
};
export function summary(frames: Frame[]) {
  const f = frames.slice(1, -3),
    ms = f.map((x) => x.ms),
    sum = ms.reduce((a, b) => a + b, 0),
    slow = [...ms].sort((a, b) => b - a).slice(0, Math.max(1, ms.length / 100)),
    gpu = f.map((x) => Object.values(x.passes).reduce((a, b) => a + b, 0)),
    names = [...new Set(f.flatMap((x) => Object.keys(x.passes)))];
  return {
    frames: f.length,
    fps: +((1000 * ms.length) / sum).toFixed(1),
    low1: +((1000 * slow.length) / slow.reduce((a, b) => a + b, 0)).toFixed(1),
    ms: [q(ms, 0.5), q(ms, 0.95), q(ms, 0.99), q(ms, 1)],
    gpu: [q(gpu, 0.5), q(gpu, 0.95), q(gpu, 0.99), q(gpu, 1)],
    gpuMean: +(gpu.reduce((a, b) => a + b, 0) / gpu.length).toFixed(2),
    cpu: [0.5, 0.95, 0.99].map((k) =>
      q(
        f.map((x) => x.cpu ?? 0),
        k,
      ),
    ),
    passes: Object.fromEntries(
      names.map((n) => [
        n,
        q(
          f.map((x) => x.passes[n] ?? 0),
          0.5,
        ),
      ]),
    ),
    calls: [0.5, 1].map((k) =>
      q(
        f.map((x) => x.calls ?? 0),
        k,
      ),
    ),
    triangles: [0.5, 1].map((k) =>
      q(
        f.map((x) => x.triangles ?? 0),
        k,
      ),
    ),
  };
}
if (process.argv[1]?.endsWith('render-profile.ts')) {
  await mkdir(dirname(out), { recursive: true });
  const args = rest.map(Number),
    size = RESOLUTION[preset as PresetName],
    builds = [
      { name: 'new', url: process.env.GAME_URL ?? 'http://localhost:5173' },
      ...(process.env.BASE_URL
        ? [{ name: 'base', url: process.env.BASE_URL }]
        : []),
    ],
    browser = await launch(),
    result: Record<string, Frame[]> = {};
  try {
    const pages: Page[] = [];
    for (const { url } of builds) {
      const { page, errors } = await openWorld(
        browser,
        preset,
        size,
        async (p) => {
          await p.context().addInitScript(probe);
        },
        url,
      );
      pages.push(page);
      await pause(page, true);
      const unexpected = errors.filter((e) => !/404/.test(e));
      if (unexpected.length) console.log(unexpected);
    }
    const order = builds.length > 1 ? [0, 1, 1, 0] : [0];
    for (const i of builds.keys()) {
      await pause(pages[i]!, false);
      await run(
        pages[i]!,
        mode,
        mode === 'steps' ? [120] : [60, 8, args[2] ?? 0],
        false,
      );
      await pause(pages[i]!, true);
    }
    for (const i of order) {
      await pause(pages[i]!, false);
      if (process.env.TRACE)
        await browser.startTracing(pages[i]!, {
          categories: [
            'devtools.timeline',
            'v8',
            'disabled-by-default-v8.gc',
            'gpu',
          ],
        });
      const frames = await run(pages[i]!, mode, args, true);
      if (process.env.TRACE)
        await writeFile(
          out.replace(/\.json$/, `-${builds[i]!.name}.trace.json`),
          await browser.stopTracing(),
        );
      await pause(pages[i]!, true);
      (result[builds[i]!.name] ??= []).push(...frames);
      console.log(builds[i]!.name, JSON.stringify(summary(frames)));
    }
  } finally {
    await browser.close();
  }
  await writeFile(
    out,
    JSON.stringify({
      preset,
      mode,
      args,
      size,
      summary: Object.fromEntries(
        Object.entries(result).map(([k, v]) => [k, summary(v)]),
      ),
      frames: result,
    }),
  );
}
