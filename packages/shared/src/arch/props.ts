import type { LevelKit } from '../level-kit';
import type { Arch, Turn } from './builder';
import { FORGE_CATALOG } from '../forge-data';
import { forgeFootprint } from '../forge-sizes';
import { propKinds, type PropKind } from '../foundry-props';
/** Short names for the imported models used in authored arrangements. */
const ALIAS: Record<string, string> = {
  desk: 'cc0.furniture.metal_office_desk',
  stool: 'cc0.furniture.metal_stool_03',
  shelves: 'cc0.shelf.steel_frame_shelves_01',
  bookcase: 'cc0.shelf.shelf_01',
  rack: 'cc0.shelf.worn_metal_rack',
  'tool-chest': 'cc0.toolbox.metal_tool_chest',
  toolbox: 'cc0.toolbox.metal_toolbox',
  'tool-cart': 'cc0.workbench.tool_cart',
  carton: 'cc0.box.cardboard_box_01',
  tote: 'cc0.box.plastic_container',
  trolley: 'cc0.trolley.industrial_storage_cart',
  'hand-truck': 'cc0.trolley.hand_truck',
  'site-generator': 'cc0.generator.portable_generator',
  'welding-cart': 'cc0.gas-cylinder.portable_welding_cart',
  lpg: 'cc0.gas-cylinder.small_lpg_tank',
  jerrycan: 'cc0.misc.metal_jerrycan',
  'rubbish-bag': 'cc0.debris.trashbag',
  'drill-press': 'cc0.machinery.old_drill_press',
  'air-compressor': 'cc0.machinery.old_military_compressor',
  stove: 'cc0.drum.barrel_stove',
  tyre: 'cc0.tire.old_tyre',
  rim: 'cc0.tire.rusted_wheel_rim_01',
  can: 'cc0.bucket.can_rusted',
  'trash-can': 'cc0.dumpster.metal_trash_can-rusted',
  'long-crate': 'cc0.crate.wooden_crate_02',
  'war-crate': 'cc0.crate.wooden_military_crate',
  'steel-case': 'cc0.crate.old_military_crate-a',
  'cement-bag': 'cc0.sack.cement_bag',
  stepladder: 'cc0.ladder.wooden_ladder',
  'power-box': 'cc0.electrical.power_box_01',
  'utility-box': 'cc0.electrical.utility_box_02',
  'road-barrier': 'cc0.barrier.concrete_road_barrier',
  'air-unit': 'cc0.vent.exterior_aircon_unit-rusted',
  'fan-duct': 'cc0.vent.modular_airduct_rectangular_01-straight',
  'loft-stair': 'cc0.misc.modular_fire_escape-stairs',
  'fence-panel': 'cc0.fence.modular_chainlink_fence-panel',
};
let known: Map<string, PropKind> | undefined;
const kindOf = (name: string): PropKind => {
  known ??= new Map(
    Object.values(propKinds())
      .flat()
      .map((k) => [k.key, k]),
  );
  const key = ALIAS[name] ?? `prop.${name}`,
    forge: readonly string[] = FORGE_CATALOG,
    kind = known.get(key);
  if (kind) return kind;
  if (!forge.includes(name)) throw new Error('Unknown prop ' + name);
  return {
    key,
    fallback: key,
    category: 'forge',
    size: forgeFootprint(name),
    surface: 'metal',
  };
};
export interface PropOptions {
  y?: number;
  quarter?: Turn;
  scale?: number;
  tint?: number;
  /** Drawn only, out of reach overhead; something must visibly carry it. */
  hung?: boolean;
}
/** Stand one model in an authored place. Anything a player could notice walking
 * through blocks with its box; only small loose items are decoration. */
export function put(
  a: Arch,
  name: string,
  x: number,
  z: number,
  options: PropOptions = {},
) {
  const { y = 0, quarter = 0, scale = 1, tint = 0.5 } = options,
    kind = kindOf(name),
    turn = (a.turn + quarter) % 4,
    odd = turn % 2 === 1,
    p = a.world(x, y, z),
    w = Math.max(0.12, (odd ? kind.size.z : kind.size.x) * scale),
    h = kind.size.y * scale,
    d = Math.max(0.12, (odd ? kind.size.x : kind.size.z) * scale),
    id = `${a.owner}/${name}-${a.serialId()}`,
    k: LevelKit = a.k,
    zone = k.zone;
  k.zone = a.zone;
  if (options.hung || (Math.min(w, d) <= 0.3 && h <= 0.6)) {
    k.decor(
      id,
      'box',
      p.x,
      p.y + h / 2,
      p.z,
      w,
      h,
      d,
      kind.surface,
      options.hung ? 'overhead' : 'small',
      kind.key,
    );
    Object.assign(k.level.decor.at(-1)!, {
      fallback: kind.fallback,
      rotation: { x: 0, y: (turn * Math.PI) / 2, z: 0 },
      tint,
    });
  } else {
    const c = k.box(id, p.x, p.y, p.z, w, h, d, kind.surface);
    c.mantleable = h >= 0.6 && h <= 2.3 && Math.min(w, d) >= 0.6;
    Object.assign(k.level.solids!.at(-1)!, {
      prop: kind.key,
      fallback: kind.fallback,
      yaw: (turn * Math.PI) / 2,
      tint,
      owner: a.owner,
    });
  }
  k.zone = zone;
  return { w: kind.size.x * scale, h, d: kind.size.z * scale };
}
/** [name, x, z, quarter turns, height] rows, for readable layouts. */
export type Row = readonly [string, number, number, Turn?, number?];
export const putAll = (a: Arch, rows: readonly Row[]) =>
  rows.forEach(([name, x, z, quarter, y], i) =>
    put(a, name, x, z, { quarter, y, tint: ((i * 37) % 100) / 100 }),
  );
