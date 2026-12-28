# Weapons

The data is in `packages/shared/src/weapons.ts`; every tuned value has its reason next to it. The simulation is `packages/shared/src/combat.ts`, and the same code runs on the server and in client prediction. Measured figures are in `docs/perf/combat/harness.json` (`npm run combat:harness`).

## Roster

| Slot | Weapon         | Mode                         | Damage  | Head | rpm | Magazine / reserve | Reload                    | Equip / holster | Aim    | Falloff           | Range |
| ---: | -------------- | ---------------------------- | ------- | ---- | --- | ------------------ | ------------------------- | --------------- | ------ | ----------------- | ----- |
|    1 | KESTREL-9      | semi                         | 32      | 1.75 | 360 | 15 / 90            | 1.35 s, empty 1.65 s      | 0.22 / 0.16 s   | 0.15 s | 35 to 85 m, 60 %  | 120 m |
|    2 | RIVETER-30     | automatic                    | 21      | 1.6  | 720 | 30 / 180           | 1.85 s, empty 2.25 s      | 0.32 / 0.22 s   | 0.20 s | 55 to 120 m, 60 % | 180 m |
|    3 | BREAKER-8      | cycled (`pump`)              | 10 x 12 | 1.25 | 90  | 8 / 48             | 0.35 + 0.48 a shell + 0.3 | 0.38 / 0.28 s   | 0.25 s | 12 to 28 m, 15 %  | 55 m  |
|  4–5 | LONGLINE, SLAG | prototypes, development only |         |      |     |                    |                           |                 |        |                   |       |

Slots 1–3 are the mission loadout (`LOADOUTS.mission`). They have no effect on movement: `tests/combat-movement.test.ts` compares every tick bit for bit with an unarmed operator. The two prototypes keep their old slowdowns.

## Fire timing

The simulation runs at 60 Hz, but the time between shots is a fraction of a tick (`fireInterval`). The unused part of a tick carries over only into a shot on the very next eligible tick, so held fire keeps the exact average rate and a pause never earns an early shot. A press up to 0.12 s before the weapon is ready still fires, once. The cooldown belongs to the weapon that fired: another weapon is limited only by holster and equip time, and no switching sequence beats a rate.

## Reloading

Rounds move once, at one moment: when the magazine seats (`reloadMarks.in`), or when a shell enters. Cancelling earlier moves nothing; cancelling later keeps the rounds. Switching cancels a reload. A trigger pull interrupts a shell reload once there is a shell in the magazine; magazine reloads block the trigger. Use `reloadPhase` for animation and HUD progress.

## Spread and recoil

- The cone is hip spread, plus one penalty for the movement state (run, air, slide or wall), plus bloom from sustained fire. Full aim replaces hip spread with aimed spread and keeps `adsSpreadScale` of the other two (40 %; the prototypes keep all of it).
- Bullets are uniform in the cone. The scattergun uses rings: one pellet in the centre, three around it and six outside.
- Directions come from the operator's `seed`, the shot number and the pellet number. The seed is random for each operator and spawn, and is sent only to its owner.
- `recoilKick` gives the kick for a place in the burst: a fixed pattern with up to 8 % seeded variation. `RecoilController` adds it to the real aim over 0.05 s, then returns only what the player has not already corrected. It stops as soon as the player steers the other way.

## Adding or changing a weapon

Append to `WEAPONS` (slots are array positions on the wire), keep values inside `WEAPON_LIMITS`, and add the id to `LOADOUTS.mission` if operators should carry it. Then run `npx vitest run tests/combat` and `npm run combat:harness`.

The firing range is described in [FIRING_RANGE.md](FIRING_RANGE.md).
