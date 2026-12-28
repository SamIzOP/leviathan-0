import type { Level, Skin } from '../level';
import type { LevelKit } from '../level-kit';
import type { Vec3 } from '../types';
import { Arch, type Face, type Facade } from './builder';
import type { DecalTile, FinishName, WindowTile } from './finishes';
import { skinMatrix } from './matrix';
/** Half the thickness of a room wall: `LevelKit.room` centres it on the bounds. */
const HALF_WALL = 0.3,
  DOOR = { width: 4, height: 3.6 },
  /** How far outside a wall its facade windows may sit. */
  FACADE_DEPTH = 2.6,
  LAMP = 4.4,
  /** Sills above this height cannot be made out from the floor. */
  SILLS = 5,
  DOORS: readonly string[] = ['shutter', 'plankDoor', 'steelDoor', 'void'];
interface Style {
  pier: FinishName;
  dado: FinishName;
  roof: FinishName;
  truss: boolean;
}
const STYLES: Record<string, Style> = {
  entrance: {
    pier: 'brick',
    dado: 'concreteDark',
    roof: 'timber',
    truss: true,
  },
  tenements: {
    pier: 'brickSoot',
    dado: 'concrete',
    roof: 'timber',
    truss: false,
  },
  rail: { pier: 'iron', dado: 'timber', roof: 'steel', truss: true },
  pumps: { pier: 'render', dado: 'steel', roof: 'concrete', truss: false },
  slag: { pier: 'brickSoot', dado: 'concreteDark', roof: 'rust', truss: true },
  hall: { pier: 'steelPale', dado: 'plate', roof: 'steelPale', truss: true },
  core: { pier: 'concrete', dado: 'plate', roof: 'rust', truss: true },
};
interface Opening {
  u: number;
  y: number;
  w: number;
  h: number;
  tile: WindowTile;
}
interface Wall {
  face: Face;
  /** Outward normal of the wall. */
  nx: number;
  nz: number;
  half: number;
  length: number;
  door: boolean;
}
/** What the room walls are dressed around: facade windows, and furniture. */
interface Fixed {
  windows: Skin[];
  furniture: NonNullable<Level['solids']>;
}
/** Whether shelving, a gallery or other furniture stands against this spot. */
const furnished = (fixed: Fixed, p: Vec3, w: number, h: number, wall: Wall) =>
  fixed.furniture.some(({ position: q, size }) => {
    const across = Math.abs((q.x - p.x) * wall.nx + (q.z - p.z) * wall.nz),
      along = Math.abs((q.x - p.x) * wall.nz + (q.z - p.z) * wall.nx),
      reach = Math.abs(wall.nx) ? size : { x: size.z, z: size.x };
    return (
      across < reach.x / 2 + FACADE_DEPTH &&
      along < (reach.z + w) / 2 &&
      Math.abs(q.y - p.y) < (size.y + h) / 2
    );
  });
/** The facade's own windows, seen from inside. Doors stay outside only. */
function windowsOf(
  fixed: Fixed,
  wall: Wall,
  x: number,
  z: number,
  top: number,
) {
  const found: Opening[] = [];
  for (const s of fixed.windows) {
    const dx = s.position.x - x,
      dz = s.position.z - z,
      out = dx * wall.nx + dz * wall.nz - wall.half;
    if (out < 0 || out > FACADE_DEPTH) continue;
    const m = skinMatrix(s),
      facing = (m[2]! * wall.nx + m[10]! * wall.nz) / s.size.z,
      // Along the inner face, whose left and right are the facade's reversed.
      u = dz * wall.nx - dx * wall.nz,
      y = s.position.y - s.size.y / 2;
    if (facing < 0.99) continue;
    if (y < 0.9 || y + s.size.y > top - 0.9) continue;
    if (Math.abs(u) + s.size.x / 2 > wall.length / 2 - 0.8) continue;
    if (
      wall.door &&
      y < DOOR.height + 0.3 &&
      Math.abs(u) < (DOOR.width + s.size.x) / 2 + 0.2
    )
      continue;
    const next = {
      u,
      y,
      w: s.size.x,
      h: s.size.y,
      tile: s.tile as WindowTile,
    };
    if (furnished(fixed, s.position, s.size.x, s.size.y, wall)) continue;
    if (
      !found.some(
        (o) =>
          Math.abs(o.u - u) < (o.w + next.w) / 2 - 0.1 &&
          o.y < y + next.h - 0.1 &&
          y < o.y + o.h - 0.1,
      )
    )
      found.push(next);
  }
  return found;
}
/** Underside of whatever hangs above the lamp: a gallery, or the roof. */
const ceiling = (k: LevelKit, x: number, z: number, top: number) =>
  k.level
    .solids!.filter(
      ({ position: p, size: s }) =>
        Math.abs(p.x - x) < s.x / 2 + 0.5 && Math.abs(p.z - z) < s.z / 2 + 0.5,
    )
    .map(({ position: p, size: s }) => p.y - s.y / 2)
    .filter((y) => y > LAMP + 0.4)
    .reduce((low, y) => Math.min(low, y), top);
