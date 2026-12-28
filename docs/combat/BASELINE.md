# Combat before this stage

What Prompt 4 left behind, read from the frozen original. [COMBAT.md](COMBAT.md) has the full description; its figures were measured then, on another machine (RTX 5070 Ti), and were not repeated here.

| Slot | Weapon        | Damage     | rpm | Magazine / reserve | Reload               | Falloff     | Hip / aimed cone |
| ---: | ------------- | ---------- | --- | ------------------ | -------------------- | ----------- | ---------------- |
|    1 | RIVET P-12    | 30         | 360 | 12 / 84            | 1.25 s               | 18 to 40 m  | 1.2° / 0.25°     |
|    2 | SPOOL SMG     | 13         | 900 | 36 / 216           | 1.6 s                | 10 to 28 m  | 2.6° / 1°        |
|    3 | BREAKER 8-GA  | 8 x 12     | 70  | 6 / 36             | 0.3 s + 0.48 a shell | 5 to 16 m   | 4.5° / 3.2°      |
|    4 | LONGLINE DMR  | 52         | 150 | 8 / 48             | 2.1 s                | 45 to 100 m | 2° / 0.05°       |
|    5 | SLAG LAUNCHER | 85, splash | 60  | 4 / 16             | 2.8 s                | none        | 0.6° / 0.2°      |

## Kept

One shared step for server and prediction, exact reconciliation of the weapon state, server-only hits and damage, the projectile, oil, fire, Fingers of God and crate systems, and slots 4 and 5 as development prototypes.

## Changed, and why

| Then                                                        | Now                                                                                             |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Firing and aiming stopped a ground sprint and slowed walks  | The three mission weapons never touch movement                                                  |
| Fire intervals in whole ticks                               | Fractional intervals, exact average rate                                                        |
| One reload time, rounds moved at the end                    | Tactical, empty and shell reloads; rounds move once, at the marks                               |
| Each shot jumped the aim in one step and never gave it back | A seeded pattern pushed in over 0.05 s, then returned as far as the player has not corrected it |
| Body and head boxes                                         | Head, torso, arms and legs that follow the posture                                              |
| Shots left the eye                                          | The muzzle must also be clear near the weapon                                                   |
| Rewind up to 300 ms, as the client asked                    | At most 200 ms, and never more than the measured latency justifies                              |
| Placeholder weapon shapes, none on other players            | Modelled weapons, hands and animation; weapons on every player                                  |

Recorded then: server tick mean 0.094 ms and p99 0.25 ms with 8 operators and 16 dummies; client frame mean 3.58 ms at LOW 1280 x 720 in a firefight. Raw files: [perf-low.json](perf-low.json), [browser.json](browser.json).
