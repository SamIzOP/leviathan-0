## Engine direction — 2026-12-29

- **Destination: Unreal Engine 5**, as a native standalone Windows PC game, in C++ and Blueprints, with server-authoritative multiplayer. Decided by the owner. The roadmap, Prompts 7 to 13, is in [PARTNER_HANDOFF.md](docs/development/PARTNER_HANDOFF.md).
- **Prompt 7 is finished in the browser version first.** No migration work before that.
- **The Development Partner carries out all remaining development;** SamIzOP owns the repository.

## Environment overhaul (Prompt 6) — 2026-12-27

- **Built on SamIzOP's unmerged branch.** `origin/environment-architecture` (60bed08) had already done much of this stage. Its files were merged into the working tree, without a merge commit, instead of making a second version. Whoever commits this should credit or merge that branch.
- **Constraint generation only where things repeat.** Service-block faces and the skyline are solved; routes, rooms, landmarks and scenes are authored, because players depend on where they are.
- **Fallbacks are authored and always valid**, so a bad seed can never break a level.
- **Audits before art.** Support, stairs, bridges, pipes and overlaps are checked by `npm run level:structural-audit`. Fixing the geometry was preferred to loosening a check.
- **A pit in the ground slab**, not a painted one: 5 m deep, with two stairs and two crossings.
- **Synthesised ambience.** Seven soundscapes, no audio files, irregular timing instead of loops.
- **Depth pass on every preset.** 2.9 ms saved on Intel UHD for more draw calls.
- **Bit-identical colliders.** Browsers and Node round sines differently in the last digit; rounding once at the end removes the question.
- **Firewalls on two gate walls.** Roofs beside them could have been a way past a gate.

## Graphics overhaul (Prompt 5) — 2026-12-26

- **Base branch.** Built on `graphics-environment-overhaul`, from `main`. The unmerged `environment-architecture` branch also rewrites `world.ts`, `prop-layer.ts` and `world-materials.ts`; merging both will conflict and needs a person to decide.
- **No edits to `packages/shared` or `packages/server`.** That is the simplest proof that collision, movement, networking and combat are unchanged. Visual choices are derived on the client from existing level ids.
- **Fix the pipeline, then light it.** Tone mapping never ran and albedo was multiplied down to about 0.04. Correcting those came before any exposure change ([CRITIQUE.md](docs/graphics/CRITIQUE.md)).
- **AgX over ACES.** It holds the bright sky without pushing rust and brick towards orange. ACES stays available in the dev panel.
- **Fixed exposure.** One authored value, plus a small eased step inside authored interiors. No screen-driven adaptation.
- **Baked shadows and sky visibility.** The world never moves, so one map rendered at load replaces cascades and costs one texture read. Cost: players do not cast sun shadows.
- **Procedural sky by default.** Background, fog, ambient and reflections come from one function and always agree.
- **Quality is a uniform.** LOW and MEDIUM share programs so AUTO can step down without a compile stall. HIGH uses a larger environment and so compiles its own set once.
- **Frosted glass on enterable buildings.** Interior mapping there would show a room that is not the real one.
- **Mirror only on HIGH.** One half-resolution mirror, near the ground, without small dressing.
- **Repaired on the way:** world instance matrices were never freed on teardown. Measured during this work at 1 MiB of GPU memory per replay, now flat.

## Environment architecture pass — 2026-12-24

