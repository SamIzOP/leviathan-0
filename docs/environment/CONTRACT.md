# Environment authoring contract

How the seven districts of Foundry Row are built, and the rules every piece has to pass. Art direction: cold, damp, oppressive heavy industry. Near-monochrome greys, steel blues and soot browns. Nothing clean, glossy, saturated or toy-like.

## Pipeline

`buildFoundry()` lays out ground, routes, rooms, gates and boundary walls. `buildArchitecture()` (`packages/shared/src/arch/`) then adds the buildings, wall frontages, heroes and landmarks, one module per district in `arch/zones/`. Loose dressing is scattered last, around whatever is there.

Everything is authored through `Arch` (`arch/builder.ts`). Read that file first; it is short.

| Call                                                             | What you get                                                                                                                               |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `building(k, zone, {id, name, x, z, turn, w, d, h, roof, hero})` | Registers a building and returns its frame                                                                                                 |
| `landmark(k, id, zone, x, z, height, model)`                     | Registers a landmark; its tier 0 pieces are never distance culled. `model` is the manifest key and footprint of a GLB override             |
| `roomFrame(k, roomId)`                                           | Frame for the outside of an enterable room (`{arch, w, d, h}`)                                                                             |
| `wallFrame(k, owner, zone, x, z, turn)`                          | Frame for relief on a boundary or divider wall                                                                                             |
| `a.box / a.mass(name, shape, x, y, z, w, h, d, finish)`          | Rendered **and** solid. Shapes: `box cylinder cylinderX prismX prismZ shedE/W/S/N vaultX vaultZ taper pyramid` (sloped shapes need h >= 1) |
| `a.trim(shape, ...)`                                             | Render only. All of the above plus `cylinderZ dome cone ball archRing archFill elbow ring frustum:0.7`                                     |
| `a.bar(a, b, t, finish)`, `a.pipe(points, dia, finish)`          | Braces, lattice, cables, pipe runs with flanges                                                                                            |
| `a.face('front', plane)`                                         | Facade helper: `opening window trim shape mass decal text bays`                                                                            |
| `a.stain(...)`                                                   | Ground or roof decal                                                                                                                       |
| `a.model(name, family, x, y, z)`                                 | Blocking forge model at real size                                                                                                          |
| `a.at(x, y, z, quarter)`                                         | Child frame for wings and repeated units                                                                                                   |

Local axes: x along the front, y up, z towards someone looking at the front. Every `y` is the **bottom** of the piece. `turn` 0/1/2/3 faces the front south (+z) / east / north / west. Finishes, window tiles and decal tiles are listed in `arch/finishes.ts`. `zones/entrance.ts` has a worked example.

Detail tiers: 0 = silhouette and massing, always drawn. 1 = mid distance, drawn to about 85-125 m. 2 = close detail (rivets, handles, tie rods), drawn to about 30-50 m.

## Rules

`npx tsx scripts/arch-check.ts <zone>` checks all of these in about two seconds and must be clean.

1. **Nothing floats.** Every piece touches something that leads down to the ground. Decks longer than 12 m need a column, bracket or wall every 10 m. Roofs sit on walls, crowns sit on tanks, tanks sit on legs or saddles.
2. **Collision matches what is drawn.** Anything a player could walk into below 2.6 m is a mass. Trim may stand at most 0.35 m off a mass at that height.
3. **Traversal stays clear.** Do not overlap the grey masses that are already there (trucks, wagons, containers, stairs, partitions other than to dress their faces). Stay out of the red and orange reservations on `npx tsx scripts/arch-plan.ts <zone> <out.jpg>`, off the markers, out of rooms, room doors (4 x 3.6 m, centred on both z faces, keep 5 m free in front) and gate openings (10 m). Over a route keep 3.4 m headroom.
4. **No new way up.** Players climb 2.4 m by double jump. Between 0.35 m and 4.6 m above any floor leave no ledge deeper than 0.3 m that leads higher. Low plinths are fine. Never set `platform`.
5. **The gate-workshop and bracken-tenement roofs are playable**: leave them flat, open and reachable from their stair towers.
6. **Leave room to fight.** Cover, dressing and enemies need open ground: build along walls and edges and in clear islands, not wall to wall.
7. **Landmarks must stay visible** from the ground 150-250 m away. Ordinary buildings top out at 24 m, heroes and wall frontages at 34 m, except slender parts such as chimneys.
8. **Budget per district**: tier 0 26k, tier 1 45k, tier 2 50k triangles, 3,000 colliders (a sloped mass costs 20, a cylinder 24). Bars are cheap, cylinders cost about 60-100 triangles.
9. **Deterministic**: no `Math.random`, `Date` or iteration over unordered state. For variety use index arithmetic or `seeded()` from `forge-data.ts`.

## What good looks like

- A building reads in silhouette first: two or three stepped heights, a real roof form, one vertical accent, something broken or patched.
- Base, middle and top differ. Damp plinth, wall with bays, cornice or eaves, roof with thickness and overhang.
- Facades are compositions, not grids: paired bays, a blind bay, a bricked opening, a loading door, a stair window, a bay of louvres. Never more than four identical openings in a row.
- Entrances are recessed or canopied, 2.2-3 m high doors, 3.6-4.5 m for wagons. Storeys are 3.4-4.5 m. A sill sits at 0.9-1.2 m inside, so 1-3 m outside.
- Structure is legible: piers under loads, brackets under galleries, bracing in frames, saddles under vessels, hoods over doors.
- Ageing follows gravity and use: streaks under sills and pipe joints, rust below brackets, damp at the ground, oil by machines, soot above vents and furnaces, spalling at corners.
- Two neighbouring buildings never share archetype, roof and height.

## Looking at it

`npx tsx scripts/arch-shot.ts <out.jpg> "x,y,z,tx,ty,tz" ...` renders any cameras in about 6 s without the dev server (`PRESET=LOW`, `NO_ASSETS=1`, `COLUMNS=2`; `--stations 3-rail` uses the fixed before/after cameras; `--forge tank,boiler` shows forge models). Player eye height is 1.65.

## Forge models

New plant families and sizes are in `forge-plant.ts`, cranes, wagons, wrecks and rubble in `forge-structures.ts`, older ones in `forge-data.ts` and `forge-industrial.ts`. The world fits every model to its nominal box, and the collider is that whole box, so open frames (scaffold, pipe racks, cranes) players could walk through are authored from masses instead, or placed where nobody can enter.
