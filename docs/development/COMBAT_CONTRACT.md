# Combat contract (Prompt 7, Part B)

Approved by the lead. Owners implement it; anyone else codes against it. Propose changes to the lead, do not improvise them.

The project already has a combat core (Prompt 4: `weapons.ts`, `combat.ts`, `combat-server.ts`, `client/src/combat/`). This stage **upgrades it in place**. No second system beside it.

## Roster (`packages/shared/src/weapons.ts`)

| Slot | Key | id         | Name                              | Replaces            |
| ---- | --- | ---------- | --------------------------------- | ------------------- |
| 0    | 1   | `kestrel`  | KESTREL-9                         | `rivet`             |
| 1    | 2   | `riveter`  | RIVETER-30                        | `spool`             |
| 2    | 3   | `breaker`  | BREAKER-8                         | `breaker` (retuned) |
| 3    | 4   | `longline` | unchanged, development rooms only | —                   |
| 4    | 5   | `slag`     | unchanged, development rooms only | —                   |

Production loadout: slots 0–2, from one exported mission setting (`LOADOUTS`), not a literal in the server. Development rooms own all five. Oil, fire, Fingers of God and ammo crates stay exactly as they are.

## Movement is untouched

The three stage weapons have `moveSpeed: 1`, `adsMoveSpeed: 1`, `sprintToFire: 0`, `blocksSprint: false`. Firing, aiming and reloading must give bit-identical `MoveState`, position and velocity to not doing so. A test proves it over the traversal routine. Slots 3 and 4 keep their old hooks through data.

## `WeaponStats` additions

`category`; `reloadEmpty`; `reloadMarks: { out, in, rack }` as fractions of the reload; `reloadStart`, `reloadEnd` (shell loading: before the first shell, closing the action after the last); `holsterTime`; `spreadAir`; `spreadSlide`; `spreadWall`; `recoilPattern: readonly (readonly [pitch, yaw])[]` in degrees, last entries loop; `recoilAds`; `recoilRecover` (deg/s); `recoilDelay` (s); `blocksSprint`; `pelletPattern: 'cone' | 'rings'`. Existing names stay (`headshot` is the critical multiplier, `falloffStart` the effective range, `range` the maximum).

## `CombatState` (owner only, predicted, compared exactly)

- `cooldown` becomes fractional ticks. A shot adds the exact interval `60 / rpm / dt`; the remainder (< 1 tick) carries only into the very next eligible tick. Idle clamps to 0. So any rpm is exact over time and nothing can bank a burst.
- `reload` (ticks left in the stage), `reloadTotal`, `reloadKind`: 0 none, 1 tactical, 2 empty, 3 shell start, 4 shell insert, 5 shell close. `inserted: boolean`.
- `from`: slot being holstered while `draw` runs; `drawTotal`.
- `burst`: shots in the current burst, for the recoil pattern. `seed`: 32-bit salt, set by the server at spawn. The client never sends it.

## Ammunition transactions (the only places ammunition moves)

1. Accepted shot: magazine −1.
2. Magazine reload: at `reloadMarks.in`, once: `take = min(capacity − mag, reserve)`.
3. Shell: at the end of each insert stage: magazine +1, reserve −1.
4. Existing crates and development refills.

Cancelled before the mark: nothing moves. Cancelled after it: the rounds stay. Firing interrupts a shell reload when the magazine is not empty. Switching cancels any reload.

## Shared pure functions

- `currentSpread(w, c, entity, dt)` in degrees: the simulation and the crosshair both use it.
- `reloadPhase(c, w)` → `{ kind, t, inserted }`; animation, HUD and audio derive from it, never the reverse.
- `recoilKick(w, burst, seed, ads)` → degrees; `RecoilController` (pure class): adds the kick to the player's real aim over a few frames and later returns only the part the player has not already compensated. It never moves the view against live mouse input.
- `pelletDirections(...)`, seeded from `seed` and `shots`.
- `shotPath(world, eye, yaw, pitch, dir, range)`: eye ray finds the target point; the path from the shoulder/muzzle point must be clear near the weapon, else the shot stops at that obstruction. Used by the server for truth and by the client for tracers and the blocked-muzzle cue.
- `raycastWorld` also returns the `box` it hit.
- `hitVolumes(pose)`: head, torso, arms, legs, turned with yaw, following standing, crouching, sliding and wall-running. `HitZone = 'head' | 'torso' | 'arms' | 'legs' | 'weak' | 'body'` (`body` = damage with no location: blast, fire).
- `impactSurface(level, box, point)` → steel, concrete, brick, wood, glass, rubber, asphalt, water, machinery. Client only: cosmetic, so it costs no bandwidth.

## Cues from `CombatStep.cues` (local feedback, one each)

`empty`, `reload`, `mag-out`, `mag-in`, `rack`, `shell-in`, `reload-done`, `switch`, `raise`, `cycle` (scattergun action after a shot).

## Protocol 4 (additive)

- `Entity.action`: public bits for remote presentation: `ACTION = { ads: 1, reload: 2, shell: 4, draw: 8, blocked: 16 }`.
- `shot` event: `seq` (shooter's shot number). `hit` event: `id` (`shooter:seq:target`), `zone` as above, `crit`. Clients drop ids they have seen.
- Rewind cap 200 ms, and never more than the server's own measured latency plus interpolation plus a small slack allows. `view` is a claim, not a fact. Older shots are evaluated at the cap.
- New development actions are additive in `DEV_ACTIONS` and are rejected when `DEV_TOOLS` is off, by the existing gate.

## Health

`packages/shared/src/health.ts`: `DamageEvent { id, tick, source, target, type, zone, crit, amount }`, `applyDamage` (clamps at 0…max, returns whether it incapacitated). 0 HP = incapacitated (existing `STATUS.dead` bit; shown as INCAPACITATED). The existing automatic respawn stays; a development action can recover at once. Friendly fire stays off.

## Client split

| File                                                                                                                                  | Owner             | Interface                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `combat/viewmodel.ts`, `combat/arms.ts`, `combat/weapon-models.ts`, `combat/weapon-anim.ts`, `combat/remote-weapons.ts`, `gallery.ts` | animation         | keeps `Viewmodel` public methods (`fire`, `cue`, `update`, `render`, `muzzleWorld`, `raise`, `reset`), adds `ejectWorld(camera, out)`; `RemoteWeapons.update(entity, avatarGroup, dt)`, `.fire(id)`, `.muzzle(id, out)`, `.dispose()` |
| `combat/fx.ts`, `combat/pools.ts`, `combat/atlas.ts`, `combat/audio.ts`, `audio.ts`, `ambience.ts`, `world-audio.ts`                  | effects and audio | `shotLocal(now, shot, path, w, muzzle, eject)`, `shotRemote(now, event, w, muzzle)`, `CombatAudio.fire(slot, position?)`, `.cue(cue, slot, position?)`                                                                                |
| `combat/index.ts`, `combat/hud.ts`, `main.ts`, `input.ts`, `dev-panel.ts`, `debug-draw.ts`, `renderer.ts`                             | lead              | integration                                                                                                                                                                                                                           |

Every per-weapon cosmetic table is keyed by weapon **id** and lives in its owner's file. A missing key falls back, never throws.

## Firing range

`packages/shared/src/firing-range.ts`, level id `firing-range`, URL `/?solo=1&level=range`, registered like the Movement Lab from development entry points only. Targets live in an optional `targets` array of the level schema: `{ id, position, yaw, path?: { axis, amplitude, period, phase } }`. `targetPose(target, tick)` is pure. The server turns them into resettable dummies.
