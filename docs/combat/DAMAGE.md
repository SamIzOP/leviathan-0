# Hits, damage and health

The server decides every hit. The client predicts its own shots, tracers and world impacts, but hit markers and damage come only from `hit` events. Shared geometry is in `packages/shared/src/hitscan.ts` and health in `health.ts`.

## A shot, in order

1. The shared step creates the shot from the operator's state: origin at the eye, aim, seed and shot number. Inputs carry buttons and angles, never hits, damage, ammunition or a seed.
2. A token bucket checks the weapon's rate against the server's own ticks, with two shots of tolerance for network jitter. A faster shot costs its ammunition and does nothing else.
3. Targets are moved back to the tick the shooter was seeing, at most 200 ms (`COMBAT.maxRewindMs`). Position, yaw and posture are all rewound.
4. `shotPath` traces the world from the eye, then checks from the weapon's shoulder position to that point. Anything solid within 1.3 m of the weapon stops the shot there. That covers corners and low cover, but a wall directly ahead is hit where the crosshair says.
5. Each pellet hits the nearest volume before the world. The pellets of one shot add up to one event per target.
6. `applyDamage` clamps health to 0…maximum and reports incapacitation once.

Damage = weapon damage x falloff x zone multiplier. Falloff is linear between `falloffStart` and `falloffEnd`, then constant to `range`, where shots stop.

## Volumes

Head, torso, two arms and legs, as boxes that turn with the target. There are separate sets for standing, crouching (1.16 m tall) and sliding (1.02 m, legs forward), and a sideways lean on a wall. The head uses the weapon's multiplier, limbs and torso use 1, and a shape may carry its own multiplier for later weak points. The head always contains the eye, so an operator who can shoot over cover can be hit there.

## Protection

- Each damage event has an id (`shooter:shot:target`). `SeenIds` accepts an id once, so repeats do nothing.
- Shot numbers continue through respawns, so an id is never reused by the same operator.
- An input sequence number is processed once; malformed messages fail the schema in `codec.ts`.
- Friendly fire is off unless a development room turns it on.

## Health

Operators have 100 and do not regenerate. At 0 they are incapacitated, ignore input, and return after 3 s with full health and a fresh loadout. A disconnect keeps weapon state, including a reload in progress.

## Known limits

- Recoil moves the real aim on the client, so a modified client can cancel it. Spread, rate, ammunition and damage are not affected.
- The owner knows its own seed because prediction needs it. A modified client could compute where its next pellets go and time shots by that.
- Rewinding favours the shooter: a target can be hit up to 200 ms after reaching cover on its own screen.
