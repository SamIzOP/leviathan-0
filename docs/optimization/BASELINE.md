# Performance baseline (before Prompt 7)

Measured on the frozen Prompt 6 build with `scripts/optimization-perf.ts`. Raw data, including
the 12 worst frames of every run with position, time and recorded causes:
`docs/perf/optimization/before/` (display sync on) and `before-uncapped/`.

**Machine:** Intel UHD Graphics (0x46A3) through ANGLE/D3D11, Core i7-12650H, 32 GB, Windows 11,
Chromium 143 headless with the real GPU, 60 Hz display sync. Vite development build, internal
resolution equal to the canvas size. Measured in slots that kept other benchmarks and builds off the machine.

**Real mouse:** a pointer-locked page receives this machine's mouse, headless too, which would turn the
view in walk, sprint, cold-start, warm-start, stationary, multiplayer and firefight (the other scenarios
set the camera). These runs were not affected as far as the data shows: the script never locks the
pointer, the client ignores mouse movement without it, and the walk and sprint tracks agree across
presets. View angles were not recorded. The recorder now blocks and counts mouse movement
(`mouseMovesBlocked`).

## Findings

- **LOW** holds 60 fps everywhere. GPU 9–11 ms of the 16.7 ms budget.
- **MEDIUM** sits on the edge of the budget: 13.4–14 ms GPU on the route, 16–17 ms at player
  height in the entrance, interiors and machinery. Those scenarios drop to 52–55 fps because
  frames miss a sync.
- **HIGH** needs 25 ms GPU on the route and 31 ms in the open entrance: 25–34 fps, 41 on a roof.
- JavaScript is not the limit: 2–6 ms median per frame in every scenario.
- During play no program was linked and at most one texture was uploaded per scenario. Hitches
  come with major GC pauses (20–64 ms; up to 45–50 ms on the LOW and HIGH routes) and, on MEDIUM
  and HIGH, at most one long task per run (52–137 ms).
- Geometry is 157 MiB and 620 geometries at every preset; textures 173 / 514 / 530 MiB.

Highest GPU cost on the route (x, z), the same places on MEDIUM and HIGH: (0, 53), (-40, -141),
(40, -108), (35, -32), (11, -135), (2, -90); HIGH also (-40, -197).

## Results

One row per scenario; the route shows the better of its two runs' average fps, `first-pass`
(a 10 s route that warms caches) the upper median of four. CPU and GPU are medians per frame.
0.1 % lows need at least 2,000 frames.

### LOW, 1280 × 720

