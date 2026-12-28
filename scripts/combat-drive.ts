/** Drives the real game through its development input hook for combat-capture.ts and
 * combat-soak.ts. Conditions are expressions over `s` (the predicted entity), `m`
 * (its movement state) and `c` (its weapon state), as in level-nav's `Step`. */
import { writeFile } from 'node:fs/promises';
import type { Browser, BrowserContextOptions, Page } from 'playwright';
import type { Input, Level } from '@leviathan/shared';
import { launch, url } from './graphics-common';
import { facing, walk, type Point, type Step } from './level-nav';
/** Runs in the page. `__hold(until, after)` freezes the game's own frame loop `after`
 * frames after the condition holds, so a screenshot shows exactly that moment. */
export const HELPERS = `
window.__name = (f) => f;
(() => {
  // A page that holds the pointer gets the real mouse of this machine, headless too.
  window.__mouse = 0;
  for (const type of ['mousemove', 'pointermove', 'pointerrawupdate', 'mousedown', 'mouseup', 'wheel'])
    window.addEventListener(type, (e) => {
      if (!document.pointerLockElement) return;
      window.__mouse++;
      e.stopImmediatePropagation();
    }, true);
  const raf = window.requestAnimationFrame.bind(window);
  let until, after = 0, waiting = [];
  window.__held = false;
  const test = (code) => {
    const f = new Function('s', 'm', 'c', 'return ' + code);
    return () => {
      const s = window.leviathan && window.leviathan.predicted;
      return !!s && !!f(s, s.move || {}, s.combat || {});
    };
  };
  window.requestAnimationFrame = (cb) => {
    if (window.__held) { waiting.push(cb); return 0; }
    return raf((t) => {
      if (window.__held) { waiting.push(cb); return; }
      cb(t);
      if (until && until()) { until = undefined; window.__countdown = after; }
      if (window.__countdown >= 0 && window.__countdown-- === 0) window.__held = true;
    });
  };
  window.__countdown = -1;
  window.__hold = (code, frames) => { until = test(code); after = frames; };
  window.__release = () => {
    until = undefined;
    window.__countdown = -1;
    window.__held = false;
    for (const cb of waiting.splice(0)) window.requestAnimationFrame(cb);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const hook = () => window.leviathanTest;
  window.__go = async (points, yaw, weapon) => {
    for (const [i, [x, z]] of points.entries())
      for (let n = 0; ; n++) {
        const p = window.leviathan.predicted.position,
          dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz),
          last = i === points.length - 1;
        if (d < (last ? 0.3 : 0.4)) break;
        if (n > 1200) throw new Error('Stuck on the way to ' + x + ',' + z);
        hook().clear();
        hook().inject([{ ticks: 6, z: Math.min(1, d / 1.2 + 0.15), yaw: Math.atan2(-dx, -dz), pitch: 0, buttons: d > 3 ? 2 : 0, weapon }]);
        await sleep(33);
      }
    hook().clear();
    hook().inject([{ ticks: 20, yaw, pitch: 0, weapon }]);
    await sleep(600);
  };
  window.__chain = async (plan, extra) => {
    for (const step of plan) {
      const done = test(step.until);
      for (let n = 0; n < step.max && !done(); n++) {
        hook().inject([{ ticks: 1, ...step.input, ...extra, buttons: (step.input.buttons || 0) | (extra.buttons || 0) }]);
        while (hook().remaining() > 0) await sleep(2);
      }
    }
  };
})();
`;
interface Hooks {
  /** Real mouse events kept from the game since the page was loaded. */
  __mouse: number;
  __held: boolean;
  __hold(until: string, after: number): void;
  __release(): void;
  __go(points: readonly Point[], yaw: number, weapon: number): Promise<void>;
  __chain(plan: Step[], extra: Partial<Input>): Promise<void>;
  leviathanTest: {
    inject(steps: (Partial<Input> & { ticks: number })[]): void;
    clear(): void;
    remaining(): number;
  };
  leviathan: {
    world?: { ready: boolean; level: string } & Record<string, unknown>;
    predicted?: import('@leviathan/shared').Entity;
    combat: { fx: Record<string, number> } & Record<string, unknown>;
    pending: number;
    room?: { phase: string; mission: number };
    entities?: import('@leviathan/shared').Entity[];
  };
}
export class Driver {
  errors: string[] = [];
  constructor(public page: Page) {
    page.on('pageerror', (e) => this.errors.push(e.message));
  }
  static async open(
    browser: Browser,
    query: string,
    preset: string,
    options: BrowserContextOptions = {},
  ) {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      ...options,
    });
    await context.addInitScript(HELPERS);
    await context.addInitScript(
      (quality) =>
        localStorage.setItem(
          'graphics',
          JSON.stringify({ quality, grain: 0.018, bloom: 0.16 }),
        ),
      preset,
    );
    const driver = new Driver(await context.newPage());
    await driver.enter(query);
    return driver;
  }
  async enter(query: string) {
    await this.page.goto(`${url}/${query}`);
    await this.ready();
    await this.page
      .getByRole('button', { name: 'CLICK TO CAPTURE MOUSE', exact: true })
      .click();
  }
  ready() {
    return this.page.waitForFunction(
      () => {
        const l = (window as unknown as Hooks).leviathan;
        return !!l?.world?.ready && !!l.predicted?.combat;
      },
      null,
      { timeout: 180_000, polling: 100 },
    );
  }
  /** Fails when the pause menu is over the game: it opens as soon as the pointer is lost. */
  async playing() {
    if (!(await this.page.evaluate(() => !!document.pointerLockElement)))
      throw new Error('The game is paused: it lost the pointer');
  }
  /** Dev panel button by its label. */
  click(label: string) {
    return this.page.evaluate((l) => {
      const b = Array.from(
        document.querySelectorAll<HTMLButtonElement>('#dev-panel button'),
      ).find((e) => e.textContent === l);
      if (!b) throw new Error('No dev button ' + l);
      b.click();
    }, label);
  }
  /** Dev panel checkbox or slider by its data-control. */
  control(key: string, value: number | boolean) {
    return this.page
      .locator(`#dev-panel [data-control="${key}"]`)
      .evaluate((e: HTMLInputElement, v) => {
        if (typeof v === 'boolean') e.checked = v;
        else e.value = String(v);
        e.dispatchEvent(new Event(typeof v === 'boolean' ? 'change' : 'input'));
      }, value);
  }
  state() {
    return this.page.evaluate(() => {
      const l = (window as unknown as Hooks).leviathan;
      return { self: l.predicted!, room: l.room, entities: l.entities ?? [] };
    });
  }
  /** Queues input and waits until the game has played it. */
  async play(...steps: (Partial<Input> & { ticks: number })[]) {
    await this.queue(...steps);
    await this.page.waitForFunction(
      () => (window as unknown as Hooks).leviathanTest.remaining() === 0,
      null,
      { polling: 20, timeout: 120_000 },
    );
  }
  async queue(...steps: (Partial<Input> & { ticks: number })[]) {
    await this.select(steps.at(-1)?.weapon);
    await this.page.evaluate(
      (s) => (window as unknown as Hooks).leviathanTest.inject(s),
      steps,
    );
  }
  /** The game goes back to the player's own choice of weapon between inputs. */
  private async select(weapon?: number) {
    if (weapon !== undefined)
      await this.page.keyboard.press(`Digit${weapon + 1}`);
  }
  clear() {
    return this.page.evaluate(() =>
      (window as unknown as Hooks).leviathanTest.clear(),
    );
  }
  async go(points: readonly Point[], yaw: number, weapon = 0) {
    await this.select(weapon);
    await this.page.evaluate(
      ([p, y, w]) => (window as unknown as Hooks).__go(p, y, w),
      [points, yaw, weapon] as const,
    );
  }
  chain(plan: Step[], extra: Partial<Input> = {}) {
    return this.page.evaluate(
      ([p, e]) => (window as unknown as Hooks).__chain(p, e),
      [plan, extra] as const,
    );
  }
  /** Freezes the game `after` frames after `until` holds, looks, and goes on. `act`
   * supplies the input that leads there; it need not finish by then. */
  async moment(
    until: string,
    act: () => Promise<unknown>,
    look: () => Promise<unknown>,
    after = 0,
  ) {
    await this.page.evaluate(
      ([u, a]) => (window as unknown as Hooks).__hold(u, a),
      [until, after] as const,
    );
    const acting = act();
    try {
      await this.page.waitForFunction(
        () => (window as unknown as Hooks).__held,
        null,
        { polling: 10, timeout: 30_000 },
      );
      await look();
    } catch (error) {
      throw new Error(`Never reached: ${until}`, { cause: error });
    } finally {
      await this.page.evaluate(() => (window as unknown as Hooks).__release());
      await acting;
    }
  }
}
/** Walks to a spot of the level along clear ground. */
export async function to(
  d: Driver,
  level: Level,
  goal: Point,
  yaw: number,
  weapon = 1,
) {
  const { self } = await d.state(),
    route = walk(level, [self.position.x, self.position.z], goal);
  if (!route) throw new Error(`No way to ${goal}`);
  await d.go(route, yaw, weapon);
}
/** Living targets, nearest first; spawns a row of dummies if the level has none. */
export async function targets(d: Driver) {
  const find = async () => {
    const { self, entities } = await d.state();
    return entities
      .filter((e) => e.type === 'robot' && e.health > 0)
      .map((e) => {
        const dx = e.position.x - self.position.x,
          dz = e.position.z - self.position.z,
          away = Math.hypot(dx, dz);
        return {
          away,
          yaw: facing(dx, dz),
          pitch: Math.atan2(e.position.y + 1.2 - self.position.y - 1.65, away),
        };
      })
      .sort((a, b) => a.away - b.away);
  };
  if (!(await find()).length) {
    await d.click('SPAWN RANGE ROW');
    await d.page.waitForTimeout(500);
  }
  return find();
}
/** Records the page, HUD included, while `run` plays: the browser sends its frames and
 * a second browser encodes them, so nothing has to be installed. In the same browser its
 * page would take the pointer from the game, which then shows the pause menu. */
