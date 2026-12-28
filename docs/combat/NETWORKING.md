# Combat networking

What crosses the network, who decides what, and how lag compensation is limited. Damage rules are in [DAMAGE.md](DAMAGE.md), weapon values in [WEAPONS.md](WEAPONS.md).

## Who decides

The client sends inputs only: movement axes, view angles, buttons, the wanted slot, and `view` (the server tick at which it was drawing other players). It has no message for a hit, damage, ammunition, reload progress, a shot origin or owning a weapon.

The server runs the same shared weapon step (`stepCombatant`) on those inputs. The client runs it too, so it can show the shot at once. Every snapshot carries the owner's full `CombatState`. The client replays its unacknowledged inputs on top of it and compares the result, so a wrong prediction is replaced without repeating feedback.

| Data                                                  | Sent to  | How                                  |
| ----------------------------------------------------- | -------- | ------------------------------------ |
| Full `CombatState` and `MoveState`                    | owner    | each snapshot                        |
| `slot`, `status`, `health`, `motion`, `action`        | everyone | entity fields in each snapshot       |
| `shot`, `hit`, `blast`, `ignite`, `pickup`, `respawn` | everyone | events, once, with the next snapshot |

`action` holds the aiming, reloading, shell-loading, drawing and blocked bits. Remote animation is derived from these bits and events; no transforms are sent. Shots carry the shooter's own shot number (`seq`) and hits carry `shooter:seq:target`, so a client recognises its own predicted shot and drops an id it has already seen. The server also applies each damage id once.

## Lag compensation

Players see others in the past, by their latency plus 100 ms of interpolation. When a shot arrives, the server judges it against the targets' stored poses at the tick the shooter was seeing.

`view` is a claim, not a fact. The server uses the tick `view` but goes back no further than the smaller of:

- **200 ms** (`COMBAT.maxRewindMs`), and
- **the latency the server measured itself + 100 ms interpolation + 50 ms** for snapshot spacing, queueing and jitter.

| Case                                        | Behaviour                             |
| ------------------------------------------- | ------------------------------------- |
| `view` older than the limit                 | judged at the limit, not refused      |
| `view` in the future                        | judged at the present                 |
| No `view`                                   | no rewind                             |
| `view` malformed or not finite              | the message is rejected by the schema |
| Round trip not measured yet                 | only the 200 ms cap applies           |
| Target has no pose at that tick (respawned) | judged at its present pose            |

The server pings a connection as soon as it opens and then every 2 s. The latency is the median of its last three round trips (the lower of two), and an answer that takes longer than 2 s does not count. So one late answer cannot widen the window. A lasting rise counts from the second answer on, at most about 4 s later; until then the player has the old window, which is never less than 150 ms, so the most that is missing is 50 ms. The value belongs to the connection, so a reconnect is measured again.

History is 40 ticks of position, yaw and posture per living target. Rewinding builds hit volumes from those copies; live entities are never moved. Walls are always the present ones, and they do not move. Slag, oil, blasts and fire are never rewound.

### Measured

Hits, `tests/combat-net.test.ts`: the server's game code, a client that interpolates like the renderer, 240 aimed shots at a dummy strafing at up to 3.5 m/s. The player aims exactly at what they see. The drill is 30 s of bursts, reloads (finished, interrupted and abandoned) and quick switches; its result must equal the same inputs without a network.

| Link (round trip)                     | Hits        | Mean rewind | Drill: shots, reloads, switches |
| ------------------------------------- | ----------- | ----------- | ------------------------------- |
| 0 ms                                  | 240 / 240   | 109 ms      | equal                           |
| 50 ms                                 | 240 / 240   | 151 ms      | equal                           |
| 100 ms                                | 240 / 240   | 200 ms      | equal                           |
| 100 ms, no compensation               | 100 / 240   | 0           | not run                         |
| 150 ms                                | 239 / 240   | 200 ms      | equal                           |
| 200 ms                                | 206 / 240   | 200 ms      | equal                           |
| 300 ms                                | 107 / 240   | 200 ms      | equal                           |
| 100 ms, jitter ±40 ms each way        | 240 / 240   | 200 ms      | equal                           |
| 100 ms, 5% of messages lost           | 231 / 231 * | 200 ms      | equal                           |
| 200 ms, jitter ±40 ms each way        | 184 / 240   | 200 ms      | equal                           |
| 200 ms, 5% of messages lost           | 175 / 230 * | 200 ms      | equal                           |
| 100 ms, link cut every 4 s for 300 ms | 231 / 231 * | 200 ms      | not run                         |

\* Shots the client heard about. The others were announced in lost snapshots or fell in a cut.

Synchronisation, `scripts/combat-stress.ts`: eight socket clients that run, wall-run, fire, reload and switch for 45 s (last row 90 s), a fresh server for each row, one forced disconnect every 7 s (last row every second). Raw figures: [network.json](../perf/combat/network.json).

