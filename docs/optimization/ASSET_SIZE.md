# Asset and repository size

Measured on commit `caa7c1c` (Prompts 5 and 6).

| Tracked files                                                | Files |     Size |
| ------------------------------------------------------------ | ----: | -------: |
| Source (`packages/*/src`)                                    |   230 |   2.5 MB |
| Scripts, tests, tools                                        |    80 |   0.6 MB |
| Runtime assets (CC0 models, textures, HDRI, fonts, decoders) |   179 |  38.7 MB |
| Generated GLB exports                                        |   370 |  61.2 MB |
| Documentation images                                         |   362 | 406.1 MB |
| Documentation data (JSON)                                    |    98 |  39.8 MB |
| Documentation text                                           |    53 |   0.2 MB |

Images by folder: layout 194 MB, graphics 112 MB, screens 74 MB, environment 47 MB, dressing 19 MB. There are no byte-identical duplicates over 50 kB. The Git object store is 467 MB, mostly images from earlier stages.

## Changed

- **Production package: 99 MB → 40 MB.** All 370 exported forge models (61 MB) were copied into `dist`, although no manifest entry names one. The client build now ships only the exports that `asset-manifest.json` names. The files under `public/` and `npm run forge:export` are unchanged, so an override still works by naming its path.
- **New screenshots** in this stage are JPEG contact sheets instead of full-size PNG files.

JavaScript is 2.0 MB before compression, of which 1.5 MB is Three.js and the renderer.

## Recommended, not done

These delete or move tracked files, or change deployment, so they need your decision.

1. **Stop tracking `public/assets/models/generated/`** (61 MB). `npm run forge:export` recreates it. `scripts/revision-assets.ts` uses two of the files and would have to export them first.
2. **Convert the full-size PNG screenshots to JPEG.** The 1080p environment set averages about 0.3 MB a picture; the older PNG files average about 2 MB. This would save roughly 280 MB in a checkout, but not in the history.
3. **Minify `docs/layout/level-after.json`** (37 MB) or stop tracking it. It is a snapshot that `npm run level:map` rewrites.
4. **Add `docs/` to `.dockerignore`.** The image build copies about 450 MB that it never uses.

Shrinking the existing history would need a rewrite, which is ruled out here.
