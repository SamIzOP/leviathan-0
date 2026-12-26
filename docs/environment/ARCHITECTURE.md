# How the environment is built

The level is code in `packages/shared/src/arch`. The server and client run the same functions, so what is drawn and what collides come from one description.

## Order

1. Seven district files in `arch/zones` build walls, buildings and landmarks.
2. `blocks.ts` adds nine generated service blocks and two firewalls.
3. `fitout.ts` divides and furnishes the eleven rooms.
4. `pit.ts` lines the casting pit in Narrow Iron: x 149…158, z −185…−117, 5 m deep, two stairs, two crossings.
5. `traversal.ts` adds slide ducts, wall-run screens, jumps and sight-breaking hoardings.
6. `stories.ts` places 35 scenes. Each looks for free ground near its site and never moves onto a route or marker.
7. `networks.ts` routes 25 pipe, cable and tramway lines between named plants.
8. `buildSkyline` draws the city beyond the wall, without collision.
9. `foundry-redesign.ts` then scatters the seeded loose props and markers.

## Rules

- A solid is drawn and collides. Trim is only drawn, and must hug a solid or be above head height.
- Every piece must trace back to the ground through contact.
- Drawing budgets per district are fixed: 26k / 45k / 50k triangles by distance, 3,000 colliders. Quality presets change shading and draw distance, never solids or routes.
- Full authoring rules: [CONTRACT.md](CONTRACT.md).

## Networks

A line is routed on a 3 m grid by least cost. It pays for height and turns, and cannot enter buildings, routes or marker clearances. It then gets posts, wall brackets, portals or trusses where it needs them, and a flanged connection at both ends. `level.networks` keeps the points and supports so the audit can check them.

## Sound

`packages/client/src/ambience.ts` synthesises seven soundscapes: filtered-noise beds, machine hums and ten kinds of distant event. Events use irregular intervals, come from positions around the player and are capped at four together. Going indoors dulls the outside. There are no audio files, and the existing volume settings apply.

## Credit

This stage starts from SamIzOP's unmerged branch `origin/environment-architecture` (029464d): the 54 named buildings, the nine landmarks, the forge families, the `Arch` builder and several audits. Added on top here: constraint generation, room fit-outs, pit, traversal, networks, scenes, skyline, ambience, structural audit and the tests for them.
