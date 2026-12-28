import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { FORGE_CATALOG } from '../packages/shared/src/forge-data';
import { getLevel } from '../packages/shared/src/level';
import { facing, nearest, stairs, STEERING, type Point } from './level-nav';
const base = process.env.TEST_URL ?? 'http://localhost:5173';
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH,
  args: [
    '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
});
// The gallery offers three variants of every forge asset.
const variants = FORGE_CATALOG.length * 3;
const page = await context.newPage(),
  errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
await mkdir('docs/screens/revision', { recursive: true });
await context.addInitScript(() => {
  localStorage.setItem(
    'graphics',
    JSON.stringify({ quality: 'MEDIUM', grain: 0.018, bloom: 0.16 }),
  );
  HTMLCanvasElement.prototype.requestPointerLock = () =>
    new Promise<void>(() => {});
});
try {
  await page.goto(base + '/?solo=1');
  await page.waitForFunction(
    () => Reflect.get(window, 'leviathan')?.world?.ready,
    undefined,
    { timeout: 120000 },
  );
  await page
    .getByRole('button', { name: 'CLICK TO CAPTURE MOUSE', exact: true })
    .click();
  await page.waitForFunction(
    () => !!document.querySelector('.input-mode'),
    undefined,
    { timeout: 5000 },
  );
  await page.keyboard.press('Escape');
  await page
    .getByText('MOUSE CAPTURE UNAVAILABLE IN THIS BROWSER.', { exact: false })
    .waitFor();
  await page.getByRole('button', { name: 'DISMISS', exact: true }).click();
  assert.equal(await page.locator('.capture-notice').count(), 0);
  await page
    .getByRole('button', { name: 'CLICK TO RESUME', exact: true })
    .click();
  await page.waitForFunction(() => !!document.querySelector('.input-mode'));
  const state = () =>
    page.evaluate(() => Reflect.get(window, 'leviathan').predicted);
  await page.addScriptTag({ content: STEERING });
  const flight = nearest(
    getLevel(),
    (await state()).position,
    stairs(getLevel(), 4.5),
  );
  await page.evaluate(
    ({ route, yaw }) => Reflect.get(window, 'follow')(route, yaw),
    { route: flight.route, yaw: 0 },
  );
  /** Faces each point in turn and holds the real W key until it is reached. */
  const hold = async (points: Point[]) => {
    for (const [x, z] of points) {
      const { position } = await state(),
        yaw = facing(x - position.x, z - position.z);
      await page.evaluate(
        (yaw) =>
          Reflect.get(window, 'leviathanTest').inject([
            { ticks: 2, z: 0, yaw },
          ]),
        yaw,
      );
      await page.keyboard.down('KeyW');
      try {
        await page.waitForFunction(
          ({ x, z, yaw }) => {
            const p = Reflect.get(window, 'leviathan').predicted.position;
            return (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw) < 0.3;
          },
          { x, z, yaw },
          { timeout: 35000 },
        );
      } catch {
        throw new Error(
          `Blocked on ${flight.id} to ${x}, ${z}: ${JSON.stringify(await state())}`,
        );
      } finally {
        await page.keyboard.up('KeyW');
      }
      await page.waitForTimeout(300);
    }
  };
  await page.screenshot({
    path: 'docs/screens/revision/stair-climb-before.png',
  });
  const before = await state();
  await hold(flight.climb);
  const after = await state();
  assert(after.position.y - before.position.y > 4, 'stair climb without jump');
  assert(after.flags & 1, 'grounded on stairs');
  await page.screenshot({
    path: 'docs/screens/revision/stair-climb-after.png',
  });
  await hold([...flight.climb].reverse());
  assert((await state()).position.y < 0.2, 'walked down stairs');
  await page.goto(base + '/?gallery=1');
  await page.waitForFunction(
    () => Reflect.get(window, 'forgeGallery')?.ready,
    undefined,
    { timeout: 90000 },
  );
  const select = page.getByLabel('Forge asset and variant');
  assert.equal(await select.locator('option').count(), variants);
  await select.selectOption('sedan:1');
  await page.getByLabel('Turntable', { exact: true }).uncheck();
  await page.getByLabel('Forge seed').fill('42');
  await page.getByLabel('Forge seed').press('Tab');
  assert.equal(
    (await page.evaluate(() => Reflect.get(window, 'forgeGallery'))).seed,
    42,
  );
  await page.getByLabel('Collider overlay').check();
  await page.getByLabel('Wireframe', { exact: true }).check();
  await page.screenshot({
    path: 'docs/screens/revision/gallery-wireframe.png',
  });
  await page.getByLabel('Collider overlay').uncheck();
  await page.getByLabel('Wireframe', { exact: true }).uncheck();
  await page.screenshot({ path: 'docs/screens/revision/gallery.png' });
  assert.deepEqual(errors, []);
  await writeFile(
    'docs/perf/revision-features.json',
    JSON.stringify(
      {
        pass: true,
        timeoutFallback: true,
        noticeDismissible: true,
        stairClimb: { before, after },
        galleryVariants: variants,
        seedControl: true,
        errors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
