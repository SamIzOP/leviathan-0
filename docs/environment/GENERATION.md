# Constraint generation

Wave Function Collapse decides the parts of the city that repeat: the faces of nine service blocks and the skyline. Everything a player navigates by is authored, because its position has to be right rather than plausible.

| System                                    | Grid                 | Rules in                                               |
| ----------------------------------------- | -------------------- | ------------------------------------------------------ |
| Solver                                    | any                  | [solver.ts](../../packages/shared/src/wfc/solver.ts)   |
| Facades of 9 service blocks, 4 faces each | 2–6 bays × 3–6 rows  | [facade.ts](../../packages/shared/src/wfc/facade.ts)   |
| Skyline, 2 rings × 4 sides                | 13–17 plots × 3 rows | [skyline.ts](../../packages/shared/src/wfc/skyline.ts) |
| Block sites and roofs                     | authored list        | [blocks.ts](../../packages/shared/src/arch/blocks.ts)  |

## How a face is solved

1. Each cell starts with every module its district, finish and damage allow.
2. The cell with the fewest choices left is settled first, by weighted choice.
3. The choice removes neighbours that no longer fit: facing sockets must match, `avoid` keeps two of a kind apart, `needs` demands a partner above or below.
4. A cell with nothing left is a contradiction. The solver steps back, bars that choice and goes on.
5. After 200 steps back it starts again with a new sub-seed, at most four times. Then it uses the authored fallback, which is always valid.

One ground bay of every block is fixed as a doorway before solving.

## Determinism

- Integer arithmetic only. The server and every browser build the same city from seed 71017.
- Each face has its own sub-seed made from its name, so changing one leaves the others alone.
- `level.generated` records attempts, contradictions, steps back and a hash per system. All 44 shipped systems solved on the first attempt; none used the fallback.
- Solving happens once, while the level is built. Nothing is solved during play.

## Tests

`tests/district.test.ts` solves 300 problems over 150 seeds and checks every rule, twice for equality. It also forces contradictions with a short-list colouring problem (recovery) and an unsolvable one (fallback).