/** Render-only fittings for every enterable room: the facade's windows seen from
 * inside, piers, dado, roof structure, pipework, a shaded lamp and floor wear.
 * Runs after the districts and the room furniture, because it reads both. */
export function dressInteriors(k: LevelKit) {
  const fixed: Fixed = {
    windows: k.level.skins!.filter(
      (s) => s.finish === 'window' && s.tile && !DOORS.includes(s.tile),
    ),
    furniture: k.level.solids!.filter(({ id }) =>
      /\/(mezzanine|fitout)/.test(id),
    ),
  };
  for (const room of k.level.rooms ?? []) {
    const { min, max } = room.bounds,
      x = (min.x + max.x) / 2,
      z = (min.z + max.z) / 2,
      w = max.x - min.x,
      d = max.z - min.z,
      top = max.y,
      style = STYLES[room.zone]!,
      a = new Arch(k, `${room.id}/interior`, room.zone, x, z),
      walls: Wall[] = [
        { face: 'left', nx: 1, nz: 0, half: w / 2, length: d, door: false },
        { face: 'right', nx: -1, nz: 0, half: w / 2, length: d, door: false },
        { face: 'back', nx: 0, nz: 1, half: d / 2, length: w, door: true },
        { face: 'front', nx: 0, nz: -1, half: d / 2, length: w, door: true },
      ];
    for (const wall of walls) dressWall(fixed, a, wall, style, x, z, top);
    roof(a, style, w, d, top);
    a.trim('cone', 0, LAMP + 0.05, 0, 0.9, 0.35, 0.9, 'iron', { tier: 2 });
    a.bar([0, LAMP + 0.35, 0], [0, ceiling(k, x, z, top), 0], 0.05, 'iron', {
      tier: 2,
    });
    a.face('back', HALF_WALL - d / 2).text(
      0,
      DOOR.height + 0.5,
      Math.min(9, w * 0.4),
      0.62,
      room.id.replaceAll('-', ' ').toUpperCase(),
    );
    const stains: [number, number, DecalTile][] = [
      [-0.24, 0.2, 'oilA'],
      [0.2, -0.28, 'damp'],
      [0.05, 0.36, 'oilB'],
    ];
    for (const [u, t, tile] of stains)
      if (
        !k.level.solids!.some(
          ({ zone, position: p, size: s }) =>
            zone === room.zone &&
            s.y < 8 &&
            p.y - s.y / 2 < 0.1 &&
            p.y + s.y / 2 > 0.05 &&
            Math.abs(p.x - x - u * w) < s.x / 2 + 1.6 &&
            Math.abs(p.z - z - t * d) < s.z / 2 + 1.3,
        )
      )
        a.stain(u * w, 0, t * d, 5, 4, tile);
  }
}
/** Above the old crane rail the walls used to run up bare: limewash as high as
 * a ladder reached, a rail on corbels, and blocked lights in the free bays. */
