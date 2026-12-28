import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { launch, openWorld, waitReady } from './graphics-common';
// Robustness of the renderer, one mode per run so they can run side by side:
// tsx scripts/graphics-check.ts replay|quality|empty|views
const mode = process.argv[2] ?? 'replay',
  out = 'docs/perf/graphics/checks';
await mkdir(out, { recursive: true });
const browser = await launch();
type Any = Record<string, never>;
try {
  const { page, context, errors } = await openWorld(
    browser,
    mode === 'empty' ? (process.argv[3] ?? 'MEDIUM') : 'MEDIUM',
    [1280, 720],
    async (page) => {
      await page.addInitScript(() => {
        const Native = window.WebSocket;
        window.WebSocket = class extends Native {
          constructor(u: string | URL, p?: string | string[]) {
            super(u, p);
            if (!String(u).includes('vite') && p === undefined)
              Reflect.set(window, 'testSocket', this);
          }
        };
      });
      if (mode === 'empty')
        await page.route('**/assets/**', (r) =>
          r.request().url().includes('/src/')
            ? r.continue()
            : r.fulfill({ status: 404, body: '' }),
        );
    },
  );
  const cdp = await context.newCDPSession(page);
  const sample = async () => {
    await page.evaluate(() =>
      (
        Reflect.get(window, 'leviathan') as Any as never as {
          worldDebug: { camera(n: string): void };
        }
      ).worldDebug.camera('composition'),
    );
    await page.waitForTimeout(700);
    await cdp.send('HeapProfiler.collectGarbage');
    const s = await page.evaluate(() => {
      const w = Reflect.get(window, 'leviathan').world,
        gl = Reflect.get(window, '__gl').usage();
      return {
        geometries: w.geometries as number,
        glTextures: gl.textures as number,
        textureMiB: +gl.textureMiB.toFixed(1) as number,
        bufferMiB: +gl.bufferMiB.toFixed(1) as number,
        programs: gl.programs as number,
        resolution: w.internalResolution as string,
      };
    });
    return {
      ...s,
      heapMiB: +(
        (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576
      ).toFixed(1),
    };
  };
  const quality = (preset: string) =>
    page.evaluate((p) => {
      const s = document.querySelector<HTMLSelectElement>(
        'select[aria-label="Graphics quality"]',
      )!;
      s.value = p;
      s.dispatchEvent(new Event('change'));
    }, preset);
  const samples: ({ step: string } & Awaited<ReturnType<typeof sample>>)[] = [];
  const record = async (step: string) => {
    samples.push({ step, ...(await sample()) });
    console.log(JSON.stringify(samples.at(-1)));
  };
  const steady = (a: (typeof samples)[number], b: (typeof samples)[number]) => {
    assert.ok(b.glTextures <= a.glTextures + 4, 'GPU textures grew');
    assert.ok(b.textureMiB <= a.textureMiB * 1.02 + 1, 'Texture memory grew');
    assert.ok(b.bufferMiB <= a.bufferMiB * 1.02 + 1, 'Buffer memory grew');
    assert.ok(b.geometries <= a.geometries + 4, 'Geometries grew');
    assert.ok(b.programs <= a.programs + 2, 'Shader programs grew');
    assert.ok(b.heapMiB <= a.heapMiB * 1.15 + 4, 'JS heap grew');
  };
  if (mode === 'replay') {
    await record('start');
    for (let i = 1; i <= 10; i++) {
      const loadedAt = await page.evaluate(() => {
        const ws = Reflect.get(window, 'testSocket') as WebSocket;
        ws.send(JSON.stringify({ type: 'dev', action: 'end' }));
        ws.send(JSON.stringify({ type: 'vote', vote: 'REPLAY' }));
        return Reflect.get(window, 'leviathan').world.loadedAt as number;
      });
      await page.waitForFunction(
        () => Reflect.get(window, 'leviathan').room.phase !== 'PLAYING',
      );
      // A replay keeps the level it has.
      await page.waitForFunction(
        (t) => {
          const { room, world } = Reflect.get(window, 'leviathan');
          return (
            room.phase === 'PLAYING' && world?.ready && world.loadedAt === t
          );
        },
        loadedAt,
        { timeout: 60000 },
      );
      await record(`replay ${i}`);
    }
    steady(samples[2]!, samples.at(-1)!);
  } else if (mode === 'quality') {
    const order = ['HIGH', 'LOW', 'MEDIUM'];
    for (let round = 1; round <= 3; round++)
      for (const p of order) {
        await quality(p);
        // District textures stream in after a switch: wait until they settle.
        for (let last = -1, same = 0; same < 4;) {
          await page.waitForTimeout(300);
          const now = await page.evaluate(
            () => Reflect.get(window, '__gl').usage().textureMiB as number,
          );
          same = now === last ? same + 1 : 0;
          last = now;
        }
        await record(`${p} ${round}`);
      }
    for (let i = 0; i < 3; i++) steady(samples[i]!, samples[6 + i]!);
  } else if (mode === 'empty') {
    await record('no assets');
    await page.addStyleTag({
      content:
        'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}',
    });
    await page.screenshot({
      path: `${out}/empty-${process.argv[3] ?? 'MEDIUM'}.jpg`,
      type: 'jpeg',
    });
  } else if (mode === 'views') {
    await sample();
    const names = await page.evaluate(() =>
      Array.from(
        document.querySelector<HTMLSelectElement>(
          'select[aria-label="DIAGNOSTIC VIEW"]',
        )!.options,
      ).map((o) => o.text),
    );
    assert.equal(names.length, 11);
    await page.addStyleTag({
      content:
        'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}',
    });
    for (let i = 0; i < names.length; i++) {
      await page.evaluate((v) => {
        const s = document.querySelector<HTMLSelectElement>(
          'select[aria-label="DIAGNOSTIC VIEW"]',
        )!;
        s.value = String(v);
        s.dispatchEvent(new Event('change'));
      }, i);
      await page.waitForTimeout(250);
      await page.screenshot({
        path: `${out}/view-${String(i).padStart(2, '0')}.jpg`,
        type: 'jpeg',
      });
    }
    console.log(names.join(' | '));
  }
  await waitReady(page);
  const link = await page.evaluate(
    () => Reflect.get(window, '__gl').linkErrors as string[],
  );
  // A compile-status poll can still be queued in Chromium's GPU process when a
  // quality switch retires that program. Harmless as long as the page itself
  // never touched a deleted program.
  const stale = await page.evaluate(
    () => Reflect.get(window, '__gl').stale as string[],
  );
  assert.deepEqual(stale, [], 'Deleted programs were used');
  const unexpected = [...new Set(errors)].filter(
    (e) => !/404|glGetProgramiv: Program object expected/.test(e),
  );
  await writeFile(
    `${out}/${mode}${mode === 'empty' ? '-' + (process.argv[3] ?? 'MEDIUM') : ''}.json`,
    JSON.stringify({ samples, linkErrors: link, console: unexpected }, null, 2),
  );
  assert.deepEqual(link, [], 'Shader link errors');
  assert.deepEqual(unexpected, [], 'Console errors');
  console.log('PASS', mode);
} finally {
  await browser.close();
}
