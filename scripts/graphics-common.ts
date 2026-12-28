import { chromium, type Browser, type Page } from 'playwright';
/** Shared by the graphics capture, performance and leak scripts.
 * GAME_URL defaults to `npm run dev`; the page must have dev tools enabled. */
export const url = process.env.GAME_URL ?? 'http://localhost:5173';
export const RESOLUTION = {
  LOW: [1280, 720],
  MEDIUM: [1920, 1080],
  HIGH: [1920, 1080],
} as const;
export type PresetName = keyof typeof RESOLUTION;
export interface GlUsage {
  textureMiB: number;
  bufferMiB: number;
  textures: number;
  programs: number;
  cpuMs: number[];
  linkErrors: string[];
}
/** Counts what the page actually allocates in WebGL, independently of Three.js,
 * and the main-thread time spent in animation-frame callbacks. */
function instrument() {
  const w = window as unknown as { __gl: Record<string, unknown> };
  const textures = new Map<object, number>(),
    buffers = new Map<object, number>(),
    programs = new Set<object>(),
    cpuMs: number[] = [],
    linkErrors: string[] = [],
    stale: string[] = [],
    P = WebGL2RenderingContext.prototype as unknown as Record<
      string,
      (...a: unknown[]) => unknown
    >,
    bound = new Map<number, object | null>();
  let unit = 0;
  const wrap = (
    name: string,
    after: (gl: WebGL2RenderingContext, args: number[], out: unknown) => void,
  ) => {
    const original = P[name]!;
    P[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
      const out = original.apply(this, args);
      after(this, args as number[], out);
      return out;
    };
  };
  const slot = (target: number) => {
    const cube = target >= 0x8515 && target <= 0x851a;
    return unit * 65536 + (cube ? 0x8513 : target);
  };
  const bpp = (format: number) =>
    ({
      0x8058: 4, // RGBA8
      0x8c43: 4, // SRGB8_ALPHA8
      0x881a: 8, // RGBA16F
      0x8814: 16, // RGBA32F
      0x8229: 1, // R8
      0x822b: 2, // RG8
      0x822f: 4, // RG16F
      0x822d: 2, // R16F
      0x8c3a: 4, // R11F_G11F_B10F
      0x81a5: 2, // DEPTH16
      0x81a6: 4, // DEPTH24
      0x88f0: 4, // DEPTH24_STENCIL8
      0x8cac: 4, // DEPTH32F
    })[format] ?? 4;
  wrap('activeTexture', (_g, a) => (unit = a[0]! - 0x84c0));
  wrap('bindTexture', (_g, a) =>
    bound.set(slot(a[0]!), a[1] as unknown as object | null),
  );
  const set = (target: number, bytes: number, add = false) => {
    const t = bound.get(slot(target));
    if (t) textures.set(t, (add ? (textures.get(t) ?? 0) : 0) + bytes);
  };
  wrap('texStorage2D', (_g, a) => {
    let bytes = 0;
    for (let i = 0; i < a[1]!; i++)
      bytes += Math.max(1, a[3]! >> i) * Math.max(1, a[4]! >> i) * bpp(a[2]!);
    set(a[0]!, bytes * (a[0] === 0x8513 ? 6 : 1));
  });
  wrap('texStorage3D', (_g, a) =>
    set(a[0]!, a[3]! * a[4]! * a[5]! * bpp(a[2]!)),
  );
  wrap('texImage2D', (_g, a) => {
    if (a.length >= 9) set(a[0]!, a[3]! * a[4]! * bpp(a[2]!), a[1]! > 0);
  });
  wrap('deleteTexture', (_g, a) => textures.delete(a[0] as unknown as object));
  const boundBuffers = new Map<number, object | null>();
  wrap('bindBuffer', (_g, a) =>
    boundBuffers.set(a[0]!, a[1] as unknown as object | null),
  );
  wrap('bufferData', (_g, a) => {
    const b = boundBuffers.get(a[0]!),
      d = a[1] as unknown as number | ArrayBufferView;
    if (b) buffers.set(b, typeof d === 'number' ? d : (d?.byteLength ?? 0));
  });
  wrap('deleteBuffer', (_g, a) => buffers.delete(a[0] as unknown as object));
  wrap('createProgram', (_g, _a, out) => programs.add(out as object));
  wrap('deleteProgram', (_g, a) => programs.delete(a[0] as unknown as object));
  // LINK_STATUS is what Three.js asks after every first use of a program.
  wrap('getProgramParameter', (g, a, out) => {
    if (a[1] === 0x8b82 && out === false)
      linkErrors.push(
        g.getProgramInfoLog(a[0] as unknown as WebGLProgram) ?? 'link failed',
      );
    if (!programs.has(a[0] as unknown as object))
      stale.push(new Error().stack ?? '');
  });
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      const start = performance.now();
      cb(t);
      cpuMs.push(performance.now() - start);
      if (cpuMs.length > 60000) cpuMs.shift();
    });
  w.__gl = {
    cpuMs,
    linkErrors,
    stale,
    usage: () => ({
      textureMiB: [...textures.values()].reduce((a, b) => a + b, 0) / 1048576,
      bufferMiB: [...buffers.values()].reduce((a, b) => a + b, 0) / 1048576,
      textures: textures.size,
      programs: programs.size,
    }),
  };
}
export async function launch() {
  return chromium.launch({
    headless: process.env.HEADED !== '1',
    executablePath: process.env.CHROMIUM_PATH,
    args: (
      process.env.CHROME_ARGS ??
      '--disable-gpu-vsync --disable-frame-rate-limit --enable-precise-memory-info'
    )
      .split(' ')
      .filter(Boolean),
  });
}
export async function openWorld(
  browser: Browser,
  preset: string,
  size: readonly [number, number],
  prepare?: (page: Page) => Promise<void>,
  origin = url,
) {
  const context = await browser.newContext({
    viewport: { width: size[0], height: size[1] },
    deviceScaleFactor: 1,
  });
  await context.addInitScript(
    (p) =>
      localStorage.setItem(
        'graphics',
        JSON.stringify({ quality: p, grain: 0.018, bloom: 0.16 }),
      ),
    preset,
  );
  // tsx/esbuild decorates functions with __name; define it in the page.
  await context.addInitScript('window.__name = (f) => f');
  await context.addInitScript(instrument);
  const page = await context.newPage(),
    errors: string[] = [];
  page.on('pageerror', (e) => errors.push('page: ' + e.message));
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()))
      errors.push(`${m.type()}: ${m.text().slice(0, 600)}`);
  });
  await prepare?.(page);
  await page.goto(`${origin}/?solo=1`);
  await waitReady(page);
  return { context, page, errors };
}
export async function waitReady(page: Page) {
  await page.waitForFunction(
    () => {
      const l = (window as never as { leviathan?: Debug }).leviathan;
      return !!l?.world?.ready && !!l.predicted && !!l.worldDebug;
    },
    null,
    { timeout: 180000 },
  );
}
export interface Debug {
  world?: Record<string, number | string | boolean | null> & {
    ready: boolean;
  };
  predicted?: unknown;
  worldDebug?: {
    view(p: Point, t: Point): void;
    camera(name: string): void;
  };
}
export interface Point {
  x: number;
  y: number;
  z: number;
}
