/** Screenshots (1920 x 1080) and short videos of the finished weapons in the real game.
 *   npx tsx scripts/combat-capture.ts [out dir] [group or shot name regex]
 * GAME_URL: a development build with dev tools (default http://localhost:5173);
 * PRESET: graphics preset, default HIGH. Screenshots hold the frame loop at the exact
 * moment; videos run freely. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import {
  ACTION,
  BUTTON,
  FIRE_BUTTON,
  RELOAD_KIND,
  WEAPONS,
  getLevel,
  loadoutMask,
  missionLevel,
} from '@leviathan/shared';
import {
  FIRING_RANGE_ID,
  RANGE_BOARDS,
  RANGE_STATIONS,
  RANGE_SURFACES,
  registerFiringRange,
} from '../packages/shared/src/firing-range';
import { clips } from './combat-clips';
import { Driver, record, targets, to } from './combat-drive';
import { launch, url } from './graphics-common';
import { facing, nearest, walk, wallChain, wallRuns } from './level-nav';
process.env.CHROME_ARGS ??=
  '--enable-gpu --use-angle=d3d11 --autoplay-policy=no-user-gesture-required';
const out = process.argv[2] ?? 'docs/combat/screenshots',
  wanted = new RegExp(process.argv[3] ?? '.'),
  preset = process.env.PRESET ?? 'HIGH',
  { fire: F, ads: A, reload: R } = FIRE_BUTTON,
  { jump: J, sprint: S, crouch: C } = BUTTON,
  { shellInsert, tactical, empty } = RELOAD_KIND;
registerFiringRange();
const range = getLevel(FIRING_RANGE_ID),
  foundry = missionLevel(0),
  arsenal = WEAPONS.map((w, slot) => ({ ...w, slot })).filter(
    (w) => loadoutMask('mission') & (1 << w.slot),
  ),
  [, rifle, scattergun] = arsenal.map((w) => w.slot) as [
    number,
    number,
    number,
  ],
  station = (id: string) => RANGE_STATIONS.find((s) => s.id === id)!.position,
  index = await readFile(`${out}/index.json`, 'utf8').then(
    (t) => JSON.parse(t) as Record<string, string>,
    () => ({}) as Record<string, string>,
  ),
  failures: string[] = [];
await mkdir(`${out}/videos`, { recursive: true });
const browser = await launch();

async function save(d: Driver, name: string, note: string) {
  await d.playing();
  await d.page.screenshot({
    path: `${out}/game-${name}.jpg`,
    type: 'jpeg',
    quality: 90,
  });
  index[`game-${name}.jpg`] = note;
  console.log(name);
}
/** One picture: play `act`, stop when `until` holds, save. A failure does not stop
 * the other pictures but fails the run. */
