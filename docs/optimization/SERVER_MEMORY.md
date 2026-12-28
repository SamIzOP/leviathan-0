# Server memory

A freshly started server failed the 100 MB growth limit of `scripts/bots.ts` within three minutes. It now passes that run with about 75 MB to spare. The script, its limit and its sampling are unchanged.

**A ten-minute run still needs one V8 option.** Without it the server passes the limit at three minutes but fails it at ten (+106 MB); with `--max-semi-space-size=16` it stays at +25 MB. See [Long runs](#long-runs).

## Results

Eight bots, 181 s, `--chaos --lag 150 --loss 3`, each row its own new server process. "Before" is commit `3796a91`; before and after ran side by side. Growth is last minus first sample, as the script computes it. Every run had 25 reconnects and no divergent snapshot.

| Run                  | Before: RSS, growth  | After: RSS, growth  |
| -------------------- | -------------------- | ------------------- |
| Production bundle 1  | 123 → 243, +121 FAIL | 100 → 126, +26 pass |
| Production bundle 2  | 123 → 258, +134 FAIL | 101 → 123, +22 pass |
| Production bundle 3  | 124 → 239, +116 FAIL | 101 → 123, +22 pass |
| Production bundle 4  | 123 → 246, +123 FAIL | 101 → 124, +22 pass |
| … same process again | 247 → 259, +12 pass  | 124 → 149, +25 pass |
| Development entry 1  | 142 → 318, +176 FAIL | 124 → 149, +25 pass |
| Development entry 2  | 134 → 311, +177 FAIL | 110 → 134, +25 pass |
| Development entry 3  | 135 → 297, +163 FAIL | 109 → 136, +27 pass |

RSS in MiB. The script waits 12 s before the bots connect, because an idle server gives start-up memory back to the system. That makes the first sample as low as it can be, so it is the hardest version of the check. Bots that connect immediately would start near 267 MiB and hide the problem.

## Long runs

600 s, the script's default length, 85 reconnects, one fresh production server each:

| After the changes          | RSS, growth         | Young generation at the end |
| -------------------------- | ------------------- | --------------------------- |
| No option                  | 97 → 203, +106 FAIL | 128 MiB                     |
| `--max-semi-space-size=16` | 98 → 123, +25 pass  | 32 MiB                      |

The live heap after a forced collection was the same in both, 24 to 25 MiB. The changes below made the growth about eleven times slower (128 MiB reached after 551 s instead of 50 s); they cannot stop it, because V8 enlarges the young generation for any program that runs long enough, up to a maximum of 128 MiB on this Node version. The option lowers that maximum. It costs nothing measurable here (step mean 0.166 ms with it, 0.174 ms without) and also lowers start-up from 266 to 177 MiB. The development command sets it; `npm start` sets it too. **The Docker image does not**: its command starts Node without the option and was left as it is, so a container behaves like the first row and passes the limit after about ten minutes of play.

## Cause

Not a leak. After a forced collection the live heap of the old server was 46.4 MiB at 90 s and 46.6 MiB at 120 s. What grew was V8's young generation, the space for new objects: 1, 8, 16, 32, 64, then 128 MiB. V8 doubles it when enough objects survive its small collections, and never needs to shrink it while the server is busy.

It grew because of garbage: 34 MB/s with eight players.

| Source (30 s allocation profile)                      | Before    | After     |
| ----------------------------------------------------- | --------- | --------- |
| Checking client messages with the schema              | 19.6 MB/s | 0.7 MB/s  |
| Simulation step (movement, collision queries, combat) | 10.0 MB/s | 7.2 MB/s  |
| Everything else (sockets, buffers, snapshots)         | 4.5 MB/s  | 4.1 MB/s  |
| **Total**                                             | 34.1 MB/s | 12.0 MB/s |
| Objects that outlived a small collection              | 1.9 MB/s  | 0.1 MB/s  |

Clients send their last 12 inputs with every input, 60 times a second, and the schema built several objects for each one. That was 58% of the garbage and 80% of the survivors.

## Where the memory is

| Item                                          | Size           | Kind                                                     |
| --------------------------------------------- | -------------- | -------------------------------------------------------- |
| Modules and levels before the change          | 49 MiB live    | initialisation                                           |
| … of which only the client draws              | 21.6 MiB       | unnecessary; dropped (skins 14.8, solids 4.3, decor 2.4) |
| Collision index                               | 1.1 MiB        | cache, one per level, shared by all rooms                |
| Lobby room with one player                    | 2.7 KiB        | per room                                                 |
| Each further player                           | 1.4 KiB        | per player                                               |
| Combat state of a room that just started      | 10 KiB         | per room; holds no copy of the level                     |
| Playing room with full history, compiled code | 0.7 MiB        | mostly code V8 compiles once                             |
| External and array buffers                    | 7 MiB, 0.3 MiB | steady                                                   |
| RSS while the level is built                  | about 267 MiB  | short; released after some idle seconds                  |

## Changes

- `packages/server/src/decode.ts`: ordinary input batches are checked by hand without building objects. Anything unusual still goes to the shared schema, which alone decides what is refused.
- `Game.sendSnapshots`: the world is encoded once per room, and each player's own state is appended. The bytes are the same as before.
- `spatial-grid.ts`: a query allocates only its result. Same boxes, same order, about four times faster (2.3 → 0.55 µs). The client uses it too.
- `dropVisuals()` in `level.ts`: called once by `index.ts` before the first room. It forgets the arrays only the client draws. Colliders, spawns, markers, rooms and zones stay the same objects.
- Real but small leaks closed: the development bots' target map never shrank, and a room kept burn, fire-rate and dummy records of players and robots that were gone. These are now removed once a second. A disconnected player who may still resume keeps theirs.
- An abandoned room drops its combat state at once and is no longer simulated. Its code still expires after the grace time.

## Rooms, sessions and reconnects

Twelve cycles of create, eight players, play, four reconnects, half leave and half vanish, room destroyed: live heap with no room was 27.06 MiB after cycle 2 and 27.25 MiB after cycle 12. A 52-cycle run ended at 26.99 MiB. Comparing heap snapshots at cycles 10 and 50, everything that grew was compiled code (0.23 MB); no player, room, socket or timer object was left. The number of open handles and timers was the same after every cycle.

## Cost of a tick

Eight players, 18,000 ticks, quiet machine:

|                     | Before             | After              |
| ------------------- | ------------------ | ------------------ |
| Step mean, p99      | 0.176 ms, 0.510 ms | 0.174 ms, 0.538 ms |
| Snapshots mean, p99 | 0.138 ms, 0.312 ms | 0.041 ms, 0.097 ms |

The target is a mean below 1 ms.

## Repeat the measurements

```sh
npx tsx scripts/server-memory.ts stress --runs 3          # add --warm, --dev, --duration 600
npx tsx scripts/server-memory.ts cycles --cycles 12
npx tsx scripts/server-memory.ts parts
```

`--root <folder>` measures another checkout. Results: [`after`](../perf/optimization/after) and [`before`](../perf/optimization/before), files `server-*.json`.
