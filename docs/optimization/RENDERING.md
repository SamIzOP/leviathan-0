# Rendering and GPU optimisation

Measured on Intel UHD (ANGLE D3D11) against a frozen copy of the build before
this work, always in the same session. Raw numbers: `docs/perf/optimization/render-*.json`.

## What was slow

- **MEDIUM and HIGH were GPU-bound.** The worst frames in the walk, sprint and
  interior runs had 2–5 ms of CPU work, no shader compile, no upload and (with
  one exception) no garbage collection, but 15–18 ms of GPU work. At 60 Hz that
  misses the display again and again: expensive views, not hitches.
- **Vertex work.** About 3.5 of the 9.5 ms main pass on MEDIUM did not shrink with
  resolution. Most of it was three uniform-array lookups per vertex.
- **Hidden geometry.** 25 m walls separate the districts, yet everything within
  range behind them was drawn: 610 k triangles in the median MEDIUM view.
- **HIGH** also paid for a half-float image with 2× MSAA and a mirror pass that
  drew nearly the full scene again.

## What changed

| Change                                                                                                                           | Evidence                                                      |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Paint table read in the pixel shader, not per vertex                                                                             | −1.55 ms, MEDIUM route                                        |
| Cells of 40 m (was 60) split by district; whole cells and props hidden behind one large solid are skipped (`world-occlusion.ts`) | part of the totals below                                      |
| The mirror culls from its own, mirrored eye and leaves out small parts                                                           | part of the HIGH total                                        |
| HIGH packs HDR into 32 bits like the other presets                                                                               | −2.33 ms, HIGH                                                |
| Mirror image packed the same way                                                                                                 | −0.28 ms, HIGH                                                |
| Small parts drawn before the walls behind them                                                                                   | −1.04 ms at the slowest machinery spot, −0.18 ms on the route |
| Static meshes keep their matrices                                                                                                | 1.74 → 0.84 ms CPU per frame                                  |

Occlusion is exact for the eye point: a part becomes drawable in the frame its
first corner clears the wall, so it cannot pop. `tests/graphics.test.ts` checks this
with random boxes. Resolution and colliders are unchanged.

## Levels of detail

| Class                                          | Drawn to, LOW / MEDIUM / HIGH                        | Transition                  |
| ---------------------------------------------- | ---------------------------------------------------- | --------------------------- |
| Gameplay geometry, massing, landmarks (tier 0) | 400 / 450 / 450 m, landmarks always                  | none, lost in haze          |
| Major architecture (tier 1)                    | 160 / 170 / 250 m                                    | dithered over the last 15 % |
| Micro detail (tier 2)                          | 70 / 90 / 110 m                                      | dithered over the last 15 % |
| Industrial equipment and large props           | 153 / 234 / 306 m, reduced model from 50 / 70 / 90 m | dithered, both ways         |
| Secondary props                                | 85 / 130 / 170 m, reduced model from 50 / 70 / 90 m  | dithered, both ways         |

Imported props have one model and a 6 % margin instead of a dither.

## Results

Uncapped, median GPU ms, triangles and draw calls at 180 route positions:

| Preset       | GPU ms                    | Triangles       | Draw calls |
| ------------ | ------------------------- | --------------- | ---------- |
| LOW 720p     | 5.95–6.00 → 4.53–4.62     | 441 k → 313 k   | 147 → 159  |
| MEDIUM 1080p | 13.07–13.12 → 11.04–11.08 | 612 k → 345 k   | 206 → 164  |
| HIGH 1080p   | 25.77–25.82 → 17.31–18.21 | 1,287 k → 549 k | 419 → 321  |

Display-synced scenarios, average fps / 1 % low. Two values are two runs:

| Scenario  | LOW           | MEDIUM                      | HIGH          |
| --------- | ------------- | --------------------------- | ------------- |
| walk      | 60/46 → 60/43 | 57/19, 53/17 → 60/53, 60/51 | 26/12 → 41/23 |
| sprint    | 60/55 → 60/55 | 56/20 → 60/49               | 27/22 → 40/32 |
| interior  | 60/55 → 60/55 | 53/20, 52/21 → 60/51, 60/52 | 27/21 → 41/27 |
| machinery | 60/55 → 60/55 | 53/20, 55/20 → 60/36, 60/38 | 26/20 → 41/28 |
| firefight | 60/51 → 60/53 | 53/24 → 60/45               | 25/21 → 37/31 |

## Not reached

- MEDIUM machinery: 1 % low 36 and 38 (target 40). In the second run one 63 ms
  garbage collection accounts for it.
- LOW walk: 43 (target 50), one 44 ms garbage collection; 46 before.
- HIGH: 1 % low under 30 in walk, interior and machinery; firefight averages 37.
  Turning MSAA off would save about 4 ms but changes edges, so it was left on.
- HIGH walk has one 70–115 ms CPU task near (0, 11) in both builds. Its cause was
  not found.
- CPU per frame on MEDIUM is about 1.2 ms higher than before (visibility tests and
  more cells). The frame is GPU-bound, so this does not show in the frame rate.

## Tried and rejected

- First ranges of 48 m (tier 2) and 125 m (tier 1): faster, but lost visible bands,
  ribs and cornerstones. The old cells had reached 30–45 m past their nominal range.
- Removing the depth prepass: +3.3 ms. Unrolled lamp loop: +0.4 ms.
- Paint table as a texture: slower than uniform arrays read per pixel.
- One shader per material kind; dropping single light terms, anisotropy or detail
  noise: no gain, or a different picture.
- Canvas without antialiasing: no gain. A 60 % size mirror: −0.5 ms, blurrier.

## Picture

Base and new were compared at 24 stations on MEDIUM and at the overview, first and
interior stations on LOW and HIGH, by eye and by local edge energy. Remaining
differences: rod fittings on distant gasholders fade earlier, and very small
reflections are missing from puddles on HIGH. Rain, steam and clouds move.
