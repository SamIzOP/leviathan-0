# Experiment: puddle mirror drawn inside the main pass

**Unfinished. Do not merge before it has been measured on this branch.**

Based on `fc79237` of `graphics-environment-overhaul`. The only code change is in `packages/client/src/world.ts`.

## Idea

On HIGH, puddles show a mirror image of the scene. `fc79237` draws it before the main image. That saves CPU work: nested inside the main pass, three.js rebuilds the program keys of seven materials twice a frame. But the slowest frames then became slower. This branch draws the mirror nested again, as the older build did, and keeps the other improvements in `world.ts`.

## Measurements

HIGH, 1920 x 1080, Intel UHD, display sync on, 2026-12-27. Average fps / slowest 1 %, one pair of numbers per run, in order.

| Build                                          | first-pass                                         | machinery                                          | interior                                           |
| ---------------------------------------------- | -------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------- |
| Older build, mirror nested                     | 46.1 / 32.3, 45.2 / 30.8                           | 39.9 / 28.8, 40.6 / 28.7                           | 40.0 / 31.5, 39.3 / 30.3                           |
| `fc79237`, mirror first                        | 45.7 / 26.7, 44.9 / 26.0, 39.9 / 21.3, 41.4 / 26.2 | 40.5 / 24.1, 40.5 / 23.3, 36.5 / 23.1, 38.1 / 21.1 | 39.7 / 23.5, 39.6 / 21.8, 35.3 / 22.8, 37.0 / 22.3 |
| Older build with the `world.ts` of `fc79237`   | 37.0 / 21.3                                        | 34.3 / 22.1                                        | 33.7 / 21.3                                        |
| Older build with the `world.ts` of this branch | 41.9 / 28.8, 38.1 / 23.4                           | 38.1 / 27.0, 37.2 / 29.1                           | 37.2 / 26.4, 36.4 / 26.4                           |

Raw data: `docs/perf/optimization/nested-mirror/`.

## What this does and does not show

- `world.ts` is the likely cause of the slower frames, and nesting the mirror wins back about 4 to 8 fps in machinery and interior. It still misses the target of 30.
- **This exact branch was never measured.** The runs used an older `arch-geometry.ts` and `arch-layer.ts` around the new `world.ts`.
- Only the first nested run has a direct partner from the same minutes. The machine slowed down during the session, so compare rows with care.
- Types and ESLint are clean and all 214 tests pass, but no test looks at the picture. The picture on HIGH and the loading warm-up with the nested mirror are not checked. The version on `fc79237` skipped the mirror's culling in the warm-up frame; this one does not.

## Next

1. Run `fc79237` and this branch side by side, alternating, three rounds: `GAME_URL=... npx tsx scripts/optimization-perf.ts <out dir> first-pass,walk,machinery,interior HIGH`.
2. Compare puddles on HIGH and the first seconds after loading.
3. If it wins, copy the change to `graphics-environment-overhaul` and say in `RENDERING.md` that mirror-first was reverted. If not, delete this branch.

Already tried for HIGH: a 60 % mirror saves 0.5 ms but is blurrier. No MSAA saves 4 ms but changes edges. Skipping the mirror with a water query gave nothing. Turning off canvas antialiasing saves about 2.2 ms of real frame time that the GPU timer does not show; the first-person weapon would then need its own antialiasing.
