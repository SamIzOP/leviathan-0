# Loading

Measured on 27 December 2026 on an Intel UHD laptop, 1920 × 1080, MEDIUM, production build. "Base" is the version before this pass.

## Level generation

`buildFoundry()`, five fresh Node processes each, alternating, on a quiet machine:

|                        |                   Base |              Now |
| ---------------------- | ---------------------: | ---------------: |
| First build in process | 1,409 ms (1,346–1,669) | 679 ms (654–734) |
| Best later build       |               1,068 ms |           348 ms |

The faster generator was first proven on unchanged geometry: every collider, solid, skin, decor, route, marker, cover point, network and story was identical (whole-level hash `8c743523`). The environment polish that followed changes the level on purpose; its hash is `a9149f56`. Networks, stories, routes, markers, cover points, lights, rooms and buildings still match the base.

What was slow:

- **Pipe routing** marked streets, nearby walls and earlier lines again for every step. The street mask is now computed once, walls are gathered once per segment, and a queue per whole-number cost replaces the heap.
- **Space checks** built a set of neighbours for each question. They now walk the grid and stop at the first hit.
- **Interiors and windows** searched all 47,000 surface pieces for each wall. They now search a short list.
- **Props** copied 54,000 items for each room.

`levelSchema.parse` costs another 93–137 ms each time the module loads. `levelWorld()` costs 6–8 ms once.

## Start-up and replay

`GAME_URL=http://localhost:3103 npx tsx scripts/load-bench.ts <label> [runs]` records both, separately, in [load-base.json](../perf/optimization/load-base.json) and [load-env.json](../perf/optimization/load-env.json). Medians of 4 start-ups and 8 replays, base and new alternating:

|                                 | Base start-up | New start-up | Base replay | New replay |
| ------------------------------- | ------------: | -----------: | ----------: | ---------: |
| Page open or replay to playable |     12,015 ms |    11,385 ms |    7,824 ms |   7,972 ms |
| Loading screen shown            |      9,627 ms |     9,276 ms |    7,824 ms |   7,972 ms |
| Longest main-thread block       |      1,531 ms |     1,380 ms |      845 ms |     833 ms |
| Blocked beyond 50 ms, summed    |      4,380 ms |     3,984 ms |    2,122 ms |   2,142 ms |

**Read these with care.** The same build varied by up to 5 s at start-up and 1.7 s on replay, so the difference between the columns is within the noise. Faster generation shortens the time before the loading screen. It cannot shorten a replay, which does not generate the level again.

## Where the time goes

- About 2.3 s passes before the progress bar first moves, while the architecture is merged.
- Props take about 3.1 s, the largest single step.
- The bar reaches 100% too early: shaders still compile and the first frame is still drawn for about 1.5–1.9 s at start-up and 0.5 s on replay.
- The bar jumps from 0.2 to 0.6 in about a second, then stands still during props.

**Every replay rebuilt the whole world although nothing had changed.** Leaving the PLAYING phase called `setLevel()` with no level, which disposed the world.

## Done after these measurements

- **The world is kept between rounds** (`renderer.ts`) and disposed only when the level or its seed changes. In six replays ([load-merged.json](../perf/optimization/load-merged.json)) it was ready in the first frame of the new match, against about 8 s before. Geometry, texture and draw counts stay the same over four replays. The kept world stays in memory while the results or the lobby are on screen.
- **`levelSchema.parse` is skipped for our own level** at run time; `tests/district.test.ts` checks that the schema accepts the level and changes nothing.
- **The loading screen is visible.** Its box was placed below the page before. The bar goes to 0.85 for preparation, 0.9 while shaders compile, and disappears after the first frame.

Start-up in that run: 7.8, 8.3 and 11.3 s, inside the noise described above.

## Still possible

- **Merge geometry into typed arrays** (`MergeBuffer` in the client): its `add` took about 1.0 s of a 14 s profiled load, more than any other function of ours.
- Report progress inside the prop step, where the bar still stands still.
