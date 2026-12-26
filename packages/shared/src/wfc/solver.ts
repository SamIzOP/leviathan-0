/** Deterministic, bounded Wave Function Collapse on a small grid. Integer
 * arithmetic only, so every machine arrives at the same arrangement. */
export type Side = 'left' | 'right' | 'up' | 'down';
export const SIDES = ['left', 'right', 'up', 'down'] as const;
const STEP: Record<Side, readonly [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, 1],
  down: [0, -1],
};
const FACING: Record<Side, Side> = {
  left: 'right',
  right: 'left',
  up: 'down',
  down: 'up',
};
export interface Tile {
  id: string;
  weight: number;
  /** Connection sockets: neighbours fit when facing sockets are equal. */
  sockets: Record<Side, string>;
  /** Sides that may lie on the edge of the grid. */
  edges: Partial<Record<Side, boolean>>;
  /** Tiles that may not stand next to this one, on any side. */
  avoid?: readonly string[];
  /** One of these must stand directly on the given side. */
  needs?: Partial<Record<Side, readonly string[]>>;
}
export interface Problem {
  /** Names the system in diagnostics. */
  id: string;
  seed: number;
  cols: number;
  /** Row 0 is the ground. */
  rows: number;
  tiles: readonly Tile[];
  /** Which tiles may stand in a cell at all. */
  allow: (tile: Tile, col: number, row: number) => boolean;
  /** Known-good arrangement, row by row from the ground, if solving fails. */
  fallback: string[][];
  maxBacktracks?: number;
  maxAttempts?: number;
}
export interface Diagnostics {
  id: string;
  seed: number;
  attempts: number;
  collapses: number;
  propagations: number;
  contradictions: number;
  backtracks: number;
  fallback: boolean;
}
export interface Solution {
  /** Tile ids, row by row from the ground. */
  cells: string[][];
  diagnostics: Diagnostics;
}
/** 32-bit integer generator; `below(n)` is exact for every n < 2^21. */
export function integerRandom(seed: number) {
  let state = seed | 0;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  return { next, below: (n: number) => next() % n };
}
/** Independent seed for a named system: changing one never moves another. */
export function subSeed(seed: number, name: string) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < name.length; i++)
    h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h | 0;
}
const fits = (a: Tile, b: Tile, side: Side) =>
  a.sockets[side] === b.sockets[FACING[side]] &&
  !a.avoid?.includes(b.id) &&
  !b.avoid?.includes(a.id) &&
  (!a.needs?.[side] || a.needs[side].includes(b.id)) &&
  (!b.needs?.[FACING[side]] || b.needs[FACING[side]]!.includes(a.id));
