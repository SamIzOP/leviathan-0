/** Does a long session settle? One page plays complete missions with combat, preset
 * switches, reconnects and panel toggling, without a reload, and every resource
 * counter is read in the same state after each. Then the firing range and the
 * mission are entered in turn, which destroys and creates rooms on the server.
 *   npx tsx scripts/combat-soak.ts [cycles=10] [report file]
 * GAME_URL: a development build with dev tools (default http://localhost:5173).
 * LEAK=1 proves the check: each cycle then loses one of every kind of resource, and the
 * run must fail for each of them. */
import { writeFile } from 'node:fs/promises';
import type { Page } from 'playwright';
import { FIRE_BUTTON, WEAPONS, loadoutMask } from '@leviathan/shared';
import { CAPS } from '../packages/client/src/combat/fx';
import { Driver, HELPERS } from './combat-drive';
import { launch, openWorld, url } from './graphics-common';
process.env.CHROME_ARGS ??=
  '--enable-gpu --use-angle=d3d11 --enable-precise-memory-info --autoplay-policy=no-user-gesture-required';
const cycles = Number(process.argv[2] ?? 10),
  file = process.argv[3] ?? 'test-results/combat-soak.json',
  { fire: F, reload: R } = FIRE_BUTTON,
  slots = WEAPONS.map((_, i) => i).filter(
    (i) => loadoutMask('mission') & (1 << i),
  ),
  [, rifle, scattergun] = slots as [number, number, number];
/** Counts what the browser does not: live timers, framebuffers, materials and audio
 * nodes. Scenes and audio nodes count while they survive a garbage collection. */
function count() {
  type Fn = (...a: never[]) => unknown;
  const w = window as unknown as Record<string, Fn>,
    intervals = new Set<unknown>(),
    timeouts = new Set<unknown>(),
    frames = new Set<unknown>(),
    scenes: WeakRef<{ traverse(f: (o: object) => void): void }>[] = [],
    sounds: WeakRef<AudioNode>[] = [],
    seen = new WeakSet<object>(),
    alive = <T extends object>(list: WeakRef<T>[]) =>
      list.flatMap((r) => r.deref() ?? []);
  const every = window.setInterval.bind(window),
    later = window.setTimeout.bind(window),
    stopEvery = window.clearInterval.bind(window),
    stopLater = window.clearTimeout.bind(window);
  w.setInterval = ((...a: Parameters<typeof every>) => {
    const id = every(...a);
    intervals.add(id);
    return id;
  }) as Fn;
  w.clearInterval = ((id: number) => {
    intervals.delete(id);
    stopEvery(id);
  }) as Fn;
  w.setTimeout = ((f: () => void, ms?: number, ...a: unknown[]) => {
    const id = later(() => {
      timeouts.delete(id);
      (f as (...a: unknown[]) => void)(...a);
    }, ms);
    timeouts.add(id);
    return id;
  }) as Fn;
  w.clearTimeout = ((id: number) => {
    timeouts.delete(id);
    stopLater(id);
  }) as Fn;
  const P = WebGL2RenderingContext.prototype as unknown as Record<
    string,
    (this: unknown, ...a: unknown[]) => unknown
  >;
  const create = P.createFramebuffer!,
    remove = P.deleteFramebuffer!;
  P.createFramebuffer = function () {
    const f = create.call(this);
    frames.add(f);
    return f;
  };
  P.deleteFramebuffer = function (f) {
    frames.delete(f);
    return remove.call(this, f);
  };
  const audio = AudioNode.prototype,
    connect = audio.connect as (this: AudioNode, ...a: unknown[]) => AudioNode;
  let speaker: BaseAudioContext | undefined;
  audio.connect = function (this: AudioNode, ...a: unknown[]) {
    speaker = this.context;
    if (!seen.has(this)) sounds.push(new WeakRef(this));
    seen.add(this);
    return connect.apply(this, a);
  } as typeof audio.connect;
  const hook = new EventTarget();
  hook.addEventListener('observe', (e) => {
    const o = (e as CustomEvent).detail;
    if (o?.isScene) scenes.push(new WeakRef(o));
  });
  Reflect.set(window, '__THREE_DEVTOOLS__', hook);
  Reflect.set(window, '__counts', () => {
    const materials = new Set<unknown>();
    for (const s of alive(scenes))
      s.traverse((o) => {
        const m = (o as { material?: unknown }).material;
        for (const x of Array.isArray(m) ? m : m ? [m] : []) materials.add(x);
      });
    return {
      intervals: intervals.size,
      timeouts: timeouts.size,
      framebuffers: frames.size,
      scenes: alive(scenes).length,
      materials: materials.size,
      audioNodes: alive(sounds).length,
    };
  });
  Reflect.set(window, '__leak', () => {
    const gl = document
        .querySelector<HTMLCanvasElement>('#arena')!
        .getContext('webgl2')!,
      meshes: { geometry: never; material: never; parent: never }[] = [];
    for (const s of alive(scenes))
      s.traverse((o) => {
        if ((o as { isMesh?: boolean }).isMesh) meshes.push(o as never);
      });
    interface Copy {
      clone(): Copy;
      geometry: Copy;
      material: Copy;
      add(o: Copy): void;
      frustumCulled: boolean;
    }
    const mesh = meshes.find(
        (m) => !Array.isArray(m.material) && m.parent,
      ) as unknown as Copy & { parent: Copy },
      hold = ((Reflect.get(window, '__lost') as unknown[]) ?? []) as unknown[];
    // Past the allowance within the few cycles of a trial run.
    for (let i = 0; i < 20; i++) {
      const copy = mesh.clone();
      copy.geometry = mesh.geometry.clone();
      copy.material = mesh.material.clone();
      copy.frustumCulled = false;
      mesh.parent.add(copy);
      const texture = gl.createTexture(),
        bound = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        256,
        256,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      gl.bindTexture(gl.TEXTURE_2D, bound);
      const gain = speaker!.createGain();
      gain.connect(speaker!.destination);
      window.addEventListener('blur', () => hold.length);
      window.setInterval(() => hold.length, 60_000);
      hold.push(
        texture,
        gain,
        gl.createProgram(),
        gl.createFramebuffer(),
        new Array(100_000).fill(i + 0.5),
      );
    }
    Reflect.set(window, '__lost', hold);
  });
}
const browser = await launch(),
  { page, context, errors } = await openWorld(
    browser,
    'LOW',
    [1280, 720],
    async (p: Page) => {
      await p.addInitScript(HELPERS);
      await p.addInitScript(count);
    },
  ),
  cdp = await context.newCDPSession(page),
  game = new Driver(page);
