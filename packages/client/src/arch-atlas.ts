import { randomSeed } from '@leviathan/shared';
import {
  DECAL_TILES,
  WINDOW_TILES,
  type DecalTile,
  type WindowTile,
} from '../../shared/src/arch/finishes';
import {
  canvas,
  lattice,
  step01,
  type NoiseField,
  type SurfaceMaps,
} from './arch-surface';
/** Tile layout of the facade atlases, and the windows. Like arch-decals.ts and
 * arch-lettering.ts it draws on canvas, so it needs no assets folder. */
type Ctx = CanvasRenderingContext2D;
type Rng = () => number;
export type UvRect = [number, number, number, number];
/** Windows fill two array slices so tall and wide openings both keep about
 * 1 cm per texel: 4 x 2 upright tiles and 2 x 4 lying ones. */
const WINDOW_SLICES = {
  tall: {
    cols: 4,
    rows: 2,
    tiles: [
      'sash',
      'sashBroken',
      'sashBoarded',
      'pair',
      'pairBoarded',
      'bricked',
      'plankDoor',
      'steelDoor',
    ],
  },
  wide: {
    cols: 2,
    rows: 4,
    tiles: [
      'grid',
      'gridBroken',
      'gridLit',
      'ribbon',
      'skylight',
      'louvre',
      'shutter',
      'void',
    ],
  },
} as const satisfies Record<
  string,
  { cols: number; rows: number; tiles: readonly WindowTile[] }
>;
type WindowSlice = keyof typeof WINDOW_SLICES;
/** UV rectangle of a tile, inset against mip bleeding; v runs upwards. */
function tileRect(index: number, cols: number, rows: number): UvRect {
  const inset = 0.004,
    x = index % cols,
    y = Math.floor(index / cols);
  return [
    x / cols + inset,
    1 - (y + 1) / rows + inset,
    (x + 1) / cols - inset,
    1 - y / rows - inset,
  ];
}
export function windowTile(name: string): { slice: WindowSlice; uv: UvRect } {
  for (const slice of ['tall', 'wide'] as const) {
    const { cols, rows, tiles } = WINDOW_SLICES[slice],
      i = (tiles as readonly string[]).indexOf(name);
    if (i >= 0) return { slice, uv: tileRect(i, cols, rows) };
  }
  throw new Error(`Unknown window tile ${name} (${WINDOW_TILES.join(', ')})`);
}
export const decalUv = (name: string): UvRect =>
  tileRect(Math.max(0, DECAL_TILES.indexOf(name as DecalTile)), 4, 4);
/** Colour and height drawn together, so relief always matches the picture. */
class Sheet {
  constructor(
    readonly c: Ctx,
    readonly z: Ctx,
  ) {}
  each(f: (c: Ctx) => void) {
    f(this.c);
    f(this.z);
  }
  rect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | CanvasGradient,
    height?: number,
  ) {
    this.c.fillStyle = color;
    this.c.fillRect(x, y, w, h);
    if (height === undefined) return;
    const q = Math.round(height * 255);
    this.z.fillStyle = `rgb(${q},${q},${q})`;
    this.z.fillRect(x, y, w, h);
  }
  /** Raised bar: lit along the top, shadowed underneath. */
  bar(x: number, y: number, w: number, h: number, tone: number, height = 0.8) {
    const r = Math.min(w, h),
      e = Math.max(1, r * 0.22);
    this.rect(x, y, w, h, rgb(tone, 0.03), height);
    this.rect(x, y, w, e, rgb(tone * 1.45, 0));
    this.rect(x, y + h - e, w, e, rgb(tone * 0.5, 0.1));
  }
}
const rgb = (q: number, warm = 0, alpha = 1) =>
  `rgba(${Math.round(q * (1 + warm))},${Math.round(q)},${Math.round(q * (1 - warm * 1.2))},${alpha})`;
