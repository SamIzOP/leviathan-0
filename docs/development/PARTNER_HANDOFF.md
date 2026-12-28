# Partner handoff

Written 2026-12-29 for the Development Partner, who takes over **all** remaining development. SamIzOP owns the repository and takes the owner decisions listed below, but no technical tasks.

**Every branch below is an unfinished checkpoint of Prompt 7** (optimisation, weapons, integration). Nothing here is ready for `main`. The day-to-day log is [ACTIVE_STAGE.md](ACTIVE_STAGE.md).

**Have you cloned this repository before?** Its published history was corrected on 2026-12-29 and most commit ids changed. Read [HISTORY_REWRITE.md](HISTORY_REWRITE.md) before you pull or push anything.

## Branches

| Branch                          | What it holds                                                                                                                             | State                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `graphics-environment-overhaul` | Prompts 5 and 6, plus Part A of Prompt 7: rendering, loading, server memory, environment polish, ambience, repaired scripts               | Unfinished: HIGH frame rate, Part A gate   |
| `prompt7-weapons`               | Part B: three weapons, animation, effects, audio, HUD, firing range, lag-compensated hits. Contains Part A as it was on 2026-12-27, 20:09 | Unfinished: captures, soak, merge          |
| `experiment/nested-mirror`      | One change to `world.ts` on top of `a488b95`, with its measurements in `docs/optimization/NESTED_MIRROR_EXPERIMENT.md`                    | Experiment. Do not merge without measuring |
| `main`                          | Prompt 4                                                                                                                                  | Untouched by this stage                    |

`environment-architecture`, `prompt-3-5` and `movement-stage` are older and fully contained in the first two branches.

**Start from `graphics-environment-overhaul`.** Its open work, the Part A gate, comes before the weapons merge. Switch to `prompt7-weapons` for the weapons tasks.

## Set up

Node 20.19 or newer (22 recommended). The repository has large generated files, so the first clone takes a while.

```sh
git clone -c core.autocrlf=false https://github.com/SamIzOP/leviathan-0.git
cd leviathan-0
git checkout graphics-environment-overhaul
npm ci
npm run dev
```

Open <http://localhost:5173>. The game server runs on port 3000. No `.env` is needed, and development tools are on. The `autocrlf` option matters on Windows: with converted line endings, `npm run lint` reports hundreds of files although nothing is wrong. In such a clone, check with `npx prettier --check --end-of-line auto .` instead.

For the weapons: `git checkout prompt7-weapons`, then `npm ci` again.

To run two checkouts side by side, give the second one other ports (Git Bash):

```sh
(cd packages/server && PORT=3104 npm run dev) &
(cd packages/client && PORT=3104 npx vite --port 5204 --strictPort)
```

## Play and test

### Multiplayer on one machine

1. Run `npm run dev` and open <http://localhost:5173> in a normal window. Enter a callsign and create a room.
2. Open the invite link in a **private window or another browser profile**. A second tab in the same profile takes over the first player instead of adding one.
3. Everyone presses READY; the host presses START.

To fill a lobby with bots: `npm run bots -- --room ABCD --count 7 --url ws://localhost:3000/ws`. Add `?lag=150&loss=3` to the page address to simulate a poor connection.

### Weapons (`prompt7-weapons` only)

- Mission: <http://localhost:5173/?solo=1>. Firing range: <http://localhost:5173/?solo=1&level=range>. Movement Lab: `/?solo=1&level=lab`. Model gallery: `/?gallery=1`.
- Left mouse fires, right mouse aims, `R` reloads, `1`–`3` or the wheel switches (`4`–`5` are development prototypes). `G` throws oil, `Q` fires Fingers of God.
- `F4` opens the developer panel: WEAPONS has ammunition, dummies, moving targets and lag compensation; NETWORK sets latency and loss; DEBUG DRAW shows shots, hit volumes and rewind.
- The range pads and lanes are described in `docs/combat/FIRING_RANGE.md`, the weapon data in `docs/combat/WEAPONS.md`.

### Automated checks

