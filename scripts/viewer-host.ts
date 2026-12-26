import { build } from 'esbuild';
import { chromium, type Page } from 'playwright';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
const REPO = resolve(import.meta.dirname, '..'),
  TYPES: Record<string, string> = {
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.glb': 'model/gltf-binary',
    '.wasm': 'application/wasm',
    '.hdr': 'application/octet-stream',
  };
export interface Viewer {
  page: Page;
  errors: string[];
  close: () => Promise<void>;
}
/** Bundle scripts/environment-viewer.ts and open it in its own browser and
 * static server. No dev server, no game server. `root` may point at another
 * checkout of the repository, to compare versions in the same harness. */
export async function openViewer(options: {
  width: number;
  height: number;
  query?: Record<string, string>;
  root?: string;
  noAssets?: boolean;
  /** Software rasteriser: a very slow, repeatable stand-in GPU. */
  software?: boolean;
}): Promise<Viewer> {
  const root = resolve(options.root ?? REPO),
    publicDir = resolve(root, 'packages/client/public'),
    script = await bundle(root),
    server = createServer((req, res) => {
      void (async () => {
        const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
        if (path === '/') {
          res.setHeader('Content-Type', 'text/html');
          return res.end(
            '<!doctype html><style>*{margin:0;overflow:hidden}</style><canvas></canvas><script type="module" src="/viewer.js"></script>',
          );
        }
        if (path === '/viewer.js') {
          res.setHeader('Content-Type', 'text/javascript');
          return res.end(script);
        }
        const file = resolve(publicDir, '.' + path),
          blocked = options.noAssets && path.startsWith('/assets/');
        if (blocked || !file.startsWith(publicDir + sep) || !existsSync(file)) {
          res.statusCode = 404;
          return res.end();
        }
        res.setHeader(
          'Content-Type',
          TYPES[extname(file)] ?? 'application/octet-stream',
        );
        res.end(await readFile(file));
      })();
    });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const chrome =
      process.env.CHROMIUM_PATH ??
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
    browser = await chromium.launch({
      ...(existsSync(chrome) ? { executablePath: chrome } : {}),
      args: options.software
        ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        : ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'],
    }),
    close = async () => {
      await browser.close();
      server.close();
    };
  try {
    const page = await browser.newPage({
        viewport: { width: options.width, height: options.height },
      }),
      errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/404/.test(m.text()))
        errors.push(m.text().slice(0, 1500));
    });
    const { port } = server.address() as { port: number };
    await page.goto(
      `http://127.0.0.1:${port}/?${new URLSearchParams(options.query)}`,
    );
    await page.waitForFunction(
      () =>
        Reflect.get(window, 'viewer')?.ready ||
        Reflect.get(window, 'viewer')?.error,
      undefined,
      { timeout: 180000 },
    );
    const failed = await page.evaluate(
      () => Reflect.get(window, 'viewer').error as string,
    );
    if (failed) throw new Error(failed);
    return { page, errors, close };
  } catch (e) {
    await close();
    throw e;
  }
}
/** Another editor may be mid-save: retry a failed bundle for a few seconds. */
async function bundle(root: string, attempt = 0): Promise<string> {
  try {
    const r = await build({
      entryPoints: [resolve(root, 'scripts/environment-viewer.ts')],
      bundle: true,
      write: false,
      format: 'esm',
      target: 'es2022',
      logLevel: 'silent',
      nodePaths: [resolve(REPO, 'node_modules')],
      alias: {
        '@leviathan/shared': resolve(root, 'packages/shared/src/index.ts'),
      },
      define: { 'import.meta.env.DEV': 'false', 'import.meta.env': '{}' },
    });
    return r.outputFiles[0]!.text;
  } catch (e) {
    if (attempt >= 5) throw e;
    await new Promise((r) => setTimeout(r, 2500));
    return bundle(root, attempt + 1);
  }
}
