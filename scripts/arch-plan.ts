/** Top-down plan of one district for placing architecture: reservations in red
 * and orange, existing masses in grey, your owned masses in blue.
 *   npx tsx scripts/arch-plan.ts <zone> <out.jpg> */
import sharp from 'sharp';
import { buildFoundry } from '../packages/shared/src/foundry-redesign';
const [zoneId, out] = process.argv.slice(2),
  level = buildFoundry(),
  zone = level.zones.find((z) => z.id === zoneId);
if (!zone?.bounds || !out) throw new Error('usage: arch-plan <zone> <out.jpg>');
const PAD = 8,
  x0 = zone.bounds.min.x - PAD,
  z0 = zone.bounds.min.z - PAD,
  w = zone.bounds.max.x + PAD - x0,
  d = zone.bounds.max.z + PAD - z0,
  scale = 1500 / Math.max(w, d),
  X = (x: number) => ((x - x0) * scale).toFixed(1),
  Z = (z: number) => ((z - z0) * scale).toFixed(1),
  L = (m: number) => (m * scale).toFixed(1),
  svg: string[] = [];
const text = (x: number, z: number, s: string, size = 11, fill = '#111') =>
  svg.push(
    `<text x="${X(x)}" y="${Z(z)}" font-family="monospace" font-size="${size}" fill="${fill}">${s.replace(/[<&]/g, '')}</text>`,
  );
for (let x = Math.ceil(x0 / 10) * 10; x < x0 + w; x += 10) {
  svg.push(
    `<path d="M${X(x)} 0V${L(d)}" stroke="${x % 50 ? '#ddd' : '#aaa'}"/>`,
  );
  text(x, z0 + 2, String(x));
}
for (let z = Math.ceil(z0 / 10) * 10; z < z0 + d; z += 10) {
  svg.push(
    `<path d="M0 ${Z(z)}H${L(w)}" stroke="${z % 50 ? '#ddd' : '#aaa'}"/>`,
  );
  text(x0 + 0.3, z, String(z));
}
for (const r of level.routes!)
  svg.push(
    `<polyline points="${r.points.map((p) => `${X(p.x)},${Z(p.z)}`).join(' ')}" fill="none" stroke="${r.kind === 'primary' ? '#f66' : r.kind === 'flank' ? '#fa4' : '#fc9'}" stroke-opacity=".55" stroke-width="${L(r.width + 1)}" stroke-linejoin="miter" stroke-linecap="square"/>`,
  );
for (const s of [...level.solids!].sort(
  (a, b) => a.position.y - b.position.y,
)) {
  if (s.prop || /^(ground-|sunken-)|\/dress-|\/tread-/.test(s.id)) continue;
  const mine = s.owner && s.zone === zoneId;
  svg.push(
    `<rect x="${X(s.position.x - s.size.x / 2)}" y="${Z(s.position.z - s.size.z / 2)}" width="${L(s.size.x)}" height="${L(s.size.z)}" fill="${mine ? '#48f' : '#777'}" fill-opacity=".35" stroke="${mine ? '#139' : '#333'}"/>`,
  );
}
for (const m of level.markers!)
  svg.push(
    `<circle cx="${X(m.position.x)}" cy="${Z(m.position.z)}" r="${L(1)}" fill="#c0c"/>`,
  );
for (const s of level.spawns.filter((s) => s.type === 'player'))
  svg.push(
    `<circle cx="${X(s.position.x)}" cy="${Z(s.position.z)}" r="${L(1.5)}" fill="#0a0"/>`,
  );
for (const g of level.gates)
  text(g.position.x + 1, g.position.z, `GATE ${g.id}`, 14, '#a00');
for (const r of level.rooms!)
  text(
    r.bounds.min.x + 1,
    r.bounds.min.z + 4,
    `${r.id} h${r.bounds.max.y}`,
    14,
    '#000',
  );
for (const l of level.landmarks!)
  text(l.position.x, l.position.z, `* ${l.id} ${l.height}`, 14, '#00a');
const seen = new Set<string>();
for (const s of level.solids!) {
  if (
    s.owner ||
    s.prop ||
    s.size.y < 5 ||
    s.size.x * s.size.z < 60 ||
    seen.has(s.id) ||
    /\/|ground-/.test(s.id)
  )
    continue;
  seen.add(s.id);
  text(
    s.position.x,
    s.position.z,
    `${s.id} top ${(s.position.y + s.size.y / 2).toFixed(0)}`,
    11,
    '#444',
  );
}
await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L(w)}" height="${L(d)}"><rect width="100%" height="100%" fill="#fff"/>${svg.join('')}</svg>`,
  ),
)
  .jpeg({ quality: 85 })
  .toFile(out);
