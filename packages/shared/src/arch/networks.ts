import type { Level, Skin } from '../level';
import { v, type LevelKit } from '../level-kit';
import { free, ledgeNear, nearRoute, onGround } from '../foundry-space';
import { Arch } from './builder';
import type { FinishName } from './finishes';
/** Works services that really run from one plant to the next. Each line is
 * routed over the finished district by a deterministic least-cost search, so
 * it bends round buildings, passes walls through sleeves and never enters a
 * playable room or stands a post in a walking route. */
interface Service {
  y: number;
  size: number;
  finish: FinishName;
  shape: 'pipe' | 'tray' | 'rail';
}
export const SERVICES = {
  steam: { y: 8.4, size: 0.62, finish: 'steelPale', shape: 'pipe' },
  water: { y: 6.6, size: 0.7, finish: 'rust', shape: 'pipe' },
  condensate: { y: 5.8, size: 0.36, finish: 'rust', shape: 'pipe' },
  fuel: { y: 9.4, size: 0.9, finish: 'iron', shape: 'pipe' },
  air: { y: 7.5, size: 0.46, finish: 'steel', shape: 'pipe' },
  drainage: { y: 5, size: 0.8, finish: 'concreteDark', shape: 'pipe' },
  control: { y: 10.3, size: 0.4, finish: 'iron', shape: 'tray' },
  power: { y: 11.2, size: 0.6, finish: 'steel', shape: 'tray' },
  tramway: { y: 0, size: 1.1, finish: 'iron', shape: 'rail' },
} as const satisfies Record<string, Service>;
export type ServiceName = keyof typeof SERVICES;
const LINES: readonly [ServiceName, string, string][] = [
  // Water is lifted, filtered, and sent to the boilers.
  ['water', 'vale-pump-house', 'vale-filter-house'],
  ['water', 'vale-pump-house', 'ravel-boiler-house'],
  // Steam drives the blowing engines, then the shops.
  ['steam', 'ravel-boiler-house', 'vesper-blowing-house'],
  ['steam', 'vesper-blowing-house', 'machine-shop'],
  ['steam', 'machine-shop', 'erecting-hall'],
  ['condensate', 'machine-shop', 'vale-cooling-east'],
  // Gas is made, stored and burnt.
  ['fuel', 'gas-producers', 'vale-booster-house'],
  ['fuel', 'gas-producers', 'vesper-cast-house'],
  ['air', 'compressor-house', 'pattern-store'],
  ['air', 'compressor-house', 'branch-offices'],
  ['drainage', 'slag-ash-breaker', 'vale-digesters'],
  ['control', 'vesper-control', 'vesper-stoves'],
  // Power leaves the rectifiers for every district.
  ['power', 'rectifier-station', 'pattern-store'],
  ['power', 'pattern-store', 'compressor-house'],
  ['power', 'compressor-house', 'branch-offices'],
  ['power', 'branch-offices', 'signal-control'],
  ['power', 'signal-control', 'communal-workshop'],
  ['power', 'rectifier-station', 'gas-producers'],
  ['power', 'gas-producers', 'vesper-blowing-house'],
  ['power', 'vesper-blowing-house', 'vesper-control'],
  ['power', 'vesper-control', 'slag-sinter-shed'],
  ['power', 'slag-sinter-shed', 'ravel-gatehouse'],
  // Works tramway: yard to breaker, hall and furnace.
  ['tramway', 'kainos-goods-shed', 'slag-junction-house'],
  ['tramway', 'slag-sinter-shed', 'machine-shop'],
  ['tramway', 'machine-shop', 'vesper-cast-house'],
];
const STEP = 3,
  X0 = -204,
  Z0 = -243,
  COLS = 137,
  ROWS = 110,
  POST_GAP = 9,
  MAX_COST = 1e6;
interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
const worldX = (c: number) => X0 + c * STEP,
  worldZ = (r: number) => Z0 + r * STEP;