| Scenario    | Avg fps | 1 % low | 0.1 % low | Median ms |  P95 |  P99 | Worst | CPU ms | GPU ms | Draws | Triangles, max | GC, worst ms |
| ----------- | ------: | ------: | --------: | --------: | ---: | ---: | ----: | -----: | -----: | ----: | -------------: | -----------: |
| first-pass  |      60 |    45.8 |         – |      16.7 | 17.3 | 18.1 |    33 |    2.1 |   9.46 |   150 |        782,358 |        30.15 |
| route       |      60 |    54.6 |      52.9 |      16.7 | 17.3 | 18.1 |    19 |    2.2 |  10.21 |   150 |        782,358 |         5.36 |
| cold-start  |      60 |    54.7 |         – |      16.7 | 17.2 | 18.1 |  18.4 |    2.6 |    9.7 |   208 |        768,488 |         1.21 |
| warm-start  |    59.8 |    33.8 |         – |      16.7 | 17.5 |   19 |  50.5 |    2.6 |  10.42 |   208 |        768,488 |        46.69 |
| stationary  |      60 |    54.2 |         – |      16.7 | 17.3 | 18.1 |  18.8 |    2.7 |  10.89 |   208 |        768,488 |         4.84 |
| walk        |      60 |    53.8 |         – |      16.7 | 17.3 | 18.1 |  19.3 |    2.5 |  11.06 |   194 |        769,761 |         4.55 |
| sprint      |      60 |    54.2 |         – |      16.7 | 17.3 | 18.1 |  18.8 |    2.5 |  10.59 |   187 |        775,587 |         5.54 |
| rotation    |      60 |    46.6 |         – |      16.7 | 17.3 | 18.3 |  43.3 |    2.3 |  10.26 |   163 |        624,355 |        34.48 |
| wallrun     |      60 |    54.3 |         – |      16.7 | 17.2 | 18.2 |  18.6 |    2.2 |  10.55 |   155 |        676,684 |         3.75 |
| rooftop     |      60 |    54.8 |         – |      16.7 | 17.3 |   18 |  19.1 |    2.2 |  10.65 |   140 |        664,046 |         4.67 |
| interior    |      60 |    54.6 |         – |      16.7 | 17.4 | 18.1 |  18.5 |    2.3 |     11 |   174 |        692,786 |         4.01 |
| hall        |      60 |      49 |         – |      16.7 | 17.4 | 18.2 |  34.9 |    2.2 |   9.98 |   146 |        706,993 |        31.77 |
| machinery   |      60 |    54.8 |         – |      16.7 | 17.3 | 18.1 |  18.6 |    2.4 |  10.54 |   182 |        779,021 |         4.98 |
| rain        |      60 |    54.4 |         – |      16.7 | 17.2 | 18.1 |  19.1 |    2.6 |  10.96 |   182 |        778,142 |         4.83 |
| multiplayer |      60 |    54.8 |         – |      16.7 | 17.3 |   18 |  18.7 |    2.6 |   10.5 |   187 |        778,950 |         5.09 |
| firefight   |      60 |    50.2 |         – |      16.7 | 17.4 | 18.1 |  33.3 |    2.9 |  10.83 |   218 |        786,080 |         6.98 |

### MEDIUM, 1920 × 1080

| Scenario    | Avg fps | 1 % low | 0.1 % low | Median ms |  P95 |  P99 | Worst | CPU ms | GPU ms | Draws | Triangles, max | GC, worst ms |
| ----------- | ------: | ------: | --------: | --------: | ---: | ---: | ----: | -----: | -----: | ----: | -------------: | -----------: |
| first-pass  |      60 |    46.6 |         – |      16.6 | 18.1 | 19.2 |  30.2 |    3.4 |  11.67 |   207 |      1,043,293 |        24.67 |
| route       |      59 |    26.3 |      19.4 |      16.7 | 21.5 | 30.1 |  52.3 |    3.6 |  13.39 |   206 |      1,048,234 |         19.7 |
| cold-start  |      60 |    51.3 |         – |      16.7 | 18.1 | 19.2 |  19.9 |    3.2 |  13.59 |   312 |      1,035,270 |         2.33 |
| warm-start  |    59.6 |    23.3 |         – |      16.7 | 18.2 | 20.2 |  64.8 |    3.2 |  13.59 |   312 |      1,035,270 |        55.23 |
| stationary  |      59 |    28.1 |         – |      16.7 | 25.9 | 29.6 |  51.2 |    3.1 |  14.53 |   312 |      1,035,270 |         0.79 |
| walk        |    53.9 |    17.8 |         – |      17.2 | 32.4 | 49.9 |  90.1 |    2.8 |  15.86 |   294 |      1,048,413 |         1.35 |
| sprint      |    54.9 |      19 |         – |      16.8 | 31.8 | 47.3 |    67 |    2.8 |  15.58 |   276 |      1,058,924 |         5.46 |
| rotation    |    59.9 |    42.1 |         – |      16.7 | 18.3 | 19.5 |  52.9 |    2.9 |  13.89 |   229 |        927,634 |        44.86 |
| wallrun     |      60 |    52.5 |         – |      16.7 |   18 | 18.6 |  19.4 |    3.3 |  13.31 |   206 |        904,082 |         6.58 |
| rooftop     |      60 |    52.8 |         – |      16.7 | 17.8 | 18.6 |  19.9 |    3.4 |  11.35 |   188 |        979,524 |         5.78 |
| interior    |      53 |    17.6 |         – |      17.3 | 33.7 | 51.1 |  70.1 |    2.6 |  16.66 |   239 |        901,226 |         5.71 |
| hall        |    59.7 |    32.2 |         – |      16.7 | 18.6 |   27 |  48.6 |      3 |  13.42 |   194 |        900,711 |        43.84 |
| machinery   |    53.4 |    19.1 |         – |      17.4 | 32.6 |   50 |  67.2 |    2.5 |   16.4 |   272 |        990,627 |         5.79 |
| rain        |    54.5 |    19.9 |         – |      17.2 | 31.8 | 49.3 |  52.5 |    2.7 |  16.08 |   278 |      1,051,567 |         8.43 |
| multiplayer |    54.5 |    20.9 |         – |        17 |   32 | 36.7 |  52.5 |    3.2 |  16.02 |   262 |      1,059,657 |         8.21 |
| firefight   |    51.6 |    20.7 |         – |      17.4 | 37.2 | 41.8 |  54.8 |    3.6 |  15.81 |   319 |      1,042,655 |        10.05 |

