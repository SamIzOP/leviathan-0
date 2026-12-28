/** Structural check of the built level, written to
 * docs/environment/structural-audit.json. Exits 1 on any failure.
 *   npx tsx scripts/structural-audit.ts */
import { writeFile } from 'node:fs/promises';
import { getLevel } from '../packages/shared/src/level';
import {
  elements,
  overlapAudit,
  spanAudit,
  supportAudit,
} from '../packages/shared/src/arch/audit';
import {
  alongStreet,
  bridgeAudit,
  buildingAudit,
  density,
  networkAudit,
  sightlines,
  stairAudit,
} from '../packages/shared/src/arch/audit-structure';
const level = getLevel(),
  loose = supportAudit(level),
  roof = /roof|vault|gable|parapet|dome|cap\b/i,
  stairs = stairAudit(level),
  bridges = bridgeAudit(level),
  failures = {
    unsupportedObjects: loose.filter((l) => !roof.test(l)),
    disconnectedRoofs: loose.filter((l) => roof.test(l)),
    floatingBuildings: buildingAudit(level),
    unsupportedPlatforms: spanAudit(level),
    machineryIntersectingBuildings: overlapAudit(level),
    pipesEndingUnexpectedly: networkAudit(level),
    stairsWithoutLandings: stairs.errors,
    bridgesWithoutSupportedEnds: bridges.errors,
  },
  total = Object.values(failures).reduce((n, l) => n + l.length, 0),
  report = {
    level: level.id,
    seed: level.seed,
    checked: {
      pieces: elements(level).length,
      solids: level.solids!.length,
      colliders: level.colliders.length,
      buildings: level.buildings.length,
      stairFlights: stairs.flights,
      bridges: bridges.bridges,
      networks: level.networks!.map(
        ({ id, length, maxSpan, supports, points }) => ({
          id,
          length: Math.round(length),
          longestSpan: maxSpan,
          supports: supports.length,
          legs: points.length - 1,
        }),
      ),
    },
    failures,
    totalFailures: total,
    districts: Object.fromEntries(
      level.zones.map((z) => {
        const views = sightlines(level, z.id),
          long = views.filter((v) => v.length > 110),
          gaps = long.filter((v) => !alongStreet(level, v));
        return [
          z.id,
          {
            density: density(level, z.id),
            longestView: views[0],
            // Null: every view over 110 m looks down a street.
            longestOffStreet: gaps[0] ?? null,
            offStreetOver110mPercent:
              Math.round((gaps.length / views.length) * 1e4) / 100,
            viewsOver110mPercent:
              Math.round((long.length / views.length) * 1e4) / 100,
          },
        ];
      }),
    ),
  };
await writeFile(
  'docs/environment/structural-audit.json',
  JSON.stringify(report, null, 2) + '\n',
);
for (const [name, list] of Object.entries(failures))
  console.log(
    `${list.length ? 'FAIL' : 'ok  '} ${name}: ${list.length}`,
    list.slice(0, 5).join('\n     '),
  );
process.exitCode = total ? 1 : 0;