/** Every rule an arrangement breaks; the solver and the tests share it. */
export function violations(problem: Problem, cells: string[][]): string[] {
  const { cols, rows, tiles, allow, id } = problem,
    byId = new Map(tiles.map((t) => [t.id, t])),
    errors: string[] = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const tile = byId.get(cells[row]?.[col] ?? '');
      if (!tile) {
        errors.push(`${id} ${col},${row}: no tile`);
        continue;
      }
      if (!allow(tile, col, row))
        errors.push(`${id} ${col},${row}: ${tile.id} is not allowed here`);
      for (const side of SIDES) {
        const c = col + STEP[side][0],
          r = row + STEP[side][1];
        if (c < 0 || r < 0 || c >= cols || r >= rows) {
          if (!tile.edges[side] || tile.needs?.[side])
            errors.push(
              `${id} ${col},${row}: ${tile.id} is open to the ${side}`,
            );
          continue;
        }
        const other = byId.get(cells[r]?.[c] ?? '');
        if (other && !fits(tile, other, side))
          errors.push(
            `${id} ${col},${row}: ${tile.id} does not fit ${other.id} (${side})`,
          );
      }
    }
  return errors;
}
export function solve(problem: Problem): Solution {
  const { cols, rows, tiles, allow, seed } = problem,
    maxBacktracks = problem.maxBacktracks ?? 200,
    maxAttempts = problem.maxAttempts ?? 4,
    count = tiles.length,
    diagnostics: Diagnostics = {
      id: problem.id,
      seed,
      attempts: 0,
      collapses: 0,
      propagations: 0,
      contradictions: 0,
      backtracks: 0,
      fallback: false,
    };
  if (count > 31) throw new Error('A tile set holds at most 31 tiles');
  // partner[side][tile]: bit set of tiles that may stand on that side of it.
  const partner = SIDES.map((side) =>
      tiles.map((a) =>
        tiles.reduce(
          (mask, b, j) => (fits(a, b, side) ? mask | (1 << j) : mask),
          0,
        ),
      ),
    ),
    start: number[] = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++)
      start.push(
        tiles.reduce((mask, t, j) => {
          const inside = SIDES.every((side) => {
            const c = col + STEP[side][0],
              r = row + STEP[side][1];
            return (
              (c >= 0 && r >= 0 && c < cols && r < rows) ||
              (!!t.edges[side] && !t.needs?.[side])
            );
          });
          return inside && allow(t, col, row) ? mask | (1 << j) : mask;
        }, 0),
      );
  const size = (mask: number) => {
    let n = 0;
    for (; mask; mask &= mask - 1) n++;
    return n;
  };
  /** Narrow neighbours until nothing changes; false on a contradiction. */
  const propagate = (domain: number[], queue: number[]) => {
    for (let q = 0; q < queue.length; q++) {
      const cell = queue[q]!,
        col = cell % cols,
        row = (cell - col) / cols;
      for (const [s, side] of SIDES.entries()) {
        const c = col + STEP[side][0],
          r = row + STEP[side][1];
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        let reach = 0;
        for (let j = 0; j < count; j++)
          if ((domain[cell]! >> j) & 1) reach |= partner[s]![j]!;
        const next = r * cols + c,
          narrowed = domain[next]! & reach;
        if (narrowed === domain[next]) continue;
        diagnostics.propagations++;
        domain[next] = narrowed;
        if (!narrowed) {
          diagnostics.contradictions++;
          return false;
        }
        queue.push(next);
      }
    }
    return true;
  };
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    diagnostics.attempts++;
    const random = integerRandom(subSeed(seed, `attempt-${attempt}`)),
      stack: { domain: number[]; cell: number; tile: number }[] = [];
    let domain = [...start],
      spent = 0,
      sound =
        domain.every(Boolean) &&
        propagate(
          domain,
          domain.map((_, i) => i),
        );
    // A grid that is contradictory before any choice stays so on every retry.
    if (!sound) break;
    for (;;) {
      if (!sound) {
        const last = stack.pop();
        if (!last || spent >= maxBacktracks) break;
        spent++;
        diagnostics.backtracks++;
        domain = last.domain;
        domain[last.cell]! &= ~(1 << last.tile);
        sound = !!domain[last.cell] && propagate(domain, [last.cell]);
        continue;
      }
      // Lowest entropy: fewest options left, ties broken by the seed.
      let fewest = 32,
        ties: number[] = [];
      domain.forEach((mask, i) => {
        const n = size(mask);
        if (n < 2 || n > fewest) return;
        if (n < fewest) {
          fewest = n;
          ties = [];
        }
        ties.push(i);
      });
      if (!ties.length) {
        const cells = Array.from({ length: rows }, (_, row) =>
          Array.from(
            { length: cols },
            (_, col) => tiles[31 - Math.clz32(domain[row * cols + col]!)]!.id,
          ),
        );
        return { cells, diagnostics };
      }
      const cell = ties[random.below(ties.length)]!,
        options = tiles.flatMap((t, j) =>
          (domain[cell]! >> j) & 1 ? [[j, t.weight] as const] : [],
        );
      let ticket = random.below(options.reduce((n, [, w]) => n + w, 0)),
        tile = options[0]![0];
      for (const [j, w] of options) {
        tile = j;
        if (ticket < w) break;
        ticket -= w;
      }
      diagnostics.collapses++;
      stack.push({ domain: [...domain], cell, tile });
      domain[cell] = 1 << tile;
      sound = propagate(domain, [cell]);
    }
  }
  diagnostics.fallback = true;
  return { cells: problem.fallback, diagnostics };
}
/** Short stable hash of any JSON-like structure of strings and integers. */
export const fingerprint = (value: unknown) =>
  (subSeed(0, JSON.stringify(value)) >>> 0).toString(16).padStart(8, '0');
