import type { Level, Skin } from '../level';
import type { Vec3 } from '../types';
import { type Element, elements, near, point } from './audit';
const CELL = 6,
  key = (p: Vec3) => `${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}`;
/** How deep in front of each flat piece to look, and which share of its face
 * may be covered. Any bar across lettering cuts a letter; a window may stand
 * behind a transom, but no wall course may hide its foot. */
const RULE: Record<string, { depth: number; share: number }> = {
  text: { depth: 0.5, share: 0 },
  window: { depth: 0.12, share: 0.34 },
  decal: { depth: 0.12, share: 0.5 },
};
const ACROSS = [-0.44, -0.33, -0.22, -0.11, 0, 0.11, 0.22, 0.33, 0.44],
  UP = [-0.35, 0, 0.35];
/** Windows, signs and stains drawn behind the wall, plinth or pier that they
 * should sit on. Only box shapes count as cover: they are what they bound. */
export function buriedAudit(level: Level): string[] {
  const all = elements(level),
    first = all.length - (level.skins?.length ?? 0) - hung(level),
    grid = new Map<string, Element[]>();
  all.forEach((e, i) => {
    const skin = level.skins?.[i - first];
    if (skin ? skin.shape !== 'box' : i >= first) return;
    for (
      let x = Math.floor(e.min.x / CELL);
      x <= Math.floor(e.max.x / CELL);
      x++
    )
      for (
        let z = Math.floor(e.min.z / CELL);
        z <= Math.floor(e.max.z / CELL);
        z++
      ) {
        const list = grid.get(`${x},${z}`);
        if (list) list.push(e);
        else grid.set(`${x},${z}`, [e]);
      }
  });
  return (level.skins ?? []).flatMap((s, i) => {
    const rule = RULE[s.finish];
    if (!rule) return [];
    const covers = new Map<string, number>();
    let hidden = 0,
      foot = 0;
    for (const u of ACROSS)
      for (const v of UP) {
        const by = cover(all[first + i]!, s, u, v, rule.depth, grid);
        if (!by) continue;
        hidden++;
        if (v === UP[0]) foot++;
        covers.set(by, (covers.get(by) ?? 0) + 1);
      }
    const share = hidden / (ACROSS.length * UP.length);
    if (
      share <= rule.share &&
      !(s.finish === 'window' && foot === ACROSS.length)
    )
      return [];
    const [by] = [...covers].sort((a, b) => b[1] - a[1])[0]!,
      { x, y, z } = s.position;
    return [
      `${s.zone} | ${s.owner}: ${s.finish} "${s.text ?? s.tile}" ${Math.round(share * 100)}% covered at (${[x, y, z].map((n) => n.toFixed(1)).join(', ')}) by ${by}`,
    ];
  });
}
const hung = (level: Level) =>
  level.decor.filter(
    (d) => d.prop && ['overhead', 'cable'].includes(d.reason ?? ''),
  ).length;
function cover(
  e: Element,
  s: Skin,
  u: number,
  v: number,
  depth: number,
  grid: Map<string, Element[]>,
) {
  for (let out = 0.012; out <= depth; out += 0.04) {
    const p = point(e.m, u, v, out / s.size.z),
      by = grid.get(key(p))?.find((b) => near(b, p, -0.002));
    if (by) return by.id.replace(/#\d+/, '');
  }
}