### HIGH, 1920 × 1080

| Scenario    | Avg fps | 1 % low | 0.1 % low | Median ms |  P95 |  P99 | Worst | CPU ms | GPU ms | Draws | Triangles, max | GC, worst ms |
| ----------- | ------: | ------: | --------: | --------: | ---: | ---: | ----: | -----: | -----: | ----: | -------------: | -----------: |
| first-pass  |      34 |    21.2 |         – |      30.1 | 37.3 | 45.2 |  47.7 |    3.6 |  23.95 |   408 |      2,149,707 |         1.04 |
| route       |    32.4 |    21.2 |         – |      31.3 | 38.5 | 44.3 |  58.4 |    3.7 |  25.31 |   402 |      2,163,627 |        49.63 |
| cold-start  |    26.6 |    13.8 |         – |      36.9 | 44.4 | 46.9 |  72.6 |    4.5 |  29.59 |   637 |      2,131,029 |         0.88 |
| warm-start  |    27.2 |      11 |         – |      36.5 | 39.6 | 41.3 |  90.6 |    4.3 |  29.43 |   637 |      2,131,029 |        64.08 |
| stationary  |      26 |      21 |         – |      38.5 | 40.5 | 42.2 |  51.2 |    4.5 |  31.18 |   637 |      2,131,029 |         0.69 |
| walk        |    25.8 |    12.7 |         – |      38.9 | 41.7 | 43.5 | 145.2 |    4.5 |  31.96 |   606 |      2,116,317 |            8 |
| sprint      |    27.4 |    22.2 |         – |      37.3 | 41.2 | 44.2 |  45.8 |    4.5 |  30.86 |   580 |      2,162,861 |         7.78 |
| rotation    |    29.3 |    17.1 |         – |      34.3 | 41.5 | 50.6 |  73.9 |      4 |     28 |   453 |      1,980,735 |        51.51 |
| wallrun     |    31.3 |    21.1 |         – |      32.2 | 37.5 | 42.7 |    50 |    3.9 |   25.4 |   396 |      1,976,284 |         6.29 |
| rooftop     |    40.8 |      30 |         – |      24.2 | 29.6 | 32.3 |  34.8 |    2.8 |  18.93 |   190 |      1,256,234 |         8.39 |
| interior    |      27 |    19.8 |         – |      37.1 | 40.6 | 48.4 |  51.6 |      4 |  30.88 |   516 |      1,793,881 |         0.77 |
| hall        |    33.5 |    17.2 |         – |      31.5 | 38.7 | 46.6 |  88.4 |    3.5 |  26.04 |   404 |      1,723,802 |        50.24 |
| machinery   |      27 |    20.6 |         – |      37.4 |   41 | 45.6 |  52.2 |    4.2 |   30.8 |   567 |      2,002,578 |         6.53 |
| rain        |    26.4 |    21.5 |         – |      38.5 |   41 | 43.6 |    49 |    4.4 |  31.47 |   585 |      2,172,975 |         0.95 |
| multiplayer |    27.9 |    21.1 |         – |      37.4 | 41.6 | 43.7 |  49.4 |      5 |  30.28 |   547 |      2,163,392 |         9.44 |
| firefight   |      25 |    21.6 |         – |        40 |   42 | 43.8 |  50.6 |    6.2 |  31.52 |   672 |      2,188,315 |         9.46 |