```sh
npm run typecheck
npm run lint                 # ESLint, Prettier and types
npx vitest run --maxWorkers=6
npm run build
npm run combat:harness       # prompt7-weapons only
npm run movement:harness
npm run level:check
npm run level:layout-check
npm run level:structural-audit
npm run test:boundary
```

Level tests can hit their 5 s limit when the machine is busy. Rerun them alone before you call them broken.

Browser scripts need Chromium once (`npx playwright install chromium`) and a running game. `GAME_URL` or `TEST_URL` selects the address; the header of each script says which it reads and what server it expects. Combat scripts, all on `prompt7-weapons`:

```sh
npx tsx scripts/combat-capture.ts test-results/combat          # pictures and clips
npx tsx scripts/combat-soak.ts 10                              # does a long session settle?
npx tsx scripts/combat-stress.ts --url ws://localhost:3000/ws --count 8 --duration 300
```

### Rendering benchmarks

Close other programs, keep the machine on mains power, start `npm run dev`, then:

```sh
npx tsx scripts/optimization-perf.ts test-results/perf first-pass,walk,sprint,interior,machinery,firefight LOW,MEDIUM,HIGH
npx tsx scripts/optimization-perf.ts table test-results/perf
```

- LOW runs at 1280 × 720, MEDIUM and HIGH at 1920 × 1080. `UNCAPPED=1` removes display sync.
- **Compare two builds only in the same session, alternating, at least two rounds each.** The same build drifted by 5 fps or more between sessions.
- For cost per render pass: `npx tsx scripts/render-profile.ts out.json HIGH steps`. `BASE_URL` alternates a second build automatically.
- The targets are for the Intel UHD laptop. Numbers from another GPU cannot pass or fail them.

## Done

**Part A, on `graphics-environment-overhaul`**

- MEDIUM and LOW rendering: less vertex work, hidden cells skipped, long loading and first-use stalls removed.
- First level build about 1,400 → 680 ms. A replay keeps the finished world instead of rebuilding it (about 8 s before).
- Server memory growth with eight bots over three minutes: 116–134 → 22–26 MiB.
- Production client 99 → 40 MB.
- Rail-yard walls, sightlines and landmarks polished; new district ambience.
- `movement-browser`, `world-features` and `browser-test` repaired. Lobby height, a blocked stair and the simulated ping fixed.

**Part B, on `prompt7-weapons`**

- KESTREL-9, RIVETER-30 and BREAKER-8 with models, gloved hands, animation, recoil, reloads, effects and audio.
- Server-side hits with lag compensation up to 200 ms, tests against modified clients, remote weapon presentation.
- Firing range, developer controls and the `REDUCE FLASHES` setting.

## Not done

1. HIGH frame rate (see the measurements).
2. The Part A gate and its report, `docs/optimization/RESULTS.md`.
3. Combat captures: the scripts work, but the final picture and clip set is not in the repository. One district picture still fails ("No way to -13.3, 82.4").
4. The combat soak. The only trial stopped with a timeout after six missions and four level changes.
5. Merging the weapons into `graphics-environment-overhaul`.
6. Combat in a real browser under simulated lag, and a ten-minute combat run.
7. By hand: every WEAPONS control in the developer panel, a really dark room, and all audio by ear.
8. Independent review and the final suite on the merged code.

## Known bugs and open questions

- **HIGH:** the slowest 1 % of frames are below target, and the newest `world.ts` seems to have made them worse. See the experiment branch.
- **Possible leak, not investigated:** in the soak trial every mission added 6 scenes and 2 materials, and audio nodes rose from 195 to 606 before levelling off. Page memory rose from 64.4 to 66.3 MiB in six missions. The world-only cycle test on Part A stayed flat, so look at combat first.
- **Bright speckle** on the weapon stock when the muzzle flash hits it at a shallow angle. No fix is recorded.
- A "BOT 01 — LEAVE" notice was seen drawn over the health number. Not investigated.
- Above about 150 ms of latency players must lead moving targets, because rewind stops at 200 ms: 239 of 240 aimed shots hit at 150 ms, 206 at 200 ms, 107 at 300 ms.
- **Docker:** without `--max-semi-space-size=16` the server grew by 106 MB in ten minutes (limit 100). `npm start` sets the option, the Dockerfile does not. That change waits for SamIzOP's decision; do not make it. See `docs/optimization/SERVER_MEMORY.md`.
- `README.md` still says weapons are deferred. Correct it when the weapons are merged.

