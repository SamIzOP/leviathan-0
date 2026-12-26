# Architecture

## Environment (Prompt 6) — 2026-12-27

The level is built by `packages/shared/src/arch`, on both server and client, from seed 71017. New in this stage: `wfc/` (bounded constraint solver, facades, skyline), `arch/blocks.ts`, `fitout.ts`, `pit.ts`, `traversal.ts`, `stories.ts`, `networks.ts`, `audit-structure.ts`, and `packages/client/src/ambience.ts`. The level schema gained optional `generated`, `networks` and `stories`; nothing sent over the network changed.

Collider coordinates are rounded to 2⁻³⁴ m at the end of the build, so every browser and the server agree to the bit. Build order, rules and credit: [docs/environment/ARCHITECTURE.md](docs/environment/ARCHITECTURE.md). Generation: [GENERATION.md](docs/environment/GENERATION.md).

## Rendering (Prompt 5) — 2026-12-26

The world renderer was rebuilt on the client only; `packages/shared` and `packages/server` did not change. `WorldView` still owns each level's scene resources and now composes `WorldSky`, `WorldBake`, `WorldWindows`, `WorldLamps`, `WorldWeather`, `WorldMaterials` and `WorldPost`. All world materials share one uniform object (`world-lighting.ts`) and one shader extension (`surface-shader.ts`), so districts and most preset changes are uniform changes, not new programs.

Load order: build geometry → assets → props → district textures → ground decals → bake sun shadows and sky visibility → upload → compile → first frame. The bake assumes static geometry; anything that moves neither casts into nor changes it.

Exposure, tone mapping and sRGB encoding happen only in `world-post.ts`. Details and the preset table: [docs/graphics/RENDERING.md](docs/graphics/RENDERING.md). Descriptions of the older look further down (merged lens pass, "no hard shadow maps", grime, planar road reflector) are historical.

## Environment architecture — 2026-12-24

This section supersedes the rendering paragraph of the 2026-10-23 redesign for `foundry-row`. Movement Lab keeps the older instanced path.

**Authoring (`packages/shared/src/arch/`).** Each district has its own builder in `zones/`. A builder uses `Arch` (`builder.ts`) to place two kinds of piece:

- `mass` is solid. It creates one rendered shape in `level.solids` and its colliders together, so the two cannot drift apart. Shapes include gables, sheds, vaults, tapers and cylinders (`solid-shapes.ts`).
- `trim`, `bar`, `pipe`, facade openings and stains are render-only. They go to `level.skins` and must hug a solid or sit above head height.

`registry.ts` registers a building with a named archetype and a landmark with its sight lines. `finishes.ts` holds the material, colour and weathering values. The build order is in `buildFoundry()`: routes, rooms and walls first, then machinery, architecture, scattered cover, dressing and cameras. Later steps read what earlier ones reserved.

**Interiors (`arch/interiors.ts`).** Every enterable room gets render-only fittings derived from what is already there: the windows its facade shows outside, mirrored on the inner wall, plus piers, a roof frame in the district's style, a lamp and the room's name. Windows behind doors or shelving are left out.

**Slopes.** A sloped solid collides as inscribed horizontal steps. Steep, tall shapes such as chimneys use steps of at least 2.5 m, because twenty thin ones would form a ladder.

**Audits (`arch/audit.ts`, `collision-audit.ts`).** They run in tests and in `npx tsx scripts/arch-check.ts [district]`:

| Audit                       | Rejects                                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `supportAudit`              | anything not connected, contact by contact, to the ground                                                                     |
| `buriedAudit`               | windows, signs and stains drawn behind the wall, plinth or pier they belong on                                                |
| `spanAudit`                 | decks with no support within 10 m                                                                                             |
| `clearanceAudit`            | render-only pieces a player could walk through                                                                                |
| `climbAudit`                | any climb onto the walls that keep the districts in order, using the real slide-jump, double-jump, mantle and wall-run values |
| `slopeAudit`                | collision steps deeper than 0.35 m where a player can touch them                                                              |
| `landmarkView`              | landmarks whose stored viewpoints have lost their line of sight; `landmark-solve` measures what is readable on screen         |
| `signatures` / `difference` | buildings that differ in name but not in shape, even when turned or mirrored                                                  |

