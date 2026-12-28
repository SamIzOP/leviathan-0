# Active stage: Prompt 7 — optimisation, weapons, integration

Started 2026-12-27 from commit `caa7c1c` on `graphics-environment-overhaul`. Work was pushed as unfinished checkpoints on 2026-12-29; nothing unfinished goes into `main`. The published history was corrected the same day: [HISTORY_REWRITE.md](HISTORY_REWRITE.md).

## Current state (2026-12-29): unfinished checkpoints

New to this work? Start with [PARTNER_HANDOFF.md](PARTNER_HANDOFF.md): branches, commands, measurements, known bugs and who does what. This file is the log.

| Branch                          | State                                                                |
| ------------------------------- | -------------------------------------------------------------------- |
| `graphics-environment-overhaul` | **Unfinished.** Part A merged; HIGH frame rate and the gate are open |
| `prompt7-weapons`               | **Unfinished.** Part B; not merged; conflict table in the handoff    |
| `experiment/nested-mirror`      | **Experiment** on `a488b95`; not measured as it stands               |

**All remaining work belongs to the Development Partner.** SamIzOP owns the repository and takes the owner decisions, but no technical tasks. The destination engine is Unreal Engine 5; Prompts 8 to 13 have not started. Both are described in the handoff.

In progress: nothing. Write your current task here when you start.

1. HIGH frame rate: slowest 1 % at 21-26 fps, target 30. Decide on the mirror experiment.
2. LOW walk: slowest 1 % at 43 fps, target 50; not measured since the last rendering change.
3. Combat soak: find out why scenes, materials and audio nodes grew in the trial, and why it timed out.
4. Final combat pictures and clips.
5. Part A gate and `docs/optimization/RESULTS.md`.
6. Merge the weapons, then run everything on the merged code.
7. Combat in a real browser under simulated lag, and for ten minutes.
8. By hand: the developer panel's WEAPONS controls, a really dark room, the audio by ear.
9. Independent review and the final suite.
10. SamIzOP's decision, not a development task: `--max-semi-space-size=16` in the Dockerfile. Unchanged so far.

Full Vitest runs on 2026-12-29, machine otherwise quiet: 214/214 on the graphics branch, 380/380 on the weapons branch. That settles the clean run asked for below.

The rest of this file is the log from 2026-12-27. Its worktrees, ports and `<scratch>` paths exist only on the machine it was written on.

## Verified at the start

- Clean tree, no merge in progress. `caa7c1c` is a merge commit: Prompts 5 and 6 are committed and SamIzOP's `60bed08` is an ancestor. (The prompt's note that they are uncommitted is out of date.)
- A combat core from Prompt 4 already exists. Part B upgrades it; see [COMBAT_CONTRACT.md](COMBAT_CONTRACT.md).
- No `AGENTS.md`. Test machine: 16 threads, 32 GB, Intel UHD Graphics, on mains power.

## Rules for every agent

1. Work only in your worktree and only in files you own. Ask the lead for anything else.
2. No commits, pushes, stashes, resets or branch changes. No new dependencies. No changes to `MOVE`, `PHYSICS`, `movement.ts` or movement tests.
3. Never weaken a test. A test may change only when this stage's written requirements changed the value it checks; say which.
4. Heavy work (Vitest, builds, audits, bots, any browser) runs through the slot tool as `busy`; benchmarks as `quiet`. Close browsers when done. Use only your ports. Stop only processes you started.
5. Report evidence, not claims. If something was not checked, say so.
6. Comments explain why, briefly. Reuse what exists. Files stay under about 700 lines.

## Streams

| Agent                  | Worktree                | Ports (game / web) | Owns                                                                                                                                                          |
| ---------------------- | ----------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Rendering            | `render`                | 3101 / 5201        | `client/src/world*.ts` except audio, `arch-*.ts`, `prop-layer.ts`, `surface-shader.ts`, `graphics.ts`, `street-details.ts`, `building-visuals.ts`, `forge.ts` |
| 2 Server               | `server`, then `combat` | 3102 / 5202        | `packages/server/**`, `level.ts` loading and `levelWorld`, `scripts/bots.ts`                                                                                  |
| 3 Environment          | `env`                   | 3103 / 5203        | `shared/src/arch/**`, `shared/src/wfc/**`, `foundry-*.ts`, `level-kit.ts`, audits, environment scripts                                                        |
| 4 Weapon simulation    | `combat`                | 3104 / 5204        | `weapons.ts`, `combat.ts`, `health.ts`, `recoil.ts`, `firing-range.ts`, `types.ts`, `codec.ts`, `dev.ts`, combat unit tests, combat harness                   |
| 5 Models and animation | `combat`                | 3105 / 5205        | see the contract's client split                                                                                                                               |
| 6 Effects and audio    | `combat`                | 3106 / 5206        | see the contract's client split                                                                                                                               |
| 7 QA                   | `qa`                    | 3107 / 5207        | baseline measurements, `scripts/movement-browser.ts`, `scripts/world-features.ts`, new test and capture scripts                                               |
| 8 Reviewer             | read-only, later        | —                  | findings only                                                                                                                                                 |
| Lead                   | main folder             | 3000 / 5173        | everything else, integration, documents                                                                                                                       |