/** Outline a line may end in, and how far it goes inside. */
export function terminal(level: Level, id: string): Rect {
  const room = level.rooms!.find((r) => r.id === id);
  if (room) {
    const { min, max } = room.bounds;
    return { x0: min.x, x1: max.x, z0: min.z, z1: max.z };
  }
  const b = level.buildings.find((q) => q.id === id);
  if (!b) throw new Error('Unknown network terminal ' + id);
  // Narrow ranges keep at least one grid cell.
  const inset = Math.min(1.5, (Math.min(b.width, b.depth) - 3.2) / 2);
  return {
    x0: b.x - b.width / 2 + inset,
    x1: b.x + b.width / 2 - inset,
    z0: b.z - b.depth / 2 + inset,
    z1: b.z + b.depth / 2 - inset,
  };
}
export function buildNetworks(k: LevelKit) {
  const { level } = k;
  level.networks = [];
  const fields = new Map<ServiceName, Float64Array>(),
    streets = Array.from({ length: COLS * ROWS }, (_, i) =>
      inStreet(level, worldX(i % COLS), worldZ(Math.floor(i / COLS)), 6),
    ),
    drawn: Drawn[] = [];
  let seen = 0;
  for (const [service, from, to] of LINES) {
    let field = fields.get(service);
    if (!field) {
      // Lines laid so far are in the way of this service too.
      for (; seen < level.skins!.length; seen++) {
        const piece = outline(level.skins![seen]!);
        if (piece) drawn.push(piece);
      }
      field = costs(level, SERVICES[service], streets, drawn);
      fields.set(service, field);
    }
    const a = terminal(level, from),
      b = terminal(level, to),
      cells = route(field, a, b);
    if (!cells) throw new Error(`No ${service} route from ${from} to ${to}`);
    // The next line of this service keeps off this one.
    for (const [c, r] of cells) field[r * COLS + c]! += 12;
    lay(k, service, from, to, straighten(cells, a, b));
  }
}
/** Within `clear` metres of the critical path, or on any other route. */
const inStreet = (level: Level, x: number, z: number, clear: number) =>
  nearRoute(level.criticalPath ?? [], x, z, clear) ||
  level.routes!.some((r) => nearRoute(r.points, x, z, r.width / 2 + 0.7));
const around = (p: { x: number; z: number }, x: number, z: number): Rect => ({
  x0: p.x - x / 2,
  x1: p.x + x / 2,
  z0: p.z - z / 2,
  z1: p.z + z / 2,
});
interface Drawn {
  lo: number;
  hi: number;
  flat: boolean;
  rect: Rect;
}
/** Ground outline and height of a drawn piece, if a line has to respect it:
 * the lowest runs 4.4 m up. */
function outline(skin: Skin): Drawn | undefined {
  const { position: p, size: s, rotation, turn, finish } = skin,
    reach = Math.max(s.x, s.y, s.z),
    half = (rotation?.x ? reach : s.y) / 2;
  if (reach > 40 || p.y + half < 4) return;
  return {
    lo: p.y - half,
    hi: p.y + half,
    flat: finish === 'text' || finish === 'window',
    rect:
      rotation?.x || rotation?.y
        ? around(p, reach * 0.7, reach * 0.7)
        : turn % 2
          ? around(p, s.z, s.x)
          : around(p, s.x, s.z),
  };
}
/** Cost of crossing each grid cell at one service's height. */
function costs(
  level: Level,
  service: Service,
  streets: boolean[],
  drawn: Drawn[],
): Float64Array {
  const field = new Float64Array(COLS * ROWS).fill(1),
    ground = service.shape === 'rail',
    lo = ground ? 0.12 : service.y - 0.6,
    hi = ground ? 3 : service.y + 0.7,
    mark = (rect: Rect, cost: number, margin: number) => {
      const c0 = Math.max(0, Math.ceil((rect.x0 - margin - X0) / STEP)),
        c1 = Math.min(COLS - 1, Math.floor((rect.x1 + margin - X0) / STEP)),
        r0 = Math.max(0, Math.ceil((rect.z0 - margin - Z0) / STEP)),
        r1 = Math.min(ROWS - 1, Math.floor((rect.z1 + margin - Z0) / STEP));
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++)
          field[r * COLS + c] = Math.max(field[r * COLS + c]!, cost);
    };
  for (const { position: p, size: s } of level.solids!)
    if (p.y - s.y / 2 < hi && p.y + s.y / 2 > lo)
      mark(around(p, s.x, s.z), ground ? 400 : 26, 0.9);
    // Headroom over anything that could be a gallery.
    else if (!ground && p.y + s.y / 2 > lo - 3 && p.y < hi && s.y < 1)
      mark(around(p, s.x, s.z), 60, 0.9);
  if (!ground)
    for (const s of drawn)
      if (s.lo < hi && s.hi > lo)
        mark(s.rect, s.flat ? 400 : 9, s.flat ? 1.7 : 0.6);
  // Lines keep to the sides of streets, where their posts can stand.
  if (!ground)
    for (let i = 0; i < field.length; i++) if (streets[i]) field[i]! += 4;
  // Playable rooms are never crossed: services pass round them.
  for (const { bounds } of level.rooms!)
    mark(
      {
        x0: bounds.min.x,
        x1: bounds.max.x,
        z0: bounds.min.z,
        z1: bounds.max.z,
      },
      MAX_COST,
      0.4,
    );
  if (ground) {
    // Only level ground carries track: no yard, pit or slab edge.
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (!onGround(level, worldX(c), worldZ(r)))
          field[r * COLS + c] = MAX_COST;
  }
  return field;
}
const inside = (rect: Rect, x: number, z: number) =>
  x > rect.x0 && x < rect.x1 && z > rect.z0 && z < rect.z1;
