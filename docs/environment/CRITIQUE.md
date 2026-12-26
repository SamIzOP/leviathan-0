# Critique of Foundry Row before this pass — 2026-12-26

Measured on the Prompt 5 build with the same functions that now check the new one. Pictures: [before/](before), 78 fixed cameras at 1920 × 1080. Overhead map of that build: [map-before.svg](../layout/map-before.svg) is the older baseline; the current one is [map-after.svg](../layout/map-after.svg).

## What was wrong

| #   | Finding                                        | Evidence                                                                                                                                                                     |
| --- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 28 of 39 buildings were the same 12 × 12 m box | `backing-building-0…27`, all 144 m²                                                                                                                                          |
| 2   | Heights sat in one narrow band                 | 12–24 m, half of them 15–20 m                                                                                                                                                |
| 3   | One window grid covered every wall             | [1-entrance-p1](before/1-entrance-p1.jpg), [2-tenements-high](before/2-tenements-high.jpg)                                                                                   |
| 4   | Districts were separated by blank slabs        | `partition-pumps-hall` 140 × 40 m, `core-divider` 120 × 32 m, `rail-cut-1/2` 116 × 28 m; [7-core-p1](before/7-core-p1.jpg)                                                   |
| 5   | 171 pieces had nothing holding them up         | `freight-gantry/crown` (−130, 31.7, −140), `hall-roof-beam--225` (135, 29.6, −225), `backing-roof-14` (82, 34.2, −239), `hall/assembly-vat-170--138/crown` (170, 35.4, −138) |
| 6   | Pipes started and ended in the air             | `*/main/steam-header-*` and `*/main/sag-*` in all seven districts; [4-pumps-p1](before/4-pumps-p1.jpg)                                                                       |
| 7   | Landmarks were hidden by the walls             | District walls were 40 m high; the signal tower was 61 m and the gantry 50 m                                                                                                 |
| 8   | The foundry hall had no pit                    | [6-hall-pit-rim](before/6-hall-pit-rim.jpg): a flat floor with one crate                                                                                                     |
| 9   | Eleven rooms shared one kit                    | Same window grid, counter and shelf: [1-entrance-workshop](before/1-entrance-workshop.jpg), [7-core-control](before/7-core-control.jpg)                                      |
| 10  | Nothing told a story                           | 0 authored scenes; props were scattered by seed                                                                                                                              |
| 11  | The horizon was empty                          | [2-tenements-high](before/2-tenements-high.jpg) ends at the wall                                                                                                             |

## Measurements

Substantial means a solid prop at least 1.5 m wide or 1.4 m high; secondary is every smaller solid prop and all furniture. "Per 100 m²" counts substantial and secondary props.

| District        | Walkable m² | Substantial | Secondary | Per 100 m² | Longest ground view | Views over 110 m |
| --------------- | ----------: | ----------: | --------: | ---------: | ------------------: | ---------------: |
| Ravel Gate      |       9,063 |          62 |        54 |        1.3 |               138 m |            0.3 % |
| Bracken Courts  |      19,483 |         104 |        46 |        0.8 |               168 m |            3.1 % |
| Kainos Freight  |      20,196 |         118 |        58 |        0.9 |               163 m |            1.7 % |
| Vale Condensers |      13,169 |         117 |        46 |        1.2 |               145 m |            1.2 % |
| Ash Transfer    |      10,859 |         106 |        42 |        1.4 |               131 m |            0.5 % |
| Narrow Iron     |      20,210 |         149 |        56 |        1.0 |               174 m |            1.6 % |
| Vesper Core     |      18,450 |         124 |        39 |        0.9 |               164 m |            2.4 % |

- **Large surfaces:** 131 brick, 86 metal, 76 concrete, 7 asphalt. Four finishes for the whole city.
- **Cover:** 24 points per district, 168 in all. Unchanged by this pass.
- **Streets:** main routes 8 m reserved, side routes 4 m, gates 10 m. Unchanged.
- **Interiors:** 11 rooms, each with a mezzanine or shelf row and one lamp.
