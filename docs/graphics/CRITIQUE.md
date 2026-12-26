# Baseline critique (before Prompt 5)

Twenty fixed cameras, MEDIUM, 1920×1080, `docs/graphics/before/`. Numbers are CIE L\* (0–100) from the saved PNGs, HUD hidden, weapon region excluded; raw values are in `before/metrics-medium.json`. Cameras are in `scripts/graphics-stations.ts`.

## What was measured

Averages over the 20 views: median L\* **26**, shadows (5th percentile) **15**, highlights (98th) **55**, near-black pixels 0.07 %, clipped pixels 0 %.

So the image was not mostly black. It was squeezed into a narrow, low band: half of every frame sat below L\* 26 and a daylight sky only reached 55–64. Raising exposure alone would have produced flat mid-grey.

## What was wrong, by screenshot

| Screenshot                            | Problem                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `01-entrance-street`, `17-wet-ground` | Ground is one uniform grey sheet. Windows are flat blue-grey rectangles.                               |
| `02-entrance-plaza`, `04-rail-yard`   | Large walls of near-black square panels. Rails, crates and cover blend into them.                      |
| `09-`, `10-`, `11-interior-*`         | Interiors have no daylight source: windows exist outside but not inside. Highlights stop at L\* 35–42. |
| `10-interior-tenement`                | Floor flickers against the ground plane (both at y = 0).                                               |
| `11-interior-hall`, `20-pumps-high`   | Oil stains are opaque dark rectangles that look like rubber mats.                                      |
| `15-landmark-stacks`                  | Darkest frame: shadow L\* 10, 0.49 % near-black.                                                       |
| `17-wet-ground`, `19-close-machinery` | Rain ripples are huge white rings. Nothing reads as wet.                                               |
| All                                   | A fine diagonal hatch over dark areas. Unlit white sign strips are the brightest things on the street. |

## Causes found in the code

1. **Tone mapping and exposure never ran.** The scene was drawn into a render target, where Three.js skips both. The ACES setting and `exposure: 1.05` had no effect.
2. **Albedo was multiplied down three times.** Dark authored hex colours × already dark photographs × 0.8 macro × 0.78 damp gave an effective albedo near 0.04. Real brick and concrete are 0.15–0.35.
3. **The environment was scaled to a low target** and clamped at 0.75, so the image-based light could not act as daylight.
4. **Only a hemisphere and a weak directional light, no shadows or occlusion.** Every surface facing the same way had the same value.
5. **Dark fog colours** pulled distance towards charcoal instead of bright haze.
6. **The grade darkened again:** tint ≈ 0.86, × 0.94, vignette 0.26, AO 0.55.
7. **The hatch was film grain added in linear light** before sRGB encoding, which amplifies it in the darks. The post pass also had chromatic aberration.
