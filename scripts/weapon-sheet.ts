import { build } from 'esbuild';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ACTION } from '@leviathan/shared';
import type { Tile } from './weapon-viewer';
/** Renders weapon contact sheets on the real GPU without a game server.
 *   npx tsx scripts/weapon-sheet.ts <out dir> [sheet name regex] */
const REPO = resolve(import.meta.dirname, '..'),
  out = process.argv[2] ?? 'docs/combat/screenshots',
  wanted = new RegExp(process.argv[3] ?? '.');
const three = ['kestrel', 'riveter', 'breaker'],
  all = [...three, 'longline', 'slag'];
const size: Record<string, number> = {
  kestrel: 0.62,
  riveter: 1.75,
  breaker: 1.8,
  longline: 2.2,
  slag: 1.6,
};
const sheets: Record<
  string,
  { columns: number; w: number; h: number; tiles: Tile[] }
> = {
  orbit: {
    columns: 3,
    w: 860,
    h: 500,
    tiles: three.flatMap((weapon) =>
      [-1.5708, 2.2, -0.65].map((yaw, i): Tile => ({
        kind: 'orbit',
        weapon,
        yaw,
        pitch: [0.05, 0.35, 0.4][i]!,
        distance: size[weapon]!,
      })),
    ),
  },
  hands: {
    columns: 4,
    w: 640,
    h: 480,
    tiles: three.flatMap((weapon) =>
      [
        [-1.75, 0.1],
        [1.75, 0.1],
        [-0.55, 0.55],
        [-2.6, -0.35],
      ].map(([yaw, pitch]): Tile => ({
        kind: 'orbit',
        weapon,
        yaw: yaw!,
        pitch: pitch!,
        distance: weapon === 'kestrel' ? 0.75 : 1.05,
        target: weapon === 'kestrel' ? [0, -0.03, -0.02] : [0, 0, -0.1],
        hands: 'support',
      })),
    ),
  },
  holds: {
    columns: 4,
    w: 640,
    h: 480,
    tiles: (
      [
        ['kestrel', 'load'],
        ['kestrel', 'rack'],
        ['riveter', 'load'],
        ['riveter', 'rack'],
        ['breaker', 'load'],
        ['longline', 'support'],
        ['slag', 'support'],
      ] as const
    ).flatMap(([weapon, hands]) =>
      [-1.75, -0.4].map((yaw, i): Tile => ({
        kind: 'orbit',
        weapon,
        yaw,
        pitch: i ? 0.5 : 0.1,
        distance: 0.95,
        target: [0, -0.02, -0.06],
        hands,
      })),
    ),
  },
  heavy: {
    columns: 2,
    w: 860,
    h: 500,
    tiles: ['longline', 'slag'].flatMap((weapon) =>
      [-1.5708, 2.2].map((yaw): Tile => ({
        kind: 'orbit',
        weapon,
        yaw,
        pitch: 0.2,
        distance: size[weapon]!,
      })),
    ),
  },
  remote: {
    columns: 3,
    w: 640,
    h: 360,
    tiles: all.map((weapon): Tile => ({
      kind: 'orbit',
      weapon,
      yaw: -1.2,
      pitch: 0.2,
      distance: size[weapon]!,
      low: true,
    })),
  },
  avatars: {
    columns: 5,
    w: 500,
    h: 560,
    tiles: (
      [
        ...[0, 1, 2, 3, 4].map((slot) => ({ slot })),
        { slot: 1, action: ACTION.ads },
        { slot: 1, action: ACTION.reload },
        { slot: 2, action: ACTION.reload | ACTION.shell },
        { slot: 1, action: ACTION.blocked },
        { slot: 2, shot: 0.05 },
        { slot: 1, pitch: 0.8 },
        { slot: 1, pitch: -0.8 },
        { slot: 1, yaw: 0.9 },
        { slot: 1, height: 0.55, lean: 0.35 },
        { slot: 1, side: 0.3 },
      ] as Omit<Extract<Tile, { kind: 'avatar' }>, 'kind'>[]
    ).map((t) => ({ kind: 'avatar', ...t })),
  },
};
const span = (from: number, to: number, n: number) =>
  Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
