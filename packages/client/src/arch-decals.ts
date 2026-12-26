import * as T from 'three';
import { randomSeed } from '@leviathan/shared';
import { DECAL_TILES, type DecalTile } from '../../shared/src/arch/finishes';
import {
  canvas,
  clamp01,
  dataTexture,
  step01,
  type NoiseField,
} from './arch-surface';
type Ctx = CanvasRenderingContext2D;
type Rng = () => number;
/** [square root of brightness, warmth, roughness, opacity] of a stain. */
type Stain = [number, number, number, number];
interface TileInk {
  /** Drawn shapes: red and green channels are free masks. */
  ink?: (c: Ctx, s: number, rng: Rng) => void;
  at: (u: number, v: number, r: number, g: number) => Stain;
}
/** Decal recipes. v runs DOWN the tile here (0 = top edge). */
function decalInk(name: DecalTile, f: NoiseField): TileInk {
  const n = (u: number, v: number, k: number) => f.at(0, u * k, v * k),
    fine = (u: number, v: number, k: number) => f.at(1, u * k, v * k),
    // 1 in the middle, 0 before the tile border: no stain ends in a square.
    margin = (u: number, v: number, w = 0.12) =>
      step01(0, w, Math.min(u, 1 - u, v, 1 - v)),
    worn = (u: number, v: number, k: number) =>
      step01(0.24, 0.42, fine(u, v, k) * 0.6 + n(u, v, 0.8) * 0.4),
    paint =
      (warm: number, tone: number): TileInk['at'] =>
      (u, v, r) => {
        const a = r * worn(u + 0.13, v, 1.3) * (0.55 + 0.4 * n(u, v, 0.6));
        return [tone + (fine(u, v, 1.6) - 0.5) * 0.1, warm, 0.85, a * 0.85];
      },
    stroke =
      (draw: (c: Ctx, s: number) => void): TileInk['ink'] =>
      (c, s) => {
        c.strokeStyle = c.fillStyle = '#f00';
        c.lineWidth = s * 0.085;
        c.beginPath();
        draw(c, s);
        c.stroke();
      };
  switch (name) {
    case 'oilA':
    case 'oilB': {
      const b = name === 'oilB';
      return {
        at: (u, v) => {
          const x = (u - 0.5) * (b ? 1.5 : 1),
            y = v - 0.5,
            edge =
              0.2 +
              0.26 * n(u + (b ? 0.43 : 0), v, 0.42) +
              0.05 * (fine(u, v, 0.45) - 0.5),
            d = (edge - Math.hypot(x, y)) / 0.2,
            drops =
              step01(0.74, 0.9, fine(u, v + (b ? 0.6 : 0.2), 0.7)) *
              step01(-0.55, -0.05, d) *
              margin(u, v, 0.14),
            pool = step01(0, 0.42, d),
            rim = step01(-0.18, 0, d) * (1 - pool) * 0.35;
          return [
            0.1 + 0.05 * fine(u, v, 1),
            0.12,
            0.62 - 0.44 * pool,
            clamp01(Math.max(pool * 0.86, rim, drops * 0.7)) *
              margin(u, v, 0.06),
          ];
        },
      };
    }
    case 'damp':
      return {
        at: (u, v) => {
          const d =
              0.36 +
              (n(u, v, 0.6) - 0.5) * 0.24 -
              Math.hypot((u - 0.5) * 0.92, v - 0.5) * 0.92,
            body = step01(0, 0.1, d),
            line = Math.exp(-((d / 0.022) ** 2));
          return [
            0.2 - line * 0.04,
            -0.08,
            0.36,
            (body * 0.46 + line * 0.22) * margin(u, v, 0.08),
          ];
        },
      };
    case 'crack':
      return {
        ink: (c, s, rng) => {
          c.globalCompositeOperation = 'lighter';
          const walk = (
            x: number,
            y: number,
            a: number,
            l: number,
            w: number,
          ) => {
            const path = [[x, y]];
            while (l > 0) {
              const d = s * (0.02 + rng() * 0.05);
              a += (rng() - 0.5) * 1.1;
              x += Math.sin(a) * d;
              y += Math.cos(a) * d;
              a *= 0.86;
              l -= d;
              path.push([x, y]);
              if (w > s * 0.007 && rng() < 0.16)
                walk(x, y, a + (rng() < 0.5 ? -1.1 : 1.1), l * 0.45, w * 0.55);
            }
            for (const [color, k] of [
              ['#0f0', 4.5],
              ['#f00', 1],
            ] as const) {
              c.strokeStyle = color;
              path.forEach(([px, py], i) => {
                if (!i) return;
                c.lineWidth = Math.max(
                  0.8,
                  w * k * (1 - (i / path.length) * 0.7),
                );
                c.beginPath();
                c.moveTo(path[i - 1]![0]!, path[i - 1]![1]!);
                c.lineTo(px!, py!);
                c.stroke();
              });
            }
          };
          walk(s * 0.36, s * 0.05, 0.05, s * 0.95, s * 0.013);
          walk(s * 0.42, s * 0.4, -0.6, s * 0.5, s * 0.007);
        },
        at: (u, v, r, g) => {
          const chip = g * step01(0.4, 0.75, fine(u, v, 1.5));
          return [
            r > 0.4 ? 0.09 : 0.5,
            0.05,
            0.95,
            Math.max(r, chip * 0.42) * margin(u, v, 0.05),
          ];
        },
      };
    case 'streakA':
    case 'streakB':
    case 'rustStreak': {
      const rust = name === 'rustStreak',
        pale = name === 'streakB',
        at = rust ? 0.31 : pale ? 0.62 : 0;
      return {
        at: (u, v) => {
          const wob = u + (n(u, v, 0.7) - 0.5) * 0.02,
            column = f.at(2, wob * 0.42 + at, v * 0.05 + at),
            thin = f.at(2, wob * 1.1 + at, v * 0.12),
            reach = 0.2 + 0.85 * column,
            fall = clamp01(1 - v / reach),
            band = step01(rust ? 0.56 : 0.42, 0.86, column * 0.7 + thin * 0.3),
            head = Math.exp(-v * 9) * (rust ? 0.4 : 0.35),
            a =
              (band * fall ** 0.75 + head * step01(0.3, 0.7, thin)) *
              step01(0, 0.14, Math.min(u, 1 - u));
          return rust
            ? [0.27 - a * 0.07 + 0.05 * thin, 0.8, 0.95, clamp01(a) * 0.8]
            : pale
              ? [0.62, 0.02, 0.9, clamp01(a) * 0.4]
              : [0.13, 0, 0.6, clamp01(a) * 0.72];
        },
      };
    }
    case 'soot':
      return {
        at: (u, v) => {
          // Plume: dense at the source, widening and breaking up as it rises.
          const rise = 1 - v,
            wide = 0.16 + rise * 0.3 + (n(u, v, 0.8) - 0.5) * 0.24,
            body = 1 - step01(wide * 0.35, wide, Math.abs(u - 0.5)),
            lick = 0.7 + 0.4 * f.at(2, u * 0.35, rise * 0.1);
          return [
            0.09,
            0.04,
            0.98,
            clamp01(body * lick * (1 - rise) ** 0.7 * 1.05) *
              step01(0, 0.12, Math.min(u, 1 - u)) *
              step01(0, 0.03, 1 - v) *
              0.92,
          ];
        },
      };
    case 'scorch':
      return {
        at: (u, v) => {
          const r = Math.hypot(u - 0.5, v - 0.5) + (n(u, v, 0.9) - 0.5) * 0.16,
            burnt = 1 - step01(0.1, 0.24, r),
            blister = 1 - step01(0.2, 0.38, r),
            ash = Math.exp(-(((r - 0.27) / 0.045) ** 2)) * fine(u, v, 1.4);
          return [
            0.08 + 0.1 * (1 - burnt) + ash * 0.08,
            0.1 + (1 - burnt) * 0.3 - ash * 0.2,
            0.98,
            clamp01(burnt * 0.5 + blister * 0.42 + ash * 0.12) *
              margin(u, v, 0.1),
          ];
        },
      };
    case 'hazard':
      return {
        at: (u, v) => {
          const k = (u * 3.5 + v * 1.6) % 1,
            pale = step01(0, 0.03, k) * (1 - step01(0.5, 0.53, k)),
            scuff = worn(u, v, 1.1) * step01(0.1, 0.5, n(u + 0.3, v, 0.9)),
            border = step01(0, 0.03, Math.min(v, 1 - v));
          return [
            0.13 + pale * 0.44 + (fine(u, v, 1.5) - 0.5) * 0.08,
            0.1 + pale * 0.3,
            0.85,
            scuff * border * step01(0, 0.05, Math.min(u, 1 - u)) * 0.8,
          ];
        },
      };
    case 'spall':
      return {
        ink: (c, s) => {
          c.strokeStyle = '#f00';
          c.lineWidth = s * 0.026;
          for (const x of [0.36, 0.52, 0.67]) {
            c.beginPath();
            c.moveTo(s * x, s * 0.12);
            c.quadraticCurveTo(
              s * (x + 0.02),
              s * 0.5,
              s * (x - 0.01),
              s * 0.9,
            );
            c.stroke();
          }
          c.strokeStyle = '#0f0';
          for (const y of [0.4, 0.62]) {
            c.beginPath();
            c.moveTo(s * 0.12, s * y);
            c.lineTo(s * 0.9, s * (y + 0.01));
            c.stroke();
          }
        },
        at: (u, v, r, g) => {
          const at = (a: number, b: number) =>
              0.3 +
              (n(a, b, 0.7) - 0.5) * 0.3 +
              (fine(a, b, 0.5) - 0.5) * 0.09 -
              Math.hypot((a - 0.5) * 0.95, b - 0.5),
            d = at(u, v),
            inside = step01(0, 0.012, d),
            // The broken lip shades the top of the hole and lights its foot.
            lip = Math.max(
              -0.45,
              step01(0, 0.055, d) - step01(0, 0.055, at(u, v - 0.04)),
            ),
            stone = step01(0.3, 0.8, f.at(3, u * 2.6, v * 2.6)),
            tone = fine(u, v, 1.3),
            bar = Math.max(r, g) * step01(0.03, 0.06, d),
            halo = step01(-0.05, 0, d) * (1 - inside);
          if (bar > 0.4) return [0.25 + 0.1 * fine(u, v, 2), 0.95, 0.95, 1];
          return [
            clamp01(
              (0.2 + stone * (0.05 + tone * 0.13)) * (1 - lip * 0.7) +
                halo * 0.06,
            ),
            0.1,
            1,
            inside * 0.96 + halo * 0.35,
          ];
        },
      };
    case 'arrow':
      return {
        ink: stroke((c, s) => {
          c.moveTo(s * 0.12, s * 0.5);
          c.lineTo(s * 0.8, s * 0.5);
          c.moveTo(s * 0.54, s * 0.22);
          c.lineTo(s * 0.86, s * 0.5);
          c.lineTo(s * 0.54, s * 0.78);
        }),
        at: paint(0.06, 0.6),
      };
    case 'cross':
      return {
        ink: stroke((c, s) => {
          c.moveTo(s * 0.14, s * 0.14);
          c.lineTo(s * 0.86, s * 0.86);
          c.moveTo(s * 0.86, s * 0.14);
          c.lineTo(s * 0.14, s * 0.86);
        }),
        at: paint(0.06, 0.6),
      };
    case 'ring':
      return {
        ink: stroke((c, s) => c.arc(s / 2, s / 2, s * 0.39, 0, Math.PI * 2)),
        at: paint(0.04, 0.58),
      };
    case 'grille':
      return {
        ink: (c, s) => {
          c.fillStyle = '#f00';
          c.fillRect(s * 0.09, s * 0.09, s * 0.82, s * 0.82);
          c.globalCompositeOperation = 'lighter';
          c.fillStyle = '#0f0';
          for (const x of [0.15, 0.53])
            for (let i = 0; i < 9; i++)
              c.fillRect(s * x, s * (0.15 + i * 0.079), s * 0.32, s * 0.045);
        },
        at: (u, v, r, g) => {
          const lit = step01(0.08, 0.1, v) * (1 - step01(0.1, 0.115, v)),
            slot = step01(0.4, 0.6, g),
            dirt = margin(u, v, 0.1) * (0.25 + 0.5 * n(u, v, 1));
          return [
            (0.27 + fine(u, v, 2) * 0.1 + lit * 0.2) * (1 - slot * 0.82),
            0.25 * step01(0.5, 0.9, n(u, v, 1.6)),
            0.6 + slot * 0.4,
            Math.max(r > 0.5 ? 1 : 0, dirt * 0.7),
          ];
        },
      };
    case 'bills':
      return {
        ink: (c, s, rng) => {
          for (let i = 0; i < 7; i++) {
            const w = s * (0.12 + rng() * 0.05),
              h = w * (1.35 + rng() * 0.25);
            c.save();
            c.translate(
              s * (0.2 + (i % 3) * 0.3 + (rng() - 0.5) * 0.06),
              s * (0.24 + Math.floor(i / 3) * 0.27 + (rng() - 0.5) * 0.06),
            );
            c.rotate((rng() - 0.5) * 0.16);
            c.fillStyle = `rgb(${190 + rng() * 65},0,0)`;
            c.beginPath();
            c.moveTo(-w, -h);
            c.lineTo(w * (0.5 + rng() * 0.5), -h);
            c.lineTo(w, -h * (0.4 + rng() * 0.6));
            c.lineTo(w * (0.8 + rng() * 0.2), h * (0.4 + rng() * 0.6));
            c.lineTo(-w * rng(), h);
            c.lineTo(-w, h * (0.5 + rng() * 0.5));
            c.fill();
            c.globalCompositeOperation = 'lighter';
            c.fillStyle = '#0f0';
            c.fillRect(-w * 0.72, -h * 0.76, w * 1.3, h * 0.34);
            for (let l = 0; l < 6; l++)
              c.fillRect(
                -w * 0.72,
                h * (-0.22 + l * 0.15),
                w * (0.7 + rng() * 0.6),
                h * 0.055,
              );
            c.restore();
          }
        },
        at: (u, v, r, g) => {
          const torn = step01(
            0.16,
            0.3,
            n(u, v, 1.4) * 0.7 + fine(u, v, 0.8) * 0.3,
          );
          return [
            0.36 + r * 0.22 - (g > 0.5 ? 0.24 : 0) - 0.12 * n(u, v, 0.7),
            0.22,
            0.95,
            (r > 0.3 ? 1 : 0) * torn * 0.94,
          ];
        },
      };
  }
}
/** 4 x 4 transparent stains, cracks and faded markings:
 * R square root of brightness, G hue, B roughness, A opacity. */
