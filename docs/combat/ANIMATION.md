# Weapon models and animation

Everything is procedural and built in `packages/client/src/combat/`. No file has to be present.

| File                                           | Holds                                                                                    |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `weapon-geometry.ts`                           | `Sculptor`: chamfered outlines, sections, boxes, lathes, studs, labels                   |
| `weapon-material.ts`                           | The one shared material (wear, grime, cloth) and the marking atlas                       |
| `weapon-parts.ts`                              | Finishes, `WeaponSpec`, `Grip`, part names                                               |
| `weapon-{kestrel,riveter,breaker,heavy}.ts`    | The five designs: parts, grips, sight points, muzzle, ejection port                      |
| `weapon-models.ts`                             | `buildWeapon`, `remoteWeaponGeometry`, `overrideParts`                                   |
| `hand-pose.ts`, `glove-geometry.ts`, `arms.ts` | Grip solver, skinned glove and sleeve, two-bone arm                                      |
| `weapon-anim.ts`                               | Springs, tick clock, reload tracks, one `Profile` per weapon id                          |
| `weapon-rig.ts`                                | Adds the layers, moves the parts, places the hands. Runs in Node                         |
| `viewmodel.ts`                                 | Scene, camera and lights of the first-person pass                                        |
| `remote-weapons.ts`                            | Weapons and simple arms on the avatars of other players                                  |
| `weapon-scenarios.ts`                          | Scripted inputs through the real `stepWeapon`, for the gallery, the sheets and the tests |

Specs are in millimetres: x right, y up, f forward. The origin is the top of the pistol grip.

## Rules

- **The simulation leads.** Reload poses are a function of `reloadPhase`; nothing is timed by the animation. A cancelled, interrupted or corrected reload changes the target pose at once, and the difference to the pose on screen fades in about 0.25 s.
- **Aim is exact.** `aimPose` puts the rear and front sight points on the camera axis. While aimed, only distance and roll about that axis may change, so recoil or a wall-run cannot move the sights off the centre.
- **A shot ends the sprint pose in the same frame.** `Viewmodel.fire` does it, so call it before `muzzleWorld`.
- **Springs are closed-form** (`Spring.step`). They give the same result at any frame rate.
- **Hands follow parts.** A grip belongs to a part (`supportOn`, `rackOn`, magazine or shell), so a hand on the pump or handle moves with it.
- **Arms never stretch.** If a target is out of reach, the shoulder slides.

## Layers

Hip or aim pose, then: reload, sprint, slide, obstruction, mantle, stow, stride, breathing, look lag, air, landing, strafe, recoil, and last the lean for slides and walls. All of them except recoil, reload and lean fade out with aim.

## Tuning a weapon

Change its `Profile` in `weapon-anim.ts`. To add a weapon, write a `WeaponSpec`, add it to `WEAPON_SPECS` and give it a profile. Unknown ids fall back and never throw.

## Checking

- `npx tsx scripts/weapon-sheet.ts <folder> [sheet regex]` renders contact sheets on the GPU without a server. Examples are in `docs/combat/screenshots/`.
- `/?gallery=1&weapon=riveter&animation=empty&time=1.4&fp=1` opens one pose in the gallery.
- `npx vitest run tests/weapon-anim.test.ts` covers sight alignment, frame rates, arm length, wrist bend, finger overlap, reload continuity and triangle budgets.

## Replacing a model with a file

Add `weapon.<id>` to `models` in the asset manifest. A GLB node named like a part (`body`, `magazine`, `action`, `trigger`, `charging`, `foregrip`, `sight`, `shell`) replaces that part, in the part's own space. Missing nodes stay procedural. `npm run forge:export` writes the procedural weapons as GLB files with these names, as a starting point. The wear shader is not baked into them.