## Measurements

Intel UHD Graphics, Core i7-12650H, 32 GB, Windows 11, Chromium 143. Average fps / slowest 1 %.

| Preset             | Target                | Last measured                                                         | Result                   |
| ------------------ | --------------------- | --------------------------------------------------------------------- | ------------------------ |
| LOW, 1280 × 720    | 60 / 50               | 60 / 53–55, but walk 43. Not measured since the last rendering change | FAIL in walk             |
| MEDIUM, 1080p      | 60 (at least 50) / 40 | 60 / 51–56 in walk, interior, machinery and firefight, one run        | Met once; needs a repeat |
| HIGH, 1080p        | 40 / 30               | 37–42 / 21–26                                                         | FAIL                     |
| Server, 8 players  | under 1 ms per tick   | 0.40 ms mean while running and firing                                 | PASS                     |
| Server memory, 3 m | under 100 MB growth   | 22–29 MB; with combat 29–30 MB                                        | PASS with the V8 option  |

Tests on 2026-12-29, on an otherwise quiet machine: `graphics-environment-overhaul` 214 of 214, `prompt7-weapons` 380 of 380. `experiment/nested-mirror` also passes 214 of 214. Types, ESLint, Prettier and the production build pass on all three. **Not run that day:** browser scripts, audits, harnesses, benchmarks.

## Outstanding acceptance criteria

Report each as PASS or FAIL with evidence. A documented miss is still a FAIL.

- Part A gate: all tests, build, movement harness, browser scripts, level, structural, collision, boundary and progression checks, sprint bot (route at least 1,300 m), empty-asset start, fresh eight-player server run, replay memory, all three benchmarks, screenshots.
- LOW, MEDIUM and HIGH targets above, or the shortfall recorded.
- Eight-player combat stress on a fresh **and** a warmed server.
- Resources stay bounded through repeated shooting and mission changes.
- Empty-asset fallback, movement and environment unchanged after the merge.
- Combat developer tools unavailable in production.
- Independent technical and visual review, with confirmed defects fixed.
- Final verification on the merged code, not on the separate branches.

## Who does what

| Role                                    | Responsibility                                                                                |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| **SamIzOP**, repository owner           | Repository access, the Dockerfile memory option, accepting finished stages. No implementation |
| **Development Partner**, lead developer | Everything technical: all of Prompt 7 below and all later implementation                      |

The Development Partner commits under their own GitHub identity, never as SamIzOP. Their name replaces "Development Partner" here once they provide it.

### Remaining Prompt 7 work, in order

| #   | Task                                                                                                               | Branch                               |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| 1   | Measure the nested-mirror experiment; adopt or reject it                                                           | `experiment/nested-mirror`           |
| 2   | HIGH frame rate, LOW while walking, repeat of the MEDIUM measurement; other rendering and environment optimisation | `graphics-environment-overhaul`      |
| 3   | Part A gate: regression tests, browser scripts, architecture audits, server performance; write `RESULTS.md`        | `graphics-environment-overhaul`      |
| 4   | Combat soak and the possible memory leak                                                                           | `prompt7-weapons`                    |
| 5   | Weapon speckle, HUD notice and other visual improvements; developer panel check                                    | `prompt7-weapons`                    |
| 6   | Merge the weapons and integrate combat (see below)                                                                 | into `graphics-environment-overhaul` |
| 7   | Combat screenshots and recordings; multiplayer under lag; ten-minute combat run; audio by ear                      | merged code                          |
| 8   | Independent engineering and visual review                                                                          | merged code                          |
| 9   | Final acceptance tests, every criterion PASS or FAIL                                                               | merged code                          |

Two things to arrange first:

- **Benchmark hardware.** The frame-rate targets are defined for Intel UHD Graphics (Core i7-12650H). Without such a machine tasks 1 and 2 cannot be judged; agree with SamIzOP on one.
- **An independent reviewer.** One person now writes everything, so task 8 needs somebody else, or at least a fresh review session that did not write the code.