`base` is a frozen copy of `caa7c1c` for side-by-side measurements.

## Phases

- [x] Step 0: inspection
- [x] Contracts
- [ ] Part A: baseline, frame pacing, rendering, server memory, loading, polish, audio, regressions, sizes, gate
- [ ] Part B: weapons in the `combat` worktree
- [ ] Part C: integration, performance, stress, visual check, independent review, final suite

## Decisions

- Worktrees instead of one shared folder, so edits cannot disturb another agent's game or benchmark.
- Weapon work is merged into the main folder only after the Part A gate.

## Results and open issues

- **A11 done (lead):** production client 99 MB → 40 MB; [ASSET_SIZE.md](../optimization/ASSET_SIZE.md).
- **A10 (qa):** both browser suites pass in the `qa` worktree; causes were stale fixtures. Repeat runs and one timing explanation still open.
- **A1 (qa):** baseline measured for all presets, 16 scenarios each. The report is being written.
- All agents were stopped once by the account's usage limit and resumed. Each keeps a NOTES.md in its scratch folder; worktree changes are backed up outside the temp folder (`prompt7-backup` beside the Prompt 5 backup).

- **A7 (env Part 1): merged.** Level build about 1900 ms → 400 ms, identical level (verified by the lead).
- **A6 (server): merged.** 3-minute fresh runs +22–27 MB. Ten minutes needs `--max-semi-space-size=16` (in `npm start`; without it +106 MB, fail). The Dockerfile is untouched: user decision, for the final report. The lead's own fresh 181 s run on the merged build: +29.4 MB, pass.
- **A9 (fx): merged** (`audio.ts`, `ambience.ts`, `world-audio.ts`, AMBIENCE.md). `scripts/audio-*.ts` arrive with the combat merge. Measured only: a person still has to listen.
- **A1, A10 (qa): merged.** BASELINE.md, REGRESSIONS.md, repaired `movement-browser` (3 passes), `world-features` (2), `browser-test` (2). The late disconnect was a Playwright artefact, not a server bug. qa now works in the main folder (`scripts/**` only): revision-features, remaining browser scripts on the merged code, bot pong delay.
- **A8 (env Part 2): merged**, pictures reviewed. Level hash equal to the worktree; first build in a fresh process 679 ms (env, quiet, target 750).
- **A7 replay (lead):** `renderer.ts` hides a finished world and shows it again when id and seed match; loading screen class and progress bar fixed; `level.ts` no longer parses its own level at run time (test compares schema output instead). Four replays in the browser: same geometry, textures and calls. Six measured replays: ready in the first frame, before about 8 s (`load-merged.json`).
- Dockerfile option: **waiting for the user's decision**; do not change it.
- render, MEDIUM player camera, same session, mouse blocked, one round: 1 % low 18–28 → 47–52 fps, average 52–56 → 60. Second round, LOW and HIGH open.
- Unit suite after both merges: 210/211, the one failure a 5 s load timeout that passes alone; `env` is making that audit faster.
- **Defects from qa on merged code, fixed by the lead:** lobby panel taller than the window (controls list now folds; fits with 8 players at 1080 and 768); blocked top of `court-roof-access` (deck split, new walking test over every stair-tower flight); `?lag=` client answered pings at once (`network.ts`). qa confirmed all three in the browser and added a level-switching leak check (`world-browser.ts levels`): 10 disposals, geometries, textures and programs constant, heap +0.17 MB per change. Its changed `cycles` mode still needs one run. All other browser scripts pass on the merged code before the render merge.
- **A2–A5 (render): merged**, 214/214 tests, tsc and ESLint clean. MEDIUM 1 % low 45–53 except machinery 36–38 (target 40); LOW walk 43 (target 50); HIGH average 37–41, 1 % low 23–32. render is working on these misses and on long frames (garbage collection, a task near (0, 11)), now in the main folder.
- **wt/combat contains everything from main** (three-way merge by the lead, 2026-12-27 20:09): 359/359 tests, tsc and ESLint clean. Later changes in main must be carried over the same way; the script steps are `git merge-file` on files changed on both sides.
- **server** resumed for B14, B15, B23 in `wt/combat`.
- **finish** (new, MEDIUM, `wt/combat`, ports 3104/5204) does the client leftovers of sim, anim and fx listed below. qa is idle; its combat stress, capture and soak scripts wait for server and finish.
- **Fourth usage-limit stop, resumed 22:20 (2026-12-27).** render: long frames solved in `world.ts` and `arch-geometry.ts` (hidden effects warmed up behind the loading screen, mirror before the main pass, typed merge buffers), GPU work open. server: cheat tests and link tests pass, final latency matrix and cost runs open. finish: signs, crosshair and shot-accuracy checks done, items 5–9 open.
- **B14/B15 (server): done in `wt/combat`**, 380/380 tests, NETWORKING.md. Latency matrix 0–300 ms, eight socket clients in eight link conditions, cheat tests; worst tick 0.40 ms mean with eight firing; memory +29–30 MB in 181 s. Not checked: a browser client under latency, ten minutes with combat. `bot-client.ts` and `combat-stress.ts` in `wt/combat` are the valid versions.
- render on merged code, one run: MEDIUM 1 % low 51–56 everywhere measured (machinery 51); HIGH averages 37–42, 1 % low 21–26, still short.
- qa: trial of capture and soak scripts in `wt/combat`, `world-browser cycles` in main.
- **finish: all nine leftovers done** in `wt/combat`; pictures reviewed by the lead. Full Vitest there 375/380 on a busy machine, all five failures time limits in level tests; those four files pass alone at normal limits (48/48). A clean full run on a quiet machine is still due. Its warm-up needs `combat/index.ts`, `combat/viewmodel.ts`, `combat/flash.ts` and one line in `main.ts` `frame()`; it does not touch `world.ts` or `renderer.ts`.
- Open for the final check: dev panel WEAPONS checkboxes and sliders, a really dark room, audio by ear.
- At the combat merge: combine render's warm-up in `world.ts` with finish's viewmodel warm-up; carry main's later changes into `wt/combat`.
- **Next:** render's second round, then the A13 gate: full Vitest, audits, every browser script, performance after-run, memory.

