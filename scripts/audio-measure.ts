import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
/** Renders the game's procedural audio offline, measures it and writes samples.
 *   npx tsx scripts/audio-measure.ts ambience [out] [wav folder]
 *   npx tsx scripts/audio-measure.ts weapons  [out] [wav folder]
 * CLIENT_ROOT measures another checkout; numbers only, nobody listens here. */
const [mode = 'ambience', out, wavs] = process.argv.slice(2),
  repo = resolve(import.meta.dirname, '..'),
  root = resolve(process.env.CLIENT_ROOT ?? repo),
  bundle = await build({
    entryPoints: [
      resolve(
        repo,
        `scripts/audio-${mode === 'weapons' ? 'weapons-' : ''}page.ts`,
      ),
    ],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2022',
    alias: {
      '@leviathan/shared': resolve(root, 'packages/shared/src/index.ts'),
    },
    plugins: [
      {
        name: 'client-root',
        setup: (b) =>
          b.onResolve({ filter: /^\.\.\/packages\/client\/src\// }, (a) => ({
            path: resolve(root, `${a.path.slice(3)}.ts`),
          })),
      },
    ],
    nodePaths: [resolve(repo, 'node_modules')],
    define: { 'import.meta.env.DEV': 'false', 'import.meta.env': '{}' },
  }),
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'],
  }),
  save = async (folder: string | undefined, name: string, data: string) => {
    if (!folder || !data) return;
    await mkdir(folder, { recursive: true });
    await writeFile(resolve(folder, name), Buffer.from(data, 'base64'));
  };
/** The bench object a page script leaves on `window`. */
type Bench = Record<string, (...args: unknown[]) => Promise<never>>;
async function open() {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('page:', e.message));
  page.on('console', (m) => m.type() === 'log' && console.log(m.text()));
  // No asset files exist, so every sound takes its procedural path.
  await page.route('**/*', (route) =>
    route.request().url() === 'http://localhost/'
      ? route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
      : route.fulfill({ status: 404, body: '' }),
  );
  await page.goto('http://localhost/');
  await page.addScriptTag({ content: bundle.outputFiles[0]!.text });
  return {
    call: <T>(name: string, ...args: unknown[]) =>
      page.evaluate(
        ([n, a]) =>
          (Reflect.get(window, 'bench') as Bench)[n as string]!(
            ...(a as unknown[]),
          ),
        [name, args] as const,
      ) as Promise<T>,
    close: () => page.close(),
  };
}
type Clip = { metrics: Record<string, unknown>; wav: string; sample: string };
/** Each job gets its own page, a few at a time. */
async function each<T>(names: string[], run: (name: string) => Promise<T>) {
  const results: Record<string, T> = {},
    queue = [...names];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let n = queue.shift(); n; n = queue.shift())
        results[n] = await run(n);
    }),
  );
  return Object.fromEntries(names.map((n) => [n, results[n]!]));
}
const alone = async <T>(name: string, ...args: unknown[]) => {
  const page = await open();
  try {
    return await page.call<T>(name, ...args);
  } finally {
    await page.close();
  }
};
try {
  const report: Record<string, unknown> = {
    note: 'Measured from offline renders at the default volumes. Not a listening test.',
  };
  if (mode === 'ambience') {
    const zones = 'entrance tenements rail pumps slag hall core'.split(' '),
      clips = await each(zones, async (zone) => {
        const clip = await alone<Clip>('district', zone, 65, out ? 14 : 0);
        await save(wavs, `ambience-${zone}.wav`, clip.wav);
        await save(out, `ambience-${zone}.webm`, clip.sample);
        return clip.metrics;
      });
    report.districts = clips;
    [report.transitions, report.spatial, report.growth] = await Promise.all([
      alone('transitions'),
      alone('spatial'),
      alone('growth', 5),
    ]);
  } else {
    const demo = await alone<Clip>('demo');
    await save(wavs, 'weapons.wav', demo.wav);
    await save(out, 'weapons.webm', demo.sample);
    const names = ['clips', 'levels', 'spatial', 'spaces', 'unity'];
    Object.assign(report, await each(names, (n) => alone(n)));
    report.eightRifles = await alone('crowd');
    report.eightRiflesAllVolumesFull = await alone('crowd', 1);
  }
  const json = JSON.stringify(report, null, 2);
  console.log(json);
  if (out) await writeFile(resolve(out, `${mode}.json`), json + '\n');
  const unity = (report.unity as number) ?? 0;
  if (Math.abs(unity) > 0.3)
    throw new Error(`LIMITER_TRIM is off by ${unity} dB`);
} finally {
  await browser.close();
}