async function shot(
  d: Driver,
  name: string,
  note: string,
  until: string,
  act: () => Promise<unknown>,
  after = 1,
) {
  if (!wanted.test(name)) return;
  try {
    await d.moment(until, act, () => save(d, name, note), after);
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : error}`);
  }
  await d.clear();
}
/** Runs a group if any of its pictures is wanted. */
async function group(names: string[], run: () => Promise<void>) {
  if (!names.some((n) => wanted.test(n))) return;
  try {
    await run();
  } catch (error) {
    failures.push(
      `${names[0]}…: ${error instanceof Error ? error.message : error}`,
    );
  }
}
const close = async (d: Driver) => {
  const mouse = await d.page.evaluate(() =>
    Number(Reflect.get(window, '__mouse')),
  );
  if (mouse) console.log(`${mouse} real mouse events kept from the game`);
  failures.push(...d.errors.map((e) => `page error: ${e}`));
  await d.page.context().close();
};

// --- Every weapon at the firing line -------------------------------------------------
await group(
  arsenal.flatMap((w) =>
    ['idle', 'ads', 'fire', 'ads-fire', 'reload', 'reload-empty'].map(
      (k) => `${w.id}-${k}`,
    ),
  ),
  async () => {
    const d = await Driver.open(browser, '?solo=1&level=range', preset);
    for (const w of arsenal) {
      const weapon = w.slot,
        shell = w.reloadPerRound > 0,
        settled = `c.slot === ${weapon} && !c.draw && !c.reload && !c.cooldown`,
        ready = async () => {
          await d.click('REFILL AMMO');
          await d.play({ ticks: 70, weapon });
        };
      await ready();
      await shot(d, `${w.id}-idle`, `${w.name} at rest`, settled, () =>
        d.play({ ticks: 600, weapon }),
      );
      await shot(
        d,
        `${w.id}-ads`,
        `${w.name} aimed at the 10 m target`,
        `${settled} && c.ads >= ${Math.round(w.adsTime * 60)}`,
        () => d.play({ ticks: 600, weapon, buttons: A }),
        8,
      );
      for (const aim of [0, A]) {
        await ready();
        await shot(
          d,
          `${w.id}-${aim ? 'ads-' : ''}fire`,
          `${w.name}: the frame of a shot${aim ? ', aiming' : ''}`,
          'c.cooldown > 0 && c.burst >= 1',
          () =>
            d.play(
              { ticks: 40, weapon, buttons: aim },
              { ticks: 3, weapon, buttons: aim | F },
              { ticks: 30, weapon, buttons: aim },
            ),
          0,
        );
      }
      // Tactical: one round short. Empty: the magazine is fired dry first.
      const mid = (kind: number, t: number) =>
        `c.reloadKind === ${kind} && 1 - c.reload / c.reloadTotal >= ${t}`;
      const marks = w.reloadMarks,
        between = (marks.out + marks.in) / 2;
      await ready();
      await d.play({ ticks: 3, weapon, buttons: F }, { ticks: 60, weapon });
      await shot(
        d,
        `${w.id}-reload`,
        `${w.name}: tactical reload, ${shell ? 'loading a shell' : 'magazine out'}`,
        shell ? mid(shellInsert, 0.5) : mid(tactical, between),
        () => d.play({ ticks: 3, weapon, buttons: R }, { ticks: 600, weapon }),
        0,
      );
      await ready();
      const interval = Math.ceil(3600 / w.rpm);
      for (let i = 0; i < w.magazine; i++)
        await d.queue(
          { ticks: 2, weapon, buttons: F },
          { ticks: Math.max(1, interval - 1), weapon },
        );
      await shot(
        d,
        `${w.id}-reload-empty`,
        `${w.name}: reload from empty, ${shell ? 'the first shell' : 'the action is worked'}`,
        shell
          ? `c.ammo[${weapon}].mag === 0 && ${mid(shellInsert, 0.5)}`
          : mid(empty, Math.max(marks.in, marks.rack - 0.04)),
        () => d.play({ ticks: 600, weapon }),
        0,
      );
    }
    await close(d);
  },
);

// --- Handling, movement, obstruction, impacts, HUD on the range ----------------------------
await group(
  [
    'switch-lower',
    'switch-raise',
    'shell-insert',
    'sprint',
    'slide',
    'jump',
    'wall-run',
    'wall-run-fire',
    'muzzle-blocked',
    'impacts-rifle',
    'impacts-scattergun',
    'spread-board',
    'range',
    'hit-marker',
    'hud-low-ammo',
    'diagnostics',
  ],
  async () => {
    const d = await Driver.open(browser, '?solo=1&level=range', preset),
      settle = (weapon: number) => d.play({ ticks: 80, weapon });
    await settle(rifle);
    await shot(
      d,
      'range',
      'The firing range from the preparation area',
      'c.slot === ' + rifle,
      () => d.play({ ticks: 600, weapon: rifle, yaw: 0, pitch: 0.02 }),
      20,
    );
    for (const [name, share] of [
      ['switch-lower', 0.9],
      ['switch-raise', 0.35],
    ] as const) {
      await settle(rifle);
      await shot(
        d,
        name,
        `Rifle to scattergun, ${share > 0.5 ? 'going down' : 'coming up'}`,
        `c.drawTotal > 0 && c.draw / c.drawTotal <= ${share}`,
        () => d.play({ ticks: 70, weapon: scattergun }),
      );
    }
    await settle(scattergun);
    for (let i = 0; i < 4; i++)
      await d.queue(
        { ticks: 2, weapon: scattergun, buttons: F },
        { ticks: 60, weapon: scattergun },
      );
    await d.play({ ticks: 20, weapon: scattergun });
    await shot(
      d,
      'shell-insert',
      'A single shell on its way into the tube',
      `c.reloadKind === ${shellInsert} && c.reload / c.reloadTotal < 0.4 && c.ammo[${scattergun}].mag >= ${WEAPONS[scattergun]!.magazine - 3}`,
      () =>
        d.play(
          { ticks: 3, weapon: scattergun, buttons: R },
          { ticks: 260, weapon: scattergun },
        ),
      0,
    );
    // Movement, down the open lane to the left of the targets.
    const lane = station('spread');
    for (const [name, note, until, steps] of [
      [
        'sprint',
        'Rifle while sprinting',
        "m.mode === 'GROUND' && Math.hypot(s.velocity.x, s.velocity.z) > 6 && c.lowered",
        [{ ticks: 80, z: 1, buttons: S }],
      ],
      [
        'slide',
        'Rifle fired in a slide',
        "m.mode === 'SLIDE' && m.slideTicks > 8 && c.cooldown > 0",
        [
          { ticks: 40, z: 1, buttons: S },
          { ticks: 50, z: 1, buttons: S | C | F },
        ],
      ],
      [
        'jump',
        'Rifle fired in the air',
        "m.mode === 'AIR' && s.velocity.y < 2 && c.cooldown > 0",
        [
          { ticks: 40, z: 1, buttons: S },
          { ticks: 4, z: 1, buttons: S | J },
          { ticks: 50, z: 1, buttons: S | F },
        ],
      ],
    ] as const) {
      if (!wanted.test(name)) continue;
      await d.click('REFILL AMMO');
      await to(d, range, [lane.x, lane.z + 16], 0, rifle);
      await shot(d, name, note, until, () =>
        d.play(...steps.map((s) => ({ ...s, weapon: rifle, yaw: 0 }))),
      );
    }
    for (const buttons of [0, F]) {
      const name = buttons ? 'wall-run-fire' : 'wall-run';
      if (!wanted.test(name)) continue;
      const { self } = await d.state(),
        wall = nearest(range, self.position, wallRuns(range, 15));
      await d.go(wall.route, wall.yaw, rifle);
      await d.click('REFILL AMMO');
      await shot(
        d,
        name,
        `Rifle on a wall${buttons ? ', firing' : ''}`,
        "m.mode === 'WALLRUN' && m.wall.ticks > 12" +
          (buttons ? ' && c.cooldown > 0' : ''),
        () =>
          d.chain(wallChain(wall.yaw, wall.side), { weapon: rifle, buttons }),
      );
    }
    await group(['muzzle-blocked'], async () => {
      // The highest cover the eyes clear standing: the muzzle does not.
      const cover = range.colliders
        .filter((c) => /cover/.test(c.id) && c.min.y < 0.1 && c.max.y < 1.65)
        .sort((x, y) => y.max.y - x.max.y)[0]!;
      const x = (cover.min.x + cover.max.x) / 2;
      await to(d, range, [x, cover.max.z + 1.5], 0, rifle);
      await shot(
        d,
        'muzzle-blocked',
        'Eyes over the cover, muzzle behind it: the shot stops there',
        `(s.action & ${ACTION.blocked}) && Math.abs(s.velocity.z) < 0.1`,
        () =>
          d.play(
            { ticks: 90, z: 0.5, yaw: 0, weapon: rifle },
            { ticks: 600, yaw: 0, weapon: rifle },
          ),
        15,
      );
      await d.play({ ticks: 40, z: -1, yaw: 0, weapon: rifle });
    });
    // One burst on each surface panel, then a look at all of them.
    const view = station('surfaces');
    for (const weapon of [rifle, scattergun]) {
      const name = weapon === rifle ? 'impacts-rifle' : 'impacts-scattergun';
      if (!wanted.test(name)) continue;
      await d.control('combat-infinite-ammo', true);
      for (const { surface, centre } of RANGE_SURFACES) {
        // From the hip at 3 m: the sight would hide the impact.
        await to(d, range, [centre.x, centre.z + 3], 0, weapon);
        const aim = { weapon, pitch: Math.atan2(centre.y - 1.65, 3) };
        for (const yaw of [-0.12, -0.04, 0.04, 0.12])
          await d.queue(
            { ...aim, yaw, ticks: 3, buttons: F },
            { ...aim, yaw, ticks: weapon === rifle ? 5 : 40 },
          );
        await d.play({ ...aim, yaw: 0, ticks: 40 });
        await shot(
          d,
          `${name}-${surface}`,
          `${WEAPONS[weapon]!.name} on ${surface}`,
          'c.cooldown > 0',
          () =>
            d.play(
              { ...aim, yaw: 0, ticks: 3, buttons: F },
              { ...aim, yaw: 0, ticks: 40 },
            ),
          4,
        );
      }
      await to(d, range, [view.x, view.z], 0, weapon);
      await shot(
        d,
        name,
        `Marks of ${WEAPONS[weapon]!.name} on every surface: ${RANGE_SURFACES.map((s) => s.surface).join(', ')}`,
        'c.slot >= 0',
        () => d.play({ ticks: 600, weapon, yaw: 0, pitch: -0.02 }),
        40,
      );
      await d.control('combat-infinite-ammo', false);
    }
    await group(['spread-board'], async () => {
      const p = station('spread');
      await to(d, range, [p.x, p.z], 0, scattergun);
      const pitch = Math.atan2(RANGE_BOARDS.spread.centre.y - 1.65, 10);
      await shot(
        d,
        'spread-board',
        'One scattergun shot on the 10 m spread board',
        'c.cooldown > 0',
        () =>
          d.play(
            { ticks: 3, weapon: scattergun, yaw: 0, pitch, buttons: F },
            { ticks: 600, weapon: scattergun, yaw: 0, pitch },
          ),
        20,
      );
    });
    await group(['hit-marker', 'hud-low-ammo', 'diagnostics'], async () => {
      await to(d, range, [-10, 0], 0, rifle);
      await d.click('REFILL AMMO');
      const { yaw, pitch } = (await targets(d))[0]!,
        aim = { weapon: rifle, yaw, pitch };
      await shot(
        d,
        'hit-marker',
        'Hit feedback on a target',
        'c.burst >= 4',
        () =>
          d.play(
            { ...aim, ticks: 20 },
            { ...aim, ticks: 30, buttons: F },
            { ...aim, ticks: 30 },
          ),
        6,
      );
      await d.click('REFILL AMMO');
      await shot(
        d,
        'hud-low-ammo',
        'Combat HUD with a nearly empty magazine',
        `c.ammo[${rifle}].mag === 3`,
        () => d.play({ ...aim, ticks: 250, buttons: F }),
      );
      await d.control('hitRays', true);
      await d.control('hitboxes', true);
      await d.page.keyboard.press('F3');
      await shot(
        d,
        'diagnostics',
        'Development diagnostics: hit volumes and network counters',
        'c.burst >= 3',
        () =>
          d.play(
            { ...aim, ticks: 90 },
            { ...aim, ticks: 30, buttons: F },
            { ...aim, ticks: 60 },
          ),
        8,
      );
    });
    await close(d);
  },
);

// --- Weapons in every district, and other operators ----------------------------------------
await group(
  [
    'district-',
    'remote-weapons',
    'light-interior',
    'light-smokestacks',
    'light-corridor',
    'light-furnace',
  ].concat(foundry.zones!.map((z) => `district-${z.id}`)),
  async () => {
    const d = await Driver.open(browser, '?solo=1', preset);
    await group(['remote-weapons'], async () => {
      await d.click('ADD 7 BOTS');
      await d.click('SPAWN RANGE ROW');
      await d.control('combat-bots-fire', true);
      await d.play({ ticks: 240, weapon: rifle });
      // From ahead and to the side of the nearest one, where its weapon shows.
      const others = async () => {
        const { self, entities } = await d.state();
        return entities
          .filter((e) => e.type === 'player' && e.id !== self.id)
          .map((e) => ({
            e,
            dx: e.position.x - self.position.x,
            dz: e.position.z - self.position.z,
          }))
          .sort((a, b) => Math.hypot(a.dx, a.dz) - Math.hypot(b.dx, b.dz));
      };
      const { e } = (await others())[0]!,
        { self } = await d.state(),
        route = [1, -1, 0.6, -0.6, 1.4, -1.4]
          .map((side) =>
            walk(
              foundry,
              [self.position.x, self.position.z],
              [
                e.position.x - Math.sin(e.yaw + side) * 3.5,
                e.position.z - Math.cos(e.yaw + side) * 3.5,
              ],
            ),
          )
          .find(Boolean);
      if (!route) throw new Error('no place to look at another operator from');
      await d.go(route, 0, rifle);
      const { dx, dz } = (await others()).find((o) => o.e.id === e.id)!;
      await shot(
        d,
        'remote-weapons',
        'Other operators with their weapons, firing',
        'c.slot >= 0',
        () =>
          d.play({
            ticks: 600,
            weapon: rifle,
            yaw: facing(dx, dz),
            pitch: -0.1,
          }),
        25,
      );
      await d.control('combat-bots-fire', false);
      for (let i = 0; i < 7; i++) await d.click('REMOVE BOT');
      await d.click('CLEAR DUMMIES');
    });
    // The critical path crosses every district; stop once in each.
    const path = foundry.criticalPath!,
      districts = foundry.zones!,
      seen = new Set<string>();
    let n = 0;
    for (const [i, p] of path.entries()) {
      const room = districts.find(
        ({ bounds: b }) =>
          b &&
          p.x >= b.min.x &&
          p.x <= b.max.x &&
          p.z >= b.min.z &&
          p.z <= b.max.z,
      );
      if (!room || seen.has(room.id)) continue;
      const next = path[i + 1] ?? path[i - 1]!,
        { self } = await d.state(),
        route = walk(foundry, [self.position.x, self.position.z], [p.x, p.z]);
      if (!route) continue;
      seen.add(room.id);
      const name = `district-${room.id}`;
      if (!wanted.test(name)) continue;
      const weapon = arsenal[n++ % arsenal.length]!.slot,
        yaw = facing(next.x - p.x, next.z - p.z);
      await d.go(route, yaw, weapon);
      for (const [suffix, pitch, buttons] of [
        ['', 0.03, 0],
        ['-ads', 0.12, A],
      ] as const)
        await shot(
          d,
          name + suffix,
          `${WEAPONS[weapon]!.name} in ${room.id}${buttons ? ', aiming at the skyline' : ''}`,
          buttons
            ? `c.ads >= ${Math.round(WEAPONS[weapon]!.adsTime * 60)}`
            : 'c.draw === 0',
          () => d.play({ ticks: 600, weapon, yaw, pitch, buttons }),
          10,
        );
    }
    // The kinds of light the districts do not show from their main street.
    const furnace = foundry.landmarks!.find((l) => /furnace/.test(l.id))!,
      cameras = foundry.cameras!;
    for (const [name, note, from, at] of [
      ['light-interior', 'interior lighting', 'inside-gate-workshop'],
      ['light-smokestacks', 'the smokestacks', 'stacks'],
      ['light-corridor', 'a shadowed passage', 'tunnel'],
      ['light-furnace', 'furnace light', 'core-player', furnace.position],
    ] as const) {
      if (!wanted.test(name)) continue;
      await group([name], async () => {
        const { position: p, target } = cameras[from]!,
          look = at ?? target;
        const { self } = await d.state();
        let route = walk(
          foundry,
          [self.position.x, self.position.z],
          [p.x, p.z],
        );
        // As close to the lamp as one can stand.
        for (let r = 6; at && r < 24; r++)
          for (let a = 0; a < 6.2; a += 0.4) {
            const near = walk(
              foundry,
              [self.position.x, self.position.z],
              [at.x + Math.cos(a) * r, at.z + Math.sin(a) * r],
            );
            if (!near) continue;
            route = near;
            r = 24;
            break;
          }
        if (!route) throw new Error('no way there');
        const [x, z] = route.at(-1)!,
          yaw = facing(look.x - x, look.z - z);
        await d.go(route, yaw, rifle);
        await shot(
          d,
          name,
          `Rifle in ${note}`,
          'c.draw === 0',
          () => d.play({ ticks: 600, weapon: rifle, yaw, pitch: 0.05 }),
          10,
        );
      });
    }
    await close(d);
  },
);

// --- Gallery ----------------------------------------------------------------------------
await group(['gallery'], async () => {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  await page.goto(`${url}/?gallery=1`);
  await page.getByLabel('Gallery section').selectOption('WEAPONS');
  const picker = page.getByLabel('Weapon', { exact: true });
  for (const w of arsenal) {
    await picker.selectOption({ label: w.name });
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${out}/game-gallery-${w.id}.jpg`,
      type: 'jpeg',
      quality: 90,
    });
    index[`game-gallery-${w.id}.jpg`] = `${w.name} in the weapon gallery`;
    console.log(`gallery-${w.id}`);
  }
  await page.close();
});

// --- Videos -----------------------------------------------------------------------------
function note(
  name: string,
  { frames, seconds }: { frames: number; seconds: number },
) {
  const rate = frames / seconds;
  console.log(`${name}: ${seconds.toFixed(1)} s, ${rate.toFixed(0)} frames/s`);
  if (rate < 20) failures.push(`${name}: only ${rate.toFixed(1)} frames/s`);
}
for (const [name, clip] of Object.entries(clips))
  await group([name], async () => {
    const d = await Driver.open(browser, clip.query, preset, {
      viewport: { width: 1280, height: 720 },
    });
    try {
      await clip.before?.(d);
      note(
        name,
        await record(d, `${out}/videos/${name}.webm`, () => clip.run(d)),
      );
    } finally {
      await close(d);
    }
  });
await writeFile(`${out}/index.json`, JSON.stringify(index, null, 2));
await browser.close();
for (const f of failures) console.error('FAIL', f);
console.log(failures.length ? `${failures.length} failed` : 'PASS captures');
process.exitCode = failures.length ? 1 : 0;