### How to contribute

- **With access:** SamIzOP invites your own GitHub account (Settings → Collaborators). Push topic branches such as `weapons/soak-leak` and open pull requests into the development branch.
- **Without access:** fork the repository, push to your fork and open a pull request into `graphics-environment-overhaul` or `prompt7-weapons`.
- Set your own name and email in your clone before the first commit: `git config user.name "..."` and `git config user.email "..."`. The email must belong to your GitHub account, or use its private noreply address.
- Nothing unfinished goes into `main`. No force pushes.

### Without repeating work

1. Read this file and [ACTIVE_STAGE.md](ACTIVE_STAGE.md), then `docs/optimization/RENDERING.md` and, on the weapons branch, `docs/combat/ARCHITECTURE.md`. `RENDERING.md` and the experiment notes list what was already tried and rejected.
2. Write in ACTIVE_STAGE.md what you start and, when you stop, what you measured.
3. Merge the two branches once, after the Part A gate, not back and forth. Until then keep edits to these shared files small, because both branches changed them: `client/src/{main,world,renderer,ui,input,world-audio}.ts`, `server/src/{game,index}.ts`, `shared/src/{types,codec,config,level,index}.ts`, `package.json`, `scripts/{bot-client,server-memory}.ts`.
4. If several people work at once: `client/src/combat/**`, `server/src/combat-server.ts` and `docs/combat/**` are safe on the weapons branch; `client/src/arch-*.ts`, `prop-layer.ts`, `world-post.ts` and `shared/src/arch/**` on the graphics branch.
5. Leave `shared/src/movement.ts`, `MOVE`, `PHYSICS` and the movement tests alone: weapons are proven not to change movement. Never weaken a test to make it pass.

### The weapons merge

A trial on 2026-12-29 found these code and document conflicts, apart from the stage notes. The comparison below is from the actual differences, but the merged result has never been built.

| Files                                                                                                              | Take                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `arch-geometry.ts`, `world-audio.ts`, `render-profile.ts`, `structural-audit.json`, `ambience.json`                | graphics branch                                                                                                                             |
| `renderer.ts`, `game.ts`, `server/src/index.ts`, `bot-client.ts`, `server-memory.ts`, its test, `SERVER_MEMORY.md` | weapons branch, which already contains the other side                                                                                       |
| `world.ts`                                                                                                         | graphics branch, plus the sign text block of the weapons branch (`canvas.height`, `measureText`). Then check both loading warm-ups together |

## Engine direction: Unreal Engine 5

**Decided by the owner.** LEVIATHAN 0 will become a native Windows game in Unreal Engine 5. The browser version is where the design and rules are finished first.

| Topic          | Decision                       |
| -------------- | ------------------------------ |
| Engine         | Unreal Engine 5                |
| Platform       | Windows PC                     |
| Distribution   | Native standalone Windows game |
| Implementation | C++ and Blueprints             |
| Multiplayer    | Server-authoritative           |

| Stage        | Content                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| **Prompt 7** | **Now.** All remaining optimisation, rendering, environment, weapons, multiplayer and regression work |
| Prompt 8     | Migration preparation: asset preservation, portable gameplay definitions, migration validation        |
| Prompt 9     | Graphics scalability, asset refinement, environmental quality, final migration readiness              |
| Prompt 10    | Native Unreal Engine 5 project and playable migration                                                 |
| Prompt 11    | Full gameplay parity, multiplayer integration, optimisation, native Windows packaging                 |
| Prompt 12    | Full-body characters and advanced animation                                                           |
| Prompt 13    | Enemy robots, artificial intelligence, cooperative combat                                             |

**Nothing of Prompts 8 to 13 has started, and none of it should before Prompt 7 is accepted.** Not decided yet: the exact engine version.

For Prompt 7 this means: keep rules and values as data and pure functions in `packages/shared`, because those carry over. Weapon values, level data, models (`npm run forge:export` writes GLB) and the tests describe the game to the later port. Three.js rendering, the browser interface and the WebSocket layer will be rebuilt.
