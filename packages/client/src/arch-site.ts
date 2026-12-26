import * as T from 'three';
import type { Level, Vec3 } from '@leviathan/shared';
import { matrixBounds, skinMatrix } from '../../shared/src/arch/matrix';
import { dataTexture } from './arch-surface';
/** Metres of route distance the map can hold. */
const ROUTE_REACH = 8;
/** Height at which bulk counts as fully enclosing. */
const TALL = 18;
const ROUND = /^(cylinder|dome|cone|ball|frustum|ring)/;
export interface SiteMap {
  texture: T.DataTexture;
  /** min x, min z, 1 / width, 1 / depth */
  rect: T.Vector4;
}
/** Three passes of a box blur, close enough to a Gaussian. */
function blur(a: Float32Array, n: number, radius: number) {
  const pass = (from: Float32Array, step: number, line: number) => {
    const to = new Float32Array(from.length),
      k = 1 / (radius * 2 + 1);
    for (let j = 0; j < n; j++) {
      const at = (i: number) =>
        from[j * line + Math.min(n - 1, Math.max(0, i)) * step]!;
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += at(i);
      for (let i = 0; i < n; i++) {
        to[j * line + i * step] = sum * k;
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
    return to;
  };
  let out = a;
  for (let i = 0; i < 3; i++) out = pass(pass(out, 1, n), n, 1);
  return out;
}
/** Top-down picture of the level that grounds every surface in one read:
 * R bulk standing within about a metre, G enclosure by tall masses,
 * B distance to the nearest route, A cover overhead (1 / (1 + height / 4)). */
export function bakeSite(level: Level, n: number): SiteMap {
  const boxes = level.zones.flatMap((z) => (z.bounds ? [z.bounds] : [])),
    x0 = Math.min(...boxes.map((b) => b.min.x)),
    x1 = Math.max(...boxes.map((b) => b.max.x)),
    z0 = Math.min(...boxes.map((b) => b.min.z)),
    z1 = Math.max(...boxes.map((b) => b.max.z)),
    kx = n / (x1 - x0),
    kz = n / (z1 - z0),
    near = new Float32Array(n * n),
    tall = new Float32Array(n * n),
    cover = new Float32Array(n * n),
    route = new Float32Array(n * n).fill(1);
  const each = (
    min: { x: number; z: number },
    max: { x: number; z: number },
    grow: number,
    f: (i: number, x: number, z: number) => void,
  ) => {
    const lo = (v: number) => Math.max(0, Math.ceil(v - 0.5)),
      hi = (v: number) => Math.min(n - 1, Math.floor(v - 0.5));
    for (
      let j = lo((min.z - grow - z0) * kz);
      j <= hi((max.z + grow - z0) * kz);
      j++
    )
      for (
        let i = lo((min.x - grow - x0) * kx);
        i <= hi((max.x + grow - x0) * kx);
        i++
      )
        f(j * n + i, x0 + (i + 0.5) / kx, z0 + (j + 0.5) / kz);
  };
  const put = (min: Vec3, max: Vec3, round: boolean) => {
    const cx = (min.x + max.x) / 2,
      cz = (min.z + max.z) / 2,
      rx = (max.x - min.x) / 2,
      rz = (max.z - min.z) / 2,
      hit = (x: number, z: number) =>
        !round || ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1;
    if (min.y < 1.2) {
      // Thin walls would fall between texels: grow them to half a texel.
      const bulk = Math.min(1, Math.max(0, max.y) / 1.2);
      each(min, max, Math.max(0, 0.6 / kx - Math.min(rx, rz)), (i, x, z) => {
        if (!hit(x, z)) return;
        near[i] = Math.max(near[i]!, bulk);
        tall[i] = Math.max(tall[i]!, Math.min(1, max.y / TALL));
      });
    } else if (rx * rz > 0.35)
      each(min, max, 0.7 / kx, (i, x, z) => {
        if (hit(x, z)) cover[i] = Math.max(cover[i]!, 1 / (1 + min.y / 4));
      });
  };
  for (const s of level.solids ?? []) {
    if (/^(ground|sunken)-/.test(s.id)) continue;
    const { position: p, size: d } = s;
    put(
      { x: p.x - d.x / 2, y: p.y - d.y / 2, z: p.z - d.z / 2 },
      { x: p.x + d.x / 2, y: p.y + d.y / 2, z: p.z + d.z / 2 },
      ROUND.test(s.shape),
    );
  }
  for (const s of level.skins ?? []) {
    if (
      /^(window|decal|text)$/.test(s.finish) ||
      s.rotation?.x ||
      s.rotation?.z
    )
      continue;
    const { min, max } = matrixBounds(skinMatrix(s));
    put(min, max, ROUND.test(s.shape));
  }
  for (const r of level.routes ?? [])
    r.points.forEach((b, i) => {
      if (!i) return;
      const a = r.points[i - 1]!,
        dx = b.x - a.x,
        dz = b.z - a.z,
        l = dx * dx + dz * dz || 1;
      each(
        { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) },
        { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) },
        ROUTE_REACH,
        (k, x, z) => {
          const t = Math.min(
            1,
            Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / l),
          );
          route[k] = Math.min(
            route[k]!,
            Math.hypot(x - a.x - dx * t, z - a.z - dz * t) / ROUTE_REACH,
          );
        },
      );
    });
  const contact = blur(near, n, Math.max(1, Math.round(0.45 * kx))),
    enclosure = blur(tall, n, Math.round(5 * kx)),
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = contact[i]! * 255;
    data[i * 4 + 1] = enclosure[i]! * 255;
    data[i * 4 + 2] = route[i]! * 255;
    data[i * 4 + 3] = cover[i]! * 255;
  }
  return {
    texture: dataTexture(data, n, n, T.RGBAFormat, false, false),
    rect: new T.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)),
  };
}
