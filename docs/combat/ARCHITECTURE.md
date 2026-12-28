# Combat architecture

One simulation, run twice: the client predicts with the same code the server decides with. Everything seen or heard is derived from it and never feeds back.

```
input -> stepCombatant (shared) -> predicted state -> viewmodel, HUD, effects, audio
      \-> server: stepCombatant -> shotPath + hitVolumes -> applyDamage -> events -> all clients
```

| Layer              | Files                                                                  | Rule                                                                 |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Definitions        | `shared/src/weapons.ts`                                                | Data only. Array position is the slot on the wire                    |
| Simulation         | `shared/src/combat.ts`                                                 | Pure; timers in ticks; the only place ammunition moves               |
| Shots and volumes  | `shared/src/hitscan.ts`                                                | Pellet directions, muzzle obstruction, hit volumes, impact surfaces  |
| Recoil             | `shared/src/recoil.ts`                                                 | Pure; adds to the player's real aim, returns only what is still owed |
| Damage             | `shared/src/health.ts`                                                 | One clamp, one place that decides incapacitation                     |
| Authority          | `server/src/combat-server.ts`                                          | Lag compensation, hits, damage, projectiles, fire, pickups           |
| Integration        | `client/src/combat/index.ts`                                           | Prediction steps and server events in, presentation out              |
| First person       | `viewmodel.ts`, `weapon-rig.ts`, `weapon-anim.ts`, `arms.ts`           | Poses follow the simulation's timers ([ANIMATION.md](ANIMATION.md))  |
| Other players      | `remote-weapons.ts`                                                    | From public `slot` and `action` bits; dropped when the player leaves |
| Effects and audio  | `fx*.ts`, `flash.ts`, `impacts.ts`, `pools.ts`, `audio.ts`, `synth.ts` | Pooled and bounded; tables keyed by weapon id ([AUDIO.md](AUDIO.md)) |
| Range, diagnostics | `shared/src/firing-range.ts`, `range*.ts`, `dev-tools.ts`              | Development only ([FIRING_RANGE.md](FIRING_RANGE.md))                |

## One frame

1. The mouse and then recoil change the same yaw and pitch. The camera and the next command use that value, so a shot leaves through the centre of the picture. Measured in the browser with spread off (KESTREL-9, RIVETER-30, BREAKER-8; at rest, aimed, mid-recoil and turning): server impact 0.000° from the centre-of-screen ray.
2. Fixed 60 Hz ticks call `stepCombatant`. Its shots and cues drive the local flash, tracer, sound and recoil at once.
3. A snapshot replaces the predicted state only when it differs exactly. Hit markers, damage and targets' health come only from server events, once per event id.

## Loading

The viewmodel is built, compiled and drawn once behind the loading screen (`CombatClient.warm`), because it costs several hundred milliseconds the first time.

## States and transactions

Weapon states, reload marks, spread and recoil: [WEAPONS.md](WEAPONS.md). Regions, falloff and health: [DAMAGE.md](DAMAGE.md). Protocol, prediction and lag compensation: [NETWORKING.md](NETWORKING.md). To add a weapon, see the end of WEAPONS.md; it needs data, a model builder and one row in each cosmetic table, and no new gameplay code.
