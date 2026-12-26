import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
// Tile matching screenshots into one review sheet.
//   npx tsx scripts/contact-sheet.ts <out.jpg> <columns> <dir> [name regex] [dir2]
const [out, columns, dir, pattern = '.', dir2] = process.argv.slice(2);
if (!out || !dir) throw new Error('usage: <out.jpg> <columns> <dir> [regex]');
const W = 800,
  H = 450,
  names = (await readdir(dir))
    .filter((n) => /\.(jpg|png)$/.test(n) && new RegExp(pattern).test(n))
    .sort(),
  // With a second directory, each row pairs the same view from both.
  files = names.flatMap((n) =>
    dir2 ? [`${dir}/${n}`, `${dir2}/${n}`] : [`${dir}/${n}`],
  ),
  cols = dir2 ? 2 : Number(columns);
const tiles = await Promise.all(
  files.map(async (file, i) => ({
    input: await sharp(file)
      .resize(W, H)
      .composite([
        {
          input: Buffer.from(
            `<svg width="${W}" height="26"><rect width="${W}" height="26" fill="#000" opacity=".6"/><text x="8" y="18" font-family="monospace" font-size="15" fill="#fff">${file.replace(/&/g, '&amp;')}</text></svg>`,
          ),
          top: 0,
          left: 0,
        },
      ])
      .jpeg()
      .toBuffer(),
    left: (i % cols) * W,
    top: Math.floor(i / cols) * H,
  })),
);
await sharp({
  create: {
    width: cols * W,
    height: Math.ceil(files.length / cols) * H,
    channels: 3,
    background: '#000',
  },
})
  .composite(tiles)
  .jpeg({ quality: 80 })
  .toFile(out);
console.log(out, files.length);
