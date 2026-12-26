# Rendering

Client only. `packages/shared` and `packages/server` are untouched, so collision, movement, networking and combat cannot be affected.

## Light and colour pipeline

One convention everywhere: linear, scene-referred values in which an unobstructed overcast sky is about 1.0 and a surface's radiance is about its albedo.

1. Albedo textures decode from sRGB. Normal, roughness and AO are data, packed in one texture (RG normal, B roughness, A AO).
2. The scene renders to an HDR target (R11G11B10 on LOW and MEDIUM, RGBA16F on HIGH).
3. `world-post.ts` applies AO, shafts, bloom, exposure, tone mapping, sRGB and grade, **once each**. `renderer.toneMapping` is `NoToneMapping` so nothing can be applied twice.
4. FXAA, light sharpening, vignette and grain run on the encoded image.

**Exposure is fixed** (authored value × 1.05). Inside an authored interior it opens by 1.28× over about two seconds. It never reacts to what is on screen.

**AgX instead of ACES.** Both are implemented and can be switched in the dev panel. AgX was chosen because it compresses the bright sky without the contrast and hue shift ACES gives rust and brick. It needs the grade's S-curve to avoid looking flat.

## Modules (`packages/client/src`)

| File                 | Job                                                                                                        |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `world-lighting.ts`  | Shared uniforms for every material, weather response, tiling noise texture                                 |
| `world-sky.ts`       | Procedural overcast sky, filtered (PMREM) environment, six-direction ambient read back from it             |
| `world-bake.ts`      | One-time GPU bake: sun shadow map, rain cover map, 2 m sky-visibility volume                               |
| `surface-shader.ts`  | Turns a `MeshStandardMaterial` into a world surface: projection, layers, wetness, lamps, haze, diagnostics |
| `world-materials.ts` | District materials, albedo normalisation, texture packing, procedural fallback maps                        |
| `world-windows.ts`   | Interior-mapped, sash, frosted, daylit and plain glass                                                     |
| `world-lamps.ts`     | 41 fixtures and extras; the best 2 / 4 / 8 light surfaces, the rest are emissive with a halo               |
| `world-decals.ts`    | Contact shadows and tyre tracks, one instanced draw                                                        |
| `world-post.ts`      | Post chain                                                                                                 |

## Techniques

- **Daylight.** A soft sun plus the filtered sky. Diffuse light is the ambient cube bent towards the visible part of the sky, so overhangs, alleys and undersides darken by themselves. Enclosed places receive a directionless bounce floor instead of going black.
- **Shadows.** The world is static, so one map covers all of it and is rendered once. No cascades, no transitions, no shimmer. **Players and other moving things do not cast into it.**
- **AO.** Baked sky visibility on every preset; half-resolution screen-space AO on MEDIUM and HIGH; contact decals under props.
- **Atmosphere.** Closed-form height fog in the surface shader with wavelength-dependent extinction (Rayleigh-like) and a forward lobe towards the sun (Mie-like). Thinner in the first 20–170 m. District tints cross-fade over about a second. It is an approximation, not a multiple-scattering simulation.
- **Shafts.** A short dithered march at quarter resolution through the same shadow map, so walls stop them by construction. They are weighted towards covered air and are nearly invisible outdoors. LOW skips them.
- **Splatting.** Ground: worn-through second material, compacted dirt, ash, cracks, moss, sheltered dust. Walls: surviving render, rain runs, rising damp, mineral bloom, soot. Metal: rust, bare edges, foot grime. Driven by world noise, orientation, height from the foot, distance to edges, rain exposure and district wear.
- **Albedo normalisation.** Each map is scaled so its average matches a target per family, which is why the game looks nearly the same with no downloaded textures.
- **Windows.** A ray–box room behind the pane with furniture, curtains and rare lamps. Panes may be missing, cracked, grimy or boarded. Buildings the player can enter get frosted glass outside and daylit glass inside, so nothing contradicts the real room.
- **Wetness.** Only where the cover map says rain can reach. Puddles form in noise lows on flat ground and reflect the filtered sky, with low rays darkened to stand in for surrounding buildings. HIGH adds one half-resolution mirror for standing water, shaded with the LOW branches.

## Presets

Every preset renders at full canvas resolution. LOW and MEDIUM share programs, so stepping down does not recompile.

|                    | LOW         | MEDIUM       | HIGH             |
| ------------------ | ----------- | ------------ | ---------------- |
| Colour target      | R11G11B10   | R11G11B10    | RGBA16F, 2× MSAA |
| Base textures      | 512         | 1024         | 1024             |
| Sun map            | 2048, 1 tap | 4096, 5 taps | 4096, 9 taps     |
| Environment        | 128         | 128          | 256              |
| Screen-space AO    | off         | 7 samples    | 10 samples       |
| Shafts             | off         | 8 steps      | 14 steps         |
| Interiors          | room only   | + furniture  | + second layer   |
| Lights on surfaces | 2           | 4            | 8                |
| Puddle mirror      | no          | no           | yes              |

## Optional HDR sky

Set `"environment": "/assets/hdri/<file>.hdr"` (or `.exr`) in `asset-manifest.json`. It replaces both the visible sky and its lighting. The two HDRIs shipped earlier are no longer used by default: the procedural sky lights the world so that background and lighting always agree.

## Developer tools

F4 → **GRAPHICS INSPECTION** (only when the server grants dev tools): exposure, environment, sun, ambient floor, scattering, wetness, reflections, shafts, AO, contrast, saturation, tone mapper, toggles for each technique and ten diagnostic views. Fog density is in WORLD / LOOK. A contact sheet of the views is in `docs/perf/graphics/checks/views.jpg`.

## Scripts

`graphics-capture.ts` (fixed cameras and image metrics), `graphics-compare.ts` (sheets), `graphics-perf.ts` (critical-path flight), `graphics-check.ts replay|quality|empty|views` (leaks and robustness). They need `npm run dev` and, if Playwright's own browser is missing, `CHROMIUM_PATH`.
