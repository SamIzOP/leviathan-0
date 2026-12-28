import type { Vec3 } from '@leviathan/shared';
interface Extent {
  min: Vec3;
  max: Vec3;
}
/** Boxes that hide things: the strongest few for one eye position. */
const STRONGEST = 32;
/** Beyond this a wall may itself be distance culled, so it hides nothing. */
const REACH = 160;
/** A box shows at most three faces and six silhouette edges. */
const PLANES = 9;
/** Finds what is wholly hidden behind one large opaque box of the level, such as
 * the 25 m walls between districts. Exact for the eye it was given, so nothing
 * can pop: a part becomes drawable in the very frame its first corner clears
 * the wall. Anything only hidden by several boxes together stays drawn. */
export class Occluders {
  /** minX minY minZ maxX maxY maxZ of every candidate. */
  private boxes: Float64Array;
  private planes = new Float64Array(STRONGEST * PLANES * 4);
  /** Planes used by each chosen box. */
  private counts = new Uint8Array(STRONGEST);
  private chosen = new Int32Array(STRONGEST);
  private weights = new Float64Array(STRONGEST);
  private used = 0;
  private eye = [NaN, NaN, NaN];
  private floor = -Infinity;
  /** The box being turned into planes, cut at the floor. */
  private box = new Float64Array(6);
  constructor(boxes: readonly { position: Vec3; size: Vec3 }[]) {
    const large = boxes.filter(
      ({ size }) => size.y > 3 && Math.max(size.x, size.z) > 5,
    );
    this.boxes = new Float64Array(
      large.flatMap(({ position: p, size: s }) => [
        p.x - s.x / 2,
        p.y - s.y / 2,
        p.z - s.z / 2,
        p.x + s.x / 2,
        p.y + s.y / 2,
        p.z + s.z / 2,
      ]),
    );
  }
  /** Prepare for one eye position; free when it has not moved. Parts of a box
   * below `floor` hide nothing: a mirror image is clipped there. */
  look({ x, y, z }: Vec3, floor = -Infinity) {
    const e = this.eye,
      b = this.boxes;
    if (e[0] === x && e[1] === y && e[2] === z && this.floor === floor) return;
    this.floor = floor;
    e[0] = x;
    e[1] = y;
    e[2] = z;
    let used = 0;
    for (let i = 0; i < b.length; i += 6) {
      const dx = Math.max(b[i]! - x, 0, x - b[i + 3]!),
        dy = Math.max(b[i + 1]! - y, 0, y - b[i + 4]!),
        dz = Math.max(b[i + 2]! - z, 0, z - b[i + 5]!),
        d2 = dx * dx + dy * dy + dz * dz;
      if (d2 === 0 || d2 > REACH * REACH || b[i + 4]! <= floor) continue;
      const weight =
        ((b[i + 4]! - b[i + 1]!) *
          Math.max(b[i + 3]! - b[i]!, b[i + 5]! - b[i + 2]!)) /
        (d2 + 1);
      if (used === STRONGEST && weight <= this.weights[used - 1]!) continue;
      let at = used < STRONGEST ? used++ : used - 1;
      for (; at > 0 && this.weights[at - 1]! < weight; at--) {
        this.weights[at] = this.weights[at - 1]!;
        this.chosen[at] = this.chosen[at - 1]!;
      }
      this.weights[at] = weight;
      this.chosen[at] = i;
    }
    this.used = used;
    for (let n = 0; n < used; n++) this.shadow(n, this.chosen[n]!);
  }
  /** Planes that enclose everything box `i` hides, facing inwards. */
  private shadow(n: number, i: number) {
    const b = this.box,
      e = this.eye,
      out = this.planes;
    for (let j = 0; j < 6; j++) b[j] = this.boxes[i + j]!;
    b[1] = Math.max(b[1]!, this.floor);
    let k = n * PLANES * 4,
      count = 0;
    /** -1 or 1 when the eye sees the box's low or high face of an axis. */
    const seen = (axis: number) =>
      e[axis]! < b[axis]! ? -1 : e[axis]! > b[axis + 3]! ? 1 : 0;
    for (let a = 0; a < 3; a++) {
      const s = seen(a);
      if (!s) continue;
      out[k] = out[k + 1] = out[k + 2] = 0;
      out[k + a] = -s;
      out[k + 3] = s * b[a + (s > 0 ? 3 : 0)]!;
      k += 4;
      count++;
    }
    // The outline runs along edges between a face the eye sees and one it does not.
    for (let c = 0; c < 3; c++) {
      const a = (c + 1) % 3,
        d = (c + 2) % 3,
        sa = seen(a),
        sd = seen(d);
      for (let u = -1; u < 2; u += 2)
        for (let v = -1; v < 2; v += 2) {
          if ((u === sa) === (v === sd)) continue;
          // Plane through the eye and this edge, which runs along axis c.
          const pa = b[a + (u > 0 ? 3 : 0)]! - e[a]!,
            pd = b[d + (v > 0 ? 3 : 0)]! - e[d]!,
            ca = (b[a]! + b[a + 3]!) / 2 - e[a]!,
            cd = (b[d]! + b[d + 3]!) / 2 - e[d]!,
            flip = pd * ca - pa * cd < 0 ? -1 : 1;
          out[k + c] = 0;
          out[k + a] = pd * flip;
          out[k + d] = -pa * flip;
          out[k + 3] = -(pd * e[a]! - pa * e[d]!) * flip;
          k += 4;
          count++;
        }
    }
    this.counts[n] = count;
  }
  hides({ min, max }: Extent) {
    const p = this.planes;
    for (let n = 0; n < this.used; n++) {
      let k = n * PLANES * 4;
      const end = k + this.counts[n]! * 4;
      for (; k < end; k += 4)
        if (
          p[k]! * (p[k]! > 0 ? min.x : max.x) +
            p[k + 1]! * (p[k + 1]! > 0 ? min.y : max.y) +
            p[k + 2]! * (p[k + 2]! > 0 ? min.z : max.z) +
            p[k + 3]! <
          0
        )
          break;
      if (k === end) return true;
    }
    return false;
  }
}