const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;
/** Least-cost path between two outlines, with a price on every bend. Prices are
 * whole numbers of at least 1, so states wait in one queue per total cost. Ties
 * go in insertion order: the same field always gives the same line. */
function route(field: Float64Array, a: Rect, b: Rect) {
  const best = new Float64Array(COLS * ROWS * 4).fill(Infinity),
    parent = new Int32Array(COLS * ROWS * 4).fill(-1),
    queues: number[][] = [],
    push = (cost: number, state: number) => {
      while (queues.length <= cost) queues.push([]);
      queues[cost]!.push(state);
    },
    // Cells of the two plants themselves are free: the line starts inside one.
    price = (c: number, r: number) =>
      inside(a, worldX(c), worldZ(r)) || inside(b, worldX(c), worldZ(r))
        ? // …but not through their own name boards.
          field[r * COLS + c]! >= 400 && field[r * COLS + c]! < MAX_COST
          ? 400
          : 1
        : field[r * COLS + c]!;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (inside(a, worldX(c), worldZ(r)))
        for (let d = 0; d < 4; d++) {
          const s = (r * COLS + c) * 4 + d;
          best[s] = price(c, r);
          push(best[s], s);
        }
  for (let cost = 0; cost < queues.length; cost++)
    for (const state of queues[cost]!) {
      if (cost > best[state]!) continue;
      const cell = state >> 2,
        c = cell % COLS,
        r = (cell - c) / COLS;
      if (inside(b, worldX(c), worldZ(r))) {
        const cells: [number, number][] = [];
        for (let s = state; s >= 0; s = parent[s]!) {
          const at = s >> 2,
            last = cells.at(-1),
            next: [number, number] = [at % COLS, Math.floor(at / COLS)];
          if (!last || last[0] !== next[0] || last[1] !== next[1])
            cells.push(next);
        }
        return cells.reverse();
      }
      for (let d = 0; d < 4; d++) {
        const nc = c + DIRS[d]![0],
          nr = r + DIRS[d]![1];
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const p = price(nc, nr);
        if (p >= MAX_COST) continue;
        const total = cost + p + (d === (state & 3) ? 0 : 5),
          s = (nr * COLS + nc) * 4 + d;
        if (total >= best[s]!) continue;
        best[s] = total;
        parent[s] = state;
        push(total, s);
      }
    }
  return null;
}
/** Corner points only, cut back to where the line leaves each plant. */
function straighten(cells: [number, number][], a: Rect, b: Rect) {
  const points = cells.map(([c, r]) => [worldX(c), worldZ(r)] as const);
  let from = 0,
    to = points.length - 1;
  while (from < to - 1 && inside(a, ...points[from + 1]!)) from++;
  while (to > from + 1 && inside(b, ...points[to - 1]!)) to--;
  const cut = (
      p: readonly [number, number],
      q: readonly [number, number],
      rect: Rect,
    ): [number, number] =>
      p[1] === q[1]
        ? [q[0] > p[0] ? rect.x1 : rect.x0, p[1]]
        : [p[0], q[1] > p[1] ? rect.z1 : rect.z0],
    line = points.slice(from, to + 1),
    ends: (readonly [number, number])[] = [
      cut(line[0]!, line[1]!, a),
      ...line.slice(1, -1),
      cut(line.at(-1)!, line.at(-2)!, b),
    ];
  return ends.filter((p, i) => {
    const u = ends[i - 1],
      w = ends[i + 1];
    return !u || !w || !((u[0] === p[0]) === (p[0] === w[0]));
  });
}
const flats = new WeakMap<Level, Map<string, Skin[]>>();
/** Signs, windows and stains a post could stand in front of. */
function flatsNear(level: Level, x: number, z: number): Skin[] {
  const key = (u: number, w: number) =>
    `${Math.floor(u / 6)},${Math.floor(w / 6)}`;
  let index = flats.get(level);
  if (!index) {
    flats.set(level, (index = new Map()));
    for (const s of level.skins!)
      if (/^(decal|text|window)$/.test(s.finish) && s.size.x < 6)
        for (const u of [-3, 3])
          for (const w of [-3, 3]) {
            const at = key(s.position.x + u, s.position.z + w),
              list = index.get(at);
            if (list) list.push(s);
            else index.set(at, [s]);
          }
  }
  return index.get(key(x, z)) ?? [];
}
/** Height of a post that can stand here, or 0. It needs solid ground, nothing
 * overhead and a place outside every route. Where its head would be a step up
 * for a climber it carries on past the line as a mast. */
