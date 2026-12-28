import * as THREE from 'three';
import type { ImpactSurface } from '@leviathan/shared';
import { DECAL } from './atlas';
import type { ParticleSpec } from './pools';
const col = (hex: string, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const chip = (hex: string, size = 0.024): ParticleSpec => ({
  life: 0.8,
  size,
  color: col(hex),
  cover: 1,
  gravity: 13,
  drag: 0.9,
  shape: 'chip',
});
const SPARK: ParticleSpec = {
  life: 0.24,
  size: 0.018,
  color: col('#ffb45e', 6),
  cover: 0,
  gravity: 10,
  drag: 3,
  shape: 'streak',
};
export interface ImpactLook {
  /** Decal cell, how many variants follow it, and metres across. */
  mark?: { cell: number; variants: number; size: number; upright?: true };
  sparks?: { spec: ParticleSpec; count: number; speed: number };
  chips?: { spec: ParticleSpec; count: number; speed: number };
  /** Soft cloud: colour, puffs, how solid, and how wide it gets. */
  dust?: { color: THREE.Color; count: number; alpha: number; size: number };
  splash?: true;
}
/** What each surface throws back when a bullet arrives. */
export const IMPACTS: Record<ImpactSurface, ImpactLook> = {
  steel: {
    mark: { cell: DECAL.steel, variants: 2, size: 0.2 },
    sparks: { spec: SPARK, count: 16, speed: 8 },
    chips: { spec: chip('#34383b', 0.02), count: 2, speed: 3 },
    dust: { color: col('#c9cccc'), count: 1, alpha: 0.3, size: 0.34 },
  },
  machinery: {
    mark: { cell: DECAL.machinery, variants: 2, size: 0.18 },
    sparks: { spec: SPARK, count: 10, speed: 7 },
    chips: { spec: chip('#4a5244', 0.022), count: 5, speed: 2.6 },
    dust: { color: col('#b9bcb8'), count: 1, alpha: 0.35, size: 0.4 },
  },
  concrete: {
    mark: { cell: DECAL.concrete, variants: 2, size: 0.25 },
    chips: { spec: chip('#5f5d57', 0.024), count: 9, speed: 3.2 },
    dust: { color: col('#e2ddd0', 1.15), count: 4, alpha: 0.8, size: 0.75 },
  },
  brick: {
    mark: { cell: DECAL.brick, variants: 2, size: 0.24 },
    chips: { spec: chip('#5a3026', 0.025), count: 9, speed: 3 },
    dust: { color: col('#d9a893', 1.05), count: 4, alpha: 0.75, size: 0.7 },
  },
  asphalt: {
    mark: { cell: DECAL.asphalt, variants: 2, size: 0.22 },
    chips: { spec: chip('#1f1f1e', 0.023), count: 9, speed: 3 },
    dust: { color: col('#b9b4aa'), count: 3, alpha: 0.7, size: 0.62 },
  },
  wood: {
    mark: { cell: DECAL.wood, variants: 2, size: 0.36, upright: true },
    chips: {
      spec: { ...chip('#b98a50', 0.028), gravity: 9, drag: 1.8, life: 0.9 },
      count: 10,
      speed: 3.4,
    },
    dust: { color: col('#e0c69c'), count: 2, alpha: 0.6, size: 0.5 },
  },
  glass: {
    mark: { cell: DECAL.glass, variants: 2, size: 0.52 },
    chips: {
      spec: {
        ...chip('#cfe2e8', 0.02),
        color: col('#e6f2f5', 1.3),
        cover: 0.3,
      },
      count: 11,
      speed: 2.4,
    },
  },
  rubber: {
    mark: { cell: DECAL.rubber, variants: 1, size: 0.2 },
    chips: { spec: chip('#141414', 0.02), count: 4, speed: 2 },
    dust: { color: col('#77756f'), count: 1, alpha: 0.5, size: 0.4 },
  },
  water: {
    chips: {
      spec: {
        life: 0.6,
        size: 0.022,
        color: col('#d3dfe2'),
        cover: 0.5,
        gravity: 11,
        drag: 0.6,
        shape: 'streak',
      },
      count: 14,
      speed: 3.6,
    },
    splash: true,
  },
};
/** Size and amount per hit by weapon id: ten pellets must not look like ten rifles. */
export const CALIBRE: Record<string, { size: number; amount: number }> = {
  kestrel: { size: 1, amount: 0.9 },
  riveter: { size: 0.9, amount: 1 },
  breaker: { size: 0.72, amount: 0.4 },
  longline: { size: 1.3, amount: 1.6 },
  slag: { size: 1, amount: 1 },
};