await cdp.send('Performance.enable');
const quality = (preset: string) =>
  page.evaluate((p) => {
    const s = document.querySelector<HTMLSelectElement>(
      'select[aria-label="Graphics quality"]',
    )!;
    s.value = p;
    s.dispatchEvent(new Event('change'));
  }, preset);
/** Every counter after a forced collection, always on LOW from the same view. */
async function sample() {
  if (process.env.LEAK)
    await page.evaluate(() => (Reflect.get(window, '__leak') as () => void)());
  // Shots, casings and marks fade first, so the pools show their resting level.
  await page.waitForTimeout(3000);
  for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics'),
    metric = (name: string) => metrics.find((m) => m.name === name)!.value,
    server = (await (await fetch(`${url}/health`)).json()) as {
      memory: number;
      rooms: number;
    };
  const inPage = await page.evaluate(() => {
    const l = Reflect.get(window, 'leviathan'),
      gl = Reflect.get(window, '__gl').usage(),
      fx = l.combat.fx as Record<string, number>;
    return {
      geometries: l.world.geometries as number,
      textures: gl.textures as number,
      textureMiB: +gl.textureMiB.toFixed(1) as number,
      programs: gl.programs as number,
      pendingInputs: l.pending as number,
      ...(Reflect.get(window, '__counts')() as Record<string, number>),
      ...Object.fromEntries(Object.entries(fx).map(([k, v]) => [`fx.${k}`, v])),
    } as Record<string, number>;
  });
  return {
    heapMiB: +(metric('JSHeapUsedSize') / 1048576).toFixed(1),
    listeners: metric('JSEventListeners'),
    nodes: metric('Nodes'),
    documents: metric('Documents'),
    serverMiB: +(server.memory / 1048576).toFixed(1),
    serverRooms: server.rooms,
    ...inPage,
  } as Record<string, number>;
}
const phase = (name: string) =>
  page.waitForFunction(
    (p) => Reflect.get(window, 'leviathan')?.room?.phase === p,
    name,
    { polling: 100, timeout: 60_000 },
  );
const full: Record<string, number> = {};
/** The effect pools in the middle of a firefight: they fill, but never past their cap. */
async function pools() {
  const fx = await page.evaluate(
    () => Reflect.get(window, 'leviathan').combat.fx as Record<string, number>,
  );
  for (const key of [
    'tracers',
    'decals',
    'particles',
    'shells',
    'puffs',
  ] as const)
    full[key] = Math.max(full[key] ?? 0, fx[key] ?? 0);
}
let presets = 0,
  reconnects = 0;