const strips = (
  name: string,
  columns: number,
  list: [weapon: string, scenario: string, times: number[]][],
  side = false,
) => {
  sheets[name] = {
    columns,
    w: 640,
    h: 360,
    tiles: list.map(([weapon, scenario, times]) => ({
      kind: 'strip',
      weapon,
      scenario,
      times,
      side,
    })),
  };
};
strips(
  'poses',
  4,
  all.flatMap((w): [string, string, number[]][] => [
    [w, 'idle', [0.5]],
    [w, 'aim', [0.8]],
    [w, 'sprint', [0.9]],
    [w, 'fire', [0.15]],
  ]),
);
strips(
  'moves',
  4,
  three.flatMap((w): [string, string, number[]][] => [
    [w, 'walk', [0.8]],
    [w, 'slide', [0.8]],
    [w, 'wallleft', [0.6]],
    [w, 'wallright', [0.6]],
    [w, 'jump', [0.35, 1.02]],
    [w, 'mantle', [0.5]],
    [w, 'blocked', [0.6]],
  ]),
);
strips(
  'detail',
  2,
  three.flatMap((w): [string, string, number[]][] => [
    [w, 'idle', [0.5]],
    [w, 'aim', [0.8]],
  ]),
);
Object.assign(sheets.detail!, { w: 1280, h: 720 });
strips('pump', 6, [['breaker', 'fire', span(0.1, 0.85, 18)]]);
strips(
  'cancel',
  6,
  three.flatMap((w): [string, string, number[]][] => [
    [w, 'cancel', [0.68, 0.72, 0.8, 0.9, 1.0, 1.2]],
    [w, 'interrupt', [1.28, 1.32, 1.36, 1.42, 1.5, 1.7]],
  ]),
);
for (const w of three) {
  const long = {
    kestrel: [1.5, 1.8],
    riveter: [2.05, 2.4],
    breaker: [1.6, 1.6],
  }[w]!;
  for (const [i, s] of (['reload', 'empty'] as const).entries()) {
    strips(`${w}-${s}`, 5, [[w, s, span(0.15, long[i]!, 20)]]);
    strips(`${w}-${s}-side`, 5, [[w, s, span(0.15, long[i]!, 20)]], true);
  }
  strips(`${w}-actions`, 6, [
    [w, 'fire', span(0.1, 0.75, 6)],
    [w, 'switch', span(0.12, 0.85, 6)],
    [w, 'sprintfire', [0.55, 0.6, 0.62, 0.65, 0.9, 1.5]],
    [w, 'aimfire', [0.15, 0.25, 0.62, 0.66, 0.75, 1.3]],
  ]);
}
const bundle = await build({
  entryPoints: [resolve(REPO, 'scripts/weapon-viewer.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  logLevel: 'silent',
  alias: { '@leviathan/shared': resolve(REPO, 'packages/shared/src/index.ts') },
  define: { 'import.meta.env.DEV': 'false', 'import.meta.env': '{}' },
});
const browser = await chromium.launch({
  ...(existsSync(process.env.CHROMIUM_PATH ?? '')
    ? { executablePath: process.env.CHROMIUM_PATH! }
    : {}),
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 2600, height: 1600 },
  });
  page.on('pageerror', (e) => console.error('page:', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error')
      console.error('console:', m.text().slice(0, 1500));
  });
  await page.setContent('<style>*{margin:0}</style><canvas></canvas>');
  await page.addScriptTag({ content: bundle.outputFiles[0]!.text });
  const backdrop = await readFile(
    resolve(REPO, 'docs/environment/after/3-rail-p1.jpg'),
  );
  await page.evaluate(
    (url) =>
      (
        Reflect.get(window, 'viewer') as {
          backdrop: (u: string) => Promise<void>;
        }
      ).backdrop(url),
    `data:image/jpeg;base64,${backdrop.toString('base64')}`,
  );
  for (const [name, sheet] of Object.entries(sheets)) {
    if (!wanted.test(name)) continue;
    const info = await page.evaluate(
      (s) =>
        (
          Reflect.get(window, 'viewer') as {
            sheet: (...a: unknown[]) => unknown;
          }
        ).sheet(s.tiles, s.columns, s.w, s.h),
      sheet,
    );
    await page.locator('canvas').screenshot({
      path: `${out}/weapon-${name}.jpg`,
      type: 'jpeg',
      quality: 88,
    });
    console.log(name, JSON.stringify(info));
  }
} finally {
  await browser.close();
}
