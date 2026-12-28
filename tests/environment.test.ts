import { describe, it, expect } from 'vitest';
import {
  getLevel,
  levelSchema,
  type Level,
} from '../packages/shared/src/level';
import { buildFoundry } from '../packages/shared/src/foundry-redesign';
import {
  clearanceAudit,
  climbAudit,
  spanAudit,
  supportAudit,
} from '../packages/shared/src/arch/audit';
import { buriedAudit } from '../packages/shared/src/arch/audit-buried';
import {
  DECAL_TILES,
  FINISHES,
  WINDOW_TILES,
} from '../packages/shared/src/arch/finishes';
import { Arch } from '../packages/shared/src/arch/builder';
import { LevelKit } from '../packages/shared/src/level-kit';
import { slopeAudit } from '../packages/shared/src/collision-audit';
import { STATIONS } from '../packages/shared/src/arch/stations';
import { PHYSICS } from '../packages/shared/src/config';
import { landmarkView } from '../packages/shared/src/arch/landmark-view';
import { difference, signatures } from '../packages/shared/src/arch/variety';
import { layers, section } from '../packages/shared/src/solid-shapes';
import { LAYERED_SHAPES } from '../packages/shared/src/solid-shapes';
import { FORGE_CATALOG, forgeAsset } from '../packages/shared/src/forge-data';
import { forgeFootprint } from '../packages/shared/src/forge-sizes';
import { PLANT_FAMILIES } from '../packages/shared/src/forge-plant';
import { STRUCTURE_FAMILIES } from '../packages/shared/src/forge-structures';
import { MergeBuffer, template } from '../packages/client/src/arch-geometry';
import {
  DISTRICT_BUDGET,
  districtCost,
} from '../packages/client/src/arch-budget';
import { lift } from '../packages/client/src/arch-detail';
import { forgeModel, triangleCount } from '../packages/client/src/forge';
/** A bare level to build small counter-examples in. */
const empty = () =>
  ({
    colliders: [],
    solids: [],
    skins: [],
    decor: [],
    landmarks: [],
  }) as unknown as Level;
const level = getLevel(),
  authored = level.buildings.filter((b) => b.name);