**Rendering (client).** `ArchLayer` merges architecture per 60 m cell and per detail tier. `PropLayer` merges procedural props per 48 m cell. Both use one texture-array material (`ArchMaterial`), so a cell costs one draw call however many finishes and models it mixes. Rust, water streaks, damp footings, soot and edge wear are computed in that material's shader from position, finish and per-piece weathering. It reads the sky light once per vertex instead of twice per pixel, which cut its frame time by about 40% on a software renderer with no visible change. Detail tiers and prop models drop out or simplify by distance and preset; landmarks are never culled. Imported GLBs stay instanced and still override their procedural model. A landmark names its manifest key and footprint (`model`): when that GLB exists, `World` fits it to that box and the landmark's height, and `ArchLayer` skips the built version, stays and yard included. Collision does not change.

**Tools.** `scripts/arch-shot.ts` renders any camera, district or forge model to a contact sheet without a dev server. `scripts/environment-perf.ts` measures every review view and the whole route. `scripts/landmark-solve.ts` renders each landmark with and without it from ground positions 150–250 m away, counts the pixels that change, and stores four positions where it is readable (`--check` re-measures the stored ones). `scripts/environment-report.ts` writes [the catalogue](docs/environment/CATALOGUE.md).

## Shared world redesign — 2026-10-23

`foundry-redesign.ts`, `level-kit.ts` and `foundry-dressing.ts` replace the active layout builder. The former layout file is retained as historical source. Schema additions are optional so Movement Lab still works: solid visuals and collider references, route reservations, room openings, landmarks, zone bounds/materials/fog/density, enemy and pickup/objective markers, cover classes, encounters and critical-path waypoints.

`LevelKit` owns both rendered solids and authoritative collision. The renderer skips its legacy facade/street detail generators for layout version 2, removing the original source of uncollided reachable facade additions. Cylinders use inset dodecagon strip decompositions. `collision-audit.ts` checks coverage and straight-line walk blocking; the dynamically loaded client sweep inspects real meshes. `layout-audit.ts` drives the sprint bot and checks clearance; `progression-audit.ts` tests gate separation. `redesign.test.ts` includes deliberate missing-collider, breached-partition and blocked-route regressions.

Rendering batches by primitive, material, detail class and spatial cell. Distance culling retains large silhouettes while dropping remote small details by preset. Construction yields during decoration and batch building behind the loading screen. Optional GLB overrides still replace procedural instances only after successful loading. The forge adds 26 families and curved, vaulted, tapered and sagging primitives; all 89 catalog families retain three deterministic variants, export and gallery support.

The marker overlay displays category colors, route lines and encounter bounds. The generated map includes those same shared records. No networking messages, movement integration, AI, combat or deployment semantics were changed. The coordinate guard exception is recorded in DECISIONS.md.

## Movement fix pass — 2026-10-22

This section supersedes the presentation and latch details below. One `mousemove` path feeds `LookPipeline`; rAF consumes accumulated deltas once before rendering, and the independent 60 Hz command timer samples the latest angles. Native capture requests unadjusted movement with ordinary-capture fallback. Reconciliation never writes input-owned angles. Mantle feedback offsets eye height instead of pitch; roll, bob, dip, crouch and FOV remain presentation offsets.

Local position interpolates the preceding/current fixed-step positions with a clamped accumulator alpha. Reconciliation translates both endpoints and applies the existing decaying positional correction. Remote interpolation, transport and authoritative input processing are unchanged. The rAF timestamp drives camera effects and world rendering. Scene shaders and the merged post pass warm behind the loading screen.

AUTO requires ten continuous slow seconds, at least thirty seconds between reductions, and a state other than slide, wall-run or mantle. Automatic reductions retain textures/targets, reduce existing particle instance counts and change post uniforms without rebuilding resources. Explicit user-selected quality changes retain their existing behavior.

