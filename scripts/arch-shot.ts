/** Fast, isolated look at the environment: bundles the current source, renders
 * it in its own browser and saves one contact sheet. Needs no dev server, so
 * several people (or agents) can use it while others edit.
 *
 *   npx tsx scripts/arch-shot.ts out.jpg "x,y,z,tx,ty,tz" ["x,y,z,..." ...]
 *   npx tsx scripts/arch-shot.ts out.jpg --stations 3-rail
 *   npx tsx scripts/arch-shot.ts out.jpg --forge tank,boiler
 * Env: PRESET=LOW|MEDIUM|HIGH  SIZE=1280x720  COLUMNS=2  NO_ASSETS=1  LOD=1 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import { STATIONS } from './environment-stations';
import { openViewer } from './viewer-host';
const [out, ...rest] = process.argv.slice(2);
if (!out || !rest.length)
  throw new Error(
    'usage: arch-shot <out.jpg> <camera...> | --stations <regex> | --forge <keys>',
  );
const [width, height] = (process.env.SIZE ?? '1280x720')
    .split('x')
    .map(Number) as [number, number],
  forge = rest[0] === '--forge' ? rest[1]! : '',
  cameras: [string, number[]][] = forge
    ? [['forge', []]]
    : rest[0] === '--stations'
      ? Object.entries(STATIONS).filter(([name]) =>
          new RegExp(rest[1]!).test(name),
        )
      : rest.map((c, i) => [`view ${i + 1}: ${c}`, c.split(',').map(Number)]);
if (!cameras.length) throw new Error('No matching station');
for (const [name, p] of cameras)
  if (!forge && (p.length !== 6 || p.some((n) => !Number.isFinite(n))))
    throw new Error(`Bad camera ${name}`);
const { page, errors, close } = await openViewer({
  width,
  height,
  noAssets: !!process.env.NO_ASSETS,
  root: process.env.ROOT,
  query: {
    preset: process.env.PRESET ?? 'MEDIUM',
    lod: process.env.LOD ?? '0',
    ...(forge ? { forge } : {}),
  },
});
try {
  const shots: {
    name: string;
    image: Buffer;
    cost: Record<string, number>;
  }[] = [];
  for (const [name, p] of cameras) {
    const cost = await page.evaluate(
      (c) => Reflect.get(window, 'viewer').shot(c) as Record<string, number>,
      p,
    );
    shots.push({
      name,
      cost,
      image: await page.screenshot({ type: 'jpeg', quality: 88 }),
    });
    console.log(
      `${name}: ${cost.drawCalls} draws, ${cost.triangles} triangles`,
    );
  }
  if (process.env.STATS)
    console.log(
      JSON.stringify(
        await page.evaluate(() => Reflect.get(window, 'viewer').stats()),
      ),
    );
  if (errors.length)
    console.log('PAGE ERRORS:\n' + [...new Set(errors)].join('\n'));
  const columns = Math.min(shots.length, Number(process.env.COLUMNS ?? 2)),
    w = shots.length === 1 ? width : Math.round(1600 / columns),
    h = Math.round((w * height) / width),
    rows = Math.ceil(shots.length / columns),
    tiles = await Promise.all(
      shots.map(async (s, i) => ({
        input: await sharp(s.image)
          .resize(w, h)
          .composite([
            {
              input: Buffer.from(
                `<svg width="${w}" height="22"><rect width="100%" height="100%" fill="#000a"/><text x="6" y="16" font-family="monospace" font-size="13" fill="#fff">${s.name.replaceAll('&', '')}  ${s.cost.drawCalls} dc  ${Math.round(s.cost.triangles! / 1000)}k</text></svg>`,
              ),
              top: 0,
              left: 0,
            },
          ])
          .toBuffer(),
        left: (i % columns) * w,
        top: Math.floor(i / columns) * h,
      })),
    );
  await mkdir(dirname(resolve(out)), { recursive: true });
  await writeFile(
    resolve(out),
    await sharp({
      create: {
        width: columns * w,
        height: rows * h,
        channels: 3,
        background: '#111',
      },
    })
      .composite(tiles)
      .jpeg({ quality: 86 })
      .toBuffer(),
  );
  if (errors.length) process.exitCode = 1;
} finally {
  await close();
}
