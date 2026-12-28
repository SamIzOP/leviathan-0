import { describe, expect, it } from 'vitest';
import {
  getLevel,
  levelSchema,
  levelWorld,
  spawnEntity,
  type Level,
} from '../packages/shared/src/level';
import { stepPlayer } from '../packages/shared/src/movement';
import { buildFoundry } from '../packages/shared/src/foundry-redesign';
import {
  fingerprint,
  integerRandom,
  solve,
  subSeed,
  violations,
  type Problem,
} from '../packages/shared/src/wfc/solver';
import { facadeProblem } from '../packages/shared/src/wfc/facade';
import { skylineProblem } from '../packages/shared/src/wfc/skyline';
import { BLOCKS } from '../packages/shared/src/arch/blocks';
import { FITOUTS } from '../packages/shared/src/arch/fitout';
import { PIT } from '../packages/shared/src/arch/pit';
import {
  bridgeAudit,
  buildingAudit,
  density,
  networkAudit,
  alongStreet,
  sightlines,
  stairAudit,
} from '../packages/shared/src/arch/audit-structure';
import { overlapAudit } from '../packages/shared/src/arch/audit';
import { free } from '../packages/shared/src/foundry-space';
import { openFaces } from '../packages/client/src/arch-detail';
import { CueClock, SOUNDSCAPES } from '../packages/client/src/ambience';
const level = getLevel(),
  zones = level.zones.map((z) => z.id),
  facade = (seed: number, i = seed) => {
    const b = BLOCKS[i % BLOCKS.length]!;
    return facadeProblem({
      id: `t${seed}`,
      seed,
      zone: b.zone,
      bays: 2 + (seed % 6),
      rows: 2 + (seed % 5),
      damage: b.damage,
      finish: b.finish,
    });
  };