Wall entry runs before air-jump consumption and again after movement. It uses pre-contact/pre-air-jump tangential momentum, current/swept endpoint probes, and five ticks (about 0.08 s) of deterministic contact memory. Optional `MoveState.latchGrace` is copied and reconciled with other movement fields. Entry requires a flagged face, 4.5 m/s tangential speed, angle at most 80 degrees from the plane, 0.4 m floor clearance and standing clearance. Reach is radius plus 0.25 m. Forward input is unnecessary; crouch and clear away input reject entry. Only the departed wall is locked, for 0.6 s or until grounding. Used air jumps, ascent and descent do not block entry. Duration, gravity, corner and launch rules are unchanged.

An optional sixth `stepPlayer` argument receives diagnostic samples without affecting gameplay: reason, tangential speed, angle, height, gap and same-wall lockout. Development-only `InputDiagnostics` supplies bounded histories, an F4 panel and F3 summary. Test injection requires server dev permission. Lab geometry adds 6/8/10 m parallel lanes and staggered walls alongside the existing L-corner and interrupted-wall courses; production imports no Lab geometry.

## Packages and ownership

- `packages/shared/src`: configuration, wire types, codec/schema, entity/world interfaces, pure `stepPlayer`, reconciliation helper. No browser or Node dependency except the Zod codec.
- `packages/server/src`: `Game` owns rooms, players, secrets, state transitions and simulation. `index.ts` adapts HTTP/ws, validates traffic, runs clocks, enforces heartbeat and backpressure. `names.ts` owns the replaceable filter.
- `packages/client/src`: `main.ts` coordinates UI/prediction; `input.ts` is the sole keyboard/mouse reader; `network.ts` owns sockets, session storage, retry and fault injection; `renderer.ts` owns Three.js/interpolation; `audio.ts` owns Web Audio buses and manifests; `theme.ts` owns palette tokens.
- `tests/core.test.ts`: deterministic state-machine and movement checks. `scripts/bots.ts`: real socket load/reconnect harness. `scripts/browser-test.ts`: actual two-context browser workflow.

## Simulation and replication

One Node process, one HTTP server and one WebSocket endpoint `/ws`. A high-resolution accumulator advances the authoritative sim at 60 Hz. A separate accumulator sends full snapshots at 30 Hz; both rates are configurable and announced by the server. Catch-up is capped at 250 ms to avoid a spiral under CPU stalls. Timer deadlines use server wall-clock milliseconds.

Clients send only inputs. Each server tick consumes at most one queued command per connected player; extra commands cannot buy extra simulation time. Pending queues cap at 30. Duplicate/non-increasing sequences are discarded. Axes and angles are sanitized. Missing commands simulate zero movement axes with gravity. Disconnected entities are fully frozen and flagged. Snapshots contain generic entities and per-player acknowledged sequences, never tokens.

Client prediction advances the same `stepPlayer(state,input,dt,world)` with fixed dt and records each input. On snapshot, the client rewinds to authoritative state, discards acknowledged commands, and replays the remainder. A decaying camera correction hides small reconciliation steps without changing simulation state. Input history is bounded. The input transport repeats up to twelve recent commands, allowing simulated message drops to recover.

Other entities interpolate between snapshots at an estimated server time 100 ms behind. The offset includes observed one-way transport delay, so buffering does not depend on synchronized machine clocks. No extrapolation is used. Client snapshot history caps at 60; removed entity meshes/textures are disposed.

## Protocol v2

Protocol v2 (movement stage) is additive over v1; see "Movement stage" below for the new fields. JSON encoding/decoding lives only in `shared/codec.ts`. Incoming client messages are validated against a strict discriminated Zod union. Handshake version mismatch returns `VERSION` and asks for refresh. Sizes cap at 16 KiB; more than 120 messages/second, repeated malformed messages, or excessive socket backpressure disconnects a peer.

Client → server:

| Type     | Fields                                                                     |
| -------- | -------------------------------------------------------------------------- |
| `create` | `protocol`, `name`                                                         |
| `join`   | `protocol`, `name`, `code` (case-insensitive)                              |
| `resume` | `protocol`, `code`, `token`                                                |
| `ready`  | `ready: boolean`                                                           |
| `start`  | none (host only, connected/ready quorum)                                   |
| `leave`  | none (explicitly releases slot)                                            |
| `lobby`  | none (host reopens lobby from ENDED for new arrivals)                      |
| `inputs` | `inputs[]`: `seq`, `tick`, `x`, `z`, `yaw`, `pitch`, `buttons`; at most 12 |
| `vote`   | `vote: REPLAY or NEXT`                                                     |
| `pong`   | exact echoed `time` from server ping                                       |
| `debug`  | `action: end or robot`; development host only                              |

Input axes are local strafe/forward; angles are radians; button bits are jump=1, sprint=2, crouch=4 (v2). Jump and crouch are held states; the shared module derives presses. Sequence identifies command ordering; the server does not trust client tick as simulation time.

Server → client:

| Type       | Fields                                                                    |
| ---------- | ------------------------------------------------------------------------- |
| `hello`    | `protocol`, `tickRate`, `snapshotRate`, `dev`                             |
| `welcome`  | private `token`, `playerId`, `seq` (last acknowledged input), `room`      |
| `room`     | `room`                                                                    |
| `snapshot` | `tick`, `time` (server epoch ms), `entities[]`, `acks` keyed by player ID |
| `error`    | `code: VERSION / SESSION_EXPIRED / REQUEST`, `message`                    |
| `event`    | `event: join / leave / disconnect / reconnect`, `name`                    |
| `replaced` | none; client stops automatic reconnection                                 |
| `ping`     | `time`                                                                    |

`RoomView`: `code`, `hostId`, `phase`, `mission` (zero-based), `deadline`, `players[]`, nullable `result {survived,present}`, nullable `lastVote {choice,mission}`. Each public player contains `id,name,ready,connected,ping,vote`.

`Entity`: `id,type,position{x,y,z},velocity{x,y,z},yaw,pitch,health,flags`. Type is player/robot/projectile/pickup. Flags are grounded=1, disconnected=2. `World` has `floor` and a list of axis-aligned boxes with `min`/`max` vectors.

## Room and match lifecycle

Create/join → LOBBY → host start → COUNTDOWN (5s) → PLAYING (300s) → ENDED (20s voting) → COUNTDOWN for replay/next, or LOBBY if connected quorum is lost. NEXT increments/wraps the shared mission index. The ENDED results and vote remain public on reconnect. During a countdown or match, new identities cannot join; existing tokens may resume any phase. A room in LOBBY accepts replacements for freed slots.

Host is the oldest retained player. Explicit leave or 45-second expiry migrates host; temporary disconnection keeps ownership. Empty rooms expire after 60 seconds. Every player receives joins/leaves/disconnects/reconnects as toast events.

Transport disconnect → retain token/entity/slot for 45s and freeze entity → valid resume attaches same identity and immediately sends a full snapshot → expiry removes slot. Newest connection for a token wins, closes/replaces the old peer, and protects against the old close callback detaching the new peer. Heartbeat every 2s, dead connection after 8s without an echoed pong. Retry starts at 250ms, doubles to a 5s cap. Session token and room code persist in sessionStorage and localStorage. There is no persistence across server restart.

## Extension points

The solo/UI update adds `dev-solo {protocol,name}` and host-only `dev {action,enabled?,count?,tuning?}` commands, plus `dev-state {state,reset?}` responses. All require server `DEV_TOOLS`; hello/welcome announce `devTools`. Production rejects both new commands and legacy debug actions. `dev-entry.ts` supplies development defaults; production uses `index.ts` directly. `dev-tools.ts` owns synthetic peers and room controls; shared `dev.ts` temporarily adapts the unchanged movement function for room tuning. `ui.ts`, `menu-background.ts`, `dev-panel.ts` and `debug-draw.ts` isolate presentation and development overlays. Existing protocol entries above retain their fields and semantics.

