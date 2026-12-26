import type { Level } from '../level';
/** Measures whether buildings LOOK different, not whether their names do. Every
 * registered building is reduced to what a player sees at distance: a filled
 * front and side elevation, its real proportions, roof shapes and materials. */
export interface Signature {
  id: string;
  name: string;
  zone: string;
  /** Occupancy of the front and side elevations, GRID x GRID cells each. */
  elevation: number[];
  /** Share of the massing volume by finish and by shape. */
  mix: Record<string, number>;
  /** Width, depth and height in metres. */
  size: [number, number, number];
}
const GRID = 20;
export function signatures(level: Level): Signature[] {
  return level.buildings
    .filter((b) => b.name)
    .map((b) => {
      const parts = (level.solids ?? []).filter((s) => s.owner === b.id),
        lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity],
        axes = ['x', 'y', 'z'] as const;
      for (const p of parts)
        axes.forEach((axis, i) => {
          lo[i] = Math.min(lo[i]!, p.position[axis] - p.size[axis] / 2);
          hi[i] = Math.max(hi[i]!, p.position[axis] + p.size[axis] / 2);
        });
      const span = hi.map((v, i) => Math.max(0.1, v - lo[i]!)),
        elevation = [0, 2].flatMap((axis) => {
          const cells = new Array<number>(GRID * GRID).fill(0);
          for (const p of parts)
            for (let row = 0; row < GRID; row++) {
              const y = lo[1]! + ((row + 0.5) / GRID) * span[1]!,
                t = (y - p.position.y) / p.size.y + 0.5;
              if (t < 0 || t > 1) continue;
              // Pitched and round tops narrow towards the ridge.
              // A ridge runs along the axis in the shape's name.
              const along = p.shape.endsWith(axis ? 'Z' : 'X'),
                narrow =
                  !along && /^(prism|pyramid|taper|vault)/.test(p.shape)
                    ? p.shape.startsWith('vault')
                      ? Math.sqrt(1 - t * t)
                      : p.shape === 'taper'
                        ? 1 - 0.4 * t
                        : 1 - t
                    : 1,
                key = axes[axis]!,
                half = (p.size[key] / 2) * narrow;
              for (let col = 0; col < GRID; col++) {
                const at = lo[axis]! + ((col + 0.5) / GRID) * span[axis]!;
                if (Math.abs(at - p.position[key]) <= half)
                  cells[row * GRID + col] = 1;
              }
            }
          return cells;
        }),
        mix: Record<string, number> = {};
      let total = 0;
      for (const p of parts) {
        const volume = Math.cbrt(p.size.x * p.size.y * p.size.z) ** 2;
        total += volume;
        // Without its direction: a turned building is still the same building.
        const shape = p.shape.replace(/[XZENSW]$/, '');
        for (const key of [`shape:${shape}`, `finish:${p.finish}`])
          mix[key] = (mix[key] ?? 0) + volume;
      }
      for (const key of Object.keys(mix)) mix[key]! /= total || 1;
      return {
        id: b.id,
        name: b.name!,
        zone: b.zone ?? '',
        elevation,
        mix,
        size: [span[0]!, span[2]!, span[1]!],
      };
    });
}
/** Share of the outlines that does not overlap. */
function mismatch(a: number[], b: number[]) {
  const union = a.reduce((n, v, i) => n + (v || b[i] ? 1 : 0), 0),
    shared = a.reduce((n, v, i) => n + (v && b[i] ? 1 : 0), 0);
  return 1 - shared / Math.max(1, union);
}
/** One elevation seen from behind. */
const mirror = (cells: number[]) =>
  cells.map((_, i) => cells[i - 2 * (i % GRID) + GRID - 1]!);
/** 0 = same building, about 1 = nothing in common. Turns and mirroring do not
 * count as differences. */
export function difference(a: Signature, b: Signature) {
  const half = b.elevation.length / 2,
    front = b.elevation.slice(0, half),
    side = b.elevation.slice(half),
    outline = Math.min(
      ...[
        [front, side],
        [side, front],
      ].flatMap(([p, q]) =>
        [p!, mirror(p!)].flatMap((left) =>
          [q!, mirror(q!)].map((right) =>
            mismatch(a.elevation, [...left, ...right]),
          ),
        ),
      ),
    ),
    keys = new Set([...Object.keys(a.mix), ...Object.keys(b.mix)]),
    mix =
      [...keys].reduce(
        (n, k) => n + Math.abs((a.mix[k] ?? 0) - (b.mix[k] ?? 0)),
        0,
      ) / 4,
    // Proportions: height against width, and overall bulk.
    slender = Math.abs(
      Math.log(
        a.size[2] /
          Math.max(a.size[0], a.size[1]) /
          (b.size[2] / Math.max(b.size[0], b.size[1])),
      ),
    ),
    bulk = Math.abs(
      Math.log(
        (a.size[0] * a.size[1] * a.size[2]) /
          (b.size[0] * b.size[1] * b.size[2]),
      ),
    );
  return (
    outline * 0.4 +
    mix * 0.35 +
    Math.min(1, slender) * 0.15 +
    Math.min(1, bulk / 3) * 0.1
  );
}
