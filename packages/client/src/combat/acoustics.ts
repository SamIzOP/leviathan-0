import { raycastWorld, type Vec3, type World } from '@leviathan/shared';
import type { Space } from './synth';
const RAYS: Vec3[] = Array.from({ length: 8 }, (_, i) => ({
  x: Math.cos((i * Math.PI) / 4),
  y: 0,
  z: Math.sin((i * Math.PI) / 4),
}));
const UP = { x: 0, y: 1, z: 0 },
  FAR = 45,
  /** Rough volume in cubic metres above which a room booms like a foundry hall. */
  HALL = 11_000;
/** What kind of space a point is in, from nine short rays: how high the cover is
 * and how far the walls are. Works for every level without naming its rooms. */
export function spaceAt(world: World, eye: Vec3): Space {
  const roof = raycastWorld(world, eye, UP, FAR)?.distance ?? Infinity,
    walls = RAYS.map((d) => raycastWorld(world, eye, d, FAR)?.distance ?? FAR);
  // Width of the space along four lines through the listener.
  const spans = [0, 1, 2, 3]
      .map((i) => walls[i]! + walls[i + 4]!)
      .sort((a, b) => a - b),
    narrow = spans[0]!,
    long = spans[3]!;
  if (roof < FAR) {
    if (narrow < 5 && long > narrow * 2.2 && roof < 6) return 'passage';
    // Under a gantry or a canopy with open sides the street still answers.
    if (spans[1]! > 50) return 'street';
    return roof > 20 || narrow * long * roof > HALL ? 'hall' : 'room';
  }
  return narrow < 9 ? 'alley' : 'street';
}