Movement: replace shared movement internals, preserving purity/fixed dt and a versioned collision interface. Introduce movement flags/states in the entity contract, then update protocol version when needed.

Weapons: shared input button definitions and command schema are the entry point. Add server-side weapon/ammo state and authoritative hit checks to the sim. Never accept client damage, hit outcomes or positions.

Robots: add server AI systems returning entity state; the debug dummy demonstrates the existing replication path. Projectiles/pickups can use the same entity interface and dedicated server systems.

Levels: extend the shared validated level descriptions and mission-to-level mapping. Both simulation and renderer consume that immutable data; visual-only decor remains outside collision.

Audio: change `public/audio/manifest.json` event paths/buses/gains/loop flags and drop assets into `public/audio`. `AudioManager.play(event,{position?})` supplies HRTF spatialization. Update listener orientation each frame. Music and voice buses are ready for later systems; no voice chat is implemented.

Deployment/scaling: one instance is required. Add shared room routing and durable session storage before horizontal scaling. Binary codec, snapshot deltas and interest management can replace full JSON snapshots later without changing gameplay authority.

## Foundry Row world stage

`shared/level.ts` is immutable, seeded pure data validated with Zod. `metrics.ts` defines design clearance and jump-chain dimensions. The level contains bounds, AABB colliders/surface metadata, player and dormant future markers, visual decor, lights, weather, atmosphere, audio emitters, interior volumes and inspection cameras. `MISSION_LEVELS` maps the existing mission indices. `RoomView.levelId` and `.levelSeed` are additive; geometry never travels over the network. Server movement, dummy movement, client prediction and debug wireframes all resolve `levelWorld` from the same definition. Server safety checks choose an unoccupied spawn before/after simulation when an operator leaves bounds or crosses killY.

`renderer.ts` owns lifecycle and entity rendering; `WorldView` owns each level's scene resources. Static AABBs and ornaments are grouped into spatial instancing buckets with frustum culling; small ornament buckets disappear at preset-dependent distance. Seeded canvas maps provide albedo, world-projected bump and puddle roughness. Grime, damp lower walls and height haze augment standard materials. A procedural dome and PMREM environment provide diffuse overcast lighting/reflections; imported HDR/EXR is optional. No hard shadow maps are used. Particle meshes supply bounded rain, smoke, steam and ripples. The final merged pass combines depth AO, threshold bloom, softness, edge aberration, cold grade, grain and vignette. HIGH uses a half-resolution masked road reflector and subtle screen-edge droplets.

`graphics.ts` persists overrides and shared settings controls. AUTO samples GPU time when timer queries are available (frame time otherwise), and steps down after sustained slow frames; zero automatic up-steps is deliberate. `gpu-timer.ts` uses asynchronous disjoint timer queries. Performance reports record actual frame intervals, including stalls, and maximum scene draw calls/triangles over a fixed 60-second camera path. The Vite-only report endpoint writes under docs/perf; production has no filesystem-writing endpoint.

`WorldAssets` reads public/asset-manifest.json, probes local paths, and falls back on missing/invalid files. GLTFLoader has local Draco, Meshopt and KTX2 decoders. Imported props scale to collider extents and snap their bottom to the collider ground; only successfully loaded props hide the procedural instance and wheels. The shared collider remains authoritative. Source materials receive the world grade and grime. World teardown disposes targets, textures, materials, geometries, particle resources, loader workers, query objects and renderer render lists. Preparing worlds are generation-guarded against late asynchronous attachment.

`WorldAudio` extends AudioManager's existing SFX/master buses. Seeded filtered stereo noise supplies rain/wind/roof loops, positional filtered noise supplies machinery/steam, and a slow oscillator modulates crane creak. Interior volumes lower rain filtering from 3500 Hz toward 550 Hz and raise hollow roof rain. Surface lookup chooses footsteps; wet exterior steps add splashes. Long randomized intervals trigger quiet booms. Optional manifest files replace synthesis. Leave, disconnect and match transitions dispose world loops; one-shot nodes disconnect on completion. Physical speaker output is distinct from browser Web Audio validation.

