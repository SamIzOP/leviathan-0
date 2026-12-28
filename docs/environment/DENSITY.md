# Density

Counted by `density()` in `packages/shared/src/arch/audit-structure.ts` and written by `npm run level:structural-audit`. Walls, posts, pipes and buildings do not count as dressing.

- **Substantial:** a solid prop at least 1.5 m wide or 1.4 m high.
- **Secondary:** every smaller solid prop, and all furniture.
- **Decor:** drawn only: litter, stains, small scrap.

| District        | Walkable m² | Substantial | Secondary | Decor | Scenes | Per 100 m² | Before |
| --------------- | ----------: | ----------: | --------: | ----: | -----: | ---------: | -----: |
| Ravel Gate      |       6,678 |         118 |       162 |   403 |      5 |        4.2 |    1.3 |
| Bracken Courts  |      15,899 |         142 |       213 |   897 |      5 |        2.2 |    0.8 |
| Kainos Freight  |      16,117 |         172 |       182 | 1,160 |      5 |        2.2 |    0.9 |
| Vale Condensers |       9,965 |         167 |       123 |   985 |      5 |        2.9 |    1.2 |
| Ash Transfer    |       8,273 |         127 |        88 |   872 |      5 |        2.6 |    1.4 |
| Narrow Iron     |      16,628 |         251 |       196 | 1,309 |      5 |        2.7 |    1.0 |
| Vesper Core     |      13,721 |         193 |       123 | 1,056 |      5 |        2.3 |    0.9 |

"Per 100 m²" is substantial plus secondary. Walkable area fell because buildings, plant and the pit now stand where there was bare floor.

## Limits that hold density down

- Main routes keep 8 m clear and side routes 4 m, with 3.2 m of headroom. Combat markers, cover points and gates keep their own clearance.
- At most 40 prop types per 48 m cell, because each type costs a draw call. The placer now refuses a new type in a full cell.

## Open views

Share of ground-level views longer than 110 m, sampled across each district. A **street view** runs at least 60% of its length inside reserved lanes, where nothing may stand. Every other long view is a gap.

| District        | Longest | Over 110 m | Before | Longest gap |   Gaps |
| --------------- | ------: | ---------: | -----: | ----------: | -----: |
| Ravel Gate      |   108 m |        0 % |    0 % |        none |    0 % |
| Bracken Courts  |   146 m |     0.16 % | 0.67 % |       122 m | 0.01 % |
| Kainos Freight  |   137 m |     0.26 % | 0.43 % |        none |    0 % |
| Vale Condensers |   114 m |     0.03 % | 0.03 % |       112 m | 0.02 % |
| Ash Transfer    |   113 m |     0.02 % | 0.02 % |        none |    0 % |
| Narrow Iron     |   160 m |     0.45 % | 0.84 % |       126 m | 0.05 % |
| Vesper Core     |   148 m |     0.27 % | 0.62 % |       125 m | 0.02 % |

The longest view was 173 m, along x 188 in Narrow Iron. A buffer wall under the ore bridge now ends it, and the longest is 160 m, down the main lane. What cuts the other views is listed under "Yard works" in [DISTRICTS.md](DISTRICTS.md). Tests keep gaps under 130 m and under 0.1% of views.