## Noise

| Preset | Route run | Avg fps | 1 % low | P99 ms | Worst ms | GPU ms | CPU ms |
| ------ | --------- | ------: | ------: | -----: | -------: | -----: | -----: |
| LOW    | 1         |      60 |    52.2 |   18.1 |     49.3 |  10.22 |    2.2 |
| LOW    | 2         |      60 |    54.6 |   18.1 |       19 |  10.21 |    2.1 |
| MEDIUM | 1         |      59 |    26.3 |   30.1 |     52.3 |  13.39 |    3.5 |
| MEDIUM | 2         |    57.5 |      25 |   33.5 |       53 |     14 |    3.6 |
| HIGH   | 1         |    32.4 |    21.2 |   44.3 |     58.4 |  25.31 |    3.4 |
| HIGH   | 2         |    32.1 |    22.1 |   42.7 |     51.5 |  25.46 |    3.5 |

Four `first-pass` runs span 9.0–9.5 ms (LOW), 11.7–12.6 ms (MEDIUM) and 23.8–24.5 ms (HIGH) GPU.
Read median GPU time first: a change under about 1 ms on MEDIUM and HIGH or 0.5 ms on LOW is not
proven by one run. Two runs are too few for a confidence interval. The 1 % low, 0.1 % low and worst
frame are decided by a handful of frames (one GC pause moves them) and need repeated runs.

## Start-up

| Preset | Cold: ready ms | level ms | longest task ms | Warm: ready ms | level ms | longest task ms |
| ------ | -------------: | -------: | --------------: | -------------: | -------: | --------------: |
| LOW    |          9,076 |    1,766 |           1,420 |          7,442 |    1,845 |           1,330 |
| MEDIUM |         11,273 |    2,448 |           1,628 |          9,306 |    2,106 |           1,470 |
| HIGH   |         11,219 |    1,973 |           1,576 |          9,806 |    2,225 |           1,496 |

One run each, on a development server that had already compiled the modules, so the cold figure is
a cold browser, not a cold server.

## Without display sync

`UNCAPPED=1` removes the 60 Hz cap. Average fps on the route: LOW 164.7, MEDIUM 70.9, HIGH 32.7.
Use only the average: frames queue up without sync, so percentiles, lows and (on HIGH) CPU time
measure the queue.

## Limits

- The browser gives no VRAM figure: texture and geometry memory are computed from uploads.
- GPU time covers the frames whose timer query returned: all on LOW, 93–97 % on MEDIUM and about 95 %
  on HIGH.
- Start-up, stationary, walk, sprint, multiplayer and firefight use the player camera with the
  weapon in view. The other scenarios replay a scripted track with the review camera, which draws
  no weapon.
- Bots are capsules in this build; the comparison after combat includes their new weapons.
- Two console messages exist before any change: one 404 for an optional asset, and one
  `glGetProgramiv: Program object expected` warning on MEDIUM and HIGH.

## Rerun

```sh
export CHROMIUM_PATH=<chromium with GPU access>
export GAME_URL=http://localhost:5173      # any checkout, with DEV_TOOLS=true on its server
npx tsx scripts/optimization-perf.ts docs/perf/optimization/after route,route MEDIUM
npx tsx scripts/optimization-perf.ts docs/perf/optimization/after          # everything, about 8 min per preset
npx tsx scripts/optimization-perf.ts table docs/perf/optimization/before docs/perf/optimization/after
```
