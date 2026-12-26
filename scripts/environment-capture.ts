import { chromium, type Page } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { STATIONS } from './environment-stations';
// Environment review: fixed player-height and elevated stations, so a "before"
// and an "after" run frame exactly the same views.
//   npx tsx scripts/environment-capture.ts <phase> [station-name regex]
const phase = process.argv[2] ?? 'after',
  filter = new RegExp(process.argv[3] ?? '.'),
  url = process.env.GAME_URL ?? 'http://localhost:5173',
  preset = process.env.PRESET ?? 'MEDIUM',
  workers = Number(process.env.WORKERS ?? 3),
  out = process.env.OUT ?? `docs/environment/${phase}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: (process.env.CHROME_ARGS ?? '--enable-gpu --use-angle=d3d11').split(
    ' ',
  ),
});
const errors: string[] = [],
  report: Record<string, unknown>[] = [],
  queue = Object.entries(STATIONS).filter(([name]) => filter.test(name));
async function open(): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });
  await context.addInitScript(
    (p) =>
      localStorage.setItem(
        'graphics',
        JSON.stringify({ quality: p, grain: 0.018, bloom: 0.16 }),
      ),
    preset,
  );
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}/?solo=1`);
  await page.waitForFunction(
    () => Reflect.get(window, 'leviathan')?.world?.ready,
    undefined,
    { timeout: 240000 },
  );
  await page.addStyleTag({
    content:
      'body *{visibility:hidden!important}#arena{visibility:visible!important}',
  });
  return page;
}
try {
  await Promise.all(
    Array.from({ length: Math.min(workers, queue.length) }, async () => {
      const page = await open();
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [name, p] = next;
        await page.evaluate(
          ({ position, target }) =>
            Reflect.get(window, 'leviathan').worldDebug.view(position, target),
          {
            position: { x: p[0], y: p[1], z: p[2] },
            target: { x: p[3], y: p[4], z: p[5] },
          },
        );
        await page.waitForTimeout(900);
        await page.screenshot({
          path: `${out}/${name}.jpg`,
          type: 'jpeg',
          quality: 82,
        });
        const w = await page.evaluate(
          () => Reflect.get(window, 'leviathan').world,
        );
        report.push({ name, drawCalls: w.drawCalls, triangles: w.triangles });
      }
    }),
  );
  report.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  await writeFile(
    `${out}/views.json`,
    JSON.stringify({ preset, errors, views: report }, null, 2),
  );
  console.log(JSON.stringify({ captured: report.length, errors }));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
