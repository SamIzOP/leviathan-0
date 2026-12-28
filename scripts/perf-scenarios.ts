/** What optimization-perf.ts measures: scripted camera tracks and player inputs,
 * all derived from level data and the shared simulation, so every run is alike. */
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import {
  BUTTON,
  FIRE_BUTTON,
  FLAG,
  levelWorld,
  makeEntity,
  spawnEntity,
  stepPlayer,
  traversalInput,
  type Entity,
  type Input,
} from '../packages/shared/src/index';
import { getLevel } from '../packages/shared/src/level';
import { walk, wallChain, wallRuns, type Point, type Step } from './level-nav';
import type { Camera } from './perf-recorder';
export interface Scenario {
  seconds: number;
  /** A review camera track, or real player inputs from the first spawn. */
  cameras?: () => Camera[];
  inputs?: () => Partial<Input>[];
  before?: (page: Page) => Promise<void>;
  after?: (page: Page) => Promise<void>;
}
const level = getLevel(),
  world = levelWorld(level),
  RATE = 60,
  EYE = 1.65,
  ROUTE = 60,
  SHORT = 15,
  spawn = spawnEntity('perf', 0, level);
/** A deterministic player: inputs and the eye track they produce, from the same
 * shared step the game runs. */
class Track {
  state: Entity;
  inputs: Partial<Input>[] = [];
  cameras: Camera[] = [];
  private yaw = spawn.yaw;
  constructor(
    start: Entity['position'],
    private limit: number,
  ) {
    this.state = {
      ...makeEntity('perf'),
      position: { ...start },
      flags: FLAG.grounded,
    };
  }
  get done() {
    return this.inputs.length >= this.limit;
  }
  /** One tick. The view turns at most 360° a second, as a hand would. */
  step(input: Partial<Input>) {
    if (this.done) return;
    const want = (input.yaw ?? this.yaw) - this.yaw,
      delta = Math.atan2(Math.sin(want), Math.cos(want)),
      most = (Math.PI * 2) / RATE;
    this.yaw += Math.max(-most, Math.min(most, delta));
    const full = { x: 0, z: 0, pitch: 0, buttons: 0, ...input, yaw: this.yaw },
      tick = this.inputs.push(full);
    this.state = stepPlayer(
      this.state,
      { ...full, seq: tick, tick },
      1 / RATE,
      world,
    );
    const p = this.state.position,
      y = p.y + EYE;
    this.cameras.push([
      p.x,
      y,
      p.z,
      p.x - Math.sin(this.yaw) * 10,
      y,
      p.z - Math.cos(this.yaw) * 10,
    ]);
  }
  go(points: readonly Point[], buttons: number, near = 1.4) {
    for (const [x, z] of points)
      while (!this.done) {
        const dx = x - this.state.position.x,
          dz = z - this.state.position.z;
        if (Math.hypot(dx, dz) < near) break;
        this.step({ z: 1, yaw: Math.atan2(-dx, -dz), buttons });
      }
    return this;
  }
  plan(steps: Step[]) {
    for (const s of steps) {
      const until = new Function('s', 'm', `return ${s.until}`);
      for (let i = 0; i < s.max && !this.done; i++) {
        if (until(this.state, this.state.move ?? {})) break;
        this.step(s.input);
      }
    }
    return this;
  }
}
type P3 = readonly [number, number, number];
const axes = [0, 1, 2] as const;
/** Flight along a polyline at a steady speed, looking `ahead` metres along it. */
function flight(
  points: readonly P3[],
  seconds: number,
  o: { speed?: number; ahead?: number; rise?: number } = {},
): Camera[] {
  const at = [0],
    ahead = o.ahead ?? 10,
    along = (a: P3, b: P3, k: number) =>
      axes.map((j) => a[j] + (b[j] - a[j]) * k) as [number, number, number];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    at.push(at[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const total = at.at(-1)!,
    // Past the end the last leg simply continues, so the view never collapses.
    sample = (d: number) => {
      let i = 1;
      while (i < at.length - 1 && at[i]! < d) i++;
      return along(
        points[i - 1]!,
        points[i]!,
        (d - at[i - 1]!) / Math.max(1e-6, at[i]! - at[i - 1]!),
      );
    },
    n = seconds * 20,
    length = o.speed ? o.speed * seconds : total;
  assert(length <= total + 1e-6, `path of ${total.toFixed(0)} m is too short`);
  return Array.from({ length: n + 1 }, (_, i) => {
    const d = (i / n) * length,
      t = sample(d + ahead);
    return [...sample(d), t[0], t[1] + (o.rise ?? 0), t[2]] as Camera;
  });
}
const eyeHeight = (points: readonly Point[]) =>
    points.map(([x, z]) => [x, EYE, z] as const),
  /** Eye track along a level walk through the given stops. */
  ground = (stops: readonly Point[]) =>
    eyeHeight([
      stops[0]!,
      ...stops.slice(1).flatMap((to, i) => {
        const leg = walk(level, stops[i]!, to);
        assert(leg, `no level walk from ${stops[i]} to ${to}`);
        return leg;
      }),
    ]),
  path = level.criticalPath!,
  legs = path.slice(1).map((p) => [p.x, p.z] as Point),
  room = (id: string) => level.rooms!.find((r) => r.id === id)!;
/** The whole intended route, through all seven districts. */
export const route = (seconds: number) =>
  flight(
    path.map((p) => [p.x, p.y + EYE, p.z] as const),
    seconds,
    { ahead: 14, rise: 1.5 },
  );
const control = (page: Page, key: string, value: number | boolean) =>
  page
    .locator(`#dev-panel [data-control="${key}"]`)
    .evaluate((e: HTMLInputElement, v) => {
      if (typeof v === 'boolean') e.checked = v;
      else e.value = String(v);
      e.dispatchEvent(new Event(typeof v === 'boolean' ? 'change' : 'input'));
    }, value);
export const click = (page: Page, label: string) =>
  page.evaluate((l) => {
    const b = Array.from(
      document.querySelectorAll<HTMLButtonElement>('#dev-panel button'),
    ).find((e) => e.textContent === l);
    if (!b) throw new Error('No dev button ' + l);
    b.click();
  }, label);
const crowd = async (page: Page) => {
  await click(page, 'ADD 7 BOTS');
  await page.waitForTimeout(1500);
};
/** The crowd stays once added, so the last two run last. */
export const SCENARIOS: Record<string, Scenario> = {
  route: { seconds: ROUTE, cameras: () => route(ROUTE) },
  stationary: { seconds: SHORT, inputs: () => [] },
  walk: {
    seconds: SHORT,
    inputs: () => new Track(spawn.position, SHORT * RATE).go(legs, 0).inputs,
  },
  sprint: {
    seconds: SHORT,
    inputs: () =>
      new Track(spawn.position, SHORT * RATE).go(legs, BUTTON.sprint).inputs,
  },
  rotation: {
    seconds: SHORT,
    // One turn every 1.5 s where three districts meet.
    cameras: () =>
      Array.from({ length: SHORT * RATE + 1 }, (_, i) => {
        const a = (i / 90) * Math.PI * 2;
        return [
          40,
          EYE,
          -110,
          40 + Math.sin(a) * 10,
          EYE + 1 + Math.sin(a / 3) * 3,
          -110 + Math.cos(a) * 10,
        ];
      }),
  },
  wallrun: {
    seconds: SHORT,
    // Back and forth along one long wall: real runs, joined by real sprints.
    cameras: () => {
      const runs = wallRuns(level, 40),
        out = runs.find((a) =>
          runs.some((b) => b.id === a.id && b.side === -a.side),
        )!,
        back = runs.find((b) => b.id === out.id && b.side === -out.side)!,
        track = new Track(
          { x: out.start[0], y: 0, z: out.start[1] },
          SHORT * RATE,
        );
      for (let i = 0; !track.done; i++) {
        const run = i % 2 ? back : out;
        const p = track.state.position;
        track
          .go(
            walk(level, [p.x, p.z], run.start) ?? [run.start],
            BUTTON.sprint,
            0.4,
          )
          // Stop and face the run-up.
          .plan([{ until: 'false', input: { yaw: run.yaw }, max: 24 }])
          .plan(wallChain(run.yaw, run.side));
      }
      return track.cameras;
    },
  },
  rooftop: {
    seconds: SHORT,
    // Round the edge of the tenement roof, looking out over the city.
    cameras: () => {
      const { bounds: b, roof } = room('bracken-tenement'),
        [x0, x1, z0, z1] = [b.min.x + 2, b.max.x - 2, b.min.z + 2, b.max.z - 2],
        y = roof + EYE,
        corners: P3[] = [
          [x0, y, z0],
          [x1, y, z0],
          [x1, y, z1],
          [x0, y, z1],
          [x0, y, z0],
        ];
      return flight(corners, SHORT, { speed: 6 }).map((c) => {
        // Half ahead, half outwards from the middle of the roof.
        const ox = c[0] - (x0 + x1) / 2,
          oz = c[2] - (z0 + z1) / 2,
          k = 10 / Math.hypot(ox, oz);
        return [c[0], y, c[2], c[3] + ox * k, y - 1.5, c[5] + oz * k];
      });
    },
  },
  interior: {
    seconds: SHORT,
    // Through the warehouse, from one door to the other.
    cameras: () => {
      const [a, b] = room('north-light-warehouse').openings,
        stops: Point[] = [
          [a!.position.x, a!.position.z - 2],
          [b!.position.x, b!.position.z + 2],
        ];
      return flight(ground(stops), SHORT);
    },
  },
  hall: {
    seconds: SHORT,
    // Round the casting pit.
    cameras: () =>
      flight(
        ground([
          [149, -214],
          [146, -190],
          [185, -190],
          [185, -120],
        ]),
        SHORT,
        { speed: 8 },
      ),
  },
  machinery: {
    seconds: SHORT,
    // Between the condensers, ducts and pump sets.
    cameras: () =>
      flight(
        ground([
          [28, -216],
          [-20, -150],
          [30, -135],
        ]),
        SHORT,
        { speed: 7 },
      ),
  },
  rain: {
    seconds: SHORT,
    // Full rain and thick haze down the entrance street.
    before: async (page) => {
      await control(page, 'rain', 1);
      await control(page, 'fog', 0.02);
      await page.waitForTimeout(1500);
    },
    cameras: () => flight(eyeHeight([[0, 81], ...legs]), SHORT, { speed: 6 }),
    after: async (page) => {
      await control(page, 'rain', level.weather.rain);
      await control(page, 'fog', level.atmosphere.fog);
      await page.waitForTimeout(1500);
    },
  },
  multiplayer: {
    seconds: SHORT,
    before: crowd,
    inputs: () => {
      const track = new Track(spawn.position, SHORT * RATE);
      for (let t = 0; !track.done; t++) track.step(traversalInput(t));
      return track.inputs;
    },
  },
  firefight: {
    seconds: SHORT,
    before: async (page) => {
      await crowd(page);
      await control(page, 'combat-infinite-ammo', true);
      for (let i = 0; i < 3; i++) await click(page, 'SPAWN RANGE ROW');
      await control(page, 'combat-moving-dummies', true);
      await control(page, 'combat-bots-fire', true);
      await page.waitForTimeout(1500);
    },
    // A slow sweep over the range with the automatic rifle held down.
    inputs: () =>
      Array.from({ length: SHORT * RATE }, (_, i) => ({
        yaw: spawn.yaw + Math.sin(i / 60) * 0.3,
        pitch: -0.03,
        buttons: FIRE_BUTTON.fire,
        weapon: 1,
      })),
  },
};
