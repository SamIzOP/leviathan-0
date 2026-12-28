# Optional world assets

## Environment (Prompt 6) — 2026-12-27

No new downloaded files. Furniture, machines, scenes and ambience are code. Any model family can now be placed as a prop, and overrides in the manifest still apply to it. `npm run forge:export` writes 369 models, 61 MB (17 MB before the merged branch); the game only loads one if the manifest names it.

## Sky and material maps (Prompt 5) — 2026-12-26

- The sky and its lighting are procedural by default. To use an HDR instead, set `"environment"` in `asset-manifest.json` to a same-origin `.hdr` or `.exr`. It is desaturated and its sun softened at load. The two shipped HDRIs are no longer loaded by default.
- Normal, roughness and AO images are packed into one texture at load; the files on disk are unchanged. KTX2 albedo cannot be read back, so its average is assumed to be 0.2.
- Each albedo is scaled to a target average for its surface family, so replacement textures do not need to match the old brightness.
- Checked with every `/assets/` request answered 404: all three presets load without errors. Screenshot: `docs/perf/graphics/checks/empty-MEDIUM.jpg`.

## CC0 asset pipeline — 2026-10-24

The project now ships 54 CC0 models, 13 CC0 material sets and 2 CC0 HDRIs (35.5 MB), downloaded from Poly Haven and ambientCG.

- [tools/assets/README.md](tools/assets/README.md) covers the scripts, outputs and licence rules.
- [docs/dressing/DRESSING.md](docs/dressing/DRESSING.md) covers placement, zone material sets, performance caps and credits (author and source page per asset are in `asset-manifest.json` → `catalog`).

The client loads the colour, normal and AO maps of 11 of the 13 sets. Asphalt and dark metal are now drawn from the concrete picture by the architecture shader, which also computes roughness, so the `asphalt.wet` and `metal.dark` sets and all roughness and metalness maps ship but are no longer loaded (about 4.4 MB that could be removed).

The game still runs with every downloaded file missing. Props fall back to their forge families, materials to the procedural maps, and the HDRI to the procedural sky environment. This was checked with all 82 asset requests answered 404.

## Plant and structure forge — 2026-12-24

`forge-plant*.ts` and `forge-structures*.ts` add 63 families (27 plant, 36 structures): tanks, boilers, cooling plant, pipework, valves, gauges, cranes, conveyors, bridges, scaffolds, wagons, wrecks, machine tools, reinforced rubble and broken concrete. They also replace the older tank, vat, silo, gas-cylinder, freight-car and similar recipes. Sizes and triangle counts are in [the catalogue](docs/environment/CATALOGUE.md).

- Every family has three seeded variants that differ in structure, not only in colour. The same key, variant and seed always give the same model.
- Every variant stays within 6% of its nominal size, because the level fits models to that box.
- LOD1 drops rivets, bolts and fittings and gives rods and bars fewer sides; large shells stay round. Gameplay switches to it at 22, 40 or 60 m on LOW, MEDIUM or HIGH.
- A `prop.<family>` entry in the manifest overrides any of them with a GLB, as before. The nine landmarks are built from architecture pieces and keep their old keys: `prop.water-tower`, `prop.signal-tower`, `prop.gantry-crane`, `prop.gas-holder`, `prop.smokestack` (all three stacks), `prop.ore-bridge` and `prop.furnace`. `/?gallery=1` lists them and `npm run forge:export` writes them.

## Expanded procedural forge — 2026-10-23

The catalog now contains 123 families (369 seeded variants), including cooling towers, gas holders, signal towers, ore bridges, furnaces, vaulted and sawtooth roofs, sagging cables, curved pipes, arches, freight cars, collapsed overpasses, silos, ladles, slag pots, pump houses, forklifts, carts, scaffolds, tarps, workstations, lockers, damaged/open containers, substations and rubble. `/?gallery=1` includes every family and the existing 1.8 m human scale reference. `npm run forge:export` exports the complete catalog and its triangle/byte manifest.

The active level uses explicit `solid` or `decor` classification. Solid objects reference shared colliders. Thin skins, surface marks, cables, steam and sufficiently raised machinery remain decorative; the audit checks physical tops rather than assuming optional roofs are unreachable. Human-scale structural details, furniture, tanks, posts and thick pipes collide.

Any supported forge key can be added as `prop.<family>` to `asset-manifest.json` for a GLB override. Empty asset directories retain complete procedural rendering. Generated GLBs are optional export products, not runtime dependencies. See `docs/layout/gallery.json` and the acceptance report for the actual export/fallback checks.

The game runs with no files in `packages/client/public/assets`. Its procedural world, generated textures, sky, particles and synthesized audio are the default. No remote CDN or downloaded art is required.

`packages/client/public/asset-manifest.json` lives outside that optional directory. It maps model keys, surface texture sets, HDRI candidates and audio keys to same-origin URLs. Missing, malformed or unsupported files retain the fallback. Run `npm run assets:check` for a per-path report. Restart/reload after adding or replacing assets; a production build copies public files into dist.

## Layout and naming