export function drawDecals(
  size: number,
  seed: number,
  field: NoiseField,
): T.DataTexture {
  const s = size / 4,
    out = new Uint8Array(size * size * 4);
  DECAL_TILES.forEach((name, i) => {
    const { ink, at } = decalInk(name, field);
    let mask: Uint8ClampedArray | undefined;
    if (ink) {
      const c = canvas(s).getContext('2d')!;
      ink(c, s, randomSeed(seed + 977 + i * 131));
      mask = c.getImageData(0, 0, s, s).data;
    }
    const x0 = (i % 4) * s,
      y0 = Math.floor(i / 4) * s;
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const m = (y * s + x) * 4,
          [l, warm, rough, a] = at(
            (x + 0.5) / s,
            (y + 0.5) / s,
            mask ? (mask[m]! * mask[m + 3]!) / 65025 : 0,
            mask ? (mask[m + 1]! * mask[m + 3]!) / 65025 : 0,
          ),
          p = ((size - 1 - y0 - y) * size + x0 + x) * 4;
        out[p] = clamp01(l) * 255;
        out[p + 1] = clamp01(0.5 + warm * 0.5) * 255;
        out[p + 2] = clamp01(rough) * 255;
        out[p + 3] = clamp01(a) * 255;
      }
  });
  return dataTexture(out, size, size, T.RGBAFormat, false);
}
