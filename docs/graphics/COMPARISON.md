# Before and after

Same 20 cameras, MEDIUM, 1920×1080. Originals: [before/](before/), [after/](after/). Side-by-side: [comparison/](comparison/). Values are CIE L\*; the weapon is excluded.

| Average of 20 views                  | Before | After   |
| ------------------------------------ | ------ | ------- |
| Median L\*                           | 26     | 48      |
| Shadows (5th pct)                    | 15     | 32      |
| Highlights (98th pct)                | 55     | 80      |
| Near-black pixels                    | 0.07 % | 0.001 % |
| Clipped pixels                       | 0 %    | 0 %     |
| Local detail (L\* σ in 24 px blocks) | 3.1    | 3.8     |

| Camera                 | Before: median / shadow / highlight | After        | Local detail |                                  |
| ---------------------- | ----------------------------------- | ------------ | ------------ | -------------------------------- |
| `01-entrance-street`   | 28 / 19 / 62                        | 49 / 33 / 83 | 3.2 → 3.9    | [sheet](comparison/sheet-01.jpg) |
| `02-entrance-plaza`    | 24 / 16 / 61                        | 53 / 37 / 85 | 2.9 → 3.3    | [sheet](comparison/sheet-01.jpg) |
| `03-tenements`         | 32 / 20 / 63                        | 59 / 37 / 85 | 2.9 → 3.5    | [sheet](comparison/sheet-02.jpg) |
| `04-rail-yard`         | 27 / 15 / 62                        | 48 / 33 / 85 | 3.1 → 3.3    | [sheet](comparison/sheet-02.jpg) |
| `05-pump-boiler-works` | 28 / 16 / 62                        | 50 / 37 / 82 | 3.4 → 3.3    | [sheet](comparison/sheet-03.jpg) |
| `06-slag-pits`         | 25 / 13 / 63                        | 46 / 27 / 84 | 3.5 → 3.6    | [sheet](comparison/sheet-03.jpg) |
| `07-foundry-hall`      | 27 / 12 / 59                        | 36 / 26 / 79 | 3.6 → 4.0    | [sheet](comparison/sheet-04.jpg) |
| `08-furnace-core`      | 32 / 17 / 62                        | 49 / 38 / 84 | 3.0 → 2.8    | [sheet](comparison/sheet-04.jpg) |
| `09-interior-workshop` | 24 / 16 / 35                        | 46 / 32 / 76 | 3.0 → 5.3    | [sheet](comparison/sheet-05.jpg) |
| `10-interior-tenement` | 24 / 17 / 42                        | 48 / 35 / 76 | 2.9 → 4.8    | [sheet](comparison/sheet-05.jpg) |
| `11-interior-hall`     | 22 / 12 / 41                        | 42 / 24 / 77 | 3.1 → 5.5    | [sheet](comparison/sheet-06.jpg) |
| `12-roof-tenements`    | 36 / 18 / 60                        | 63 / 29 / 85 | 2.7 → 3.3    | [sheet](comparison/sheet-06.jpg) |
| `13-roof-plaza`        | 25 / 15 / 58                        | 50 / 35 / 84 | 3.0 → 3.8    | [sheet](comparison/sheet-07.jpg) |
| `14-alley`             | 24 / 15 / 61                        | 41 / 28 / 84 | 3.1 → 3.5    | [sheet](comparison/sheet-07.jpg) |
| `15-landmark-stacks`   | 23 / 10 / 64                        | 49 / 32 / 86 | 3.2 → 2.8    | [sheet](comparison/sheet-08.jpg) |
| `16-landmark-furnace`  | 31 / 16 / 62                        | 59 / 36 / 86 | 2.8 → 3.2    | [sheet](comparison/sheet-08.jpg) |
| `17-wet-ground`        | 23 / 15 / 37                        | 50 / 38 / 62 | 2.6 → 3.3    | [sheet](comparison/sheet-09.jpg) |
| `18-close-building`    | 24 / 14 / 34                        | 38 / 24 / 59 | 3.6 → 5.6    | [sheet](comparison/sheet-09.jpg) |
| `19-close-machinery`   | 25 / 15 / 59                        | 50 / 27 / 78 | 2.7 → 3.3    | [sheet](comparison/sheet-10.jpg) |
| `20-pumps-high`        | 22 / 13 / 56                        | 43 / 28 / 83 | 3.7 → 4.0    | [sheet](comparison/sheet-10.jpg) |

## Reading the images

- **Fixed:** black wall panels, flat window rectangles, dark mats under props, giant ripple rings, hatch pattern, glowing sign strips, floor flicker in `10-interior-tenement`, windowless interiors.
- **Darkest views now:** `07-foundry-hall` (median 36) and `18-close-building` (38), a covered hall and a shaded wall. Both are readable and meant to be darker than the street.
- **Local detail fell slightly** in `05`, `08` and `15`: part of the old figure was the hatch pattern, and haze is now brighter.
- **Still weak:** window interiors are subtle beyond about 40 m; puddles on MEDIUM are a sky sheen, not a mirror; some thin rods on facades break into dashes on LOW and MEDIUM, which have no MSAA.
