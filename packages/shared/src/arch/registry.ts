import type { Level } from '../level';
import type { LevelKit } from '../level-kit';
import { Arch, type Turn } from './builder';
/** Named architectural types; the index is the archetype number. */
const names: string[] = [];
export interface BuildingSpec {
  id: string;
  /** Unique archetype name, e.g. 'BOILER HOUSE / TWIN GABLE'. */
  name: string;
  x: number;
  z: number;
  turn?: Turn;
  /** Footprint along the front and front to back, and overall height. */
  w: number;
  d: number;
  h: number;
  roof: Level['buildings'][number]['roof'];
  hero?: boolean;
  damage?: number;
}
/** Register a building and return its authoring frame (origin at the footprint
 * centre on the ground, front along local +z). */
export function building(k: LevelKit, zone: string, spec: BuildingSpec): Arch {
  const turn = spec.turn ?? 0,
    odd = turn % 2 === 1;
  let archetype = names.indexOf(spec.name);
  if (archetype < 0) archetype = names.push(spec.name) - 1;
  k.level.buildings.push({
    id: spec.id,
    side: spec.x < 0 ? -1 : 1,
    x: spec.x,
    z: spec.z,
    width: odd ? spec.d : spec.w,
    depth: odd ? spec.w : spec.d,
    height: spec.h,
    floors: Math.max(1, Math.floor(spec.h / 3.6)),
    roof: spec.roof,
    // Rooms keep numbers 0-27 (buildings.ts); authored types follow them.
    archetype: 100 + archetype,
    damage: spec.damage ?? 0.4,
    name: spec.name,
    zone,
    hero: spec.hero,
  });
  return new Arch(k, spec.id, zone, spec.x, spec.z, turn);
}
/** Authoring frame for exterior work on an enterable room. Its floor, walls,
 * doors (4 x 3.6 m on both z faces), roof slab and parapets already exist. */
export function roomFrame(k: LevelKit, id: string) {
  const room = k.level.rooms!.find((r) => r.id === id)!,
    { min, max } = room.bounds,
    arch = new Arch(
      k,
      `${id}/exterior`,
      room.zone,
      (min.x + max.x) / 2,
      (min.z + max.z) / 2,
    );
  return {
    arch,
    w: max.x - min.x,
    d: max.z - min.z,
    h: max.y,
    roof: room.roof,
  };
}
/** Authoring frame on one side of a boundary wall. `u` runs along the wall. */
export function wallFrame(
  k: LevelKit,
  owner: string,
  zone: string,
  x: number,
  z: number,
  turn: Turn,
) {
  return new Arch(k, owner, zone, x, z, turn);
}
/** Register a navigation landmark and return its authoring frame. Everything
 * owned by the landmark is drawn at any distance (its tier 0 pieces). `height`
 * is the real top of the structure above grade. A GLB listed under `model.prop`
 * in the asset manifest is drawn instead, fitted to `w` x `d` around the origin
 * (moved by `dx`): the structure itself, without its stays, pits and yard. */
export function landmark(
  k: LevelKit,
  id: string,
  zone: string,
  x: number,
  z: number,
  height: number,
  model: { prop: string; w: number; d: number; dx?: number },
  turn: Turn = 0,
) {
  k.level.landmarks!.push({
    id,
    zone,
    position: { x, y: height / 2, z },
    height,
    model: { prop: model.prop, w: model.w, d: model.d, x: x + (model.dx ?? 0) },
  });
  return new Arch(k, id, zone, x, z, turn);
}
