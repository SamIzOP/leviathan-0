import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import { getLevel } from '../packages/shared/src/level';
import {
  launch,
  openWorld,
  RESOLUTION,
  type Debug,
  type PresetName,
} from './graphics-common';
// 60 s camera flight along the authored critical path, through all seven
// districts at eye height, uncapped, after a warm-up.
// tsx scripts/graphics-perf.ts docs/perf/graphics/before [LOW,MEDIUM,HIGH] [seconds]
const out = process.argv[2] ?? 'docs/perf/graphics/after',
  presets = (process.argv[3] ?? 'LOW,MEDIUM,HIGH').split(',') as PresetName[],
  seconds = Number(process.argv[4] ?? 60);
await mkdir(out, { recursive: true });
const path = getLevel().criticalPath!.map((p) => [p.x, p.y + 1.65, p.z]);
for (const preset of presets) {
  // A fresh browser per preset keeps shader, texture and heap state separate.
  const browser = await launch(),
    size = RESOLUTION[preset];
  try {
    const { page, errors } = await openWorld(browser, preset, size);
    const report = await page.evaluate(
      async ({ path, seconds }) => {
        const w = window as never as {
          leviathan: Debug;
          __gl: { cpuMs: number[]; usage(): Record<string, number> };
        };
        const view = w.leviathan.worldDebug!.view;
        const at = [0];
        for (let i = 1; i < path.length; i++)
          at.push(
            at[i - 1]! +
              Math.hypot(
                path[i]![0]! - path[i - 1]![0]!,
                path[i]![1]! - path[i - 1]![1]!,
                path[i]![2]! - path[i - 1]![2]!,
              ),
          );
        const total = at.at(-1)!;
        const sample = (d: number) => {
          d = Math.min(total, Math.max(0, d));
          let i = 1;
          while (i < at.length - 1 && at[i]! < d) i++;
          const k = (d - at[i - 1]!) / Math.max(1e-6, at[i]! - at[i - 1]!),
            a = path[i - 1]!,
            b = path[i]!;
          return {
            x: a[0]! + (b[0]! - a[0]!) * k,
            y: a[1]! + (b[1]! - a[1]!) * k,
            z: a[2]! + (b[2]! - a[2]!) * k,
          };
        };
        const fly = async (duration: number, record: boolean) => {
          const frames: number[] = [],
            stats: Record<string, number>[] = [],
            start = performance.now();
          let last = start,
            nextStat = start + 1000;
          for (;;) {
            await new Promise((r) => requestAnimationFrame(r));
            const now = performance.now(),
              t = (now - start) / duration;
            if (record) frames.push(now - last);
            last = now;
            if (t >= 1) break;
            const target = sample(t * total + 14);
            target.y += 1.5;
            view(sample(t * total), target);
            // Reading stats costs a few milliseconds, so it stays rare.
            if (record && now > nextStat) {
              nextStat = now + 2000;
              const s = w.leviathan.world!;
              stats.push({
                gpu: Number(s.gpuMs ?? 0),
                calls: Number(s.drawCalls),
                triangles: Number(s.triangles),
              });
            }
          }
          return { frames, stats };
        };
        await fly(8000, false);
        const cpuFrom = w.__gl.cpuMs.length;
        const { frames, stats } = await fly(seconds * 1000, true);
        const cpu = w.__gl.cpuMs
          .slice(cpuFrom)
          .filter((v) => v > 0.05)
          .sort((a, b) => a - b);
        const sorted = [...frames].sort((a, b) => a - b),
          q = (a: number[], f: number) =>
            +(a[Math.min(a.length - 1, Math.floor(f * a.length))] ?? 0).toFixed(
              2,
            ),
          sum = frames.reduce((a, b) => a + b, 0),
          slow = sorted.slice(-Math.max(1, Math.floor(sorted.length / 100)));
        const gl = document
            .createElement('canvas')
            .getContext('webgl2') as WebGL2RenderingContext,
          ext = gl.getExtension('WEBGL_debug_renderer_info');
        const canvas = Array.from(document.querySelectorAll('canvas')).sort(
            (a, b) => b.width * b.height - a.width * a.height,
          )[0]!,
          gpu = stats.map((s) => s.gpu!).sort((a, b) => a - b),
          usage = w.__gl.usage();
        return {
          seconds: sum / 1000,
          frames: frames.length,
          averageFps: +((frames.length / sum) * 1000).toFixed(1),
          low1PctFps: +(
            1000 /
            (slow.reduce((a, b) => a + b, 0) / slow.length)
          ).toFixed(1),
          medianMs: q(sorted, 0.5),
          p95Ms: q(sorted, 0.95),
          p99Ms: q(sorted, 0.99),
          worstMs: +sorted.at(-1)!.toFixed(2),
          cpuMedianMs: q(cpu, 0.5),
          cpuP95Ms: q(cpu, 0.95),
          gpuMedianMs: q(gpu, 0.5),
          gpuP95Ms: q(gpu, 0.95),
          drawCallsMedian: q(
            stats.map((s) => s.calls!).sort((a, b) => a - b),
            0.5,
          ),
          drawCallsMax: Math.max(...stats.map((s) => s.calls!)),
          trianglesMax: Math.max(...stats.map((s) => s.triangles!)),
          textureMiB: +usage.textureMiB!.toFixed(1),
          bufferMiB: +usage.bufferMiB!.toFixed(1),
          jsHeapMiB: +(
            ((performance as never as { memory?: { usedJSHeapSize: number } })
              .memory?.usedJSHeapSize ?? 0) / 1048576
          ).toFixed(1),
          shaderPrograms: usage.programs,
          canvas: `${canvas.width}x${canvas.height}`,
          internalResolution:
            w.leviathan.world!.internalResolution ??
            `${canvas.width}x${canvas.height}`,
          gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
        };
      },
      { path, seconds },
    );
    const full = {
      preset,
      date: new Date().toISOString(),
      browser: `Chromium ${browser.version()} headless, ${process.env.CHROME_ARGS === undefined ? 'uncapped' : 'display-synced 60 Hz'}`,
      cpu: os.cpus()[0]!.model.trim(),
      ...report,
      console: [...new Set(errors)],
    };
    await writeFile(
      `${out}/${preset.toLowerCase()}.json`,
      JSON.stringify(full, null, 2),
    );
    console.log(JSON.stringify(full));
  } finally {
    await browser.close();
  }
}
