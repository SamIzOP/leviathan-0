import type { Level, Skin } from '../level';
import { type Element, elements, near, point } from './audit';
const CELL = 6;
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
    grid = new Map<string, number[]>();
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
        if (list) list.push(i);
        else grid.set(`${x},${z}`, [i]);
      }
  });
  return (level.skins ?? []).flatMap((s, i) => {
    const rule = RULE[s.finish];
    if (!rule) return [];
    const e = all[first + i]!,
      nearby = inFront(e, s, rule.depth, grid, all);
    if (!nearby.length) return [];
    const covers = new Map<string, number>();
    let hidden = 0,
      foot = 0;
    for (const u of ACROSS)
      for (const v of UP) {
        const by = cover(e, s, u, v, rule.depth, nearby);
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
/** Everything that reaches into the space this piece is looked at through: a
 * handful of boxes, where a whole cell holds hundreds. */
function inFront(
  e: Element,
  s: Skin,
  depth: number,
  grid: Map<string, number[]>,
  all: Element[],
) {
  const corners = [ACROSS[0]!, ACROSS.at(-1)!].flatMap((u) =>
      [UP[0]!, UP.at(-1)!].flatMap((v) =>
        [0, depth].map((out) => point(e.m, u, v, out / s.size.z)),
      ),
    ),
    span = (axis: 'x' | 'y' | 'z') => {
      const at = corners.map((p) => p[axis]);
      return [Math.min(...at), Math.max(...at)] as const;
    },
    [x0, x1] = span('x'),
    [y0, y1] = span('y'),
    [z0, z1] = span('z'),
    found = new Set<number>();
  for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++)
    for (let z = Math.floor(z0 / CELL); z <= Math.floor(z1 / CELL); z++)
      for (const i of grid.get(`${x},${z}`) ?? []) {
        const { min, max } = all[i]!;
        if (
          min.x <= x1 &&
          max.x >= x0 &&
          min.y <= y1 &&
          max.y >= y0 &&
          min.z <= z1 &&
          max.z >= z0
        )
          found.add(i);
      }
  // In level order, so that the piece named as the cover stays the same.
  return [...found].sort((a, b) => a - b).map((i) => all[i]!);
}
function cover(
  e: Element,
  s: Skin,
  u: number,
  v: number,
  depth: number,
  nearby: Element[],
) {
  for (let out = 0.012; out <= depth; out += 0.04) {
    const p = point(e.m, u, v, out / s.size.z),
      by = nearby.find((b) => near(b, p, -0.002));
    if (by) return by.id.replace(/#\d+/, '');
  }
}
