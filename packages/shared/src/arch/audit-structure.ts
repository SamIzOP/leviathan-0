import type { Level } from '../level';
import { free, nearRoute } from '../foundry-space';
import { terminal } from './networks';
type Solid = NonNullable<Level['solids']>[number];
const top = (s: Solid) => s.position.y + s.size.y / 2,
  bottom = (s: Solid) => s.position.y - s.size.y / 2;
/** Longest trussed crossing a service may make between two supports. */
const MAX_SPAN = 55,
  HEADROOM = 3.4;
/** Every service line must start and end in a plant, run in unbroken straight
 * legs, keep its headroom and be held up; each service is one system. */
export function networkAudit(level: Level): string[] {
  const errors: string[] = [],
    systems = new Map<string, Map<string, string>>();
  for (const n of level.networks ?? []) {
    const first = n.points[0]!,
      last = n.points.at(-1)!,
      ground = first.y === 0;
    for (const [id, p] of [
      [n.from, first],
      [n.to, last],
    ] as const) {
      const r = terminal(level, id);
      if (
        p.x < r.x0 - 0.1 ||
        p.x > r.x1 + 0.1 ||
        p.z < r.z0 - 0.1 ||
        p.z > r.z1 + 0.1
      )
        errors.push(`${n.id}: ends ${p.x}, ${p.z} outside ${id}`);
    }
    n.points.forEach((p, i) => {
      const q = n.points[i - 1];
      if (q && Math.abs(q.x - p.x) > 0.01 && Math.abs(q.z - p.z) > 0.01)
        errors.push(`${n.id}: leg ${i} is broken`);
    });
    if (!ground && first.y < HEADROOM) errors.push(`${n.id}: too low`);
    if (n.maxSpan > MAX_SPAN)
      errors.push(`${n.id}: ${n.maxSpan} m without a support`);
    const links = systems.get(n.service) ?? new Map<string, string>();
    systems.set(n.service, links);
    const root = (id: string): string => {
      const up = links.get(id) ?? id;
      return up === id ? id : root(up);
    };
    links.set(n.from, links.get(n.from) ?? n.from);
    links.set(n.to, links.get(n.to) ?? n.to);
    links.set(root(n.from), root(n.to));
  }
  for (const [service, links] of systems) {
    const roots = [...links].filter(([id, up]) => id === up).length;
    // The tramway is two lines: ash to the yard, castings to the furnace.
    if (roots > (service === 'tramway' ? 2 : 1))
      errors.push(`${service}: ${roots} separate systems`);
  }
  return errors;
}
/** Solids by 6 m cell, for "what is next to this" questions. */
function index(level: Level) {
  const cells = new Map<string, Solid[]>(),
    key = (x: number, z: number) => `${Math.floor(x / 6)},${Math.floor(z / 6)}`;
  for (const s of level.solids!)
    for (
      let x = Math.floor((s.position.x - s.size.x / 2) / 6);
      x <= Math.floor((s.position.x + s.size.x / 2) / 6);
      x++
    )
      for (
        let z = Math.floor((s.position.z - s.size.z / 2) / 6);
        z <= Math.floor((s.position.z + s.size.z / 2) / 6);
        z++
      ) {
        const list = cells.get(`${x},${z}`);
        if (list) list.push(s);
        else cells.set(`${x},${z}`, [s]);
      }
  return (x: number, z: number, slack = 0.05) =>
    (cells.get(key(x, z)) ?? []).filter(
      (s) =>
        Math.abs(s.position.x - x) <= s.size.x / 2 + slack &&
        Math.abs(s.position.z - z) <= s.size.z / 2 + slack,
    );
}
/** Both ends of every flight must meet something to stand on. */
export function stairAudit(level: Level): {
  flights: number;
  errors: string[];
} {
  const flights = new Map<string, Solid[]>(),
    at = index(level),
    errors: string[] = [];
  for (const s of level.solids!) {
    const flight = s.id.match(/^(.+)\/tread-\d+$/)?.[1];
    if (flight) flights.set(flight, [...(flights.get(flight) ?? []), s]);
  }
  for (const [id, treads] of flights) {
    treads.sort((a, b) => top(a) - top(b));
    const low = treads[0]!,
      high = treads.at(-1)!,
      n = Math.max(1, treads.length - 1),
      step = {
        x: (high.position.x - low.position.x) / n,
        z: (high.position.z - low.position.z) / n,
      };
    for (const [name, tread, dir, y] of [
      ['foot', low, -1, bottom(low)],
      ['head', high, 1, top(high)],
    ] as const) {
      const x = tread.position.x + step.x * dir * 1.6,
        z = tread.position.z + step.z * dir * 1.6;
      if (
        !at(x, z).some(
          (s) => !treads.includes(s) && Math.abs(top(s) - y) < 0.36,
        )
      )
        errors.push(
          `${id}: no landing at its ${name} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`,
        );
    }
  }
  return { flights: flights.size, errors };
}
/** Both ends of every bridge must bear on something. */
export function bridgeAudit(level: Level): {
  bridges: number;
  errors: string[];
} {
  const at = index(level),
    errors: string[] = [];
  let bridges = 0;
  for (const s of level.solids!) {
    if (!/(^|[/-])bridge(-\d+)?$/.test(s.id)) continue;
    const alongX = s.size.x > s.size.z,
      half = (alongX ? s.size.x : s.size.z) / 2;
    if (half < 1.5) continue;
    bridges++;
    for (const dir of [-1, 1]) {
      const bearing = [-0.4, 0.3, 1, 2].some((back) =>
        [-0.4, 0, 0.4].some((side) => {
          const along = dir * (half - back),
            across = side * (alongX ? s.size.z : s.size.x),
            x = s.position.x + (alongX ? along : across),
            z = s.position.z + (alongX ? across : along);
          return at(x, z).some(
            // Girders hang up to half a metre below the deck they carry.
            (o) => o !== s && top(o) > bottom(s) - 0.5 && bottom(o) < bottom(s),
          );
        }),
      );
      if (!bearing) errors.push(`${s.id}: end ${dir} rests on nothing`);
    }
  }
  return { bridges, errors };
}
/** Every named building stands on the ground and carries a roof over it. */
export function buildingAudit(level: Level): string[] {
  return level.buildings
    .filter((b) => b.name)
    .flatMap((b) => {
      const own = level.solids!.filter((s) => s.id.startsWith(b.id + '/'));
      if (!own.length) return [`${b.id}: no masses`];
      return own.some((s) => bottom(s) < 0.1)
        ? []
        : [`${b.id}: does not reach the ground`];
    });
}
export interface Density {
  walkable: number;
  substantial: number;
  secondary: number;
  decor: number;
  stories: number;
  per100: number;
}
/** Dressing by walkable ground. Walls, posts and buildings are not dressing. */
export function density(level: Level, zone: string): Density {
  const b = level.zones.find((z) => z.id === zone)!.bounds!,
    STEP = 1.5;
  let cells = 0;
  for (let x = b.min.x + 0.75; x < b.max.x; x += STEP)
    for (let z = b.min.z + 0.75; z < b.max.z; z += STEP)
      if (free(x, z, 0.36, level, 1.8)) cells++;
  const props = level.solids!.filter((s) => s.zone === zone && s.prop),
    big = props.filter(
      (s) => Math.max(s.size.x, s.size.z) >= 1.5 || s.size.y >= 1.4,
    ).length,
    walkable = Math.round(cells * STEP * STEP),
    furniture = level.solids!.filter(
      (s) =>
        s.zone === zone &&
        !s.prop &&
        /\/fitout$|^(story|pit)\//.test(s.owner ?? ''),
    ).length,
    secondary = props.length - big + furniture;
  return {
    walkable,
    substantial: big,
    secondary,
    decor:
      level.decor.filter((d) => d.zone === zone).length +
      level.skins!.filter(
        (s) => s.zone === zone && s.finish === 'decal' && s.position.y < 0.1,
      ).length,
    stories: (level.stories ?? []).filter((s) => s.zone === zone).length,
    per100: ((big + secondary) / walkable) * 100,
  };
}
export interface Sightline {
  length: number;
  from: [number, number];
  to: [number, number];
}
/** Whether a view looks down a street: at least 60% of it runs inside reserved
 * lanes, where nothing may stand. Other long views are gaps to close. */
