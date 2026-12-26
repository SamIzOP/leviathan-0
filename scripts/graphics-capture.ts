import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { launch, openWorld, url, type Debug } from './graphics-common';
import { STATIONS } from './graphics-stations';
// Fixed-camera screenshots and image measurements.
// tsx scripts/graphics-capture.ts docs/graphics/before [MEDIUM] [name filter]
const out = process.argv[2] ?? 'docs/graphics/after',
  preset = process.argv[3] ?? 'MEDIUM',
  filter = new RegExp(process.argv[4] ?? '.');
const linear = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const lightness = (y: number) =>
  y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
/** The first-person weapon, excluded from every statistic. */
const WEAPON = [0.595, 0.62, 0.715, 1] as const;
export async function measure(file: string | Buffer, pairs: number[][][] = []) {
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pixels = info.width * info.height,
    y = new Float64Array(pixels),
    world: number[] = [];
  let black = 0,
    clipped = 0;
  for (let i = 0; i < pixels; i++) {
    const r = data[i * 3]!,
      g = data[i * 3 + 1]!,
      b = data[i * 3 + 2]!;
    y[i] = 0.2126 * linear[r]! + 0.7152 * linear[g]! + 0.0722 * linear[b]!;
    const px = (i % info.width) / info.width,
      py = Math.floor(i / info.width) / info.height;
    if (px > WEAPON[0] && px < WEAPON[2] && py > WEAPON[1] && py < WEAPON[3])
      continue;
    world.push(y[i]!);
    if (0.299 * r + 0.587 * g + 0.114 * b < 20) black++;
    if (Math.min(r, g, b) >= 252) clipped++;
  }
  const n = world.length,
    sorted = Float64Array.from(world).sort(),
    q = (f: number) => sorted[Math.floor(f * (n - 1))]!;
  // Local detail: mean L* standard deviation of 24 px blocks.
  let detail = 0,
    blocks = 0;
  for (let by = 0; by + 24 <= info.height; by += 24)
    for (let bx = 0; bx + 24 <= info.width; bx += 24) {
      let s = 0,
        s2 = 0;
      for (let j = 0; j < 24; j += 2)
        for (let i = 0; i < 24; i += 2) {
          const l = lightness(y[(by + j) * info.width + bx + i]!);
          s += l;
          s2 += l * l;
        }
      detail += Math.sqrt(Math.max(0, s2 / 144 - (s / 144) ** 2));
      blocks++;
    }
  const region = (r: number[]) => {
    let s = 0,
      c = 0;
    for (
      let j = Math.floor(r[1]! * info.height);
      j < (r[1]! + r[3]!) * info.height;
      j++
    )
      for (
        let i = Math.floor(r[0]! * info.width);
        i < (r[0]! + r[2]!) * info.width;
        i++, c++
      )
        s += lightness(y[j * info.width + i]!);
    return s / c;
  };
  const r = (v: number, d = 4) => +v.toFixed(d);
  return {
    mean: r(world.reduce((a, b) => a + b, 0) / n),
    median: r(q(0.5)),
    shadowP5: r(q(0.05), 5),
    medianL: r(lightness(q(0.5)), 1),
    shadowL: r(lightness(q(0.05)), 1),
    highlightL: r(lightness(q(0.98)), 1),
    nearBlackPct: r((black / n) * 100, 2),
    clippedPct: r((clipped / n) * 100, 3),
    localDetailL: r(detail / blocks, 2),
    separationL: pairs.map(([a, b]) => r(Math.abs(region(a!) - region(b!)), 1)),
  };
}
if (process.argv[1]?.includes('graphics-capture')) {
  await mkdir(out, { recursive: true });
  const browser = await launch();
  try {
    const { page, errors } = await openWorld(browser, preset, [1920, 1080]);
    // World image only: HUD, menus and overlays are HTML above the canvas.
    await page.addStyleTag({
      content:
        'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}',
    });
    const report: Record<string, unknown> = {};
    for (const s of STATIONS) {
      if (!filter.test(s.name)) continue;
      await page.evaluate(
        ([at, to]) =>
          (window as never as { leviathan: Debug }).leviathan.worldDebug!.view(
            at!,
            to!,
          ),
        [s.at, s.to],
      );
      await page.waitForTimeout(1200); // fog tint and light selection settle
      const file = `${out}/${s.name}.png`;
      await page.screenshot({ path: file });
      const stats = await page.evaluate(async () => {
        const w = window as never as {
          leviathan: Debug;
          __gl: { cpuMs: number[]; usage(): Record<string, number> };
        };
        const frames: number[] = [],
          gpu: number[] = [],
          cpuFrom = w.__gl.cpuMs.length;
        let last = performance.now();
        const end = last + 600;
        while (last < end) {
          await new Promise((r) => requestAnimationFrame(r));
          const now = performance.now();
          frames.push(now - last);
          last = now;
          const g = w.leviathan.world!.gpuMs as number | null;
          if (g) gpu.push(g);
        }
        const mid = (a: number[]) =>
          +(a.sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0).toFixed(2);
        const c = Array.from(document.querySelectorAll('canvas')).sort(
          (a, b) => b.width * b.height - a.width * a.height,
        )[0]!;
        return {
          frameMs: mid(frames),
          gpuMs: mid(gpu),
          cpuMs: mid(w.__gl.cpuMs.slice(cpuFrom).filter((v) => v > 0.05)),
          drawCalls: w.leviathan.world!.drawCalls,
          triangles: w.leviathan.world!.triangles,
          textureMiB: +w.__gl.usage().textureMiB!.toFixed(1),
          programs: w.__gl.usage().programs,
          canvas: `${c.width}x${c.height}`,
          internal: w.leviathan.world!.internalResolution ?? null,
        };
      });
      report[s.name] = { ...(await measure(file, s.pairs)), ...stats };
      console.log(s.name, JSON.stringify(report[s.name]));
    }
    await writeFile(
      `${out}/metrics-${preset.toLowerCase()}.json`,
      JSON.stringify({ url, preset, errors, stations: report }, null, 2),
    );
    console.log('console:', [...new Set(errors)].join('\n') || 'clean');
  } finally {
    await browser.close();
  }
}