function postHeight(level: Level, x: number, z: number, top: number): number {
  if (!onGround(level, x, z, 0.5)) return 0;
  if (inStreet(level, x, z, 4.6)) return 0;
  // Keep doorways of the playable rooms open.
  if (
    level.rooms!.some(
      ({ bounds: b }) =>
        x > b.min.x - 3 &&
        x < b.max.x + 3 &&
        z > b.min.z - 3 &&
        z < b.max.z + 3,
    )
  )
    return 0;
  if (!free(x, z, 0.6, level, top + 0.8)) return 0;
  if (
    flatsNear(level, x, z).some(
      ({ position: p, size: s }) =>
        Math.hypot(p.x - x, p.z - z) < Math.max(s.x, s.y) / 2 + 0.4,
    )
  )
    return 0;
  for (const extra of [0, 3, 6, 9])
    if (
      !ledgeNear(x, z, top + extra, level, extra > 6 ? 15 : 11) &&
      (!extra || free(x, z, 0.6, level, top + extra))
    )
      return top + extra;
  return 0;
}
/** Signed distance to a wall face that can hold a bracket, or 0. */
function wallBeside(
  strip: NonNullable<Level['solids']>,
  x: number,
  z: number,
  y: number,
  alongX: boolean,
) {
  let best = 0;
  for (const { position: p, size: s, prop } of strip) {
    if (prop || Math.min(s.x, s.z) < 0.5) continue;
    if (p.y - s.y / 2 > y - 1.5 || p.y + s.y / 2 < y + 0.2) continue;
    const [d, half, off, wide] = alongX
      ? [p.z - z, s.z / 2, p.x - x, s.x / 2]
      : [p.x - x, s.x / 2, p.z - z, s.z / 2];
    if (Math.abs(off) > wide - 0.2) continue;
    const face = d - Math.sign(d) * half;
    if (face * d <= 0 || Math.abs(face) > 4.5) continue;
    if (!best || Math.abs(face) < Math.abs(best)) best = face;
  }
  return best;
}
/** Draw one line and record it. */
function lay(
  k: LevelKit,
  name: ServiceName,
  from: string,
  to: string,
  points: (readonly [number, number])[],
) {
  const { level } = k,
    service: Service = SERVICES[name],
    { y, size, finish, shape } = service,
    id = `network/${name}/${from}-${to}`,
    district = (x: number, z: number) =>
      level.zones.find(
        ({ bounds: b }) =>
          !!b && x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z,
      )?.id ?? 'entrance',
    arch = new Map<string, Arch>(),
    at = (x: number, z: number) => {
      const zone = district(x, z);
      let a = arch.get(zone);
      if (!a) arch.set(zone, (a = new Arch(k, id, zone, 0, 0)));
      return a;
    },
    supports: { x: number; z: number }[] = [];
  let length = 0,
    since = POST_GAP / 2,
    span = 0,
    maxSpan = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]!,
      [bx, bz] = points[i]!,
      run = Math.hypot(bx - ax, bz - az),
      ux = (bx - ax) / run,
      uz = (bz - az) / run,
      alongX = ux !== 0;
    length += run;
    // Split at district borders so each part streams with its own district.
    const cuts = [0];
    for (let t = STEP; t < run; t += STEP)
      if (
        district(ax + ux * t, az + uz * t) !==
        district(ax + ux * cuts.at(-1)!, az + uz * cuts.at(-1)!)
      )
        cuts.push(t);
    cuts.push(run);
    for (let j = 1; j < cuts.length; j++) {
      const mid = (cuts[j - 1]! + cuts[j]!) / 2,
        part = cuts[j]! - cuts[j - 1]!,
        a = at(ax + ux * mid, az + uz * mid),
        x = ax + ux * mid,
        z = az + uz * mid;
      if (shape === 'pipe')
        a.trim(
          alongX ? 'cylinderX' : 'cylinderZ',
          x,
          y - size / 2,
          z,
          alongX ? part : size,
          size,
          alongX ? size : part,
          finish,
          { tier: 0 },
        );
      else if (shape === 'tray') {
        const box = (o: number, h: number, w: number, f: FinishName, up = 0) =>
          a.trim(
            'box',
            x + (alongX ? 0 : o),
            y + up,
            z + (alongX ? o : 0),
            alongX ? part : w,
            h,
            alongX ? w : part,
            f,
            { tier: up ? 2 : 0 },
          );
        box(0, 0.12, size, finish);
        for (const o of [-size / 4, size / 4]) box(o, 0.1, 0.1, 'iron', 0.12);
      } else
        for (const o of [-size / 2, size / 2])
          a.trim(
            'box',
            x + (alongX ? 0 : o),
            0,
            z + (alongX ? o : 0),
            alongX ? part : 0.09,
            0.05,
            alongX ? 0.09 : part,
            finish,
            { tier: 1 },
          );
    }
    if (shape === 'pipe' && i < points.length - 1)
      at(bx, bz).trim(
        'box',
        bx,
        y - size * 0.62,
        bz,
        size * 1.24,
        size * 1.24,
        size * 1.24,
        'iron',
        { tier: 1 },
      );
    if (shape === 'rail') continue;
    // Only what stands within a bracket's reach of this stretch matters to it.
    const strip = level.solids!.filter(
        ({ position: p, size: s }) =>
          Math.abs(p.x - (ax + bx) / 2) < (s.x + Math.abs(bx - ax)) / 2 + 5 &&
          Math.abs(p.z - (az + bz) / 2) < (s.z + Math.abs(bz - az)) / 2 + 5,
      ),
      // Sleeves where the line passes a wall.
      walls = strip.filter(
        ({ position: p, size: s }) =>
          p.y - s.y / 2 < y - 0.3 &&
          p.y + s.y / 2 > y + 0.3 &&
          Math.min(s.x, s.z) > 0.25 &&
          (alongX
            ? Math.abs(p.z - az) < s.z / 2 &&
              p.x + s.x / 2 > Math.min(ax, bx) &&
              p.x - s.x / 2 < Math.max(ax, bx)
            : Math.abs(p.x - ax) < s.x / 2 &&
              p.z + s.z / 2 > Math.min(az, bz) &&
              p.z - s.z / 2 < Math.max(az, bz)),
      ),
      line = alongX ? 'x' : 'z',
      within = (t: number) =>
        walls.some(
          (s) => Math.abs(s.position[line] - t) < s.size[line] / 2 - 0.01,
        );
    for (const s of walls)
      for (const side of [-1, 1]) {
        const t = s.position[line] + (side * s.size[line]) / 2,
          u = (t - (alongX ? ax : az)) * (alongX ? ux : uz);
        if (u < 0 || u > run || within(t + side * 0.05)) continue;
        const [x, z] = alongX ? [t, az] : [ax, t];
        at(x, z).trim(
          'box',
          x,
          y - size * 0.75,
          z,
          alongX ? 0.24 : size * 1.5,
          size * 1.5,
          alongX ? size * 1.5 : 0.24,
          'iron',
          { tier: 1 },
        );
      }
    /** Long crossings are stiffened by a trussed chord under the line. */
    const truss = (t0: number, t1: number) => {
      const foot = y - (shape === 'tray' ? 0 : size / 2),
        drop = 1.1,
        p = (t: number, h: number): [number, number, number] => [
          ax + ux * t,
          h,
          az + uz * t,
        ],
        n = Math.max(2, Math.round((t1 - t0) / 5)),
        a = at(ax + (ux * (t0 + t1)) / 2, az + (uz * (t0 + t1)) / 2);
      a.bar(p(t0 + 1.5, foot - drop), p(t1 - 1.5, foot - drop), 0.16, 'iron', {
        tier: 0,
      });
      for (let i = 0; i <= n; i++) {
        const t = t0 + 1.5 + ((t1 - t0 - 3) * i) / n;
        a.bar(p(t, foot - drop), p(t, foot), 0.1, 'iron');
        if (i < n)
          a.bar(
            p(t, foot - (i % 2 ? drop : 0)),
            p(t + (t1 - t0 - 3) / n, foot - (i % 2 ? 0 : drop)),
            0.09,
            'iron',
            { tier: 2 },
          );
      }
    };
    let held = 0;
    // Posts, or the walls themselves, carry the line.
    for (let t = 0; t <= run; t += STEP / 2) {
      const x = ax + ux * t,
        z = az + uz * t;
      if (within(alongX ? x : z)) {
        if (t - held > 18) truss(held, t);
        held = t;
        span = 0;
        since = POST_GAP / 2;
        continue;
      }
      since += STEP / 2;
      span += STEP / 2;
      maxSpan = Math.max(maxSpan, span);
      if (since < POST_GAP) continue;
      const top = y - (shape === 'tray' ? 0 : size / 2),
        a = at(x, z),
        side = (o: number): [number, number] =>
          alongX ? [x, z + o] : [x + o, z],
        height = (o: number) => postHeight(level, ...side(o), top - 0.16);
      // Under the line if there is room, else beside it, else a frame across
      // the street, else a bracket from the nearest wall.
      const post = [0, 1.5, -1.5, 3, -3].find((o) => height(o)),
        feet =
          post === undefined
            ? [-1, 1].map((s) => [4.5, 6, 7.5, 9].find((o) => height(s * o)))
            : [],
        carriers =
          post !== undefined
            ? [post]
            : feet[0] && feet[1]
              ? [-feet[0], feet[1]]
              : [],
        wall = carriers.length ? 0 : wallBeside(strip, x, z, y, alongX);
      if (!carriers.length && !wall) continue;
      for (const o of carriers) {
        const [px, pz] = side(o);
        // Numbered by hand: a line has one frame per district it crosses.
        a.box(
          `post-${supports.length}`,
          px,
          0,
          pz,
          0.26,
          height(o),
          0.26,
          'steel',
        );
        a.trim('box', px, 0, pz, 0.6, 0.18, 0.6, 'concrete', { tier: 2 });
        supports.push({ x: px, z: pz });
      }
      const ends = [0, wall, ...carriers],
        lo = Math.min(...ends) - (wall < 0 ? 0.1 : size / 2 + 0.2),
        hi = Math.max(...ends) + (wall > 0 ? 0.1 : size / 2 + 0.2),
        [mx, mz] = side((lo + hi) / 2);
      a.trim(
        'box',
        mx,
        top - 0.2,
        mz,
        alongX ? 0.24 : hi - lo,
        0.2,
        alongX ? hi - lo : 0.24,
        'iron',
        { tier: hi - lo > 2 ? 1 : 2 },
      );
      if (wall) {
        const [px, pz] = side(wall),
          [qx, qz] = side(wall * 0.2);
        a.bar([px, top - 1.3, pz], [qx, top - 0.1, qz], 0.12, 'iron', {
          tier: 2,
        });
        supports.push({ x: px, z: pz });
      }
      if (t - held > 18) truss(held, t);
      held = t;
      since = span = 0;
    }
  }
  level.networks!.push({
    id,
    service: name,
    from,
    to,
    length,
    maxSpan,
    points: points.map(([x, z]) => v(x, y, z)),
    supports: supports.map(({ x, z }) => v(x, 0, z)),
  });
}
