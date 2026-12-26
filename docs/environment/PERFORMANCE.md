# Performance

Measured on Intel UHD graphics (i7-12650H), Chromium, 60 Hz display sync, flying the whole 2,251 m route for 60 s. Files: [perf/uhd/](perf/uhd).

|                           | LOW, 1280 × 720 | MEDIUM, 1920 × 1080 | HIGH, 1920 × 1080 |
| ------------------------- | --------------: | ------------------: | ----------------: |
| Average fps               |              60 |                53.9 |              27.6 |
| Slowest 1 % fps           |            48.7 |                22.9 |              14.3 |
| Median frame, ms          |            16.7 |                17.4 |              35.7 |
| 95th percentile frame, ms |              18 |                30.7 |              52.5 |
| GPU median, ms            |            6.42 |               15.44 |             29.65 |
| CPU median, ms            |             2.3 |                 3.5 |               4.4 |
| Draw calls, median        |             156 |                 219 |               454 |
| Triangles, worst          |         688,770 |             907,438 |         1,990,243 |
| Textures, MiB             |             171 |               511.3 |             527.7 |
| JS heap, MiB              |           249.7 |               296.6 |             297.6 |
| Target                    |     60: **met** |         50: **met** |     measured only |

- **The machine was warm.** The Prompt 5 build, measured in turn with this one, gave 55 fps on MEDIUM; earlier the same build gave 60. Compare builds side by side, not by date.
- **MEDIUM is uneven.** The average meets the target, but the slowest 1 % of frames run at about 23 fps while flying at 37 m/s, over four times sprint speed.
- **HIGH fell** from about 37 fps in Prompt 5, partly for the same reason. It suits a dedicated graphics card.

## What was done

- **Depth first.** The city is drawn once for depth, then shaded, so walls behind walls are never shaded. Saved 2.9 ms of 18.2 ms on MEDIUM. It adds draw calls and triangles, which are cheap here.
- **Merged cells.** Architecture is merged per 60 m cell and detail tier. Median draw calls fell from 360 to 221 over the 78 review views.
- **Hidden faces removed.** Box faces pressed against another box are never built.
- **Fixed budgets.** Per district 26k / 45k / 50k triangles by distance and 3,000 colliders, enforced by a test.

## Loading and server

| Measurement                                            | Result                                                                |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| Building the level, once per page load or server start | about 1.6 s; it was 0.3 s in Prompt 5                                 |
| Constraint solving                                     | part of that; nothing is generated during play                        |
| Server tick, eight traversing players                  | 0.25 ms mean, 0.58 ms p99, 1.40 ms worst; budget 1 ms mean            |
| Eight bots, 181 s, 150 ms lag, 3 % loss                | 25 reconnects, 36,285 matching comparisons, median prediction error 0 |
| Ten replays                                            | 590 geometries and 204 textures throughout; JS heap +2.8 MB           |

**Server memory.** On a freshly started server the stress run fails its 100 MB growth limit: memory rises from about 120 to 250 MB in the first two minutes and then stays level ([cold run](perf/stress-cold.json), +129 MB). Runs on the same process afterwards grow 20–33 MB and pass ([warm run](perf/stress.json)). It is warm-up, not a leak, but plan for about 270 MB per server instead of 210 MB.