| Link (round trip)          | Shots, refused | Doubled or unexplained events | Rounds or reloads that disagree | Movement corrections | Position error P95 |
| -------------------------- | -------------- | ----------------------------- | ------------------------------- | -------------------- | ------------------ |
| 0 ms                       | 536, 0         | 0                             | 0                               | 42                   | 0.071 m            |
| 50 ms                      | 537, 0         | 0                             | 0                               | 23                   | 0.118 m            |
| 100 ms                     | 555, 0         | 0                             | 0                               | 37                   | 0.097 m            |
| 200 ms                     | 635, 0         | 0                             | 0                               | 25                   | 0.086 m            |
| 100 ms, up to 40 ms jitter | 633, 0         | 0                             | 0                               | 345                  | 0.13 m             |
| 100 ms, 5% loss            | 612, 0         | 0                             | 0                               | 169                  | 0.133 m            |
| 200 ms, both               | 645, 0         | 0                             | 0                               | 580                  | 0.148 m            |
| 100 ms, 85 reconnects      | 1325, 0        | 0                             | 0                               | 150                  | 0.125 m            |

"Movement corrections" are out of about 6,500 comparisons a row (14,000 in the last). In these runs the weapon state was corrected only for `fingers`, which charges from damage only the server knows, and by one tick of the weapon raise after a respawn, because the server drops the inputs queued while the player was down.

### Trade-offs

- Up to about 150 ms round trip a player hits what they see. Above that they must lead moving targets, increasingly so.
- A target can be hit up to 200 ms after reaching cover on its own screen, plus its own latency. A larger cap would help slow connections and make this worse.
- A cheating client can choose any moment inside its window. With a fast connection that window is about 150 ms. A client that holds back every pong widens it to the 200 ms cap, never more: at most 50 ms gained. On a real socket the longest rewind was 167 ms with prompt pongs and 200 ms with pongs held back 1.5 s, both with `view: 0`.

## Limits on requests

- 120 messages per second and connection; more closes it. Three malformed messages close it.
- At most 12 inputs per message, all numbers finite and in range, unknown fields refused.
- At most 30 queued inputs per player, and at most 3 processed per tick, only while there is credit from ticks without input.
- A token bucket holds each weapon to its real fire rate, whatever the input rate. A rejected shot still spends the predicted round.
- Messages over 16 KiB close the connection.
- Each request is handled on its own; an error is answered to the sender and other players are not affected.

### Attempts by a modified client

`tests/combat-cheat.test.ts` (the last two on a real server process) and `tests/combat-authority.test.ts`:

| Attempt                                                                                        | Result                                                              |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Send a hit, damage, health, ammunition, reload, position, shot origin, direction, seed or slot | no such message or field; refused as malformed                      |
| 12 times the inputs with random trigger presses                                                | no more shots than the weapon's fire rate allows                    |
| 12 times the movement inputs                                                                   | no further than an honest player                                    |
| Repeat old inputs with new content                                                             | ignored                                                             |
| Select a weapon that is not carried                                                            | the slot does not change                                            |
| `view` far in the past or future, aim or axes of 1e300                                         | limited; every shot and position stays finite                       |
| Flood of inputs, shots and false `view`                                                        | the other player's position, health, rounds and shots are identical |
| Three malformed messages, one over 16 KiB, or over 120 a second                                | that connection is closed (1008, 1009); others keep playing         |
| Hold back every pong                                                                           | 200 ms of rewind at most                                            |

A client can still aim by itself. The server cannot see that; it only limits what an aimbot can do to the weapon's fire rate and real lines of sight.

## Cost

`scripts/server-memory.ts combat`, eight players among 16 moving dummies, two simulated minutes a row ([server-ticks.json](../perf/combat/server-ticks.json)). The target is under 1 ms per tick.

| Everyone                         | Shots per second | Step mean, P99, max (ms) | Snapshot (ms, every 2nd tick) | To each client |
| -------------------------------- | ---------------- | ------------------------ | ----------------------------- | -------------- |
| fires the RIVETER at a target    | 96               | 0.19, 0.56, 1.47         | 0.08                          | 330 KB/s       |
| fires the BREAKER at a target    | 12               | 0.16, 1.32, 2.06         | 0.07                          | 301 KB/s       |
| fires the KESTREL at a target    | 48               | 0.15, 0.49, 1.10         | 0.07                          | 309 KB/s       |
| aims at a target, no fire        | 0                | 0.12, 0.28, 0.77         | 0.06                          | 282 KB/s       |
| runs through the level and fires | 96               | 0.40, 1.11, 2.28         | 0.07                          | 305 KB/s       |
| runs through the level, no fire  | 0                | 0.30, 0.71, 1.22         | 0.06                          | 276 KB/s       |

Bandwidth: the eight socket clients above received 224 to 245 KB/s each and sent 32 KB/s at 0 ms, 76 at 100 ms and 96 at 200 ms, because each message repeats up to 12 unacknowledged inputs. In the table, constant fire adds up to 17%.

Memory: two fresh 181 s runs of the same clients (150 ms, 3% loss) with `--max-semi-space-size=16` grew by 28.8 and 29.7 MB; the limit is 100 MB ([server-memory.json](../perf/combat/server-memory.json)).

## Development commands

The list is in [COMBAT_CONTRACT.md](../development/COMBAT_CONTRACT.md). All are host-only and refused when `DEV_TOOLS` is off; `tests/dev-tools.test.ts` tries every one on a production server. `tests/combat-dev-commands.test.ts` covers their effects.
