/** Sloped and curved solids whose horizontal cross-section is a rectangle at
 * every height. Collision uses inscribed horizontal layers of the same section
 * function the renderer meshes, so the two cannot drift apart. */
export const LAYERED_SHAPES = [
  'prismX', // gable, ridge along x
  'prismZ', // gable, ridge along z
  'shedE', // monopitch, high side at +x
  'shedW', // monopitch, high side at -x
  'shedS', // monopitch, high side at +z
  'shedN', // monopitch, high side at -z
  'vaultX', // barrel vault, axis along x
  'vaultZ', // barrel vault, axis along z
  'taper', // battered block, top is 60% of the base
  'pyramid', // steep hipped cap, top is 5% of the base
] as const;
export type LayeredShape = (typeof LAYERED_SHAPES)[number];
export const isLayered = (shape: string): shape is LayeredShape =>
  (LAYERED_SHAPES as readonly string[]).includes(shape);
/** Section [x0, x1, z0, z1] in unit coordinates (-0.5..0.5) at height t (0..1). */
export function section(
  shape: LayeredShape,
  t: number,
): [number, number, number, number] {
  const gable = (1 - t) / 2,
    vault = Math.sqrt(Math.max(0, 1 - t * t)) / 2,
    taper = (1 - 0.4 * t) / 2,
    pyramid = (1 - 0.95 * t) / 2;
  switch (shape) {
    case 'prismX':
      return [-0.5, 0.5, -gable, gable];
    case 'prismZ':
      return [-gable, gable, -0.5, 0.5];
    case 'shedE':
      return [t - 0.5, 0.5, -0.5, 0.5];
    case 'shedW':
      return [-0.5, 0.5 - t, -0.5, 0.5];
    case 'shedS':
      return [-0.5, 0.5, t - 0.5, 0.5];
    case 'shedN':
      return [-0.5, 0.5, -0.5, 0.5 - t];
    case 'vaultX':
      return [-0.5, 0.5, -vault, vault];
    case 'vaultZ':
      return [-vault, vault, -0.5, 0.5];
    case 'taper':
      return [-taper, taper, -taper, taper];
    case 'pyramid':
      return [-pyramid, pyramid, -pyramid, pyramid];
  }
}
/** Layers thinner than 5 cm fail level validation, so keep roofs 1 m or taller. */
const LAYERS = 20;
/** A ledge higher than this above the last one cannot be reached by jumping. */
const UNCLIMBABLE = 2.5,
  /** Deepest step a steep shape may have when it uses few, tall layers. */
  STEP = 0.25;
/** How many layers collide a shape of this size. Steep tall ones (chimneys,
 * battered towers) use steps too high to climb: twenty thin ones would make a
 * ladder. Everything else gets twenty for accuracy. */
function layerCount(shape: LayeredShape, w: number, h: number, d: number) {
  const tall = Math.floor(h / UNCLIMBABLE);
  if (tall < 1 || tall >= LAYERS) return LAYERS;
  for (let i = 0; i < tall; i++) {
    const a = section(shape, i / tall),
      b = section(shape, (i + 1) / tall);
    if (a.some((n, side) => Math.abs(n - b[side]!) * (side < 2 ? w : d) > STEP))
      return LAYERS;
  }
  return tall;
}
/** Inscribed unit boxes [x0, y0, z0, x1, y1, z1], y in 0..1, for a solid of
 * w x h x d metres. */
export function layers(
  shape: LayeredShape,
  w: number,
  h: number,
  d: number,
): [number, number, number, number, number, number][] {
  const n = layerCount(shape, w, h, d);
  return Array.from({ length: n }, (_, i) => {
    const [x0, x1, z0, z1] = section(shape, (i + 1) / n);
    return [x0, i / n, z0, x1, (i + 1) / n, z1] as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
  }).filter(([x0, , z0, x1, , z1]) => x1 - x0 > 0.01 && z1 - z0 > 0.01);
}