async function mission(cycle: number) {
  const infinite = (on: boolean) => game.control('combat-infinite-ammo', on);
  await infinite(true);
  await game.click('SPAWN RANGE ROW');
  await game.play({ ticks: 300, weapon: rifle, buttons: F });
  await pools();
  for (let i = 0; i < 8; i++) {
    await game.play(
      { ticks: 3, weapon: scattergun, buttons: F },
      { ticks: 7, weapon: scattergun },
    );
    await pools();
    await game.play({ ticks: 50, weapon: scattergun });
  }
  await infinite(false);
  // Reloads that never finish, and a tour through the weapons.
  await game.play(
    ...Array.from({ length: 6 }, (_, i) => [
      { ticks: 12, weapon: rifle, buttons: F },
      { ticks: 3, weapon: rifle, buttons: R },
      { ticks: 20, weapon: rifle },
      { ticks: 25, weapon: slots[(i % 2) * 2]! },
      { ticks: 30, weapon: rifle },
    ]).flat(),
  );
  for (const preset of [cycle % 2 ? 'MEDIUM' : 'HIGH', 'LOW']) {
    await quality(preset);
    await game.ready();
    await page.waitForTimeout(1000);
    presets++;
  }
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('F4');
    await page.waitForTimeout(40);
  }
  const before = await page.evaluate(
    () => Reflect.get(window, 'leviathan').tick as number,
  );
  await game.click('FORCE DISCONNECT');
  await page.waitForFunction(
    (t) => {
      const l = Reflect.get(window, 'leviathan');
      return l.room?.phase === 'PLAYING' && l.tick > t + 120;
    },
    before,
    { polling: 100, timeout: 30_000 },
  );
  reconnects++;
  await game.click('CLEAR DUMMIES');
  // End, result screen, a new mission: the client rebuilds what belongs to it.
  await game.click('END MATCH');
  await phase('ENDED');
  await page.waitForTimeout(500);
  await game.click('RESTART');
  await phase('PLAYING');
  await game.ready();
}
const missions: Record<string, number>[] = [],
  entries: Record<string, number>[] = [];
await page
  .getByRole('button', { name: 'CLICK TO CAPTURE MOUSE', exact: true })
  .click();
for (let i = 0; i < cycles; i++) {
  await mission(i);
  missions.push(await sample());
  console.log(`mission ${i + 1}`, JSON.stringify(missions.at(-1)));
}
// Entering a level is a page load in this game; the browser process and the server
// are the same throughout.
for (let i = 0; i < cycles; i++) {
  await game.enter(i % 2 ? '?solo=1' : '?solo=1&level=range');
  await game.play({ ticks: 60, weapon: rifle, buttons: F });
  entries.push(await sample());
  console.log(`entry ${i + 1}`, JSON.stringify(entries.at(-1)));
}
await browser.close();

/** Allowed growth between the third mission, when everything has been used once, and
 * the last. Counters not listed must not grow at all. */
const allowance: Record<string, number> = {
  heapMiB: 8,
  serverMiB: 40,
  textureMiB: 2,
  textures: 4,
  geometries: 8,
  materials: 4,
  nodes: 60,
  listeners: 12,
  timeouts: 6,
  pendingInputs: 20,
};
const problems: string[] = [...errors.filter((e) => e.startsWith('page:'))];
function settled(name: string, list: Record<string, number>[], from: number) {
  const a = list[from],
    b = list.at(-1);
  if (!a || !b || a === b) {
    problems.push(`${name}: too few cycles to judge`);
    return;
  }
  for (const [key, value] of Object.entries(b)) {
    // Frame-dependent readings, not resources.
    if (/drawCalls|Calls$|fx\.(ads|zoom|scoped)$/.test(key)) continue;
    const growth = value - (a[key] ?? 0);
    if (growth > (allowance[key] ?? 0))
      problems.push(`${name}: ${key} grew ${a[key]} -> ${value}`);
  }
}
settled('missions', missions, 2);
// Same level compared with same level.
for (const odd of [0, 1])
  settled(
    odd ? 'mission entry' : 'range entry',
    entries.filter((_, i) => i % 2 === odd),
    1,
  );
for (const [key, count] of Object.entries(full)) {
  const cap = CAPS.LOW[key as keyof typeof CAPS.LOW];
  if (count > cap) problems.push(`${key}: ${count} in a pool of ${cap}`);
}
if (!full.decals || !full.particles) problems.push('no effects were seen');
if (presets < 9) problems.push('fewer than nine preset transitions');
await writeFile(
  file,
  JSON.stringify(
    {
      date: new Date().toISOString(),
      presets,
      reconnects,
      allowance,
      pools: full,
      missions,
      entries,
      problems,
      pass: !problems.length,
    },
    null,
    2,
  ),
);
for (const p of problems) console.error('FAIL', p);
console.log(problems.length ? 'FAIL combat soak' : 'PASS combat soak');
process.exitCode = problems.length ? 1 : 0;
