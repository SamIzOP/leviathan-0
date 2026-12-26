/** Every architecture rule for one district (or all) in a few seconds.
 *   npx tsx scripts/arch-check.ts [zone]
 * Exits 1 when anything that belongs to the zone fails. */
import { buildFoundry } from '../packages/shared/src/foundry-redesign';
import { levelSchema } from '../packages/shared/src/level';
import { boundsAudit } from '../packages/shared/src/collision-audit';
import { routeAudit } from '../packages/shared/src/layout-audit';
import { progressionAudit } from '../packages/shared/src/progression-audit';
import { confinement } from '../packages/shared/src/confinement';
import { validateLevel } from '../packages/shared/src/level-validation';
import {
  clearanceAudit,
  climbAudit,
  overlapAudit,
  spanAudit,
  supportAudit,
} from '../packages/shared/src/arch/audit';
import { buriedAudit } from '../packages/shared/src/arch/audit-buried';
import {
  DECAL_TILES,
  FINISHES,
  WINDOW_TILES,
} from '../packages/shared/src/arch/finishes';
import {
  DISTRICT_BUDGET as BUDGET,
  districtCost,
} from '../packages/client/src/arch-budget';
const zone = process.argv[2],
  started = performance.now(),
  level = levelSchema.parse(buildFoundry()),
  zones = level.zones.map((z) => z.id);
if (zone && !zones.includes(zone)) throw new Error('Unknown zone ' + zone);
let failed = false;
const colliderZone = new Map(
  level.colliders.map((c) => [
    c.id,
    level.solids!.find((s) => s.id === c.visualId)?.zone,
  ]),
);
const mine = (line: string) => {
  if (!zone) return true;
  const [prefix] = line.split(' | ');
  if (zones.includes(prefix!)) return prefix === zone;
  const id = line
    .match(/[\w./#+-]+(?=:|$|\s)/g)
    ?.find((t) => colliderZone.has(t) || level.solids!.some((s) => s.id === t));
  return (
    !id ||
    (colliderZone.get(id) ?? level.solids!.find((s) => s.id === id)?.zone) ===
      zone
  );
};
const report = (name: string, lines: string[]) => {
  const own = lines.filter(mine);
  if (own.length) failed = true;
  console.log(
    `${own.length ? 'FAIL' : 'ok  '} ${name}: ${own.length}${own.length < lines.length ? ` (+${lines.length - own.length} in other districts)` : ''}`,
  );
  for (const l of own.slice(0, process.env.ALL ? 200 : 14))
    console.log('     ' + l);
};
report('solid bounds and colliders', boundsAudit(level));
report('support (nothing floats)', supportAudit(level));
report('long decks supported', spanAudit(level));
report('windows, signs and stains visible', buriedAudit(level));
report('walk-through clearance', clearanceAudit(level));
report('routes clear (8 m x 3.2 m)', routeAudit(level));
report('equipment intersections', overlapAudit(level));
report('climb onto boundary walls', climbAudit(level));
report('level validation', validateLevel(level).map(String));
report('district order', progressionAudit(level).errors.map(String));
const flood = confinement(level);
report('confinement', [
  ...(flood.boundary ? ['reached the boundary'] : []),
  ...flood.unreachable.map((z) => `${z} | unreachable`),
  ...flood.elevatedEscapes.map((e) => `${e}: elevated escape`),
]);
// Combat metadata the later game stages rely on.
const solidAt = (p: { x: number; y: number; z: number }) =>
  level.colliders.find(
    (c) =>
      c.max.y > p.y + 0.35 &&
      c.min.y < p.y + 1.7 &&
      p.x > c.min.x - 0.4 &&
      p.x < c.max.x + 0.4 &&
      p.z > c.min.z - 0.4 &&
      p.z < c.max.z + 0.4,
  )?.id;
report('markers and spawns standable', [
  ...[...level.markers!, ...level.coverPoints!].flatMap((m) => {
    const hit = solidAt(m.position);
    return hit ? [`${m.zone} | ${m.id} is inside ${hit}`] : [];
  }),
  ...level.spawns
    .filter((s) => s.type === 'player')
    .flatMap((s) => {
      const hit = solidAt(s.position);
      return hit ? [`entrance | player spawn is inside ${hit}`] : [];
    }),
]);
report('cover and dressing minimums', [
  ...level.zones.flatMap((z) => {
    const cover = level.coverPoints!.filter((c) => c.zone === z.id).length,
      dress = level.solids!.filter(
        (s) => s.zone === z.id && /\/dress-\d+$/.test(s.id),
      ).length;
    return cover < 18 || dress < z.dressingMinimum!
      ? [
          `${z.id} | only ${dress}/${z.dressingMinimum} cover blocks and ${cover}/18 cover points fit: leave more open ground`,
        ]
      : [];
  }),
]);
const names: string[] = [];
for (const s of level.skins!) {
  const ok =
    s.finish === 'window'
      ? (WINDOW_TILES as readonly string[]).includes(s.tile ?? '')
      : s.finish === 'decal'
        ? (DECAL_TILES as readonly string[]).includes(s.tile ?? '')
        : s.finish === 'text'
          ? !!s.text
          : s.finish in FINISHES;
  if (!ok)
    names.push(
      `${s.zone} | ${s.owner}: bad finish or tile ${s.finish}/${s.tile}`,
    );
}
report('finish and tile names', [...new Set(names)]);
for (const id of zone ? [zone] : zones) {
  const { tiers, colliders, masses } = districtCost(level, id),
    over =
      tiers.some((t, i) => t > BUDGET.tiers[i]!) ||
      colliders > BUDGET.colliders;
  if (over) failed = true;
  console.log(
    `${over ? 'FAIL' : 'ok  '} budget ${id}: tiers ${tiers.map((t, i) => `${Math.round(t)}/${BUDGET.tiers[i]}`).join(' ')} tris, ${colliders}/${BUDGET.colliders} colliders, ${masses} masses, buildings: ${
      level.buildings
        .filter((b) => b.zone === id && b.name)
        .map((b) => b.name + (b.hero ? '*' : ''))
        .join(', ') || 'none registered'
    }`,
  );
}
console.log(`${Math.round(performance.now() - started)} ms`);
process.exit(failed ? 1 : 0);