describe('Constraint generation', () => {
  it('solves many seeds within bounds, identically each time, breaking no rule', () => {
    const looks = new Set<string>();
    for (let seed = 1; seed <= 150; seed++)
      for (const problem of [
        facade(seed),
        skylineProblem(`s${seed}`, seed, 6 + (seed % 12)),
      ]) {
        const { cells, diagnostics: d } = solve(problem);
        expect(violations(problem, cells), `${problem.id}`).toEqual([]);
        expect(d.attempts).toBeLessThanOrEqual(4);
        expect(d.backtracks).toBeLessThanOrEqual(4 * 200);
        expect(solve(problem).cells).toEqual(cells);
        looks.add(JSON.stringify(cells));
      }
    expect(looks.size).toBeGreaterThan(200);
  });
  it('recovers from contradictions, and falls back when nothing can fit', () => {
    // Colouring a grid with short lists runs into dead ends but is solvable.
    const same = { left: 's', right: 's', up: 's', down: 's' },
      edges = { left: true, right: true, up: true, down: true },
      colours: Problem = {
        id: 'colours',
        seed: 0,
        cols: 7,
        rows: 7,
        tiles: ['a', 'b', 'c'].map((id) => ({
          id,
          weight: 1,
          sockets: same,
          edges,
          avoid: [id],
        })),
        // Each cell loses one colour, never the one the fallback needs.
        allow: ({ id }, c, r) =>
          id !== ((c * 5 + r * 3 + c * r) % 3 ? 'c' : (r + c) % 2 ? 'b' : 'a'),
        fallback: [],
      };
    colours.fallback = Array.from({ length: 7 }, (_, r) =>
      Array.from({ length: 7 }, (_, c) => ((r + c) % 2 ? 'a' : 'b')),
    );
    let contradictions = 0;
    for (let seed = 0; seed < 60; seed++) {
      const problem = { ...colours, seed },
        { cells, diagnostics } = solve(problem);
      contradictions += diagnostics.contradictions;
      expect(violations(problem, cells)).toEqual([]);
    }
    expect(contradictions).toBeGreaterThan(0);
    // One colour cannot stand next to itself: only the authored answer is left.
    const { cells, diagnostics } = solve({
      ...colours,
      allow: () => true,
      tiles: colours.tiles.slice(0, 1),
    });
    expect(diagnostics.fallback).toBe(true);
    expect(diagnostics.contradictions).toBeGreaterThan(0);
    expect(cells).toEqual(colours.fallback);
  });
  it('gives every system its own seed', () => {
    expect(subSeed(520, 'a')).not.toBe(subSeed(520, 'b'));
    expect(subSeed(520, 'a')).toBe(subSeed(520, 'a'));
    const roll = integerRandom(7);
    for (let i = 0; i < 1000; i++) {
      const n = roll.below(13);
      expect(Number.isInteger(n) && n >= 0 && n < 13).toBe(true);
    }
  });
  it('records how the shipped facades and skyline were chosen', () => {
    const made = level.generated!;
    expect(made.length).toBeGreaterThanOrEqual(BLOCKS.length + 8);
    expect(made.filter((g) => g.fallback)).toEqual([]);
    expect(new Set(made.map((g) => g.id)).size).toBe(made.length);
  });
  it('draws the skyline outside the playable bounds and never collides with it', () => {
    const far = level.skins!.filter((s) => s.owner?.startsWith('skyline/'));
    expect(far.length).toBeGreaterThan(200);
    const { min, max } = level.bounds;
    for (const { position: p } of far)
      expect(p.x < min.x || p.x > max.x || p.z < min.z || p.z > max.z).toBe(
        true,
      );
    expect(level.solids!.some((s) => s.id.startsWith('skyline/'))).toBe(false);
  });
});
describe('Built structure', () => {
  it('lands every stair, bears every bridge and grounds every building', () => {
    const stairs = stairAudit(level),
      bridges = bridgeAudit(level);
    expect(stairs.flights).toBeGreaterThan(20);
    expect(stairs.errors).toEqual([]);
    expect(bridges.bridges).toBeGreaterThan(5);
    expect(bridges.errors).toEqual([]);
    expect(buildingAudit(level)).toEqual([]);
    // Take one landing away and the stair is reported.
    const cut = {
      ...level,
      solids: level.solids!.filter((s) => !s.id.includes('/landing-')),
    } as Level;
    expect(stairAudit(cut).errors.length).toBeGreaterThan(0);
  });
  it('lets a player walk up every flight of every stair tower', () => {
    const flights = new Map<string, Level['colliders']>(),
      world = levelWorld(level),
      stuck: string[] = [];
    for (const c of level.colliders) {
      const id = /^(.+\/flight-\d+)\/tread-/.exec(c.id)?.[1];
      if (id) flights.set(id, [...(flights.get(id) ?? []), c]);
    }
    expect(flights.size).toBeGreaterThan(20);
    for (const [id, treads] of flights) {
      const first = treads[0]!,
        last = treads.at(-1)!,
        dir = Math.sign(last.min.z - first.min.z),
        z = (dir > 0 ? first.min.z : first.max.z) - dir * 0.6;
      for (const lane of [-0.8, 0, 0.8]) {
        let e = {
          ...spawnEntity('walker', 0, level),
          position: {
            x: (first.min.x + first.max.x) / 2 + lane,
            y: first.min.y,
            z,
          },
        };
        for (let seq = 1; seq < 240 && e.position.y < last.max.y - 0.01; seq++)
          e = stepPlayer(
            e,
            {
              seq,
              tick: seq,
              x: 0,
              z: 1,
              yaw: dir > 0 ? Math.PI : 0,
              pitch: 0,
              buttons: 0,
            },
            1 / 60,
            world,
          );
        if (e.position.y < last.max.y - 0.01)
          stuck.push(`${id} ${lane}: y ${e.position.y.toFixed(2)}`);
      }
    }
    expect(stuck).toEqual([]);
  });
  it('stands equipment on things, never inside them', () => {
    expect(overlapAudit(level)).toEqual([]);
  });
  it('joins every service to a plant at both ends', () => {
    expect(networkAudit(level)).toEqual([]);
    const services = new Set(level.networks!.map((n) => n.service));
    for (const s of [
      'steam',
      'water',
      'condensate',
      'fuel',
      'air',
      'drainage',
      'control',
      'power',
      'tramway',
    ])
      expect(services, s).toContain(s);
    const [line, ...rest] = level.networks!,
      broken = {
        ...level,
        networks: [{ ...line!, points: line!.points.slice(0, -1) }, ...rest],
      } as Level;
    expect(networkAudit(broken).length).toBeGreaterThan(0);
  });
  it('sinks a real casting pit with two stairs and two crossings', () => {
    const inPit = (x: number, z: number) =>
      level.colliders
        .filter(
          (c) =>
            x > c.min.x &&
            x < c.max.x &&
            z > c.min.z &&
            z < c.max.z &&
            c.max.y < 1,
        )
        .reduce((y, c) => Math.max(y, c.max.y), -99);
    expect(inPit(153.5, -156.9 - 13)).toBeCloseTo(-PIT.depth, 1);
    expect(inPit(153.5, -160)).toBeCloseTo(0, 1);
    expect(inPit(153.5, -138)).toBeCloseTo(0, 1);
    for (const id of ['pit-hall-north', 'pit-hall-south'])
      expect(level.solids!.some((s) => s.id.startsWith(id))).toBe(true);
  });
  it('hides only faces that touch another box', () => {
    const box = (id: string, x: number) => ({
        id,
        zone: 'z',
        shape: 'box',
        position: { x, y: 0, z: 0 },
        size: { x: 2, y: 2, z: 2 },
      }),
      seen = openFaces({
        solids: [box('a', 0), box('b', 2)],
      } as unknown as Level),
      at = (x: number) => [2, 0, 0, x, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1];
    // Bits name hidden faces, +z -z +x -x +y -y: only the shared one is.
    expect(seen(at(0), 'a')).toBe('box:4');
    expect(seen(at(9), 'c')).toBe('box');
  });
  it('is the same level on every build', () => {
    const again = buildFoundry();
    expect(fingerprint(again.networks)).toBe(fingerprint(level.networks));
    expect(fingerprint(again.stories)).toBe(fingerprint(level.stories));
    expect(fingerprint(again.colliders)).toBe(fingerprint(level.colliders));
    // The game uses it unparsed: the schema must neither refuse nor change it.
    expect(levelSchema.parse(again)).toEqual(again);
  }, 20_000);
});
describe('Rooms', () => {
  it('gives each room its own purpose and at least two ways out', () => {
    expect(new Set(FITOUTS.map((f) => f.purpose)).size).toBe(
      level.rooms!.length,
    );
    for (const { id, bounds } of level.rooms!) {
      // Flood the room and 3 m around it, then count the gaps in its walls.
      const { min, max } = bounds,
        STEP = 0.5,
        W = Math.round((max.x - min.x + 6) / STEP),
        D = Math.round((max.z - min.z + 6) / STEP),
        x = (c: number) => min.x - 3 + c * STEP,
        z = (r: number) => min.z - 3 + r * STEP,
        open = Array.from({ length: W * D }, (_, i) =>
          free(x(i % W), z(Math.floor(i / W)), 0.36, level, 1.8),
        ),
        seen = new Set<number>(),
        indoors = (i: number) =>
          x(i % W) > min.x + 0.4 &&
          x(i % W) < max.x - 0.4 &&
          z(Math.floor(i / W)) > min.z + 0.4 &&
          z(Math.floor(i / W)) < max.z - 0.4,
        queue = open.flatMap((o, i) => (o && !indoors(i) ? [i] : []));
      queue.forEach((i) => seen.add(i));
      for (let q = 0; q < queue.length; q++)
        for (const [dc, dr] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const c = (queue[q]! % W) + dc,
            r = Math.floor(queue[q]! / W) + dr,
            i = r * W + c;
          if (c < 0 || r < 0 || c >= W || r >= D || !open[i] || seen.has(i))
            continue;
          seen.add(i);
          queue.push(i);
        }
      const inner = open.flatMap((o, i) => (o && indoors(i) ? [i] : []));
      expect(inner.length * STEP * STEP, id).toBeGreaterThan(80);
      expect(
        inner.filter((i) => seen.has(i)).length / inner.length,
        id,
      ).toBeGreaterThan(0.97);
      const exits = level.solids!.filter((s) =>
        s.id.startsWith(`${id}/lintel`),
      ).length;
      expect(exits, id).toBeGreaterThanOrEqual(2);
    }
  });
});
describe('Districts', () => {
  it('tells five different stories in each, all inside it', () => {
    const stories = level.stories!;
    expect(new Set(stories.map((s) => s.tells)).size).toBe(stories.length);
    for (const { id, bounds } of level.zones) {
      const own = stories.filter((s) => s.zone === id);
      expect(own.length, id).toBeGreaterThanOrEqual(5);
      for (const { position: p } of own)
        expect(
          p.x > bounds!.min.x &&
            p.x < bounds!.max.x &&
            p.z > bounds!.min.z &&
            p.z < bounds!.max.z,
        ).toBe(true);
    }
  });
  it('keeps every district dressed for its walkable area', () => {
    for (const zone of zones) {
      const d = density(level, zone);
      expect(d.walkable, zone).toBeGreaterThan(5000);
      expect(d.substantial, zone).toBeGreaterThanOrEqual(100);
      expect(d.per100, zone).toBeGreaterThan(2);
    }
  });
  it('breaks nearly every ground view before 110 m', () => {
    for (const zone of zones) {
      const views = sightlines(level, zone),
        long = views.filter((v) => v.length > 110),
        gaps = long.filter((v) => !alongStreet(level, v));
      expect(long.length / views.length, zone).toBeLessThan(0.01);
      // What is left runs down a street; the few gaps stay short and rare.
      expect(gaps.length / views.length, zone).toBeLessThan(0.001);
      expect(gaps[0]?.length ?? 0, zone).toBeLessThan(130);
    }
  });
  it('offers wall-runs, slides, jumps and mantles off the walking routes', () => {
    const length = (r: NonNullable<Level['routes']>[number]) =>
        r.points.reduce(
          (n, p, i) =>
            i
              ? n +
                Math.hypot(p.x - r.points[i - 1]!.x, p.z - r.points[i - 1]!.z)
              : 0,
          0,
        ),
      of = (kind: string) => level.routes!.filter((r) => r.kind === kind);
    expect(
      of('wallrun').filter((r) => length(r) >= 40).length,
    ).toBeGreaterThanOrEqual(3);
    expect(of('slide').length).toBeGreaterThanOrEqual(4);
    expect(of('jump').length).toBeGreaterThanOrEqual(8);
    for (const r of of('slide')) {
      expect(r.ceiling, r.id).toBeGreaterThanOrEqual(1.2);
      expect(r.ceiling, r.id).toBeLessThanOrEqual(1.4);
    }
  });
  it('gives each district its own sound, irregular, bounded and quiet', () => {
    expect(Object.keys(SOUNDSCAPES).sort()).toEqual([...zones].sort());
    const looks = Object.values(SOUNDSCAPES).map((s) => JSON.stringify(s));
    expect(new Set(looks).size).toBe(7);
    for (const zone of zones) {
      const a = new CueClock(5),
        b = new CueClock(5),
        times: number[] = [];
      let most = 0;
      for (let t = 0; t < 600; t += 0.1) {
        const cues = a.poll(zone, t);
        expect(b.poll(zone, t)).toEqual(cues);
        most = Math.max(most, cues.length);
        for (const c of cues) {
          times.push(t);
          expect(c.gain).toBeLessThanOrEqual(0.1);
        }
      }
      expect(times.length, zone).toBeGreaterThan(40);
      expect(most).toBeLessThanOrEqual(4);
      // No fixed period: the gaps between sounds keep changing.
      const gaps = times
        .slice(1)
        .map((t, i) => Math.round((t - times[i]!) * 10));
      expect(new Set(gaps).size, zone).toBeGreaterThan(12);
      // Coming back after a long absence does not release a burst.
      expect(a.poll(zone, 10_000)).toEqual([]);
    }
  });
});