export async function record(
  d: Driver,
  file: string,
  run: () => Promise<void>,
) {
  const { width, height } = d.page.viewportSize()!,
    other = await launch(),
    encoder = await other.newPage(),
    cdp = await d.page.context().newCDPSession(d.page);
  await encoder.evaluate(
    ([w, h]) => {
      const canvas = document.createElement('canvas'),
        parts: Blob[] = [];
      canvas.width = w;
      canvas.height = h;
      const g = canvas.getContext('2d')!,
        recorder = new MediaRecorder(canvas.captureStream(60), {
          mimeType: 'video/webm;codecs=vp8',
          videoBitsPerSecond: 8_000_000,
        });
      recorder.ondataavailable = (e) => parts.push(e.data);
      Reflect.set(window, 'draw', async (jpeg: string) => {
        const image = new Image();
        image.src = 'data:image/jpeg;base64,' + jpeg;
        await image.decode();
        g.drawImage(image, 0, 0, w, h);
      });
      Reflect.set(window, 'finish', async () => {
        await new Promise((done) => {
          recorder.onstop = done;
          recorder.stop();
        });
        const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
        let text = '';
        for (let i = 0; i < bytes.length; i += 32768)
          text += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return btoa(text);
      });
      recorder.start(1000);
    },
    [width, height] as const,
  );
  let frames = 0,
    drawing: Promise<unknown> = Promise.resolve();
  cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
    frames++;
    void cdp.send('Page.screencastFrameAck', { sessionId });
    drawing = drawing.then(() =>
      encoder.evaluate(
        (j) => (Reflect.get(window, 'draw') as (j: string) => unknown)(j),
        data,
      ),
    );
  });
  const start = Date.now();
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 90,
    maxWidth: width,
    maxHeight: height,
  });
  await run();
  await d.playing();
  const seconds = (Date.now() - start) / 1000;
  await cdp.send('Page.stopScreencast');
  await drawing;
  const clip = await encoder.evaluate(() =>
    (Reflect.get(window, 'finish') as () => Promise<string>)(),
  );
  await writeFile(file, Buffer.from(clip, 'base64'));
  await other.close();
  return { frames, seconds };
}