function upperWall(
  f: Facade,
  openings: ReturnType<typeof windowsOf>,
  style: Style,
  inner: number,
  bays: number,
  top: number,
) {
  if (top < 9) return;
  const RAIL = 6,
    clear = (u: number, y: number, w: number, h: number) =>
      openings.every(
        (o) =>
          Math.abs(o.u - u) > (o.w + w) / 2 + 0.3 ||
          o.y > y + h + 0.3 ||
          o.y + o.h < y - 0.3,
      ),
    step = inner / bays;
  for (let i = 0; i < bays; i++) {
    const u = ((i + 0.5) / bays - 0.5) * inner;
    if (clear(u, RAIL, step, 0.3)) {
      f.trim(u, RAIL, step, 0.3, 0.2, 'steel', { tier: 2 });
      f.trim(u, RAIL - 0.45, 0.4, 0.45, 0.16, style.pier, { tier: 2 });
    }
    const w = Math.min(2.6, step - 1.2),
      y = Math.min(RAIL + 1.3, top - 3.2);
    if (!clear(u, y, w, 2.4)) continue;
    if (i % 2)
      f.trim(u, y - 0.6, step - 0.7, 3.4, 0.03, 'render', {
        tier: 2,
        tone: 0.8,
      });
    f.window(u, y, w, 2.4, i % 2 ? 'louvre' : 'bricked', {
      tier: 2,
      tone: 1.3,
      out: 0.05,
    });
    f.trim(u, y - 0.18, w + 0.4, 0.18, 0.14, 'trim', { tier: 2 });
    f.trim(u, y + 2.4, w + 0.4, 0.26, 0.1, 'trim', { tier: 2 });
  }
}
function dressWall(
  fixed: Fixed,
  a: Arch,
  wall: Wall,
  style: Style,
  x: number,
  z: number,
  top: number,
) {
  const f = a.face(wall.face, HALF_WALL - wall.half),
    openings = windowsOf(fixed, wall, x, z, top),
    inner = wall.length - HALF_WALL * 2,
    bays = Math.max(2, Math.round(inner / 5));
  for (const o of openings) {
    f.window(o.u, o.y, o.w, o.h, o.tile, { tier: 2, tone: 1.5, out: 0.05 });
    if (o.y < SILLS)
      f.trim(o.u, o.y - 0.16, o.w + 0.3, 0.16, 0.2, 'trim', { tier: 2 });
  }
  for (let i = 0; i <= bays; i++) {
    const u = (i / bays - 0.5) * (inner - 0.5);
    if (wall.door && Math.abs(u) < DOOR.width / 2 + 0.4) continue;
    if (openings.some((o) => Math.abs(o.u - u) < o.w / 2 + 0.3)) continue;
    f.trim(u, 0, 0.5, top, 0.22, style.pier, { tier: 2 });
  }
  const runs = wall.door
    ? [-1, 1].map((s) => [
        (s * (inner + DOOR.width)) / 4,
        (inner - DOOR.width) / 2,
      ])
    : [[0, inner]];
  for (const [u, length] of runs) {
    f.trim(u!, 0, length!, 0.86, 0.05, style.dado, { tier: 2 });
    f.trim(u!, 0.86, length!, 0.07, 0.09, 'iron', { tier: 2 });
  }
  upperWall(f, openings, style, inner, bays, top);
}
function roof(a: Arch, style: Style, w: number, d: number, top: number) {
  // Members cross the short way; purlins tie them together.
  const along = d >= w,
    span = Math.min(w, d) - HALF_WALL * 2,
    run = Math.max(w, d) - HALF_WALL * 2,
    frames = Math.max(2, Math.round(run / 6)),
    at = (s: number, y: number, r: number): [number, number, number] =>
      along ? [s, y, r] : [r, y, s],
    bar = (
      p: [number, number, number],
      q: [number, number, number],
      thick: number,
    ) => a.bar(p, q, thick, style.roof, { tier: 2 });
  for (let i = 0; i < frames; i++) {
    const r = ((i + 0.5) / frames - 0.5) * run;
    if (!style.truss) {
      bar(at(-span / 2, top - 0.3, r), at(span / 2, top - 0.3, r), 0.55);
      for (const s of [-1, 1])
        bar(
          at((s * span) / 2, top - 1.6, r),
          at(s * (span / 2 - 1.3), top - 0.4, r),
          0.3,
        );
      continue;
    }
    const low = top - 1.7,
      panels = Math.max(4, Math.round(span / 4));
    bar(at(-span / 2, low, r), at(span / 2, low, r), 0.2);
    for (let p = 0; p < panels; p++) {
      const from = (p / panels - 0.5) * span,
        to = ((p + 1) / panels - 0.5) * span;
      bar(
        at(from, p % 2 ? low : top - 0.1, r),
        at(to, p % 2 ? top - 0.1 : low, r),
        0.13,
      );
    }
  }
  for (const s of [-0.25, 0, 0.25])
    bar(
      at(s * span, top - 0.1, -run / 2),
      at(s * span, top - 0.1, run / 2),
      0.18,
    );
}
