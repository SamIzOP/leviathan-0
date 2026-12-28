import type { Box, World } from './types';
/** Immutable XZ broadphase. Stable original indices preserve narrowphase ordering.
 * Queries run for every movement step and ray, so they allocate only their result. */
export function spatialWorld(
  floor: number,
  boxes: readonly Box[],
  cell = 8,
): World {
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, Math.floor(b.min.x / cell));
    z0 = Math.min(z0, Math.floor(b.min.z / cell));
    x1 = Math.max(x1, Math.floor(b.max.x / cell));
    z1 = Math.max(z1, Math.floor(b.max.z / cell));
  }
  // Cells are keyed row by row inside the bounds; queries are clamped to them.
  const rows = z1 - z0 + 1,
    grid = new Map<number, number[]>();
  boxes.forEach((b, index) => {
    for (
      let x = Math.floor(b.min.x / cell);
      x <= Math.floor(b.max.x / cell);
      x++
    )
      for (
        let z = Math.floor(b.min.z / cell);
        z <= Math.floor(b.max.z / cell);
        z++
      ) {
        const key = (x - x0) * rows + (z - z0),
          bucket = grid.get(key);
        if (bucket) bucket.push(index);
        else grid.set(key, [index]);
      }
  });
  // Scratch space: a box is already found when its mark equals this query's number.
  const marks = new Uint32Array(boxes.length),
    found = new Uint32Array(boxes.length);
  let mark = 0;
  return {
    floor,
    boxes,
    query(minX, minZ, maxX, maxZ) {
      if (++mark > 0xffffffff) {
        marks.fill(0);
        mark = 1;
      }
      let count = 0;
      const xEnd = Math.min(x1, Math.floor(maxX / cell)),
        zStart = Math.max(z0, Math.floor(minZ / cell)),
        zEnd = Math.min(z1, Math.floor(maxZ / cell));
      for (let x = Math.max(x0, Math.floor(minX / cell)); x <= xEnd; x++)
        for (let z = zStart; z <= zEnd; z++) {
          const bucket = grid.get((x - x0) * rows + (z - z0));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const index = bucket[i]!;
            if (marks[index] === mark) continue;
            marks[index] = mark;
            found[count++] = index;
          }
        }
      const order = found.subarray(0, count).sort(),
        result = new Array<Box>(count);
      for (let i = 0; i < count; i++) result[i] = boxes[order[i]!]!;
      return result;
    },
  };
}
