# Density

Counted by `density()` in `packages/shared/src/arch/audit-structure.ts` and written by `npm run level:structural-audit`. Walls, posts, pipes and buildings do not count as dressing.

- **Substantial:** a solid prop at least 1.5 m wide or 1.4 m high.
- **Secondary:** every smaller solid prop, and all furniture.
- **Decor:** drawn only: litter, stains, small scrap.

| District        | Walkable m² | Substantial | Secondary | Decor | Scenes | Per 100 m² | Before |
| --------------- | ----------: | ----------: | --------: | ----: | -----: | ---------: | -----: |
| Ravel Gate      |       6,678 |         118 |       162 |   403 |      5 |        4.2 |    1.3 |
| Bracken Courts  |      16,324 |         143 |       215 |   903 |      5 |        2.2 |    0.8 |
| Kainos Freight  |      16,418 |         164 |       182 | 1,164 |      5 |        2.1 |    0.9 |
| Vale Condensers |       9,965 |         167 |       123 |   985 |      5 |        2.9 |    1.2 |
| Ash Transfer    |       8,273 |         127 |        88 |   872 |      5 |        2.6 |    1.4 |
| Narrow Iron     |      17,028 |         243 |       197 | 1,321 |      5 |        2.6 |    1.0 |
| Vesper Core     |      14,283 |         177 |       124 | 1,070 |      5 |        2.1 |    0.9 |

"Per 100 m²" is substantial plus secondary. Walkable area fell because buildings, plant and the pit now stand where there was bare floor.

## Limits that hold density down

- Main routes keep 8 m clear and side routes 4 m, with 3.2 m of headroom. Combat markers, cover points and gates keep their own clearance.
- At most 40 prop types per 48 m cell, because each type costs a draw call. The placer now refuses a new type in a full cell.

## Open views

Share of ground-level views longer than 110 m, sampled across each district.

| District        | Longest | Over 110 m |
| --------------- | ------: | ---------: |
| Ravel Gate      |   108 m |        0 % |
| Bracken Courts  |   149 m |     0.67 % |
| Kainos Freight  |   138 m |     0.43 % |
| Vale Condensers |   114 m |     0.03 % |
| Ash Transfer    |   113 m |     0.02 % |
| Narrow Iron     |   173 m |     0.84 % |
| Vesper Core     |   148 m |     0.62 % |

The remaining long views are accepted exceptions. The longest runs along x 188 in Narrow Iron.
