import { mkdir, readdir } from 'node:fs/promises';
import sharp from 'sharp';
// Contact and before/after sheets from the fixed-camera captures.
// tsx scripts/graphics-compare.ts <outDir> <dirA> [dirB]
const [out = 'docs/graphics/compare', a = 'docs/graphics/before', b] =
  process.argv.slice(2);
await mkdir(out, { recursive: true });
const label = (text: string) =>
  Buffer.from(
    `<svg width="960" height="28"><rect width="960" height="28" fill="#11171b"/><text x="10" y="20" font-family="monospace" font-size="16" fill="#d3d9db">${text}</text></svg>`,
  );
const files = (await readdir(a)).filter((f) => /^\d\d-.*\.png$/.test(f)).sort();
const cells = files.flatMap((f) =>
  b
    ? [
        { path: `${a}/${f}`, text: `BEFORE ${f}` },
        { path: `${b}/${f}`, text: `AFTER ${f}` },
      ]
    : [{ path: `${a}/${f}`, text: f }],
);
for (let s = 0; s < cells.length; s += 4) {
  const parts = await Promise.all(
    cells.slice(s, s + 4).map(async (c, i) => {
      const left = (i % 2) * 960,
        top = Math.floor(i / 2) * 568;
      return [
        { input: label(c.text), left, top },
        {
          input: await sharp(c.path).resize(960, 540).toBuffer(),
          left,
          top: top + 28,
        },
      ];
    }),
  );
  await sharp({
    create: { width: 1920, height: 1136, channels: 3, background: '#11171b' },
  })
    .composite(parts.flat())
    .jpeg({ quality: 88 })
    .toFile(`${out}/sheet-${String(s / 4 + 1).padStart(2, '0')}.jpg`);
}
console.log(`${Math.ceil(cells.length / 4)} sheets in ${out}`);