/** Unlit factory interior behind glass: a far window wall, a truss, a column. */
function interior(s: Sheet, w: number, h: number, rng: Rng) {
  const g = s.c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgb(5,8,11)');
  g.addColorStop(0.5, 'rgb(12,19,25)');
  g.addColorStop(1, 'rgb(8,12,16)');
  s.rect(0, 0, w, h, g, 0.25);
  s.c.save();
  s.c.filter = `blur(${Math.max(1, w * 0.012)}px)`;
  s.c.fillStyle = 'rgba(58,82,98,.34)';
  const n = 2 + Math.floor(rng() * 2),
    shift = rng() * 0.12;
  for (let i = 0; i < n; i++)
    s.c.fillRect(w * (shift + (i + 0.2) / n), h * 0.34, (w * 0.5) / n, h * 0.3);
  s.c.strokeStyle = 'rgba(0,0,0,.8)';
  s.c.lineWidth = w * 0.03;
  s.c.beginPath();
  s.c.moveTo(0, h * 0.24);
  s.c.lineTo(w, h * (0.2 + rng() * 0.1));
  s.c.moveTo(w * (0.3 + rng() * 0.4), 0);
  s.c.lineTo(w * (0.3 + rng() * 0.4), h);
  s.c.stroke();
  s.c.restore();
}
interface PaneLook {
  broken: number;
  /** Panes replaced with tin, ply or paint. */
  patched: number;
  lit?: number;
  /** Transom after this many rows, 0 = none. */
  transom?: number;
}
/** Steel sash: thin rusted bars, a heavy frame, every pane its own history. */
function panes(
  s: Sheet,
  w: number,
  h: number,
  cols: number,
  rows: number,
  rng: Rng,
  look: PaneLook,
) {
  interior(s, w, h, rng);
  const frame = Math.min(w, h) * 0.035,
    pw = (w - frame * 2) / cols,
    ph = (h - frame * 2) / rows,
    bar = Math.max(2, Math.min(pw, ph) * 0.09),
    depth = bar * 1.7;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const px = frame + x * pw,
        py = frame + y * ph,
        roll = rng(),
        film = 0.1 + rng() * 0.34;
      if (roll < look.broken) {
        // Empty or jagged: black behind, a pale fracture edge on what is left.
        s.rect(px, py, pw, ph, 'rgba(3,3,3,.82)', 0.1);
        if (roll < look.broken * 0.45) continue;
        const flip = rng() < 0.5,
          at = (u: number, v: number): [number, number] => [
            px + (flip ? 1 - u : u) * pw,
            py + (rng() < 0.4 && v > 0.9 ? 1 : v) * ph,
          ],
          shard: [number, number][] = [
            at(0, 0),
            at(0.35 + rng() * 0.6, 0),
            at(0.2 + rng() * 0.25, 0.15 + rng() * 0.2),
            at(0.25 + rng() * 0.3, 0.4 + rng() * 0.15),
            at(0.06, 0.55 + rng() * 0.2),
            at(0.12 + rng() * 0.2, 1),
            at(0, 1),
          ];
        s.each((c) => {
          c.beginPath();
          shard.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
          c.closePath();
          c.fillStyle = c === s.z ? 'rgb(100,100,100)' : 'rgb(38,52,62)';
          c.fill();
        });
        s.c.strokeStyle = 'rgba(120,138,146,.55)';
        s.c.lineWidth = Math.max(1, bar * 0.18);
        s.c.stroke();
        continue;
      }
      if (roll > 1 - look.patched) {
        const kind = rng(),
          q = kind < 0.4 ? 52 : kind < 0.75 ? 66 : 30;
        s.rect(
          px,
          py,
          pw,
          ph,
          rgb(q + rng() * 14, kind < 0.4 ? 0.16 : 0.04),
          0.55,
        );
        for (let i = 0; i < 4; i++)
          s.rect(
            px + rng() * pw,
            py,
            pw * 0.06,
            ph * (0.3 + rng() * 0.7),
            rgb(28, 0.3, 0.25),
          );
        continue;
      }
      // Intact pane: thin film of dirt over the dark room, slightly tilted.
      const lit = !!look.lit && rng() < look.lit,
        g = s.c.createLinearGradient(0, py, 0, py + ph);
      g.addColorStop(0, lit ? 'rgba(96,92,78,.5)' : `rgba(44,62,74,${film})`);
      g.addColorStop(
        1,
        lit ? 'rgba(120,112,90,.62)' : `rgba(70,90,102,${film + 0.16})`,
      );
      s.rect(px, py, pw, ph, g);
      const tilt = s.z.createLinearGradient(px, py, px + pw, py + ph),
        lean = (rng() - 0.5) * 0.24;
      for (const [k, q] of [
        [0, 0.35 - lean],
        [1, 0.35 + lean],
      ] as const) {
        const v = Math.round(q * 255);
        tilt.addColorStop(k, `rgb(${v},${v},${v})`);
      }
      s.z.fillStyle = tilt;
      s.z.fillRect(px, py, pw, ph);
      // Dirt lodges in the lower corners where rain never washes.
      for (const cx of [px, px + pw]) {
        const r = Math.min(pw, ph) * (0.35 + rng() * 0.4),
          d = s.c.createRadialGradient(cx, py + ph, 0, cx, py + ph, r);
        d.addColorStop(0, `rgba(74,68,56,${0.35 + rng() * 0.4})`);
        d.addColorStop(1, 'rgba(74,68,56,0)');
        s.c.fillStyle = d;
        s.c.fillRect(px, py, pw, ph);
      }
      if (rng() < 0.1) {
        s.c.strokeStyle = 'rgba(128,146,152,.5)';
        s.c.lineWidth = Math.max(1, bar * 0.14);
        s.c.beginPath();
        s.c.moveTo(px + pw * rng(), py);
        s.c.lineTo(px + pw * (0.3 + rng() * 0.4), py + ph * 0.5);
        s.c.lineTo(px + pw * rng(), py + ph);
        s.c.stroke();
      }
    }
  // Bars cast into the reveal of each pane, then stand proud of the glass.
  for (let y = 0; y < rows; y++) {
    const py = frame + y * ph,
      g = s.c.createLinearGradient(0, py, 0, py + depth * 1.6);
    g.addColorStop(0, 'rgba(0,0,0,.8)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    s.rect(frame, py, w - frame * 2, depth * 1.6, g);
  }
  for (let x = 0; x < cols; x++)
    s.rect(frame + x * pw, frame, depth, h - frame * 2, 'rgba(0,0,0,.4)');
  for (let x = 1; x < cols; x++)
    s.bar(frame + x * pw - bar / 2, frame, bar, h - frame * 2, 74 + rng() * 14);
  for (let y = 1; y < rows; y++) {
    const k = look.transom && y % look.transom === 0 ? 2 : 1;
    s.bar(
      frame,
      frame + y * ph - (bar * k) / 2,
      w - frame * 2,
      bar * k,
      80 + rng() * 14,
      0.8 + k * 0.05,
    );
  }
  s.bar(0, 0, w, frame, 66, 0.95);
  s.bar(0, 0, frame, h, 70, 0.95);
  s.bar(w - frame, 0, frame, h, 70, 0.95);
  s.bar(0, h - frame, w, frame, 88, 0.95);
  // Rust weeps from the bar crossings.
  for (let i = 0; i < cols * rows * 0.8; i++) {
    const x = frame + Math.round(rng() * cols) * pw,
      y = frame + Math.floor(rng() * rows) * ph,
      l = ph * (0.3 + rng() * 0.9),
      g = s.c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(92,54,32,.6)');
    g.addColorStop(1, 'rgba(92,54,32,0)');
    s.rect(x - bar * 0.4, y, bar * (0.5 + rng() * 0.7), l, g);
  }
}
/** Weathered boards nailed across an opening, one hanging or missing. */
function boards(s: Sheet, w: number, h: number, rng: Rng, n: number) {
  const gone = Math.floor(rng() * n);
  for (let i = 0; i < n; i++) {
    if (i === gone) continue;
    const q = 52 + rng() * 34,
      t = (h / n) * (0.74 + rng() * 0.2),
      lean = (rng() - 0.5) * (i === (gone + 1) % n ? 0.22 : 0.05);
    s.each((c) => {
      c.save();
      c.translate(w / 2, ((i + 0.5) * h) / n);
      c.rotate(lean);
    });
    s.c.shadowColor = 'rgba(0,0,0,.9)';
    s.c.shadowBlur = h * 0.012;
    s.c.shadowOffsetY = h * 0.012;
    s.rect(-w * 0.5, -t / 2, w, t, rgb(q, 0.13), 0.95);
    s.c.shadowColor = 'transparent';
    for (let k = 0; k < 9; k++)
      s.rect(
        -w * 0.5,
        -t / 2 + rng() * t,
        w,
        Math.max(1, t * 0.03),
        rgb(k % 2 ? 24 : 96, 0.1, 0.25),
      );
    s.rect(-w * 0.5, -t / 2, w, Math.max(1, t * 0.05), rgb(q * 1.5, 0.08));
    for (const x of [-0.44, 0.41])
      s.rect(w * x, -t * 0.12, w * 0.022, w * 0.022, 'rgb(34,24,18)', 0.99);
    s.each((c) => c.restore());
  }
}
function slats(s: Sheet, w: number, h: number, n: number) {
  const t = h / n;
  for (let i = 0; i < n; i++) {
    const y = i * t;
    const q = 72 + lattice(i, 1) * 12,
      g = s.c.createLinearGradient(0, y, 0, y + t),
      z = s.z.createLinearGradient(0, y, 0, y + t);
    g.addColorStop(0, rgb(q * 1.25, 0));
    g.addColorStop(0.55, rgb(q * 0.8, 0.02));
    g.addColorStop(0.8, rgb(q * 0.3, 0));
    g.addColorStop(1, 'rgb(8,9,10)');
    z.addColorStop(0, 'rgb(150,150,150)');
    z.addColorStop(0.7, 'rgb(220,220,220)');
    z.addColorStop(1, 'rgb(40,40,40)');
    s.rect(0, y, w, t, g);
    s.z.fillStyle = z;
    s.z.fillRect(0, y, w, t);
  }
}
function drawWindow(
  name: WindowTile,
  s: Sheet,
  w: number,
  h: number,
  rng: Rng,
) {
  const look = (broken: number, patched: number, more = {}): PaneLook => ({
    broken,
    patched,
    ...more,
  });
  switch (name) {
    case 'sash':
      return panes(s, w, h, 4, 8, rng, look(0.07, 0.07, { transom: 3 }));
    case 'sashBroken':
      return panes(s, w, h, 4, 8, rng, look(0.4, 0.08, { transom: 3 }));
    case 'sashBoarded':
      panes(s, w, h, 4, 8, rng, look(0.55, 0.05, { transom: 3 }));
      return boards(s, w, h, rng, 6);
    case 'pair':
      panes(s, w, h, 2, 4, rng, look(0.05, 0.05, { transom: 2 }));
      return s.bar(w / 2 - w * 0.03, 0, w * 0.06, h, 62, 0.95);
    case 'pairBoarded':
      panes(s, w, h, 2, 4, rng, look(0.6, 0, { transom: 2 }));
      return boards(s, w, h, rng, 5);
    case 'grid':
      return panes(s, w, h, 9, 5, rng, look(0.08, 0.08, { transom: 2 }));
    case 'gridBroken':
      return panes(s, w, h, 9, 5, rng, look(0.4, 0.07, { transom: 2 }));
    case 'gridLit':
      return panes(s, w, h, 9, 5, rng, look(0.1, 0.08, { lit: 0.14 }));
    case 'ribbon':
      return panes(s, w, h, 8, 2, rng, look(0.14, 0.12));
    case 'skylight':
      return panes(s, w, h, 9, 2, rng, look(0.16, 0.2));
    case 'louvre':
      slats(s, w, h, 13);
      // Each bay has lost its own few blades.
      for (let i = 0; i < 39; i++)
        if (lattice(i, 23) < 0.13)
          s.rect(
            (w * (i % 3)) / 3,
            (h * Math.floor(i / 3)) / 13,
            w / 3,
            h / 13,
            'rgb(5,5,6)',
            0.05,
          );
      for (const x of [0, 0.32, 0.65, 0.97])
        s.bar(w * x, 0, w * 0.03, h, 54, 0.95);
      s.bar(0, 0, w, h * 0.04, 54, 0.95);
      return s.bar(0, h * 0.96, w, h * 0.04, 54, 0.95);
    case 'shutter':
      slats(s, w, h, 26);
      s.bar(0, 0, w * 0.035, h, 40, 0.95);
      s.bar(w * 0.965, 0, w * 0.035, h, 40, 0.95);
      s.bar(0, h * 0.93, w, h * 0.07, 48, 0.95);
      return s.bar(w * 0.44, h * 0.87, w * 0.12, h * 0.04, 78, 0.98);
    case 'bricked': {
      s.rect(0, 0, w, h, rgb(44, 0.05), 0.4);
      const rows = 22;
      for (let y = 0; y < rows; y++)
        for (let x = -1; x < 5; x++) {
          const q = 56 + rng() * 36;
          s.rect(
            ((x + (y % 2) / 2) * w) / 4.5 + 2 + rng() * 2,
            (y * h) / rows + 1 + rng(),
            w / 4.5 - 4,
            h / rows - 3,
            rgb(q, 0.05 + rng() * 0.14),
            0.7 + rng() * 0.12,
          );
        }
      return;
    }
    case 'plankDoor':
      s.rect(0, 0, w, h, 'rgb(6,6,6)', 0.05);
      for (let x = 0; x < 7; x++) {
        const q = 44 + rng() * 26,
          end = rng() < 0.3 ? 0.9 + rng() * 0.06 : 0.985;
        s.rect(
          (x * w) / 7 + 1.5,
          h * 0.012,
          w / 7 - 3,
          h * end,
          rgb(q, 0.12),
          0.55 + rng() * 0.08,
        );
        for (let k = 0; k < 5; k++)
          s.rect(
            ((x + rng() * 0.8) * w) / 7 + 2,
            h * 0.012,
            Math.max(1, w * 0.006),
            h * end,
            rgb(k % 2 ? 20 : 84, 0.1, 0.28),
          );
      }
      for (const y of [0.13, 0.5, 0.83]) {
        s.rect(0, h * y + h * 0.035, w, h * 0.014, 'rgba(0,0,0,.6)');
        s.bar(0, h * y, w, h * 0.036, 34, 0.9);
        for (let x = 0; x < 7; x++)
          s.rect(
            ((x + 0.42) * w) / 7,
            h * (y + 0.011),
            w * 0.022,
            w * 0.022,
            rgb(74, 0.12),
            0.99,
          );
      }
      return s.bar(w * 0.82, h * 0.44, w * 0.05, h * 0.09, 72, 0.99);
    case 'steelDoor':
      s.rect(0, 0, w, h, rgb(62, -0.03), 0.55);
      for (const x of [0.04, 0.53]) {
        s.rect(w * (x - 0.014), h * 0.012, w * 0.458, h * 0.98, rgb(20), 0.2);
        s.rect(w * x, h * 0.02, w * 0.43, h * 0.965, rgb(64, -0.04), 0.6);
        for (const [y, t] of [
          [0.06, 0.24],
          [0.36, 0.24],
          [0.66, 0.2],
        ] as const) {
          s.rect(w * (x + 0.045), h * y, w * 0.34, h * t, rgb(30), 0.35);
          s.rect(
            w * (x + 0.06),
            h * (y + 0.01),
            w * 0.31,
            h * (t - 0.014),
            rgb(58, -0.03),
            0.45,
          );
        }
        s.bar(w * x, h * 0.89, w * 0.43, h * 0.09, 50, 0.7);
      }
      s.bar(w * 0.44, h * 0.46, w * 0.022, h * 0.1, 104, 0.98);
      s.bar(w * 0.535, h * 0.46, w * 0.022, h * 0.1, 104, 0.98);
      for (const y of [0.1, 0.48, 0.86])
        for (const x of [0.012, 0.965])
          s.bar(w * x, h * y, w * 0.024, h * 0.05, 40, 0.95);
      return;
    case 'void': {
      s.rect(0, 0, w, h, rgb(66, 0.06), 0.8);
      const n = 26,
        step = 0.955 / n;
      s.each((c) => {
        c.fillStyle = c === s.z ? 'rgb(10,10,10)' : 'rgb(5,5,6)';
        // Jambs break course by course, like the wall they were cut from.
        for (let i = 0; i < n; i++) {
          const l = 0.012 + lattice(i, 4) ** 3 * 0.08,
            r = 0.988 - lattice(i, 6) ** 3 * 0.08;
          c.fillRect(w * l, h * (0.03 + i * step), w * (r - l), h * step + 1);
        }
      });
    }
  }
}
/** One window slice as colour and height canvases, dirt and shadow included. */
export function drawWindows(
  slice: WindowSlice,
  size: number,
  seed: number,
  field: NoiseField,
): SurfaceMaps {
  const { cols, rows, tiles } = WINDOW_SLICES[slice],
    w = size / cols,
    h = size / rows,
    albedo = canvas(size),
    height = canvas(size),
    s = new Sheet(
      albedo.getContext('2d', { willReadFrequently: true })!,
      height.getContext('2d')!,
    );
  tiles.forEach((name, i) => {
    const x = (i % cols) * w,
      y = Math.floor(i / cols) * h;
    s.each((c) => {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.translate(x, y);
    });
    drawWindow(name, s, w, h, randomSeed(seed + 411 + i * 97 + rows));
    s.each((c) => c.restore());
  });
  const image = s.c.getImageData(0, 0, size, size),
    d = image.data;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4,
        u = (x % w) / w,
        v = (y % h) / h,
        n = field.at(0, x / size, y / size),
        run = step01(0.6, 0.95, field.at(2, (x / size) * 1.7, y / size)),
        // The wall's thickness shades the head and one jamb of every opening.
        shade =
          (1 - 0.62 * Math.exp(-v * 9)) *
          (1 - 0.35 * Math.exp(-u * 14)) *
          (1 - 0.16 * Math.exp(-(1 - u) * 14)) *
          (0.78 + 0.4 * n) *
          (1 - 0.3 * run * (1 - v * 0.6)),
        dust = 0.16 * step01(0.82, 1, v) * n;
      for (const [k, c] of [58, 52, 44].entries())
        d[p + k] = d[p + k]! * shade * (1 - dust) + c * dust;
    }
  s.c.putImageData(image, 0, 0);
  return { albedo, height };
}