## World revision architecture

Shared movement now permits grounded step-up up to PHYSICS.stepHeight (0.5 m), subject to full body clearance, and snaps grounded descending steps down by the same limit. Jump, walk, sprint and gravity parameters retain their previous values. Step height is measured from the start of the tick, preventing chained lifts within one update. Airborne entities cannot step. The local renderer applies a 95 ms vertical exponential smoothing only while grounded; authority and prediction retain exact positions.

The immutable eight-metre XZ spatial grid returns original collider indices in order. Both server and client receive the same query through levelWorld. Invalid initially embedded states use a full scan to retain resolution ordering. Tests compare grid and full-scan trajectories. Shared stairRun produces the exact treads used by level collision and forge visuals.

foundry-layout.ts authors compound geometry; buildings.ts supplies deterministic facade parameters, with client facadeDetails adding ornaments. Validation combines the surface jump-chain graph with a one-metre multilayer clearance flood and real-integrator elevated jump probes near the perimeter. This is sampled verification, not a continuous mathematical proof.

forge-data.ts contains 63 pure-data environment recipes and three catalog variants each. Recipes define primitives, paint/metal/wood recipes, detail flags, seeded serials and generated AABB sets. forge.ts creates UV-equipped bevels, cylinders, tubes, lathed geometry, tapered cabins, paths and panel cutouts, plus mirror/array and merge helpers. Gameplay batches the same parts into material/spatial instances; optional manifest models take precedence. Surface colour variants share maps instead of allocating duplicate textures.

The gallery entry requests the existing server hello and loads only if devTools is true. It offers a turntable, all 189 variants, seed control, wireframe, AABB overlay, dimensions and triangle counts beside a 1.8 m reference. Production falls through to the ordinary entry UI. forge:export runs GLTFExporter in Node with a binary FileReader adapter; no browser, canvas or remote service is needed. It writes 189 optional GLBs and a manifest under public/assets/models/generated. Exported geometry/material factors are editable in Blender; runtime procedural canvas maps are supplied by the game and are not baked into exported GLBs.

## Movement stage (protocol v2)

### State machine

`shared/movement.ts` is a pure, fixed-step state machine: `stepPlayer(state, input, dt, world, tune = MOVE)` returns a new entity and reads nothing outside its arguments (no clocks, no randomness, no module state). Server, client prediction, bots, harnesses and validators all call it. `shared/config.ts` holds every feel constant in `MOVE` (with dev bounds in `MOVE_LIMITS` and harness ranges in `MOVE_TARGETS`); `PLACEHOLDER` and `basePlaceholderJumpHeight` keep the retired values for the conservative level validators.

States: `GROUND`, `CROUCH`, `SLIDE`, `AIR`, `WALLRUN`, `MANTLE`. The complete sub-state lives in `entity.move` (`MoveState`): mode, previous held buttons (edge detection), air jumps left, coyote and jump-buffer ticks, crouched hull, slide ticks and cooldown ticks, the current wall contact (collider id, axis, side, face plane, run direction, run ticks, rise speed), per-wall lockout ticks and the mantle path (ticks, total, from, to, axis, side). All timers are tick counters (`round(seconds / dt)`). Hulls are 0.4 m radius, 1.8 m standing and 1.0 m crouched/sliding. `Box` gains optional `id`, `wallRunnable`, `runFaces` (per-face restriction by outward normal) and `mantleable`; level colliders already carry them, so the spatial grid returns flagged boxes unchanged.

### Order of operations per tick