### Execution mode (user, 2026-12-27)

At most **three** agents at once besides the lead; MEDIUM effort for routine work, HIGH for complex engineering, optimisation and review; targeted tests while implementing, comprehensive ones after integration; short documents. Scope and acceptance criteria are unchanged. Do not start Prompt 8.

A running agent's effort cannot be changed, so routine leftovers go to a new MEDIUM agent that starts from the NOTES.md files.

| Order | Active                          | Work                                                    |
| ----- | ------------------------------- | ------------------------------------------------------- |
| Now   | render, qa                      | HIGH frame targets; capture and soak trial              |
| Then  | lead                            | merge A9 hunks and Part A, run the A13 gate             |
| Then  | server (HIGH), one MEDIUM agent | combat networking tests; leftovers of sim, anim, fx, qa |
| Last  | reviewer (HIGH, new, read-only) | Part C review                                           |

Combat leftovers for the MEDIUM agent:

- anim (finished, 20/20 targeted tests): keep viewmodel build (331 ms) and first draw (402 ms) behind the loading screen; ammo panel overlaps the weapon's right side; white figure in the gallery first-person view; `ASSETS.md` line for `weapon.<id>`; first person in dark interiors and remote wall-run/mantle not yet looked at.

- sim (181/181 targeted tests; range targets stand and move): sign text in `world.ts`, shot direction against the crosshair measured in the browser, slide and wall-run lanes, REDUCE FLASHES toggle, two real clients, BASELINE/ARCHITECTURE/FIRING_RANGE documents, and one range check after `server` lands.
- Crosshair (hud.ts): fade it out between aim 0.9 and 1, not at 0.6; the sights are still 2.3–3.8° off centre at 0.8. Watch a second player leave (`prune`).

Test hazard: real mouse movement on this PC reaches headless pages that hold pointer lock. Block or count it in every browser measurement.

Paused with checkpoints: server, sim, anim, fx. State: `<scratch>/<agent>/NOTES.md`, code in `wt/combat`, backup in `prompt7-backup`.

Integration order: env Part 1 (same geometry) → server → qa scripts → render → env Part 2 → Part A gate → combat.
