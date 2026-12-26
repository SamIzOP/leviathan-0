import type { LevelKit } from '../level-kit';
import { emitFacade, facadeProblem } from '../wfc/facade';
import { skylineProblem, SKYLINE } from '../wfc/skyline';
import { fingerprint, solve, subSeed } from '../wfc/solver';
import { Arch, type Face, type Turn } from './builder';
import type { FinishName, WindowTile } from './finishes';
const BAY = 3.4;
export type BlockRoof = 'shed' | 'gable' | 'vault' | 'tower' | 'monitor';
export interface BlockSpec {
  id: string;
  zone: string;
  /** Centre of the footprint. */
  x: number;
  z: number;
  turn: Turn;
  /** Bays along the front and the side. */
  bays: readonly [number, number];
  /** Storeys above ground, without the parapet. */
  storeys: number;
  storey: number;
  finish: FinishName;
  trim: FinishName;
  roof: BlockRoof;
  damage: number;
  windows: { whole: WindowTile; broken: WindowTile; shut: WindowTile };
}
const TALL = {
    whole: 'sash',
    broken: 'sashBroken',
    shut: 'sashBoarded',
  } as const,
  WIDE = { whole: 'grid', broken: 'gridBroken', shut: 'louvre' } as const,
  HOME = { whole: 'pair', broken: 'pairBoarded', shut: 'pairBoarded' } as const,
  STRIP = { whole: 'ribbon', broken: 'gridBroken', shut: 'bricked' } as const;
/** Where constraint-solved service blocks stand. The sites are authored: clear of
 * routes, doors and landmark views, and across the longest open sight lines. */
export const BLOCKS: readonly BlockSpec[] = [
  // prettier-ignore
  { id: 'ravel-stores', zone: 'entrance', x: 51.4, z: 49, turn: 3, bays: [5, 2], storeys: 3, storey: 3.6, finish: 'brick', trim: 'trim', roof: 'gable', damage: 0.3, windows: TALL },
  // prettier-ignore
  { id: 'bracken-lodgings', zone: 'tenements', x: -92.5, z: -8, turn: 0, bays: [5, 3], storeys: 3, storey: 3.3, finish: 'brickSoot', trim: 'trim', roof: 'gable', damage: 0.5, windows: HOME },
  // prettier-ignore
  { id: 'bracken-stair-house', zone: 'tenements', x: -177.5, z: -38, turn: 3, bays: [4, 2], storeys: 5, storey: 3.2, finish: 'brickPale', trim: 'concrete', roof: 'shed', damage: 0.3, windows: TALL },
  // prettier-ignore
  { id: 'kainos-tariff-house', zone: 'rail', x: -87, z: -205, turn: 0, bays: [6, 2], storeys: 2, storey: 4, finish: 'corrugated', trim: 'iron', roof: 'monitor', damage: 0.5, windows: WIDE },
  // prettier-ignore
  { id: 'kainos-lamp-store', zone: 'rail', x: -165, z: -88, turn: 2, bays: [4, 2], storeys: 3, storey: 3.4, finish: 'brickSoot', trim: 'timber', roof: 'vault', damage: 0.4, windows: STRIP },
  // prettier-ignore
  { id: 'vale-dosing-house', zone: 'pumps', x: -14, z: -150.5, turn: 3, bays: [4, 2], storeys: 2, storey: 4, finish: 'render', trim: 'steelPale', roof: 'vault', damage: 0.3, windows: WIDE },
  // prettier-ignore
  { id: 'slag-assay-house', zone: 'slag', x: 50.8, z: -98, turn: 3, bays: [3, 2], storeys: 3, storey: 3.8, finish: 'concreteDark', trim: 'rust', roof: 'tower', damage: 0.7, windows: STRIP },
  // prettier-ignore
  { id: 'narrow-iron-tool-store', zone: 'hall', x: 112, z: -233, turn: 0, bays: [4, 2], storeys: 3, storey: 4, finish: 'plate', trim: 'iron', roof: 'shed', damage: 0.5, windows: WIDE },
  // prettier-ignore
  { id: 'vesper-relay-house', zone: 'core', x: 173, z: -20, turn: 1, bays: [4, 2], storeys: 3, storey: 3.8, finish: 'concrete', trim: 'rust', roof: 'monitor', damage: 0.6, windows: STRIP },
];
/** Party walls carried up over two gate walls: the roofs beside them are out of
 * reach, but a leap from there would otherwise skip a gate. */
function firewalls(k: LevelKit) {
  for (const [zone, x, z, turn, w] of [
    ['tenements', -202.5, -70, 0, 15],
    ['rail', -60, -184, 1, 32],
  ] as [string, number, number, Turn, number][]) {
    const a = new Arch(k, `firewall-${zone}`, zone, x, z, turn);
    a.box('firewall', 0, 25, 0, w, 6, 1.6, 'brickSoot');
    a.trim('box', 0, 31, 0, w + 0.3, 0.3, 2, 'trim', { tier: 0 });
    for (let u = 2.5 - w / 2; u < w / 2; u += 5)
      a.trim('box', u, 25, 0, 0.8, 6, 2.1, 'brick', { tier: 1 });
  }
}
/** Constraint-solved service blocks. Every wall face is its own small problem
 * with its own seed, so a change to one leaves all others as they were. */
