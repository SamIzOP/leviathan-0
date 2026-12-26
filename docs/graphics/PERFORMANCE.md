# Performance

Intel UHD Graphics (0x46A3, integrated) and i7-12650H, headless Chromium 143, Direct3D 11 through ANGLE. A 60-second flight along the critical path through all seven districts after an 8-second warm-up. No preset renders below canvas resolution. No discrete GPU was tested.

## Against the targets

| Preset | Target                 | Result                                                                                            |
| ------ | ---------------------- | ------------------------------------------------------------------------------------------------- |
| LOW    | 1280×720 at 60         | **Met**                                                                                           |
| MEDIUM | 1920×1080, steady ≥ 50 | **Met on average and at P95** (18.9 ms = 53 fps). Slowest 1 % of frames average 35 fps            |
| HIGH   | 1920×1080 or above     | **Runs at 1080p, about 37 fps here.** Too heavy for this integrated GPU; meant for a discrete one |

## Display-synced at 60 Hz (what a player sees)

| Preset | Internal resolution | Avg fps | 1% low | Median ms | P95  | P99  | Worst | GPU median / P95 ms |
| ------ | ------------------- | ------- | ------ | --------- | ---- | ---- | ----- | ------------------- |
| LOW    | 1280x720            | 60      | 51.7   | 16.7      | 17.3 | 18.8 | 27.7  | 9.76 / 11.42        |
| MEDIUM | 1920x1080           | 59.7    | 34.9   | 16.7      | 18.9 | 25.4 | 49.1  | 12.46 / 15.85       |
| HIGH   | 1920x1080           | 37.4    | 19.3   | 24.4      | 45.8 | 49.8 | 54.8  | 22.49 / 25.11       |

## Uncapped, after

| Preset | Internal resolution | Avg fps | 1% low | Median ms | P95  | P99   | Worst | GPU median / P95 ms |
| ------ | ------------------- | ------- | ------ | --------- | ---- | ----- | ----- | ------------------- |
| LOW    | 1280x720            | 185.5   | 16.5   | 4.3       | 6.9  | 43.9  | 150.7 | 4.23 / 5.44         |
| MEDIUM | 1920x1080           | 69.6    | 6.1    | 5.1       | 87.3 | 143.1 | 256.5 | 12.79 / 16.42       |
| HIGH   | 1920x1080           | 33.8    | 11.7   | 30.1      | 45.2 | 75.9  | 104.3 | 26.11 / 32.57       |

## Uncapped, before

| Preset | Internal resolution | Avg fps | 1% low | Median ms | P95  | P99  | Worst | GPU median / P95 ms |
| ------ | ------------------- | ------- | ------ | --------- | ---- | ---- | ----- | ------------------- |
| LOW    | 1280x720            | 230.7   | 10.9   | 3.4       | 5.3  | 25.9 | 211.3 | 3.22 / 4.3          |
| MEDIUM | 1920x1080           | 106.9   | 8.5    | 5.7       | 37.2 | 78.9 | 246.6 | 7.49 / 9.14         |
| HIGH   | 1920x1080           | 74.5    | 20.8   | 12.9      | 22.2 | 36   | 71.5  | 11.67 / 19.84       |

The uncapped P95 and 1% low on MEDIUM look bad because the browser queues frames faster than the GPU finishes them and then blocks; the synced run of the same build shows no such stalls. The baseline was only recorded uncapped, so compare **GPU time** between versions.

## Cost of the overhaul (before → after)

| Preset | Draw calls, median | Draw calls, max | Triangles, max   | Textures MiB  | JS heap MiB   | Programs |
| ------ | ------------------ | --------------- | ---------------- | ------------- | ------------- | -------- |
| LOW    | 237 → 257          | 365 → 374       | 271518 → 286823  | 195.5 → 211.8 | 281.3 → 186.7 | 45 → 31  |
| MEDIUM | 319 → 341          | 463 → 484       | 420251 → 411973  | 558.3 → 603.2 | 257 → 206.4   | 45 → 34  |
| HIGH   | 397 → 612          | 1114 → 967      | 1031910 → 709023 | 562.2 → 619.5 | 259 → 208.4   | 46 → 34  |

GPU time per frame rose by about 30 % on LOW, 70 % on MEDIUM and 120 % on HIGH.

## Leaks

`scripts/graphics-check.ts`, results in `docs/perf/graphics/checks/`:

- **Ten replays:** textures, buffers, geometries and programs identical from start to finish. JS heap rose from about 39 to 43 MiB and is within the check's limit, but it did creep up at each replay.
- **Three rounds of HIGH → LOW → MEDIUM:** each preset returns to the same GPU memory.
- Switching quality within a second of loading can log Chromium's `glGetProgramiv: Program object expected` warning. The page never uses a deleted program (checked); the query was still queued when the program was replaced.
- LOW reached by switching keeps full-size prop textures until the next load, so it uses more memory (451 MiB) than LOW from the start (212 MiB).

## If HIGH needs to be cheaper

2× MSAA costs about 6 ms here. The puddle mirror is the next largest item.
