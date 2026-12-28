# Regression scripts before Prompt 7

State of the browser and simulation scripts on the frozen Prompt 6 build, what was wrong with the
ones that stopped, and what still fails.

## Repaired

### scripts/movement-browser.ts

It stopped at the Foundry wall-run. **Cause: stale coordinates.** The script ran along x = 9.2 and
vaulted a parked car at (-3, 57). The rebuilt district has no wall within reach of that line and
nothing climbable at that spot. Movement itself was fine: the same key sequence passes in the lab.

The script now asks the level (`scripts/level-nav.ts`) for the nearest wall made for running and
the nearest climbable prop with a clear approach, and builds the key sequence from the wall's
heading and side. All assertions are unchanged.

### scripts/world-features.ts

Three separate causes, all in the script:

1. The interior probe (40, 1, -30) lies in none of the 11 interiors of the rebuilt district. Probe
   points now come from `level.interiors` and `level.spawns`.
2. The crate check looked for a collider with `prop: 'prop.crate'`. Crates are now solids (174 of
   them) and no collider carries that name. The check uses the first crate solid.
3. The filter check waited 1.8 s of wall time, but the filter follows the audio clock. The check now
   waits 1.8 s on the audio clock and fails if that takes longer than 60 s.

Evidence for 3, from a probe of the original code: on an idle machine the first audio context
reported `running` while its clock stayed at 0 for about 3.1 s, so the filter had not moved and the
old check failed. Contexts two to four kept pace with wall time (1,808–1,821 ms in about 1,818 ms)
and reached 550 Hz indoors and 3,499 Hz outdoors. With 16 and 48 busy processes the clock did not
move during any trial of about 3.6 s. The filter ramp has no defect.

### scripts/browser-test.ts

It stopped at the step "guest offline for 20 s". **The server is correct**; five things in the script were
wrong or outdated:

1. The host still saw the guest as connected after 21 s; it learned of the drop after 19 to 24 s. Server
   log: the guest is dropped 9.6 s after going offline (limit 8 s, checked every 2 s). The host was late
   because `setOffline` on one browser context also slows the open WebSockets of the other contexts
   in the same Chromium process. A bare WebSocket page without the game or a proxy shows it: the
   other context falls from 27 to 3 messages/s. A player who really leaves does not slow
   the others: the host saw a closed tab after 0.4 s and stayed at 60 ticks/s. Raw sockets that go silent are dropped
   after 6.9–9.3 s in the lobby and in a match. The guest now has its own browser process.
2. With forced software rendering, a tab opened after the offline step froze for about 35 s, the length
   of the time limit. On the GPU it was playing within 7 s. The script no longer forces software rendering.
3. It walked before the level had loaded, so there were no footsteps. It now waits for the level.
4. It expected the event `rain_ambient`, which nothing in the client plays. Rain is now a loop of the level's
   sound, and the script checks that this loop exists.
5. It needs the built client (see README), not the development server.

### Runs

| Script           | Machine             | Result                                                          |
| ---------------- | ------------------- | --------------------------------------------------------------- |
| movement-browser | quiet               | pass, pass, pass                                                |
| movement-browser | other agents' load  | stopped by a 400 s limit; 20 s timeout in the lab chain capture |
| world-features   | quiet               | pass, pass                                                      |
| world-features   | other agents' load  | one failure (message lost), passes before and after             |
| browser-test     | quiet, built client | pass, pass                                                      |

The lab chain capture samples a state that lasts about three ticks once per frame. A low frame rate
probably misses it; that is not proven. The real mouse is not a cause: both scripts replace
pointer lock, so the page never holds it. Run `movement-browser` on a quiet machine.

## Game defect found

**The loading screen is off screen.** `renderer.ts` gives the panel the classes `world-loading slab`.
`.slab` comes later in `style.css` and overrides `position: fixed` with `relative`, so at 1366 × 768 the
panel sits at y = 768, below the window. Players see an empty dark view with the HUD until the level is
ready. Fix: `this.loading.className = 'world-loading';`. Checked in the page: with that class the
panel is fixed at the top and covers 1366 × 768. `scope-update-browser` reports this defect.

## Other scripts on the frozen build

All results here are from the frozen game code. None of the failures is caused by Prompt 7.