- **Scope:** environment art, architecture, forge models, materials and landmarks. Movement, networking, weapons, AI, menus and deployment are unchanged. The seven districts, their order, routes, gates and encounter data are unchanged.
- **Solid first:** anything a player can reach is a `mass`, which creates the shape and its colliders in one call. Render-only trim must hug a solid or sit above head height, and an audit checks it. This keeps the collision contract true without anyone having to remember it.
- **Lower district walls:** perimeter walls went from 36 m to 26 m, and partitions from 40 m to 22–25 m, because the old walls hid every landmark from the ground. `climbAudit` replaces height as the guarantee: it searches for any climb onto those walls with the real slide-jump, double-jump, mantle and wall-run values.
- **Architecture is not a movement surface by default.** New masses are neither mantleable nor wall-runnable unless flagged, so extra detail does not open new routes. Existing room walls keep their wall-run flag.
- **Slopes collide as steps.** The movement code only knows boxes, and changing it was out of scope. Slopes a player can touch use steps of at most 0.35 m. Steep, tall shapes use a few tall steps, because many thin ones would form a ladder. The mesh sweep skips slopes; `slopeAudit` bounds them instead.
- **Variety is measured, not declared.** A building needs a name, and it must also differ from every other in outline, proportions, roof shapes and materials. The measure ignores orientation and mirroring, and a test proves that a renamed, turned copy is caught.
- **Landmarks are proven from the ground.** `landmark-solve.ts` searches standing positions 150–250 m away and renders the view with and without the landmark. A position counts only if the landmark changes at least 4° of the picture's height, through fog and past every building. The chosen positions are committed. A test re-checks their sight lines, and `--check` re-measures the pixels.
- **One material for all architecture.** Merged cells with a texture array replaced per-material instancing. Draw calls fell although there is far more geometry. The texture-array size is fixed when the world is built, so a preset change during a match keeps the old texture size until the next match.
- **Sky light per vertex.** The first version of the architecture shader took 28% longer per frame than the old world on a software renderer, our stand-in for weak graphics hardware. Almost half of that was reading the environment map for every pixel, although the light is constant across a flat wall. It is now read per vertex for every preset. Water and glass draw their own reflections and are not affected.
- **Prop clusters stay inside their district.** Placement previously checked only for overlaps, so a cluster could step past the outer wall.
- **Scattered objects may not complete a climb.** A lamp or pole too tall to climb from the ground is only placed where no nearby top reaches it. Otherwise one unlucky seed turned a lamp head into the missing rung of a way over a district wall.
- **Interiors repeat the outside.** Rooms take their windows from their own facade, so inside and outside agree without a second set of data. The fittings are render-only: no clearance, cover or route in a room changes.
- **Players arrive to a clear view.** Loose cover keeps out of a 10 m wide, 12 m deep strip ahead of every player spawn. The development firing range uses the same strip.
- **Flat pieces are checked too.** Windows, lettering and stains carry nothing in the support audit, and a second audit rejects any that are drawn behind the wall they belong on.

## Weapons and combat core (Prompt 4) — 2026-10-25

- **Scope:**
  - Done: weapons data, the shared weapon step, server authority, hit detection, lag compensation, ammo, health and death, oil/fire, Fingers of God, crates, combat HUD, viewmodel, effects, audio, dev tools and tests.
  - Untouched: `movement.ts`, robot AI, level layout, menus, match flow and progression. The only movement hook is weapon-related: firing or aiming strips the sprint bit on the ground, and weapon speed multipliers scale walk/sprint/crouch through tuning.
- **Design gaps:** the design notes were blank. Every gap is an `ASSUMPTION` in `weapons.ts` and in the report (roster, oil/fire, Fingers of God, crates, loadout, team damage, health).
- **Protocol 3:**
  - Inputs carry combat bits, the wanted slot and the lag-compensation `view` tick.
  - Snapshots carry owner weapon state, combat entities and events.
  - Weapon state is predicted and reconciled exactly like movement, using integer-tick timers and seeded spread.
- **Weapon clock:** the weapon is clocked by real inputs only. Server filler ticks for a starved link step movement but never fire or advance weapon timers.
- **Lag compensation:**
  - The server keeps 40 ticks of history and rewinds hitscan targets only (not the shooter, not walls) to the client view tick, capped at 300 ms.
  - Projectiles are simulated in real time against current positions.