describe('Environment architecture', () => {
  it('has at least 24 named archetypes and one hero in every district', () => {
    expect(new Set(authored.map((b) => b.name)).size).toBeGreaterThanOrEqual(
      24,
    );
    for (const zone of level.zones) {
      const own = authored.filter((b) => b.zone === zone.id);
      expect(own.length, zone.id).toBeGreaterThanOrEqual(4);
      expect(own.filter((b) => b.hero).length, zone.id).toBe(1);
    }
  });
  it('gives every archetype its own outline, proportions and materials', () => {
    const list = signatures(level);
    for (const [i, a] of list.entries())
      for (const b of list.slice(i + 1)) {
        if (a.name === b.name) continue;
        expect(difference(a, b), `${a.id} looks like ${b.id}`).toBeGreaterThan(
          0.2,
        );
      }
  });
  it('recognises a renamed, turned copy of a building as the same building', () => {
    const turned = (shape: string) =>
        (shape.startsWith('shed')
          ? shape.replace(/.$/, (c) => ({ N: 'W', W: 'S', S: 'E', E: 'N' })[c]!)
          : shape.replace(/[XZ]$/, (c) =>
              c === 'X' ? 'Z' : 'X',
            )) as NonNullable<Level['solids']>[number]['shape'],
      copy = structuredClone(level),
      original = authored[0]!;
    copy.buildings.push({ ...original, id: 'copy', name: 'COPY' });
    for (const s of level.solids!.filter((s) => s.owner === original.id))
      copy.solids!.push({
        ...s,
        id: 'copy' + s.id,
        owner: 'copy',
        // A quarter turn, the usual way a building is reused.
        position: { ...s.position, x: s.position.z, z: -s.position.x },
        size: { ...s.size, x: s.size.z, z: s.size.x },
        shape: turned(s.shape),
      });
    const list = signatures(copy);
    expect(
      difference(
        list.find((s) => s.id === original.id)!,
        list.find((s) => s.id === 'copy')!,
      ),
    ).toBeLessThan(0.02);
  });
  it('supports every roof, crown, pipe and deck from the ground', () => {
    expect(supportAudit(level)).toEqual([]);
    expect(spanAudit(level)).toEqual([]);
  });
  it('detects pieces beside a roof slope and floating roofs', () => {
    const k = new LevelKit(empty());
    k.box('column', 0, 0, 0, 1, 10, 1, 'brick');
    k.layered('roof', 'prismX', 0, 10, 0, 10, 4, 10);
    k.box('on-ridge', 0, 13.8, 0, 0.5, 0.5, 0.5, 'brick');
    expect(supportAudit(k.level)).toEqual([]);
    k.box('beside-slope', 0, 13.5, 4, 0.5, 0.5, 0.5, 'brick');
    k.box('floating', 30, 8, 0, 6, 0.5, 6, 'metal');
    expect(supportAudit(k.level).map((e) => e.split(': ')[0])).toEqual([
      'entrance | beside-slope',
      'entrance | floating',
    ]);
  });
  it('shows every window, sign and stain that is drawn', () => {
    expect(buriedAudit(level)).toEqual([]);
    // The same level with one real sign bricked over is caught.
    const sign = level.skins!.find((s) => s.finish === 'text')!,
      slab = {
        ...sign,
        shape: 'box',
        finish: 'brick',
        size: { x: 30, y: 5, z: 0.6 },
      },
      found = buriedAudit({ ...level, skins: [...level.skins!, slab] });
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(`text "${sign.text}" 100% covered`);
  });
  it('finds a door behind its plinth and trim that only paint holds up', () => {
    const k = new LevelKit(empty()),
      a = new Arch(k, 'shop', 'entrance', 0, 0);
    a.box('wall', 0, 0, 0, 8, 6, 2, 'brick');
    a.face('front', 1).window(-2, 0, 2, 3, 'plankDoor');
    expect(buriedAudit(k.level)).toEqual([]);
    a.trim('box', 0, 0, 1.05, 8, 1.2, 0.2, 'concrete');
    expect(buriedAudit(k.level)).toHaveLength(1);
    expect(supportAudit(k.level)).toEqual([]);
    a.face('front', 1).decal(2, 2, 1, 1, 'crack', { out: 0.14 });
    a.trim('box', 2, 2, 1.38, 1, 0.3, 0.2, 'concrete');
    expect(supportAudit(k.level)).toHaveLength(1);
  });
  it('draws trim over masses and fine detail over coarse', () => {
    const range = (tier: -1 | 0 | 1 | 2) =>
      Array.from({ length: 21 }, (_, i) => lift(tier, i));
    for (const tier of [-1, 0, 1] as const)
      expect(Math.max(...range(tier))).toBeLessThan(
        Math.min(...range((tier + 1) as 0 | 1 | 2)),
      );
    expect(Math.max(...range(2))).toBeLessThan(0.012);
  });
  it('finds a slide-jump climb onto a boundary wall but not an unreachable one', () => {
    const climb = (gap: number, height: number) => {
      const k = new LevelKit(empty());
      k.box('crate', 0, 0, 0, 2, 2, 2, 'metal');
      k.box('shed', 4, 0, 0, 4, 4, 4, 'metal');
      k.box('perimeter-x20', 6 + gap + 1, 0, 0, 2, height, 40, 'concrete');
      return climbAudit(k.level).length;
    };
    expect(climb(8, 5)).toBe(1);
    expect(climb(16, 5)).toBe(0);
    expect(climb(2, 7)).toBe(0);
  });
  it('keeps walk-through trim off the floor and boundary walls out of reach', () => {
    expect(clearanceAudit(level)).toEqual([]);
    expect(climbAudit(level)).toEqual([]);
  });
  it('leaves room to walk through every room door', () => {
    const { radius, height } = PHYSICS,
      blocked = level.rooms!.flatMap((room) =>
        room.openings.flatMap(({ position: p }) => {
          const { min, max } = room.bounds,
            side = Math.min(p.x - min.x, max.x - p.x) < 1,
            out = side
              ? Math.sign(p.x - (min.x + max.x) / 2)
              : Math.sign(p.z - (min.z + max.z) / 2),
            // Where the player stands once out of the wall.
            x = p.x + (side ? out * (0.3 + radius) : 0),
            z = p.z + (side ? 0 : out * (0.3 + radius));
          return level.colliders
            .filter(
              (c) =>
                c.max.y > 0.5 &&
                c.min.y < height &&
                Math.abs(x - (c.min.x + c.max.x) / 2) <
                  (c.max.x - c.min.x) / 2 + radius &&
                Math.abs(z - (c.min.z + c.max.z) / 2) <
                  (c.max.z - c.min.z) / 2 + radius,
            )
            .map((c) => `${room.id}: ${c.id}`);
        }),
      );
    expect(blocked).toEqual([]);
  });
  it('fits out every room with windows, piers and a roof frame', () => {
    for (const room of level.rooms!) {
      const parts = level.skins!.filter(
        (s) => s.owner === `${room.id}/interior`,
      );
      expect(
        parts.filter((s) => s.finish === 'window').length,
        room.id,
      ).toBeGreaterThanOrEqual(4);
      expect(
        parts.filter((s) => s.position.y > 4).length,
        room.id,
      ).toBeGreaterThanOrEqual(4);
    }
  });
  it('is deterministic', () => {
    const again = levelSchema.parse(buildFoundry());
    expect(again.solids).toEqual(level.solids);
    expect(again.skins).toEqual(level.skins);
  });
  it('uses only known finishes, window tiles and decals', () => {
    for (const s of level.skins!) {
      const known: readonly string[] =
        s.finish === 'window'
          ? WINDOW_TILES
          : s.finish === 'decal'
            ? DECAL_TILES
            : Object.keys(FINISHES);
      if (s.finish === 'text') expect(s.text, s.owner).toBeTruthy();
      else
        expect(
          known.includes(
            s.finish === 'window' || s.finish === 'decal' ? s.tile! : s.finish,
          ),
          `${s.owner} ${s.finish} ${s.tile}`,
        ).toBe(true);
    }
  });
  it('stays inside every district budget', () => {
    for (const zone of level.zones) {
      const cost = districtCost(level, zone.id);
      cost.tiers.forEach((t, i) =>
        expect(t, `${zone.id} tier ${i}`).toBeLessThanOrEqual(
          DISTRICT_BUDGET.tiers[i]!,
        ),
      );
      expect(cost.colliders, zone.id).toBeLessThanOrEqual(
        DISTRICT_BUDGET.colliders,
      );
    }
  });
});
describe('Landmarks', () => {
  it('can be read from several standing positions 150-250 m away', () => {
    expect(level.landmarks!.length).toBeGreaterThanOrEqual(7);
    for (const lm of level.landmarks!) {
      // Its forge family: the manifest key that lets a GLB replace it.
      expect(FORGE_CATALOG).toContain(lm.model!.prop.replace('prop.', ''));
      const stations = STATIONS[lm.id] ?? [];
      expect(stations.length, lm.id).toBeGreaterThanOrEqual(2);
      for (const [x, y, z] of stations) {
        // Standing on the ground, not hovering: the floor is 1.65 m below.
        const floor = level.colliders.some(
          (c) =>
            Math.abs(c.max.y - (y - 1.65)) < 0.06 &&
            x >= c.min.x - PHYSICS.radius &&
            x <= c.max.x + PHYSICS.radius &&
            z >= c.min.z - PHYSICS.radius &&
            z <= c.max.z + PHYSICS.radius,
        );
        expect(floor, `${lm.id} from ${x},${z}`).toBe(true);
        const view = landmarkView(level, lm.id, { x, y, z });
        expect(view.distance, lm.id).toBeGreaterThanOrEqual(150);
        expect(view.distance, lm.id).toBeLessThanOrEqual(250);
        // What shows on screen, fog included, is measured by landmark-solve.
        expect(view.visibleSamples, lm.id).toBeGreaterThanOrEqual(2);
      }
    }
  });
  it('reports a landmark hidden behind a wall as unreadable', () => {
    const lm = level.landmarks![0]!,
      [x, y, z] = STATIONS[lm.id]![0]!,
      walled = structuredClone(level),
      dx = lm.position.x - x,
      dz = lm.position.z - z,
      n = Math.hypot(dx, dz);
    walled.colliders.push({
      ...walled.colliders[0]!,
      id: 'blind',
      visualId: 'blind',
      min: { x: x + (dx / n) * 6 - 5, y: 0, z: z + (dz / n) * 6 - 5 },
      max: { x: x + (dx / n) * 6 + 5, y: 90, z: z + (dz / n) * 6 + 5 },
    });
    expect(landmarkView(walled, lm.id, { x, y, z }).visibleSamples).toBe(0);
  });
});
describe('Sloped and curved solids', () => {
  it('keeps collision layers inside the drawn section', () => {
    for (const shape of LAYERED_SHAPES)
      for (const [x0, y0, z0, x1, y1, z1] of layers(shape, 6, 4, 8))
        for (const t of [y0, (y0 + y1) / 2, y1 - 1e-6]) {
          const [sx0, sx1, sz0, sz1] = section(shape, t);
          expect(x0).toBeGreaterThanOrEqual(sx0 - 1e-6);
          expect(x1).toBeLessThanOrEqual(sx1 + 1e-6);
          expect(z0).toBeGreaterThanOrEqual(sz0 - 1e-6);
          expect(z1).toBeLessThanOrEqual(sz1 + 1e-6);
        }
  });
  it('collides ground-level slopes within 0.35 m of what is drawn', () => {
    expect(slopeAudit(level)).toEqual([]);
  });
  it('gives tall tapered stacks no ladder of ledges', () => {
    const rises = (h: number) =>
      layers('taper', 3, h, 3).map(([, y0, , , y1]) => (y1 - y0) * h);
    expect(Math.min(...rises(24))).toBeGreaterThanOrEqual(2.5);
    expect(layers('prismX', 10, 4, 10)).toHaveLength(19);
  });
  it('merges transformed pieces without losing or flipping triangles', () => {
    const buffer = new MergeBuffer(),
      box = template('box');
    buffer.add(box, [2, 0, 0, 5, 0, 3, 0, 1, 0, 0, 4, -2], [2, 3, 4], {
      rgb: [0.5, 0.5, 0.5],
      layer: 1,
    });
    const g = buffer.build();
    g.computeBoundingBox();
    expect(g.index!.count).toBe(box.index.length);
    expect(g.boundingBox!.min.toArray()).toEqual([4, -0.5, -4]);
    expect(g.boundingBox!.max.toArray()).toEqual([6, 2.5, 0]);
  });
});
describe('Forge plant and structures', () => {
  const families = [
    ...Object.keys(PLANT_FAMILIES),
    ...Object.keys(STRUCTURE_FAMILIES),
  ];
  it('varies structurally, keeps its real size and drops detail with distance', () => {
    for (const key of families) {
      const size = forgeFootprint(key),
        shapes = new Set<string>();
      for (let variant = 0; variant < 3; variant++) {
        const near = forgeAsset(key, variant),
          far = forgeAsset(key, variant, 71017, 1);
        shapes.add(JSON.stringify(near.parts.map((p) => [p.shape, p.size])));
        for (const axis of ['x', 'y', 'z'] as const) {
          const lo = Math.min(...near.colliders.map((b) => b.min[axis])),
            hi = Math.max(...near.colliders.map((b) => b.max[axis]));
          expect(
            Math.abs(hi - lo - size[axis]) / size[axis],
            `${key} ${variant} ${axis}`,
          ).toBeLessThan(0.08);
        }
        expect(
          triangleCount(forgeModel(key, variant, 71017, 1)),
          `${key} ${variant} lod 1`,
        ).toBeLessThan(triangleCount(forgeModel(key, variant)) * 0.6);
        expect(far.parts.length).toBeLessThan(near.parts.length);
      }
      expect(shapes.size, `${key} variants differ`).toBe(3);
    }
  });
});