1. Copy the state (deep copy of `move`); frozen (disconnected) entities return unchanged. Sanitize input; compute forward/right vectors from yaw once; derive jump/crouch presses from the stored previous buttons.
2. Count down coyote, buffer, slide cooldown and lockouts; a jump press arms the buffer.
3. One spatial-grid query covering the swept move plus every probe (speed·dt + radius + 1.8 m).
4. State logic: MANTLE advances its scripted path (or cancels on crouch); GROUND/CROUCH choose slide/crouch/stand and apply ground acceleration, then a buffered jump; SLIDE applies slide-jump, release, decay and limited steering; WALLRUN applies wall-jump, crouch drop, along-wall easing, rise drift then reduced gravity, time limit; AIR applies coyote jump, air jump with partial steer, and capped air control. Gravity follows for non-wall-run states. Jump impulses add half a step of gravity so the fixed-step apex equals the analytic one.
5. Swept horizontal motion, x then z: the nearest face ahead of the leading side clamps the move; boxes already overlapping never block (embedded states can escape). Grounded states may step up to 0.5 m measured from the start of the tick when the hull fits on top.
6. Swept vertical motion: landing on the highest top crossed, or stopping at the lowest ceiling crossed. Grounded states then snap down up to 0.5 m.
7. Post-move transitions: leaving ground (coyote armed), landing (slide if crouch is held at speed, crouch, or stand), concave-corner turn or wall continuation/end, mantle detection, then wall-run latch (settled flush with a swept move). An obstacle that stops a slide ends it.
8. Hard 16 m/s horizontal cap, grounded flag, compact `motion` bits.

Step-up and ground snap run only in GROUND, CROUCH and SLIDE. Collisions only remove velocity components, so wall contact never adds energy.

### Prediction, snapshots, validation

The client records the predicted state after every command. On a snapshot it compares the prediction at the acknowledged sequence with the authoritative state (position within 0.1 mm, velocity within 1 mm/s, and every discrete sub-state field exactly). On a match it only drops acknowledged history; on any mismatch it rewinds to authority, replays unacknowledged commands and blends the position difference into the existing 75 ms decaying camera correction. The tolerance absorbs last-ulp `Math.sin`/`Math.cos` differences between JavaScript engines for the per-tick yaw vectors; all other per-tick math is IEEE-exact arithmetic and `Math.sqrt`/`Math.hypot`.

Snapshot entities carry `motion` bits (state index 0–5, crouched=8, wall on the right=16, sliding=32) for remote poses; `move` is stripped from entities. Each recipient's snapshot adds its own `move` field, so the server builds one base snapshot per room and appends the owner's sub-state per peer. `dev-state` resets carry the full entity. Interpolation is unchanged. Missing server input repeats the last held buttons with zero axes, so starvation never fabricates a press. Input sanitization masks buttons to the three defined bits; one command per tick and the queue cap are unchanged.

Protocol v2 changes: input bit crouch=4; `Entity.motion`; `Snapshot.move`; `dev-solo.level` (dev-only `lab`); dev `tune` accepts any subset of the named `MOVE` constants within `MOVE_LIMITS`. Older clients are refused with `VERSION` and asked to refresh.

### Client presentation

`input.ts` remains the only keyboard/mouse reader: held jump/crouch with one-command tap latches, HOLD/TOGGLE crouch, HOLD/AUTO sprint, optional Left Ctrl crouch with fullscreen keyboard lock, and a dev-only injected-input queue for browser tests. `movement-settings.ts` persists operator preferences and builds the OPERATOR SETTINGS fieldset. `camera-feel.ts` applies eye height, speed FOV kick, wall-run roll, landing dip, mantle pitch pull and head bob as visual offsets only; the aim stays the input yaw/pitch. `renderer.ts` eases remote capsule poses from `motion` bits. `movement-audio.ts` produces surface-aware slide, wall-run, air-jump, wall-jump, mantle, landing, wind and crouch sounds (optional `movement.*` files in asset-manifest.json replace synthesis); remote events are positional and rate-limited.

### Movement Lab

`shared/movement-lab.ts` is development-only data. The development server entry registers it; the production server bundle (`src/index.ts`) never imports it, and the client imports it behind `import.meta.env.DEV`, so production bundles omit it. `dev-solo {level:'lab'}` sets a room's level override; plain solo restarts clear it. It is absent from `LEVELS` and mission lists.
