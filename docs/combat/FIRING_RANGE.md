# Firing range

A development-only level for measuring the weapons. Start the server with `DEV_TOOLS=true` and open `/?solo=1&level=range`. Only the development entry points register it: a production build has no range geometry, and a server without development tools refuses the request.

`packages/shared/src/firing-range.ts` is registered only by the development entry points. It exports `RANGE_STATIONS`, `RANGE_BOARDS`, `RANGE_DISTANCES`, `RANGE_SURFACES`, `RANGE_COVER` and `RANGE_TARGETS`.

Stand on a pad to use it; the panel at the top left names the pad and compares measured values with the weapon data.

| Pad                  | What it does                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| Weapon               | `E` gives and equips the weapon and restarts its measurements                                        |
| Ammunition           | Walk over the crate                                                                                  |
| Timing               | `E` restarts the measurements                                                                        |
| Recoil, spread       | 10 m from a board that marks your accepted shots on a grid of one degree; `E` clears it              |
| Surfaces             | One panel per impact surface; `E` clears the marks                                                   |
| Corner and low cover | Cover of 0.90, 1.05 and 1.60 m: from behind 1.05 m, crouched, the eye is clear and the muzzle is not |

Fire rate, reload, switch and aim times are measured from the predicted ticks. Accuracy, damage and hit regions come only from server events. The COMBAT section of the developer panel (F4) holds the test switches and the live diagnostics; DEBUG DRAW holds the shot, hit volume, muzzle and range overlays.

## Targets and lanes

- 25 steel targets, coloured by hit region, fold down at zero health and stand up again. Lanes are marked at 5, 10, 20, 30, 50, 75, 100 and 150 m.
- Four targets move on fixed paths (`move-near`, `move-fast`, `move-depth`, `move-lift`). `targetPose(target, tick)` is a pure function of the server tick, so every client sees the same path. TARGET SPEED in the developer panel scales it; 0 stops them.
- Slide lane (x -40): a 10 m run-up to a 4 m tunnel only 1.2 m high.
- Wall-run lane (x 33): a 40 m runnable wall on the left, with targets on the right.