- **Input-queue fix (predates this stage):** client hitches used to leave a permanent ~300 ms input backlog.
  - Idle ticks now earn catch-up credit, which lets a backlog drain up to two extra inputs per tick.
  - A per-operator wall-clock token bucket (the weapon's rate, capacity 2) rejects any shot faster than real time. Ammo is still spent, matching prediction.
- **Team damage:** a match-mode rule in data (co-op: off), overridable by a dev toggle.
- **Performance:**
  - Presentation is pooled and instanced, with no dynamic lights and shaders prewarmed.
  - Effect caps scale with the quality preset.

## Asset pipeline and dressing pass (Prompt 3.7) — 2026-10-24

- **Scope:**
  - Allowed and done: the asset scripts and manifest, procedural forge use for props, dressing placement, materials and HDRIs, and tests.
  - Untouched: movement, netcode, weapons, AI, UI, menus and match flow.
  - No layout or route was moved. New props add box colliders only where they block, and the converted 3.6 cover blocks keep their colliders.
  - The level schema gained optional `prop`/`fallback`/`yaw`/`tint` fields.
- **Area mapping:** the five areas cover the seven layout zones:
  - spawn street = entrance
  - rooftops = tenements, plus every room roof
  - container yard = rail
  - smokestack yard = slag + pumps
  - foundry hall = hall + core
- **Collision contract:** a prop's collision stays the shared solid's nominal primitive. The client keeps that primitive as a hidden, solid-tagged mesh, so the existing sweep audits it unchanged, and fits the model inside the footprint. Ground slabs follow the same contract and are drawn in per-zone pieces.
- **Batching:**
  - Imported models are instanced per 48 m cell.
  - Procedural props share 11 recipe materials, so they are merged per cell and material.
  - LOW culls props at 55 m (100 and 140 m on MEDIUM and HIGH).
  - Texture tiers apply at LOW: 512 px, 256 px for props under 1 m, and no prop normal maps.
- **HDRI:** used only for environment lighting and reflections. It is graded at load: desaturated, sun soft-clipped, made azimuthally uniform, and set to the brightness of the procedural sky. The fogged procedural sky stays the visible background.
- **Picker:** imported models stretch at most 1.6× per axis, forge props 2.5×. Picks are least-used first, followed by a coverage pass. Every downloaded asset must be placed or used, or it is removed from the list (a test enforces this).
- **Caps** are derived from the pre-dressing Intel UHD LOW run (`docs/perf/redesign-low.json`), plus a 96 MiB per-zone texture budget. The capture script exits 1 on any breach. UHD itself was not available on this machine.
- **Pre-existing bugs fixed because measurement depended on them:**
  - The perf path index went negative on its first frame, which killed the render loop at HIGH.
  - A preset change dropped the zone materials.
  - Two prop shaders were compiled only on first sight.
- **Ports:** the dev server here ran on 5173. The scripts take `GAME_URL`/`TEST_URL` and default to the documented 5175.

## Final redesign review — 2026-10-23

The actual screenshot review does not support accepting the full visual brief. Criteria 1, 5 and 6 are FAIL; see docs/layout/REVIEW.md. In particular, technical overhead clearance is not enough to make separated crowns and roof skins visually believable. Repetitive partition massing, limited ground-level landmark readability, hall pit omission and shared ambient treatments remain in-scope shortcomings. They are not represented as optional future-stage features or hidden by passing count/histogram tests. The rest of the requested engineering validation is recorded separately in ACCEPTANCE.md. No commit or push.

# Engineering decisions

## Seven-beat world redesign — 2026-10-23

- Work is confined to `C:\Users\Affan's\Desktop\leviathan-0`. No commit or push. The large level rewrite supersedes `foundry-layout.ts` through the level factory, preserving the old source and baseline screenshots for comparison. Unrelated movement changes already present in this shared repository were retained.
- The requested 420 × 340 m compound cannot fit the existing ±120 coordinate clamp. **Explicit scope exception:** `PHYSICS.arena` is 260 so the unchanged movement integrator can address the new level. This is a world-coordinate guard change; every `MOVE` feel value and `movement.ts` remain unchanged. The movement module SHA256 remains `A65413AEEC523805C492B5FCA2010ABDBAD160B6F59753DD5CB677735A6F3D58`. The movement harness was rerun.
- Terrain uses flat slabs, steps and ledges. Sloped ground/collision remains a future option; no slope solver was added.
- Gates remain metadata. Tall physical partitions enforce the seven-zone sequence without adding combat locks or network semantics. The intended route is 2,251 m; its timing is not represented as a global optimal speedrun. Full-movement escape/progression searches are adversarial samples, not exhaustive proofs over arbitrary input histories.
- `platform` means a required conservative navigation destination. It does not mean an unflagged physical top is collision-free or automatically unreachable. A late audit found that overhead clearance was initially using this flag too loosely. The final rule checks all physical tops across each decoration footprint and raises overhead assemblies with thin stand-offs when necessary.
- The visual audit is explicit about camera height: several 165 m landmark stations require elevated free-fly views because the partition walls occlude ground sightlines. The image-difference test detects duplicate-looking views, not artistic quality. It must not substitute for visual review.
- The initial development stress run failed the RSS-growth limit while Vite rebuilt files. A separate production-server run passed with 25 reconnects and matching snapshots. Its report is retained separately; the failed run is not relabeled as passing.
- No weapons, health, robot behavior, new menus, networking changes or deployment work were added. Any remaining presentation limitations and pre-existing repository formatting failures belong in the acceptance report rather than being concealed by unrelated edits.

## Movement fix pass — 2026-10-22

- Worked only in `leviathan-0`; no commit, push, production geometry, weapons, AI, menu, deployment or transport changes. Repaired installed workspace links with `npm install`. Isolated test servers use 5175/3003; single-port production verification uses 3004.
- The steady-mouse baseline was already lossless: 500 events, correlation 1.0, zero mismatched frames, worst frame 17.1 ms. General intermittent jitter was **not reproduced**. Do not claim GPU saturation or a proven single root cause. Confirmed code defects were stepped local position, mantle feedback directly changing pitch, and AUTO rebuilding materials/weather during play. These paths are fixed; attribution of the original random symptom remains unconfirmed.
- No look smoothing. The adaptive spike guard requires an event above both 2048 pixels and 32 times the recent median. It withholds only extreme candidates for one frame, preserving corroborated sustained flicks. A legitimate isolated event indistinguishable from a browser spike can still be rejected; the conservative floor and discard counter make this tradeoff explicit. Normal events are never deferred.
- Wall entry previously followed double-jump steering and collision velocity removal. There was no explicit used-air-jump gate or global lockout. Entry now precedes air-jump consumption and uses original tangential momentum. Contact memory lives in deterministic movement state, not a client-only cache.
- Authorized defaults: minimum tangential speed 5.5 → 4.5 m/s; angle 70 → 80 degrees; floor height 0.5 → 0.4 m; reach 0.10 → 0.25 m; same-wall lockout 1.2 → 0.6 s; grace added at 0.08 s. All twenty existing measured outcomes still fit their original ranges; no ranges were widened to conceal failures.
- The 384-case baseline seeds airborne entry states at the specified angles, speeds and gaps, with used-air-jump, simultaneous Space, same-wall and different-wall cases. Baseline reject labels are inferred, not historical shared telemetry. Final runs use shared telemetry. Browser checks separately exercise real sprint/slide/jump/double-jump/wall-run/wall-jump/mantle sequences. The 200 randomized approaches use non-embedded starts, yaw ±10 degrees and position ±0.5 m; all eight failures remain in the denominator (96%).
- The 10 m chain needs stronger cross-wall steering and an earlier air jump than 6/8 m lanes. Controller parameters, not gameplay tuning, differ and are recorded in `chains.json`. Same-wall re-entry follows a wall jump and double jump after 1.1 s. The harness uses authored Lab wall extents translated to a local origin.
- Outside scope: Git status reports this checkout is not a work tree despite its `.git` directory; no Git metadata was modified. Full lint finds repository-wide pre-existing formatting differences, left untouched to avoid a broad shared-repository diff. Initial parallel tests hit existing 5 s flood-test timeouts; all pass serially with a 30 s timeout. The large Three.js chunk warning remains.

## Foundation decisions (historical; later scope sections supersede them)

- Foundation only: no guns, combat, damage model, robot combat AI, progression, real levels or final art. Placeholder motion and a development dummy are the explicit exceptions required to prove synchronization.
- TypeScript npm workspaces, plain DOM, Vite/Three.js, Node/ws and Zod. Server bundled with esbuild; shared TypeScript is bundled into both targets so production Node never imports `.ts` sources.
- Node 20.19+ minimum; Node 22 Docker runtime. Lockfile committed for reproducibility. Test runner updated to a patched 4.x release after dependency audit.
- JSON wire format is confined to shared codec. Protocol version is 1. Same-origin browser WebSockets, 16 KiB limit, per-connection rate and malformed-message limits, bounded queues and backpressure. Capacity is 512 sockets / 1,000 rooms per process.
- Input commands are absolute button masks; jump is an input edge. At most one command advances a player per simulation tick. Redundant recent inputs mask injected packet loss; monotonically increasing sequence numbers deduplicate them. Missing input uses zero axes with gravity. The server never accepts positions or client-selected elapsed time.
- Simulation uses a high-resolution accumulator, fixed dt, 250 ms catch-up cap; snapshots have an independent accumulator. Configured rates are announced in the handshake.
- Client replays unacknowledged inputs and decays visual correction over 75 ms. Remote entities interpolate 100 ms behind receipt-adjusted server time. Artificial `lag` means round-trip milliseconds (half on each direction); `loss` drops gameplay messages for testing, although WebSockets normally provide reliable delivery. Loss telemetry estimates missing snapshots, not network-level TCP packet loss.
- Collision has a floor and axis-separated boxes; this is deliberately a simple shared placeholder, not advanced movement. View/body state uses world units in meters and radians.
- Names use a replaceable, small substring blocklist, whitespace normalization, basic leetspeak normalization, and case-insensitive suffixes that preserve the 16-character limit. UI uses textContent and canvas text.
- Disconnected slots remain reserved for 45 seconds; host migration happens on explicit leave or grace expiry, preserving the reconnecting host's place. Tokens are cryptographically random 256-bit secrets, never included in public views/snapshots. Newest valid token connection supersedes the previous connection.
- Session storage wins over local storage; this allows independent existing tabs with separate sessions. A newly opened tab resumes the most recently saved local session and replaces its older connection. To create a distinct second operator, use another browser profile/private context or explicitly Leave first.
- Voting lasts the full configured window. Most cast votes wins, host breaks ties, absent host vote defaults replay; nobody voting defaults replay. Enough connected operators starts a fresh countdown automatically. Otherwise return to lobby. Empty rooms are retained another 60 seconds after the last reserved slot expires.
- Seven mission labels represent six factories plus VANE SS; NEXT wraps after the final label. All use identical arena geometry now. Results contain elapsed seconds and connected operator count, not fabricated combat statistics.
- Debug F8/F9 requires DEV_TOOLS and host ownership. The solo/UI update below supersedes the former independent DEV_SOLO flag. Dummy caps at 16 entities, wanders only on the server and has no combat behavior.
- Audio manifest is fetched at runtime from public/audio, permitting file swaps without TypeScript edits. Missing files are cached as unavailable for the page lifetime. Volume buses include a future voice bus but no voice transport. Rain is filtered looping noise; other fallbacks are short tones. User interaction unlocks the AudioContext.
- No cloud credentials or repository destination were provided. Deployment is prepared with Docker and Render Blueprint, with account/repository authorization documented as manual. In-memory sessions intentionally do not survive process replacement; horizontal scaling is deferred.
- Browser verification uses Playwright; the optional CHROMIUM_PATH supports an already-installed Chromium. No browser download is needed for ordinary play.
- The host can choose OPEN LOBBY during results to admit new operators between matches; this cancels the current vote and clears ready states. Otherwise the vote automatically starts the chosen rematch.
- Input simulation runs on a separate fixed-step timer from rendering, so slow drawing does not reduce command rate. Routine ping updates preserve menu controls and settings focus.

## Scope-locked solo / 2D interface update

- Exactly the requested solo/developer tooling and 2D visual restyle. No combat, movement-system redesign, arena geometry/material/lighting change, new level, deployment change, commit or push.
- One server flag: `DEV_TOOLS`. A separate development entry point supplies true only when the variable is absent. The production entry point requires the exact environment value `true`; client URL/localStorage claims cannot grant access. An explicit false overrides the development default. The legacy hello `dev` field remains for compatibility; the new UI trusts only `devTools`.
- Additive messages only: `dev-solo`, `dev`, `dev-state`; `hello`/`welcome` gain `devTools`. Existing command fields, input transport, snapshot semantics, normal timers and reconnect grace remain intact. The earlier core-test fixture uses the replacement flag; its twelve tests retain their assertions.
- The requested movement sliders conflict with a literal ban on any simulation parameter adjustment. Resolved narrowly with a dev-only synchronous adapter around the unchanged shared movement function. It saves/restores constants in `finally`, with room-local tuning and identical client replay. No async work occurs inside the adapter. The original `movement.ts` SHA256 remains `CE1D1C69F6361EF75DDB7E099F7D6E78D561AF23A025F23322A9FDE5F1A27491`.
- Empty solo callsigns use TESTER automatically, avoiding a blocking prompt. Solo refresh uses the existing token/identity and enters the arena immediately. A browser user gesture is still required for mouse capture; the small click hint is not an entry menu.
- Synthetic players have real player entities, queues, ready flags and room slots, with no-op server-local peers. Their ping is zero. They are test input generators, not combat AI. Host migration selects the oldest remaining human, and the last human's removal clears synthetic slots. Existing wandering dummy behavior is reused unchanged.
- Device-local draw toggles, fault sliders and section expansion persist. Timer/freeze preferences are saved locally, while the server's current room state is authoritative after refresh. A new solo room always defaults to timer disabled. Tuning persists only for that room's lifetime, not across server restarts or into production.
- Debug drawing is a separate Canvas overlay. The self ghost also has a top-down inset because a first-person camera often cannot see its own authoritative body. F3's original telemetry text and calculation remain unchanged.
- Menu panels are opaque, square and high-contrast; gradients exist only in the procedural background. Settings use an independent drawer so short desktops remain usable. Long rosters and expanded developer sections scroll within bounded panels. Preloaded local font files and licenses come from the installed Fontsource packages.
- The dead-street art is a stylized procedural illustration, with optional local WebP/JPG replacement. Rendering is capped, hidden-tab aware, reduced-motion aware and released on match entry. Measured Canvas command submission time is documented separately from GPU/presentation performance.
- Outside scope and left untouched: the original spawn can face/stand close to a box, close 3D name tags can occupy much of the view, and the original F3 two-second snapshot average initially reads below the target rate. The build's existing large Three.js bundle warning remains; no code-splitting or deployment work was added.
- The original browser harness's generic `summary` selector now targets the settings drawer specifically, because the requested developer sections add six more summaries. Existing workflow assertions remain intact. Entry-field values are preserved through handshake redraw, and Enter explicitly submits the callsign field.
- Mouse-capture correction: button presses use the independent CSS `translate` property to preserve the capture hint's centering transform. Clock-only PLAYING updates no longer rebuild the interface; the frame loop still reads the current deadline. This prevents solo/frozen timer heartbeats from replacing a pressed button.
- Embedded-browser capture failure is handled locally: after a rejected request, explicit play activation enables keyboard movement and left-drag look. Escape, window blur, overlays, and leaving gameplay clear fallback input. Native pointer lock remains preferred. This changes input availability only; movement simulation and networking are unchanged.
- Vote selection reflects the local player's server-confirmed vote through `aria-pressed`. Neither option starts selected, and hovering an unselected option does not use the selected fill. REPLAY remains the server default when nobody votes.
- The browser regression waits for document readiness on resumed tabs, then asserts the actual game phase and identity. A single bounded retry handles Chromium's occasional initial `ERR_ABORTED` after restoring an offline context; all application assertions remain. The final passing run required no retry.

## World / look stage (supersedes diagnostic-arena-only statements above)

- Scope is world geometry, rendering, weather, optional local assets and environment audio. No weapons, health/damage behavior, combat AI, objectives, pickups, new menu screens, deployment, commit or push. Existing capsule entities, pointer-lock fallback and exclusive vote selection remain.
- `stepPlayer` is untouched. Its original jump impulse 7 m/s and gravity 20 m/s² give 1.225 m ideal jump height. Authored jump-chain rise is at most 0.8 × 1.225 = 0.98 m. The conservative reachability graph also limits horizontal gaps using existing sprint speed and ballistic flight time. Structural chimney/column tops are not playable platforms; all usable roofs/catwalks/containers are included. This graph proves connected platform routes, not an exhaustive continuous collision-path proof.
- Shared design metrics use 1.8 m height, 1.65 m eye and requested 0.4 m radius clearance. The existing collision radius remains 0.35 m to preserve movement. PHYSICS.arena changes from 24 to 70 solely to accommodate the requested 140 m world boundary; no movement integrator/tuning changes were made.
- Factory 2 is the same collider/decor layout with heavier, colder weather. Later mission labels reuse the two variants; distinct later factories remain out of scope. Spawns are spaced in the street and selected against occupied positions. Future traversal flags and enemy/pickup/objective markers are inert data.
- Production DEV_TOOLS remains off by default, including solo/camera/perf URL entry. Existing diagnostic getters remain read-only; camera controls are gated. GPU timer support is optional and explicitly reported as null when unavailable.
- LOW runs at native viewport resolution and uses 512 px surface maps. MEDIUM uses 1024 px, HIGH currently also uses 1024 px procedural maps (below its 2048 cap). Small ornament distance reduction and bounded instancing preserve the main silhouette. HIGH road reflection is optional; it is disabled outside the street. Texture memory readout estimates surface maps only, not driver allocation or framebuffer memory.
- No external art is downloaded. Runtime HEAD checks reject HTML fallback responses; failed loads retain procedural art. Models may need bounding-box-consistent authoring to match the AABB approximation. Asset credit records are required when third-party assets are later supplied, as described in ASSETS.md.
- Software-rendered inspection exposed blocked yard/stack cameras, stretched wall roughness and sky clipping. These were corrected and all eight views were recaptured and inspected using Intel UHD / ANGLE D3D11. Wetness is projected in world coordinates; rain/ripples are suppressed indoors. The van remains deliberately blockout geometry with silhouette-matched glass, wheels, seams and bumpers.
- Out of scope and unchanged: combat systems, advanced traversal, distinct later mission geometry, cloud publication and production hosting limitations documented in earlier stages. No additional player setup is required for this stage.

## Six-goal world revision (supersedes previous movement/scale restrictions)

- This revision explicitly authorizes shared grounded step-up and snap-down, plus a shared broadphase. It adds no slide, wall-run, double jump, mantle, sprint changes, combat, AI, pickups, objectives, menus or deployment. No commit or push.
- Design clearance remains radius 0.4 m; the existing movement capsule radius remains 0.35 m. The permitted 0.5 m grounded step is distinct from the unchanged 0.98 m maximum authored jump-chain rise. The outer numeric clamp expands to 120 m; visible compound geometry confines actual play to the 220 × 180 m level.
- Stair flights use 0.17–0.19 m risers and 0.29 m treads. Parallel switchbacks and landings beyond the last tread avoid head obstructions; individual tread plates replace oversized solid wedges. Two independent service routes reach the hall roof.
- The perimeter flood samples a one-metre grid with body clearance and step/jump ascent. Because a simple flood misses long descending jumps, real stepPlayer probes also test exposed elevated edges in eight directions. Crane access was moved inward and the hall roof gained visible three-metre rear barriers after this check exposed possible exits.
- The browser boundary test simulates 60 seconds of running/jumping in each cardinal direction for eight server-side players, and checks out-of-bounds/below-map recovery. It runs fixed simulation ticks faster than wall time; the separate reconnect stress test uses real sockets and wall time.
- Pointer-lock rejection, absent API and a one-second pending request all enable drag look. A dismissible browser notice remains available in pause/controls. Successful native capture clears it. Collider wireframes start off on each visit, even if previously saved on.
- Gallery rendering needed an explicit exception to the existing non-playing canvas visibility rule; visual review caught this despite passing DOM controls. The gallery test now asserts canvas visibility.
- Shared procedural surface maps reduced duplicate paint/facade texture allocation. Smooth painted metal uses a fine worn surface rather than corrugation on cars. Original sign text and serials require no downloaded fonts/models.
- Exported GLBs include material factors and UVs; game-generated canvas textures remain runtime recipes rather than baked external images. Collider matching is AABB-envelope matching, consistent with the current axis-aligned simulation; curved models do not introduce mesh collision.
- Outside scope and untouched: existing capsule players/dummy, later mission layouts beyond the two weather variants, combat systems, network protocol semantics and cloud hosting. The existing large shared Three.js chunk warning remains informational.
- Final visual review keeps the composition camera elevated at 12.5 m inside the entrance with an 84-degree field of view. The distant left water tower is 88 m tall so its silhouette clears the enlarged rows. Gallery metals use a neutral generated studio environment; van glazing sits outside the body shell, with split rear-door details.
- Escape is handled explicitly for native capture as well as drag fallback. A keyboard regression exposed reliance on browser-default unlock behavior; the final check uses an actual Escape key before recapturing.
- Optional model overrides cover both collider-backed props and decorative forge props. Verification loads generated container and water-tower GLBs through the existing manifest, without altering the saved manifest.

## Movement stage (supersedes earlier placeholder-movement statements)

- Scope is exactly the movement system: state machine, prediction/replication additions, input and settings, camera/audio/pose feedback, level traversal flags, Movement Lab, dev tuning/debug tools, harnesses and tests. No weapons, viewmodels, health, AI, pickups, objectives, voice, new menus, deployment, commit or push. The diagnostic dummy is unchanged.
- One pure function `stepPlayer(state, input, dt, world, tune = MOVE)` with all sub-state in `entity.move`; a fifth optional argument carries dev tuning, replacing the earlier dev adapter that swapped global constants. Production always uses `MOVE`.
- Hull radius is now 0.4 m, matching the specification and the level's design clearance (the previous collision radius was 0.35 m). The flood and reachability checks were already sized for 0.4 m and still pass.
- The placeholder jump (7 m/s, 20 m/s², 1.225 m) is kept as `PLACEHOLDER`/`basePlaceholderJumpHeight` for the validators, whose rules are unchanged. The new jump apex is 1.28 m. Jump impulses add half a step of gravity so the fixed 60 Hz apex equals the analytic height; without it the measured apex was 1.215 m, below the placeholder.
- The air jump is tuned to 6.9 m/s (specified "about 6.5"): with the 1.28 m jump, 6.5 m/s gives a total reach of 2.13 m, below the specified 2.2–2.6 m; 6.9 m/s gives 2.27 m.
- Wall-run sink speed is capped at 1.6 m/s after the 0.6 s rise. With uncapped 15 % gravity, any run started from a normal jump touched the floor after about 1.5 s, so the 2.2 s limit was unreachable. The harness measures the full run from an air-jump entry.
- Mantle height is measured from the feet at the moment of the grab, as specified. Consequence: from a standing jump the window reaches ledges up to about 3.6 m, from an air jump about 4.6 m. In the Movement Lab the 2.6 m wall is beyond the 2.3 m standing window (a jump press at its base does not grab it until the jump has lifted the feet); the extra 4.0 m wall is out of single-jump reach and needs the air jump. Holding crouch suppresses grabs and latches (that is also how a cancelled mantle stays cancelled).
- Sprint applies only with forward input; AUTO-SPRINT inverts Shift into a walk key. Slides start only from a crouch press while sprinting at ≥ 6 m/s; landing with crouch held at ≥ 6 m/s also slides (entry formula and cap as specified).
- Edge detection uses the previous held buttons stored in the state. The client sends held jump/crouch bits with one-command tap latches. Missing server input now repeats the last held buttons (axes zero) instead of releasing them, so input starvation can never fabricate a jump press.
- Prediction keeps a per-sequence history and reconciles only on mismatch (any sub-state field exact; position 0.1 mm, velocity 1 mm/s). Corrections still blend through the existing 75 ms camera correction. The tolerance covers last-ulp cross-engine `sin`/`cos` of yaw; all other per-tick math is exact IEEE arithmetic.
- Snapshot entities carry compact `motion` bits; each owner additionally receives its full `move`. Sending the full sub-state for every player to everyone would roughly double snapshot size. Protocol is now 2; tests and scripts that hard-coded protocol 1 use `CONFIG.protocol`.
- Level audit (data only): street facades, the two run walls, container stacks and hall walls are wall-runnable; hall side/back walls only on their interior faces through a new optional `runFaces` collider field (the exterior faces lead along the hall into the perimeter corridor). Roofs, roof-access plates, containers, crates/machinery, vehicles, barricades, catwalks, landings, bridges, stack bases and the boiler are mantleable. Stair treads lost their old blanket `mantleable` flag (step-up covers them); perimeter, gates, shutters, roof barriers and pillars carry no flags. Container tops are 2.6 m, above a 2.3 m standing window, but the specification lists them and a jump puts them in reach, so they are flagged.
- Perimeter seal: the full-movement search found 190 escapes out of 63,410 probes, all pure jumps (chained slide-jumps reaching about 12 m/s plus the air jump) from towers and roofs up to 28 m high within 17–20 m of the 12 m wall. Flags cannot stop a jump, so the smallest geometry change was added: four collision-only `clip` volumes stacked on the existing perimeter footprints from 12 m to 64 m. They are not rendered (debug collider wireframes show them); the visible 12 m wall, spawns, scale and confinement layout are unchanged. The search then found zero escapes.
- The level validators keep the placeholder jump chain and step-up rules. Their elevated escape probe now uses the real integrator with sprint plus a jump on every landing (no air jump), matching the old held-jump behaviour under edge detection. `level:check -- --advanced` adds an informational report of platforms that gain entry routes through mantle or wall-run.
- Movement Lab is dev-only: the development server entry registers it, the production server bundle never imports it, and the client imports it behind `import.meta.env.DEV`, so production builds and mission lists do not contain it. `dev-solo` accepts `level: 'lab'`; a plain solo restart returns a room to its mission level. The lab adds a mantle block after the long wall so the browser test can run one continuous chain.
- Horizontal FOV (80–110, default 95) is defined at a 4:3 reference (Hor+), i.e. about 78.6° vertical at the default, close to the previous fixed 75° vertical. The speed kick adds up to 8° horizontal.
- Left Ctrl crouch is off by default. When enabled, capture also requests fullscreen and Keyboard Lock where supported, so Ctrl+W reaches the game; otherwise the browser closes the tab, and the setting says so.
- Tests changed only where they encoded the replaced placeholder: protocol literal, the instant 5 m/s first step (now compared with one shared step), the 40-tick stair walk (now 50 ticks because walking accelerates), and the PHYSICS jump/gravity assertion (now asserted on `PLACEHOLDER`). `makeEntity` no longer embeds a movement state; it is created on the first step from the grounded flag, so states built only from flags behave as before.
- Out of scope and untouched: weapons/viewmodels, combat AI, the dummy's random wandering, the large Three.js chunk warning, and the existing browser-pane behaviour where a hidden preview pane stops animation frames.
