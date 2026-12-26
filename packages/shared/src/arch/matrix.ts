import type { Skin } from '../level';
/** Row-major 3 x 4 transform of a skin's unit shape (centred on the origin):
 * quarter turn, then heading (y), tilt (x) and roll (z), then size. */
export function skinMatrix(s: Skin): number[] {
  const { x: rx = 0, y: ry = 0, z: rz = 0 } = s.rotation ?? {},
    yaw = ry + (s.turn * Math.PI) / 2,
    cx = Math.cos(rx),
    sx = Math.sin(rx),
    cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cz = Math.cos(rz),
    sz = Math.sin(rz),
    { x: w, y: h, z: d } = s.size;
  return [
    (cy * cz + sy * sx * sz) * w,
    (-cy * sz + sy * sx * cz) * h,
    sy * cx * d,
    s.position.x,
    cx * sz * w,
    cx * cz * h,
    -sx * d,
    s.position.y,
    (-sy * cz + cy * sx * sz) * w,
    (sy * sz + cy * sx * cz) * h,
    cy * cx * d,
    s.position.z,
  ];
}
/** World-space bounds of a transformed unit cube. */
export function matrixBounds(m: number[]) {
  const half = [0, 1, 2].map(
      (r) =>
        (Math.abs(m[r * 4]!) +
          Math.abs(m[r * 4 + 1]!) +
          Math.abs(m[r * 4 + 2]!)) /
        2,
    ),
    at = (sign: number) => ({
      x: m[3]! + sign * half[0]!,
      y: m[7]! + sign * half[1]!,
      z: m[11]! + sign * half[2]!,
    });
  return { min: at(-1), max: at(1) };
}
