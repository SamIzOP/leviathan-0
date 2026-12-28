# Districts

Bounds, order, gates, routes and encounter markers are unchanged. Every building is listed in [CATALOGUE.md](CATALOGUE.md).

| District        | Reads as                                     | Hero and landmarks              | Generated blocks         | Sound                                  |
| --------------- | -------------------------------------------- | ------------------------------- | ------------------------ | -------------------------------------- |
| Ravel Gate      | Red-brick works entrance, stone trim, clocks | Ravel Gatehouse; water tower    | Stores                   | Rain on paving, wind in the gate steel |
| Bracken Courts  | Crowded tenements, setts, washing lines      | Bracken Buildings; signal tower | Lodgings, stair house    | Wind between blocks                    |
| Kainos Freight  | Rail sheds, timber, corrugated iron          | Train shed; freight gantry      | Tariff house, lamp store | Rain on sheet iron                     |
| Vale Condensers | Pale render, domes, pipes                    | Engine house; gas holder        | Dosing house             | Running water, steam                   |
| Ash Transfer    | Soot, bunkers on legs, cinder ground         | Ash breaker; three stacks       | Assay house              | Low rumble, wind over stacks           |
| Narrow Iron     | Steel vault, galleries, casting pit          | Erecting hall; ore bridge       | Tool store               | Air moving in a great shed             |
| Vesper Core     | Bare concrete and dark plate, furnace glow   | Cast house; furnace             | Relay house              | Furnace throat, cooling water          |

## Rooms

| Room                  | Purpose                 |
| --------------------- | ----------------------- |
| Gate workshop         | Vehicle repair          |
| Dispatch office       | Dispatch and passes     |
| Bracken tenement      | Common lodging          |
| Communal workshop     | Canteen and washing     |
| Freight depot         | Goods sorting           |
| Signal control        | Signal frame room       |
| Vale pump house       | Main suction pumps      |
| Compressor house      | Works air supply        |
| Ash control           | Ash plant control       |
| North-light warehouse | Pattern and mould store |
| Vesper control        | Furnace control room    |

Each has at least two doorways of 4 × 3.6 m. Eight also have a broken window low enough to climb through.

## Scenes

Five per district. The machines are inert scenery.

| District        | Scenes                                                                                                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ravel Gate      | Luggage queue that broke and ran (14, 33); overrun guard post (−14, 60); tram-shelter camp (27, 65); lorry driven at the gate (−9, 24); first machine through (18, 22) |
| Bracken Courts  | Washing still out (−150, 43); abandoned street supper (−137, −23); half-loaded van (−95, 8); chalk game round a dud (−181, −49); furniture barricade (−181, −13)       |
| Kainos Freight  | Dropped sling load (−100, −138); unfinished track (−170, −228); forklift against a machine (−190, −140); searched crates (−175, −91); lookout's stove (−76, −150)      |
| Vale Condensers | Unfinished sandbag line (−17, −161); main cut on purpose (16, −210); drowned machine (−50, −196); shot chemical drums (−40, −120); engineer's camp (20, −125)          |
| Ash Transfer    | Burned convoy (46, −77); sifted ash (−40, −98); machine caught in slag (4, −81); stokers' memorial (−53, −20); shutter torn from inside (44, −33)                      |
| Narrow Iron     | Machine never finished (146, −106); strikers' beds (72, −155); crane used as a hammer (70, −124); rescued drawings (123, −229); breached guard screen (175, −77)       |
| Vesper Core     | Last line facing the furnace (95, 52); three stopped machines (177, −43); scarred blast door (172, 34); burned records (84, −40); tapping bars laid out (177, 20)      |

## Yard works

Added in the final polish (`packages/shared/src/arch/yard-works.ts` and `polish.ts`), after everything else is placed, so no earlier piece moved. All of it collides and stands clear of lanes, markers and cover.

| District       | Added                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| Bracken Courts | Coal and store lock-ups, brick yard walls, tram shelters, wash house, rent office, police box                |
| Kainos Freight | Wagons on the sidings, steel racks, packing cases, new boilers, yard substation, weigh and tally offices     |
| Narrow Iron    | Steel racks, crane store, crane substation, wagons, boilers, packing cases, buffer wall under the ore bridge |
| Vesper Core    | Wagons, pressure vessels, cyclones, boilers, supply substation, lock-ups, gauge hut                          |

- **Kainos Freight walls:** the 45 m dock screen is now six goods bays with shutters, a door and wall jibs. The 48 m wall beside the east lane has brick, render and concrete bays, blocked arches and a service pipe. Both stay flush for wall-running.
- **Bracken tenement roof:** two roof lights, a party wall with a chimney stack, felt laps and patches.
- **Room interiors:** a rail on corbels at 6 m, with blocked lights and louvres above it.
- **Landmarks:** above 14 m they darken and their thin members are up to 70% thicker, so they stand out against the sky.
- **Drawing cost:** in Narrow Iron and Vesper Core, pieces under 90 cm are now drawn close up only.

[Before and after](../optimization/environment-before-after.jpg).
