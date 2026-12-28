import * as THREE from 'three';
import { Sculptor, finish, type P2, type V3 } from './weapon-geometry';
/** Shared vocabulary of the weapon models: finishes, grip anchors, collision
 * solids for the fingers and the node names animation relies on. */
export const STEEL = finish('#7a8285', 'steel', 0.44),
  DARK = finish('#5f676b', 'steel', 0.5),
  BRIGHT = finish('#b4b8b5', 'steel', 0.3),
  BRASS = finish('#a08a5c', 'steel', 0.32, 0.9),
  POLYMER = finish('#454b50', 'polymer', 0.7, 0, 0.7),
  RUBBER = finish('#3b3a38', 'polymer', 0.93, 0, 0.4),
  GREEN = finish('#4a5850', 'paint', 0.6),
  OCHRE = finish('#6b5d3c', 'paint', 0.62),
  AMBER = finish('#a68145', 'paint', 0.6),
  HULL = finish('#85493b', 'polymer', 0.55, 0, 0.3);
/** Rounded box the fingers close on. Millimetres: x, y, forward. */
export interface Solid {
  at: V3;
  half: V3;
  rot?: V3;
  round?: number;
}
/** Where and how a hand holds something, in that part's space. */
export interface Grip {
  /** Point the middle of the palm touches. */
  contact: V3;
  /** Direction the palm faces and direction of the straight fingers (x, y, f). */
  palm: V3;
  fingers: V3;
  solids: Solid[];
  /** Point the thumb pad rests on. */
  thumb?: V3;
  /** Stop closing here (radians per joint): pinches and flat-hand pushes. */
  limit?: readonly number[];
  /** The index finger rests on the trigger instead of wrapping. */
  trigger?: V3;
}
export const PART_NAMES = [
  'body',
  'magazine',
  'action',
  'trigger',
  'charging',
  'foregrip',
  'sight',
  'shell',
] as const;
export type PartName = (typeof PART_NAMES)[number];
export interface WeaponSpec {
  id: string;
  /** Part origin in mm and its construction in local space. */
  parts: Partial<
    Record<PartName, { pivot?: V3; rot?: V3; make: (s: Sculptor) => void }>
  >;
  muzzle: V3;
  eject: V3;
  /** Sight line: what the eye lines up. Both project to the screen centre. */
  rear: V3;
  front: V3;
  right: Grip;
  /** Support hand at rest, in the space of `supportOn`. */
  support: Grip;
  supportOn: PartName;
  /** Hand on the loose magazine or shell, and on the slide or handle. */
  load?: Grip;
  rack?: Grip;
  rackOn?: PartName;
}
/** Local frame helpers: millimetres with forward up front to three.js metres. */
export const toScene = (p: V3, out = new THREE.Vector3()) =>
  out.set(p[0] / 1000, p[1] / 1000, -p[2] / 1000);
export const dirScene = (p: V3, out = new THREE.Vector3()) =>
  out.set(p[0], p[1], -p[2]).normalize();
/** Slanted slot outline used for vents. */
export const slot = (
  f: number,
  y: number,
  w: number,
  h: number,
  slant: number,
): P2[] => [
  [f - w / 2 - slant / 2, y - h / 2, 1.5],
  [f + w / 2 - slant / 2, y - h / 2, 1.5],
  [f + w / 2 + slant / 2, y + h / 2, 1.5],
  [f - w / 2 + slant / 2, y + h / 2, 1.5],
];
/** Barrel with a crowned, open muzzle. Outer radius, bore radius, from, to. */
export const barrel = (r: number, bore: number, from: number, to: number) =>
  [
    [0, from],
    [r, from],
    [r, to - 1.2],
    [r - 1.2, to],
    [bore + 0.8, to],
    [bore, to - 1],
    [bore, to - 28],
    [0, to - 28],
  ] as const;