export function buildBlocks(k: LevelKit) {
  for (const spec of BLOCKS) block(k, spec);
  firewalls(k);
}
export function block(k: LevelKit, s: BlockSpec) {
  const a = new Arch(k, s.id, s.zone, s.x, s.z, s.turn),
    [front, side] = s.bays,
    w = front * BAY,
    d = side * BAY,
    h = s.storeys * s.storey,
    seed = subSeed(k.level.seed, `block/${s.zone}/${s.id}`),
    faces: [Face, number, number][] = [
      ['front', front, d / 2],
      ['right', side, w / 2],
      ['back', front, d / 2],
      ['left', side, w / 2],
    ];
  a.box('footing', 0, 0, 0, w + 0.3, 0.3, d + 0.3, 'concreteDark');
  a.box('body', 0, 0, 0, w, h, d, s.finish);
  for (const [face, bays, plane] of faces) {
    const f = a.face(face, plane),
      own = subSeed(seed, face),
      { cells, diagnostics } = solve(
        facadeProblem({
          id: `${s.id}/${face}`,
          seed: own,
          zone: s.zone,
          bays,
          rows: s.storeys + 1,
          damage: s.damage,
          finish: s.finish,
        }),
      );
    emitFacade(
      f,
      cells,
      {
        w: BAY,
        h: s.storey,
        finish: s.finish,
        trim: s.trim,
        windows: s.windows,
      },
      own,
    );
    for (const u of [-1, 1])
      f.trim((u * (bays * BAY - 0.5)) / 2, 0, 0.5, h, 0.12, s.trim, {
        tier: 0,
      });
    f.trim(0, s.storey - 0.15, bays * BAY, 0.24, 0.12, s.trim);
    // The name board hangs over the front door.
    if (face === 'front')
      f.text(
        (cells[0]!.findIndex((c) => c === 'entrance' || c === 'loading') -
          (bays - 1) / 2) *
          BAY,
        s.storey - 0.05,
        3,
        0.55,
        s.id
          .replace(/^(narrow-)?[a-z]+-/, '')
          .replaceAll('-', ' ')
          .toUpperCase(),
        { out: 0.2, plate: true },
      );
    record(k, cells, diagnostics);
  }
  crown(a, s, w, h, d);
}
/** Roof forms sit well inside the parapet and carry one piece of plant. */
function crown(a: Arch, s: BlockSpec, w: number, h: number, d: number) {
  const iw = w - 2.6,
    id = d - 2.2;
  if (s.roof === 'gable')
    a.mass('roof', 'prismX', 0, h, 0, iw, 2.6, id, 'slate');
  if (s.roof === 'shed')
    a.mass('roof', 'shedN', 0, h, 0, iw, 2.4, id, 'corrugatedDark');
  if (s.roof === 'vault')
    a.mass('roof', 'vaultX', 0, h, 0, iw, 2.2, id, 'corrugated');
  if (s.roof === 'tower') {
    a.box('lift-house', -w / 4, h, 0, 3.6, 4.4, id, s.finish);
    a.trim('box', -w / 4, h + 4.4, 0, 4, 0.3, id + 0.4, s.trim, { tier: 0 });
    a.mass('tank', 'cylinder', w / 5, h, 0, 2.6, 2.4, 2.6, 'steelPale');
    a.trim('cone', w / 5, h + 2.4, 0, 2.9, 0.7, 2.9, 'iron', { tier: 0 });
  }
  if (s.roof === 'monitor') {
    a.box('monitor', 0, h, 0, iw, 1.6, id * 0.5, s.finish);
    a.mass(
      'monitor-roof',
      'prismX',
      0,
      h + 1.6,
      0,
      iw + 0.4,
      1.2,
      id * 0.5 + 0.6,
      'corrugatedDark',
    );
    for (const face of ['front', 'back'] as const) {
      const f = a.face(face, id * 0.25);
      for (const u of f.bays(iw, 2.6)) f.window(u, h + 0.35, 2.1, 1, 'ribbon');
    }
  }
}
/** Beyond the perimeter: two rings of works nobody can reach, drawn as plain
 * silhouettes. Render-only, so they add neither collision nor a way out. */
export function buildSkyline(k: LevelKit) {
  const { min, max } = k.level.bounds;
  for (const [ring, out, pitch, scale] of [
    [0, 34, 26, 1],
    [1, 96, 34, 1.45],
  ] as const) {
    const sides: [string, number, number, Turn, number][] = [
      ['north', (min.x + max.x) / 2, min.z - out, 0, max.x - min.x + out],
      ['east', max.x + out, (min.z + max.z) / 2, 3, max.z - min.z + out],
      ['south', (min.x + max.x) / 2, max.z + out, 2, max.x - min.x + out],
      ['west', min.x - out, (min.z + max.z) / 2, 1, max.z - min.z + out],
    ];
    for (const [name, x, z, turn, length] of sides) {
      const id = `skyline/${name}-${ring}`,
        cols = Math.round(length / pitch),
        problem = skylineProblem(id, subSeed(k.level.seed, id), cols),
        { cells, diagnostics } = solve(problem),
        a = new Arch(k, id, 'boundary', x, z, turn);
      for (let col = 0; col < cols; col++) {
        const bay = a.at((col - (cols - 1) / 2) * pitch, 0, (col % 3) * 5 - 5);
        let y = 0;
        for (const line of cells)
          y += SKYLINE.get(line[col]!)!.build(bay, y, pitch, scale, col + ring);
      }
      record(k, cells, diagnostics);
    }
  }
}
function record(
  k: LevelKit,
  cells: string[][],
  diagnostics: ReturnType<typeof solve>['diagnostics'],
) {
  (k.level.generated ??= []).push({
    ...diagnostics,
    cells,
    hash: fingerprint(cells),
  });
}
