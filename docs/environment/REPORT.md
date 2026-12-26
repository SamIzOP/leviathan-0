> **Earlier report.** This describes SamIzOP's branch, the base of the current city. For the present state read [COMPARISON.md](COMPARISON.md), [PERFORMANCE.md](PERFORMANCE.md) and [STRUCTURAL_AUDIT.md](STRUCTURAL_AUDIT.md). The pictures linked below have since been retaken: "before" is now the Prompt 5 build.

# Environment architecture report — 24 December 2026

Art, architecture, forge models, materials and landmarks only. Movement, networking, weapons, AI, menus and deployment were not changed, and neither was the seven-zone layout. Nothing was committed or pushed. How it works is in [ARCHITECTURE.md](../../ARCHITECTURE.md#environment-architecture--2026-12-24), the authoring rules are in [CONTRACT.md](CONTRACT.md), and every building, landmark and model family is listed in [CATALOGUE.md](CATALOGUE.md).

## Before and after

The same 28 cameras were used for both, on MEDIUM at 1600 × 900. All 28 pairs are in [before/](before) and [after/](after).

| District        | Before                                              | After                                             | Hero building             |
| --------------- | --------------------------------------------------- | ------------------------------------------------- | ------------------------- |
| Ravel Gate      | ![Before Ravel Gate](before/1-entrance-p1.jpg)      | ![After Ravel Gate](after/1-entrance-p1.jpg)      | Ravel Gatehouse           |
| Bracken Courts  | ![Before Bracken Courts](before/2-tenements-p2.jpg) | ![After Bracken Courts](after/2-tenements-p2.jpg) | Bracken Buildings         |
| Kainos Freight  | ![Before Kainos Freight](before/3-rail-high.jpg)    | ![After Kainos Freight](after/3-rail-high.jpg)    | Train shed, basket vault  |
| Vale Condensers | ![Before Vale Condensers](before/4-pumps-p2.jpg)    | ![After Vale Condensers](after/4-pumps-p2.jpg)    | Vale Engine House         |
| Ash Transfer    | ![Before Ash Transfer](before/5-slag-p1.jpg)        | ![After Ash Transfer](after/5-slag-p1.jpg)        | Ash Breaker               |
| Narrow Iron     | ![Before Narrow Iron](before/6-hall-p3.jpg)         | ![After Narrow Iron](after/6-hall-p3.jpg)         | Narrow Iron erecting hall |
| Vesper Core     | ![Before Vesper Core](before/7-core-p3.jpg)         | ![After Vesper Core](after/7-core-p3.jpg)         | Vesper cast house         |

Interiors: [all eleven rooms](after/rooms.jpg). Landmarks: [36 views from the ground](after/landmarks.jpg), four per landmark in the order of the catalogue.

## What was built

- **Buildings:** 54 buildings of 53 types. A test compares outline, proportions, roof shapes and materials, ignoring orientation, and rejects any two types that score 0.2 or less apart. The closest pair scores 0.21.
- **Support:** every piece is traced by contact down to the ground. Decks need a support within 10 m.
- **Interiors:** windows, piers, a roof frame, a lamp and a name board in all eleven enterable rooms.
- **Models:** 63 forge families were added or rebuilt. The catalogue now has 123 families and 369 variants, all exported as GLB. Every family has a reduced distance model.
- **Materials:** one shader draws rust, runs, damp footings, oil, soot, spalled concrete, worn edges, broken glazing and flaking painted signs, from the downloaded CC0 pictures or from procedural ones when those are missing.
- **Landmarks:** water tower, signal tower, freight gantry, gas holder, three smokestacks, ore bridge and furnace were rebuilt at 62–118 m. District walls came down from 36–40 m to 22–26 m so they can be seen.

## Landmark readability

`landmark-solve.ts --check` renders each stored view with and without its landmark, through fog and past every building. A view counts when the landmark changes at least 4° of the picture's height and 60 picture blocks. All nine landmarks pass from four of four standing positions, 150–217 m away.

They are readable, not dominant: at that range most appear as a modest shape above the rooflines. The ore bridge is only readable from inside its own district.

## Performance

836 views per preset: the 28 review cameras plus four directions every 12 m along the whole route. "Before" is the committed version, measured with the same tool on the same day.

| Measurement                            | LOW, 1280 × 720      | MEDIUM, 1920 × 1080   |
| -------------------------------------- | -------------------- | --------------------- |
| Draw calls, median / worst             | 252 / 376 → 88 / 139 | 333 / 479 → 119 / 194 |
| Triangles, median                      | 166k → 264k          | 282k → 381k           |
| Triangles, worst                       | 302k → 425k          | 457k → 593k           |
| Frame on an RTX 5070 Ti, median        | 1.3 ms → 0.9 ms      | 1.5 ms → 1.1 ms       |
| Frame on Chrome's CPU renderer, median | 309 ms → 238 ms      | 652 ms → 511 ms       |

- **LOW caps:** the worst view uses 139 of 406 draw calls, 425k of 475k triangles and 87 of 96 MiB of textures per zone. HIGH reaches 452 draw calls and 1.51M triangles.
- **Intel UHD was not measured. NEEDS HUMAN REVIEW.** This computer only has an RTX 5070 Ti. Two things point the right way. The CPU renderer, our stand-in for a slow graphics chip, takes 22–23% less time than for the committed version. And the worst LOW view stays inside the 406 draw calls and 475k triangles that ran at 60 fps on an Intel UHD on 23 October, the last time one was measured. That world was simpler per pixel, so this makes the targets likely, not proven.

## Collision and routes

| Check                                            | Result                                                                  |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| `level:collision-audit`                          | 0 mismatches in 3,445,464 rays over 6,057 meshes                        |
| Walking into every facade                        | 0 errors in 16,640 probes                                               |
| Colliders against drawn shapes, and sloped roofs | 0 errors                                                                |
| `test:boundary`                                  | 0 escapes in 8,816 full-movement attempts (2.9 million simulated ticks) |
| Sprint bot along the route                       | 2,251 m in 284.05 s, unchanged                                          |
| Clearances, markers, spawns                      | 0 errors                                                                |

## Known visual defects

- The image is dark by design, and the interiors are very dark.
- Small painted signs are hard to read, and LOW softens stains and lettering.
- The container stacks at the north end of Kainos Freight and some long wall strips are plain. The −3 m pit walls are plain too.
- Puddle and stain patterns repeat when seen from high cameras.
- Some round shapes show their 12 sides up close. A few plant models change visibly when they switch to the distance model.
- Brick is oversized on tilted rubble, and concrete rubble is a little pale.
- Some damp streaks stand 0.1–0.5 m off deep plinths and round chimneys, and a few scrap pieces hover 3–6 cm.
- Four model families (freight car, gantry crane, tank wagon, collapsed overpass) use 5,018–5,618 triangles, the heaviest in the catalogue.

## Limits

- Parapets, buttress tops and other trim out of reach are drawn but not solid, so shots pass through them.
- A landmark GLB override is stretched to the landmark's footprint and height, so an odd-shaped model will look squashed.
- The exported GLBs grew from 17 MB to 61 MB. The game does not load them unless the manifest points at one, but they ship with the public folder.