| Script                                                                         | Result    | Reason                                                                                                                          |
| ------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| boundary-test, wall-latch-harness, wall-chain-harness, movement-harness        | pass      |                                                                                                                                 |
| progression-bots, layout-check, level-check, collision-audit, structural-audit | pass      |                                                                                                                                 |
| overhead-audit, arch-check, assets-check                                       | pass      |                                                                                                                                 |
| mouse-capture-test, gallery-test, combat-browser, movement-fix-browser         | pass      |                                                                                                                                 |
| bots, 4 clients, 30 s                                                          | pass      |                                                                                                                                 |
| bots, 8 clients, 60 s, chaos                                                   | **fails** | Memory growth 105.7 MiB (original script) and 104.2 MiB (split script) against a limit of 100. Prediction error P95 is 0.       |
| scope-update-browser                                                           | **fails** | Real defect: the loading screen, above.                                                                                         |
| revision-features                                                              | **stale** | Walks to fixed coordinates of the old district; blocked at (10.6, 81) on the way to x = 42.                                     |
| dev-smoke                                                                      | **stale** | Always opens localhost:5173 and ignores `TEST_URL`; it needs the default ports.                                                 |
| movement-perf                                                                  | pass      | Quiet machine: 0.21 ms mean per server step, P99 of movement 0.44 ms, budget 1 ms. Under load it failed (0.62 ms, P99 1.81 ms). |
| dressing-report                                                                | pass      | The first attempt could not start a shell on the busy machine.                                                                  |

Not run on it: world-browser, revision-browser, graphics-check, scope-interface-check, scope-production and
annotation-regression (see the merged code below). Not run at all: redesign-perf (it measures but has no pass or
fail), landmark-solve, view-variety, escape-search and the capture-only scripts.

**Vitest:** 205 tests. Under load five failed, all on the 5 s time limit (environment, level and
revision files); with a 60 s limit those three files passed 41 of 41.

## The bots.ts split

`scripts/bot-client.ts` holds the client that `bots.ts` and the combat stress test share. First memory
sample, threshold, defaults and output are unchanged; the row above compares both versions, each on
a fresh server.

Since then the client answers a ping only after the simulated round trip, because the server limits lag
compensation by what it measures, and `bots.ts` fails if the server does not see that round trip.

## On the merged code

Built client and bundled server with the `npm start` options, except for revision-features and
world-features (development client) and movement-browser (development client and server).

| Script                                         | Result | Repaired in the script                                                                                                   |
| ---------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------ |
| bots, 8 clients, 60 s, chaos                   | pass   | Memory growth 1.1 MiB; the server measures 158 ms for a simulated round trip of 150 ms.                                  |
| movement-browser, world-features, browser-test | pass   |                                                                                                                          |
| revision-features                              | pass   | Climbs the nearest staircase from the level data, still with the real W key; the gallery count comes from the catalogue. |
| dev-smoke                                      | pass   | Accepts `TEST_URL`.                                                                                                      |
| scope-production, annotation-regression        | pass   |                                                                                                                          |
| scope-interface-check                          | pass   | Waits for the level; new control names; counts dummies, not every entity; collider drawing starts off on purpose.        |
| graphics-check: replay, quality, views         | pass   | A replay keeps the loaded level.                                                                                         |
| world-browser cycles, revision-browser screens | pass   | Same.                                                                                                                    |
| scope-update-browser                           | pass   | Waits for the level. It failed on the lobby panel until that was fixed, below.                                           |
| world-browser levels                           | pass   | New, below.                                                                                                              |

A replay shows no loading screen any more, because the level is kept. The replay checks therefore
no longer load a level each time. The visible loading screen
now blocks clicks, so scripts must wait for `world.ready`. scope-update-browser, scope-interface-check
and browser-test no longer force software rendering, which is too slow for the full level.

### Unloading levels

`world-browser.ts levels` changes to another level ten times, so ten worlds are disposed. Cycles 2 to 10:

| Count       | Normal build  | Scratch build that never disposes a world    |
| ----------- | ------------- | -------------------------------------------- |
| Geometries  | 602, constant | about 930 more per change, 10,262 at the end |
| Textures    | 204, constant | about 203 more per change, 2,234 at the end  |
| Programs    | 28, constant  | 29                                           |
| JS heap, MB | 50.9 to 52.2  | about 16 more per change, 212.4 at the end   |
| Result      | pass          | fails, "Geometry growth"                     |

The heap of the normal build rises by about 0.17 MB per change (2.6 % over eight changes). That is far
inside the limit (15 % and 2 MB) but not zero, and its cause was not looked into.

### Defects found here, now fixed

- **Lobby panel too tall.** With four players it ended at 1,149 of 1,080 px and at 836 of 768 px. The
  controls list is folded now; scope-update-browser passes with its assertion unchanged, up to eight players.
- **Top of `court-roof-access`.** The slab `court-roof-link` covered the last treads, so walking stopped at
  y = 17.25. The deck now stops at the landing; `tests/district.test.ts` walks every flight.
- **Ping of a client with simulated lag.** It answered pings at once. With `?lag=150` the server now
  reports 152 to 164 ms, without lag 0 to 1 ms.

No defect found by these scripts is open.