| Directory under public/assets                         | Default names                                                                                                                                                                                                    | Guidance                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| models                                                | crate.glb, container.glb, car.glb, van.glb, barrel.glb                                                                                                                                                           | GLB preferred; glTF with local sidecars also works. Use Y-up, metres, no cameras/lights. Keep typical props below 20k triangles and 1 MB.                                                                                                                                                                              |
| textures/brick, concrete, asphalt, metal, wood, glass | albedo.jpg, normal.jpg, roughness.jpg, ao.jpg                                                                                                                                                                    | Tileable PBR maps, 512–1024 px recommended. Albedo uses sRGB; other channels are linear. On Foundry Row the brick, concrete, metal and wood maps fill in for a surface whose downloaded set is missing; to replace one specific surface, edit its paths under `materials`. Change manifest extensions for PNG or KTX2. |
| hdri                                                  | sky.hdr, sky.exr                                                                                                                                                                                                 | Equirectangular, 1k–2k recommended. First valid candidate supplies sky and PMREM reflections.                                                                                                                                                                                                                          |
| audio                                                 | rain.ogg, roof.ogg, wind.ogg, machinery.ogg, steam.ogg, crane.ogg                                                                                                                                                | Quiet seamless loops; mono positional emitters, stereo rain/wind. WAV/MP3 also work when supported by the browser; update manifest paths.                                                                                                                                                                              |
| audio                                                 | footstep-asphalt.ogg, footstep-concrete.ogg, footstep-metal.ogg, footstep-wood.ogg                                                                                                                               | Short, normalized without clipping, approximately 0.1–0.3 seconds. Wet exterior steps retain the synthesized splash layer.                                                                                                                                                                                             |
| audio                                                 | movement-slide.ogg, movement-wallstep.ogg, movement-thrust.ogg, movement-walljump.ogg, movement-mantle.ogg, movement-handslap.ogg, movement-land.ogg, movement-wind.ogg, movement-crouch.ogg, movement-stand.ogg | Optional `movement.*` keys. Slide and wind are seamless loops (pitch and level follow speed); the rest are short one-shots. Surface colour is synthesized; files replace the synthesized layer.                                                                                                                        |

Model keys use `prop.<kind>`. Each matching authored collider instance is replaced only after successful loading. The renderer scales the model independently on all three axes to the collider AABB, centres X/Z and snaps its minimum Y to the collider bottom. Author a matching silhouette to avoid distortion or collision mismatch. Imported geometry is visual only; it never changes shared collision. Global cold grading and grime still apply. Geometry with missing/invalid files remains procedural. A key with no authored instances (currently barrel) is supported for future level data but does not create objects by itself.

Weapons are code too. An optional `weapon.<id>` model entry (`kestrel`, `riveter`, `breaker`, `longline`, `slag`) replaces parts of the first-person model: each node named like a part (`body`, `magazine`, ...; the list is `PART_NAMES` in `packages/client/src/combat/weapon-parts.ts`) takes that part's place and keeps its animation. Use metres and the part's own pivot as origin; `npm run forge:export` writes the built-in weapons as a template. Missing files and parts stay procedural. Other players' weapons are not replaced. No weapon file ships today.

Draco decoding uses `/decoders/draco/`; KTX2/Basis uses `/decoders/basis/`; Meshopt is bundled in the client. These files ship locally from the installed Three.js distribution. Decoder READMEs include upstream license references; Three.js and Meshopt use MIT, Draco and Basis Universal use Apache-2.0. Preserve the bundled notices when redistributing. Compressed payload formats are wired to their loaders; the acceptance fixture exercises uncompressed glTF replacement and AABB fitting.

## Credits record

When supplying third-party art, create `assets/CREDITS.md` with one row per asset or set:

| Manifest key / files              | Work and author                  | Original source URL    | License and license URL         | Changes                                     | Acquisition date |
| --------------------------------- | -------------------------------- | ---------------------- | ------------------------------- | ------------------------------------------- | ---------------- |
| prop.example / models/example.glb | Exact credited title and creator | Original download page | Exact license/version and terms | Rescale, decimation, texture edits, or none | YYYY-MM-DD       |

Keep required license text beside the asset. Do not label unknown provenance as CC0. The current optional assets directory contains no external art; procedural content is generated by this project. Existing font licenses remain under public/fonts. Optional menu background files use the pre-existing menu pipeline and are independent of the world manifest.

## Inspection

F4 → WORLD / LOOK adjusts exposure, cold tint and effects. Operator Settings → Graphics selects LOW/MEDIUM/HIGH/AUTO and grain/bloom amounts. The service readout reports procedural/loaded prop paths for diagnostics. Asset replacement, empty-folder rendering and environment audio are covered by the reports linked in ACCEPTANCE.md.

## Model forge and export

Open /?gallery=1 with development tools enabled to inspect every environment asset and its three variants. The seed changes deterministic wear/serial and debris variation. The silhouette, wireframe, collider overlay and dimensions use metres; the reference is 1.8 m tall. LOD1 removes ornamental details and uses simpler radial primitives. Gameplay additionally culls distant detail batches.

Run npm run forge:export to regenerate every GLB in packages/client/public/assets/models/generated and their manifest.json. These generated models are original project assets; no third-party credits are required for them. GLBs contain mesh geometry, material factors, UVs and collider metadata. Runtime procedural textures are not baked into the GLBs. The generated files are optional and are not fetched during normal fallback play.

Every catalog model has a prop.<key> entry in the main asset manifest. A valid GLB at that entry overrides its authored instances; otherwise the forge builds them. To use an exported variant later, point the corresponding main manifest key to its generated path. The previous prop.car path remains an alias for the sedan. No asset installation is required to play.