export function alongStreet(level: Level, { length, from, to }: Sightline) {
  // Dressing keeps the same metre clear beside every lane.
  const MARGIN = 1,
    steps = Math.ceil(length);
  let inside = 0;
  for (let i = 0; i < steps; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / steps,
      z = from[1] + ((to[1] - from[1]) * i) / steps;
    if (
      level.routes!.some((r) => nearRoute(r.points, x, z, r.width / 2 + MARGIN))
    )
      inside++;
  }
  return inside / steps >= 0.6;
}
/** Longest unbroken views at eye height over walkable ground, per district.
 * A view that leaves the district through a gate is cut at the gate. */
export function sightlines(level: Level, zone: string): Sightline[] {
  const b = level.zones.find((z) => z.id === zone)!.bounds!,
    W = Math.ceil(b.max.x - b.min.x),
    D = Math.ceil(b.max.z - b.min.z),
    wall = new Uint8Array(W * D),
    EYE = 1.65;
  for (const c of level.colliders) {
    if (c.min.y > EYE || c.max.y < EYE) continue;
    const x0 = Math.max(0, Math.round(c.min.x - b.min.x)),
      x1 = Math.min(W, Math.max(x0 + 1, Math.round(c.max.x - b.min.x))),
      z0 = Math.max(0, Math.round(c.min.z - b.min.z)),
      z1 = Math.min(D, Math.max(z0 + 1, Math.round(c.max.z - b.min.z)));
    for (let z = z0; z < z1; z++) wall.fill(1, z * W + x0, z * W + x1);
  }
  const found: Sightline[] = [],
    RAYS = 48;
  for (let x = 2; x < W; x += 6)
    for (let z = 2; z < D; z += 6) {
      if (!free(b.min.x + x, b.min.z + z, 0.5, level, 1.8)) continue;
      for (let i = 0; i < RAYS; i++) {
        const dx = Math.cos((i * Math.PI * 2) / RAYS),
          dz = Math.sin((i * Math.PI * 2) / RAYS);
        let t = 0;
        for (; ; t++) {
          const u = Math.floor(x + dx * t),
            w = Math.floor(z + dz * t);
          if (u < 0 || w < 0 || u >= W || w >= D || wall[w * W + u]) break;
        }
        found.push({
          length: t,
          from: [b.min.x + x, b.min.z + z],
          to: [
            Math.round(b.min.x + x + dx * t),
            Math.round(b.min.z + z + dz * t),
          ],
        });
      }
    }
  return found.sort((p, q) => q.length - p.length);
}
