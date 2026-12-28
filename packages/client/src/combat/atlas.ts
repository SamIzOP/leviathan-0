import * as THREE from 'three';
/** Cells of the shared 4 × 4 FX atlas, drawn on a 128-unit grid. */
export const CELL = {
  glow: 0,
  star: 1,
  flame: 2,
  smoke: 3,
  ring: 4,
  beam: 5,
  puddle: 6,
  splat: 7,
  /** Muzzle flashes seen from the front: tight, side-vented, wide. */
  flashTight: 8,
  flashVented: 9,
  flashWide: 10,
  /** A tongue of flame along +y. */
  jet: 11,
  puff: 12,
  splash: 13,
  ripple: 14,
} as const;
/** Cells of the 4 × 4 decal atlas: two irregular marks per surface. */
export const DECAL = {
  steel: 0,
  concrete: 2,
  brick: 4,
  wood: 6,
  glass: 8,
  asphalt: 10,
  machinery: 12,
  rubber: 14,
  scorch: 15,
} as const;
const SIZE = 128;
/** Point a plane's UVs at one FX cell. */
export function cellUv(geometry: THREE.BufferGeometry, cell: number) {
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      ((cell % 4) + uv.getX(i)) / 4,
      (3 - Math.floor(cell / 4) + uv.getY(i)) / 4,
    );
  return geometry;
}
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function canvas(columns: number, rows: number, scale = 1) {
  const c = document.createElement('canvas');
  c.width = SIZE * columns * scale;
  c.height = SIZE * rows * scale;
  const g = c.getContext('2d')!;
  g.scale(scale, scale);
  return { c, g };
}
function inCell(
  g: CanvasRenderingContext2D,
  index: number,
  columns: number,
  draw: () => void,
) {
  g.save();
  const x = (index % columns) * SIZE,
    y = Math.floor(index / columns) * SIZE;
  g.beginPath();
  g.rect(x, y, SIZE, SIZE);
  g.clip();
  g.translate(x, y);
  draw();
  g.restore();
}
function radial(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  stops: [number, string][],
) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) grd.addColorStop(at, color);
  g.fillStyle = grd;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
/** An irregular closed blob around (64, 64). */
function blob(
  g: CanvasRenderingContext2D,
  rand: () => number,
  radius: number,
  wobble: number,
) {
  const points = 28,
    phase = rand() * 6;
  g.beginPath();
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r =
      radius *
      (1 +
        wobble *
          (0.55 * Math.sin(a * 3 + phase) +
            0.3 * Math.sin(a * 7 + phase * 2) +
            0.15 * (rand() - 0.5)));
    const x = 64 + Math.cos(a) * r,
      y = 64 + Math.sin(a) * r;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.closePath();
}
/** A jagged closed outline around (64, 64): broken material, not a circle. */
function jagged(
  g: CanvasRenderingContext2D,
  rand: () => number,
  radius: number,
  rough = 0.35,
  points = 13,
  x = 64,
  y = 64,
) {
  g.beginPath();
  for (let i = 0; i < points; i++) {
    const a = ((i + rand() * 0.7) / points) * Math.PI * 2,
      r = radius * (1 - rough + rand() * rough * 2);
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}
/** A tapering spike of light from the origin along +x. */
function spike(
  g: CanvasRenderingContext2D,
  angle: number,
  length: number,
  width: number,
  strength: number,
) {
  g.save();
  g.rotate(angle);
  const fade = g.createLinearGradient(0, 0, length, 0);
  fade.addColorStop(0, `rgba(255,255,255,${strength})`);
  fade.addColorStop(0.55, `rgba(255,255,255,${strength * 0.6})`);
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.beginPath();
  g.moveTo(0, -width * 0.5);
  g.quadraticCurveTo(length * 0.4, -width, length, 0);
  g.quadraticCurveTo(length * 0.4, width, 0, width * 0.5);
  g.closePath();
  g.fill();
  g.restore();
}
function drawFlashes(g: CanvasRenderingContext2D, rand: () => number) {
  const core = (radius: number) =>
    radial(g, 0, 0, radius, [
      [0, 'rgba(255,255,255,1)'],
      [0.35, 'rgba(255,255,255,0.8)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
  inCell(g, CELL.flashTight, 4, () => {
    g.translate(64, 64);
    for (let i = 0; i < 5; i++)
      spike(g, (i / 5) * 6.283 + rand() * 0.5, 30 + rand() * 24, 7, 0.75);
    core(26);
  });
  inCell(g, CELL.flashVented, 4, () => {
    // A brake with two side ports and one on top: a lopsided T, not a star.
    g.translate(64, 64);
    for (const [a, l, w] of [
      [0.08, 58, 15],
      [Math.PI - 0.08, 58, 15],
      [-Math.PI / 2, 44, 11],
    ] as const)
      for (let i = -1; i <= 1; i++)
        spike(g, a + i * 0.2, l * (1 - Math.abs(i) * 0.25), w * 0.7, 0.55);
    for (let i = 0; i < 4; i++)
      spike(g, rand() * 6.283, 20 + rand() * 16, 5, 0.5);
    core(24);
  });
  inCell(g, CELL.flashWide, 4, () => {
    g.translate(64, 64);
    for (let i = 0; i < 15; i++)
      spike(
        g,
        (i / 15) * 6.283 + rand() * 0.3,
        34 + rand() * 28,
        9 + rand() * 7,
        0.4,
      );
    for (let i = 0; i < 6; i++) {
      const a = rand() * 6.283,
        d = 12 + rand() * 12;
      radial(g, Math.cos(a) * d, Math.sin(a) * d, 18 + rand() * 8, [
        [0, 'rgba(255,255,255,0.45)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
    }
    core(32);
  });
  inCell(g, CELL.jet, 4, () => {
    // Flame from the bottom centre upwards, broken into lobes.
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      radial(
        g,
        64 + (rand() - 0.5) * 16 * t,
        118 - t * 98,
        6 + 17 * Math.sin(Math.PI * (0.15 + t * 0.75)) * (0.75 + rand() * 0.4),
        [
          [0, `rgba(255,255,255,${0.42 * (1 - t * 0.7)})`],
          [1, 'rgba(255,255,255,0)'],
        ],
      );
    }
  });
}
function drawPuffs(g: CanvasRenderingContext2D, rand: () => number) {
  inCell(g, CELL.puff, 4, () => {
    // Dust: lumpy, with a broken edge.
    for (let i = 0; i < 46; i++) {
      const a = rand() * Math.PI * 2,
        d = Math.sqrt(rand()) * 38,
        r = (7 + rand() * 13) * (1 - d / 70),
        k = 0.1 + rand() * 0.2,
        v = Math.round(200 + rand() * 55);
      radial(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, [
        [0, `rgba(${v},${v},${v},${k})`],
        [0.6, `rgba(${v},${v},${v},${k * 0.5})`],
        [1, `rgba(${v},${v},${v},0)`],
      ]);
    }
  });
  inCell(g, CELL.splash, 4, () => {
    // A crown of thrown water standing on the bottom edge.
    for (let i = 0; i < 17; i++) {
      const lean = (i / 16 - 0.5) * 1.5,
        h = (58 + rand() * 50) * (1 - Math.abs(lean) * 0.45);
      g.strokeStyle = `rgba(255,255,255,${0.2 + rand() * 0.3})`;
      g.lineWidth = 2 + rand() * 4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(64 + lean * 14, 126);
      g.quadraticCurveTo(
        64 + lean * 30,
        126 - h * 0.7,
        64 + lean * 58,
        126 - h + Math.abs(lean) * 24,
      );
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath();
      g.arc(
        64 + lean * 62,
        122 - h + Math.abs(lean) * 24,
        1 + rand() * 2.4,
        0,
        7,
      );
      g.fill();
    }
    radial(g, 64, 122, 26, [
      [0, 'rgba(255,255,255,0.6)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
  });
  inCell(g, CELL.ripple, 4, () => {
    for (const [r, w, k] of [
      [57, 3, 0.8],
      [47, 2, 0.45],
      [36, 1.5, 0.25],
    ] as const) {
      g.strokeStyle = `rgba(255,255,255,${k})`;
      g.lineWidth = w;
      g.beginPath();
      g.arc(64, 64, r, 0, Math.PI * 2);
      g.stroke();
    }
  });
}
let atlas: THREE.CanvasTexture | undefined;
/** Procedural FX atlas: soft glow, muzzle star, flame (colour baked), smoke puff,
 * shock ring, vertical beam, oil puddle (shaded) and splat. RGB is emission or
 * albedo, alpha is coverage; shaders premultiply. */
export function fxAtlas() {
  if (atlas) return atlas;
  // Twice the drawing grid: a first-person flash covers hundreds of pixels.
  const { c, g } = canvas(4, 4, 2),
    rand = seeded(91);
  inCell(g, CELL.glow, 4, () =>
    radial(g, 64, 64, 63, [
      [0, 'rgba(255,255,255,1)'],
      [0.18, 'rgba(255,255,255,0.7)'],
      [0.45, 'rgba(255,255,255,0.22)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  );
  inCell(g, CELL.star, 4, () => {
    g.translate(64, 64);
    const spikes = 7;
    for (let i = 0; i < spikes; i++) {
      g.save();
      g.rotate((i / spikes) * Math.PI * 2 + (rand() - 0.5) * 0.5);
      const len = 34 + rand() * 28,
        w = 4 + rand() * 4;
      const grd = g.createLinearGradient(0, 0, len, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0.95)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(0, -w);
      g.lineTo(len, 0);
      g.lineTo(0, w);
      g.closePath();
      g.fill();
      g.restore();
    }
    radial(g, 0, 0, 30, [
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,255,255,0.75)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
  });
  inCell(g, CELL.flame, 4, () => {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const t = i / 33;
      const y = 122 - t * 104 - rand() * 6,
        x =
          64 +
          Math.sin(t * 6.5 + rand() * 0.8) * 7 * t +
          (rand() - 0.5) * 10 * t;
      const r = (1 - t) * 30 + 7 + rand() * 4;
      const green = Math.round(225 - t * 150),
        blue = Math.round(150 - t * 140);
      radial(g, x, y, r, [
        [0, `rgba(255,${green},${blue},${0.2 * (1 - t * 0.55)})`],
        [0.6, `rgba(255,${Math.round(green * 0.55)},20,${0.08 * (1 - t)})`],
        [1, 'rgba(255,60,10,0)'],
      ]);
    }
    // White-hot core near the base.
    radial(g, 64, 104, 18, [
      [0, 'rgba(255,245,220,0.55)'],
      [1, 'rgba(255,200,120,0)'],
    ]);
  });
  inCell(g, CELL.smoke, 4, () => {
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2,
        d = rand() * 26;
      radial(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 26 + rand() * 18, [
        [0, 'rgba(255,255,255,0.32)'],
        [0.6, 'rgba(255,255,255,0.14)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
    }
  });
  inCell(g, CELL.ring, 4, () => {
    g.strokeStyle = 'rgba(255,255,255,1)';
    g.shadowColor = 'rgba(255,255,255,1)';
    g.shadowBlur = 10;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(64, 64, 54, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2;
    g.globalAlpha = 0.5;
    g.beginPath();
    g.arc(64, 64, 46, 0, Math.PI * 2);
    g.stroke();
  });
  inCell(g, CELL.beam, 4, () => {
    const across = g.createLinearGradient(0, 0, SIZE, 0);
    across.addColorStop(0, 'rgba(255,255,255,0)');
    across.addColorStop(0.3, 'rgba(255,255,255,0.25)');
    across.addColorStop(0.47, 'rgba(255,255,255,1)');
    across.addColorStop(0.53, 'rgba(255,255,255,1)');
    across.addColorStop(0.7, 'rgba(255,255,255,0.25)');
    across.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = across;
    g.fillRect(0, 0, SIZE, SIZE);
    // Fade toward the top of the cell (the sky end of a beam).
    g.globalCompositeOperation = 'destination-in';
    const up = g.createLinearGradient(0, 0, 0, SIZE);
    up.addColorStop(0, 'rgba(255,255,255,0)');
    up.addColorStop(0.35, 'rgba(255,255,255,0.8)');
    up.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = up;
    g.fillRect(0, 0, SIZE, SIZE);
  });
  inCell(g, CELL.puddle, 4, () => {
    g.shadowColor = 'rgba(6,7,8,0.9)';
    g.shadowBlur = 8;
    blob(g, rand, 50, 0.16);
    const body = g.createRadialGradient(58, 58, 4, 64, 64, 60);
    body.addColorStop(0, 'rgba(14,15,17,0.97)');
    body.addColorStop(0.75, 'rgba(10,11,12,0.93)');
    body.addColorStop(1, 'rgba(26,24,22,0.7)');
    g.fillStyle = body;
    g.fill();
    g.shadowBlur = 0;
    // Glossy sheen: a soft elongated highlight and a faint cold rim.
    g.save();
    g.translate(50, 46);
    g.rotate(-0.5);
    g.scale(1.9, 0.55);
    radial(g, 0, 0, 16, [
      [0, 'rgba(190,205,215,0.42)'],
      [1, 'rgba(190,205,215,0)'],
    ]);
    g.restore();
    radial(g, 80, 82, 10, [
      [0, 'rgba(150,165,175,0.18)'],
      [1, 'rgba(150,165,175,0)'],
    ]);
  });
  inCell(g, CELL.splat, 4, () => {
    g.fillStyle = 'rgba(255,255,255,0.95)';
    blob(g, rand, 30, 0.35);
    g.fill();
    for (let i = 0; i < 11; i++) {
      const a = rand() * Math.PI * 2,
        d = 34 + rand() * 22;
      g.beginPath();
      g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 2 + rand() * 6, 0, 7);
      g.fill();
    }
  });
  drawFlashes(g, rand);
  drawPuffs(g, rand);
  atlas = new THREE.CanvasTexture(c);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 2;
  return atlas;
}
let decals: THREE.CanvasTexture | undefined;
/** Impact marks and the blast scorch. Colours are factors on the wall behind them:
 * mid grey leaves it alone, white doubles it, black blackens it. */
export function decalAtlas() {
  if (decals) return decals;
  const { c, g } = canvas(4, 4),
    rand = seeded(17);
  /** `f` = brightness factor 0 to 2, per channel if three are given. */
  const tone = (f: number | readonly [number, number, number], a: number) => {
    const [r, gr, b] = typeof f === 'number' ? [f, f, f] : f;
    return `rgba(${Math.round(r * 127)},${Math.round(gr * 127)},${Math.round(b * 127)},${a})`;
  };
  const halo = (f: number, a: number, r: number) =>
    radial(g, 64, 64, r, [
      [0, tone(f, a)],
      [0.5, tone(f, a * 0.55)],
      [1, tone(f, 0)],
    ]);
  const line = (
    angle: number,
    from: number,
    to: number,
    width: number,
    style: string,
    kink = 0.12,
  ) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    g.beginPath();
    for (let i = 0; i <= 5; i++) {
      const r = from + ((to - from) * i) / 5,
        a = angle + (rand() - 0.5) * kink;
      g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    g.stroke();
  };
  /** Material broken away: a pale jagged scar round a small dark pit, and flecks. */
  const crater = (
    pale: number | readonly [number, number, number],
    size: number,
    pit: number,
    dust: number,
  ) => {
    halo(dust, 0.45, 60);
    for (let i = 0; i < 7; i++) {
      const a = rand() * 6.283,
        d = size * (0.55 + rand() * 0.5);
      g.fillStyle = tone(pale, 0.8);
      jagged(
        g,
        rand,
        size * (0.25 + rand() * 0.3),
        0.4,
        7,
        64 + Math.cos(a) * d,
        64 + Math.sin(a) * d,
      );
      g.fill();
    }
    g.fillStyle = tone(pale, 0.95);
    jagged(g, rand, size, 0.3);
    g.fill();
    // Shadow under the upper lip of the scar.
    g.fillStyle = tone(0.55, 0.7);
    jagged(g, rand, size * 0.62, 0.35, 11, 63, 61);
    g.fill();
    g.fillStyle = tone(0.16, 0.95);
    jagged(g, rand, pit, 0.35, 9);
    g.fill();
    for (let i = 0; i < 9; i++) {
      const a = rand() * 6.283,
        d = size * 1.3 + rand() * 16;
      g.fillStyle = tone(rand() > 0.5 ? pale : 0.5, 0.6);
      jagged(
        g,
        rand,
        1.2 + rand() * 2.4,
        0.4,
        5,
        64 + Math.cos(a) * d,
        64 + Math.sin(a) * d,
      );
      g.fill();
    }
  };
  for (const v of [0, 1]) {
    inCell(g, DECAL.steel + v, 4, () => {
      // Soot, a rim of bared metal, a dark dent.
      halo(0.45, 0.8, 50);
      for (let i = 0; i < 7; i++)
        line(rand() * 6.283, 16, 26 + rand() * 20, 1.4, tone(1.9, 0.5), 0.05);
      g.fillStyle = tone(1.95, 0.85);
      jagged(g, rand, 21, 0.16, 15);
      g.fill();
      g.fillStyle = tone(0.12, 0.96);
      jagged(g, rand, 15, 0.14, 13, 64.5, 63);
      g.fill();
      radial(g, 67, 69, 9, [
        [0, tone(0.55, 0.8)],
        [1, tone(0.55, 0)],
      ]);
    });
    inCell(g, DECAL.concrete + v, 4, () => {
      crater(1.5, 25, 8, 1.12);
      for (let i = 0; i < 4; i++)
        line(rand() * 6.283, 18, 36 + rand() * 22, 1.2, tone(0.4, 0.65), 0.3);
    });
    inCell(g, DECAL.brick + v, 4, () => crater([1.7, 1.35, 1.2], 27, 8, 1.1));
    inCell(g, DECAL.asphalt + v, 4, () => crater(1.7, 22, 9, 1.12));
    inCell(g, DECAL.wood + v, 4, () => {
      // Torn along the grain, which runs up the cell.
      halo(0.75, 0.4, 40);
      for (let i = 0; i < 15; i++) {
        const x = 64 + (rand() - 0.5) * 24,
          up = 14 + rand() * 40,
          down = 14 + rand() * 40;
        g.fillStyle = tone(rand() > 0.35 ? [1.9, 1.55, 1.15] : 0.35, 0.8);
        g.beginPath();
        g.moveTo(x - 2.2, 64);
        g.lineTo(x + (rand() - 0.5) * 5, 64 - up);
        g.lineTo(x + 2.2, 64);
        g.lineTo(x + (rand() - 0.5) * 5, 64 + down);
        g.closePath();
        g.fill();
      }
      g.fillStyle = tone(0.12, 0.95);
      g.save();
      g.translate(64, 64);
      g.scale(0.62, 1);
      g.translate(-64, -64);
      jagged(g, rand, 15, 0.3, 11);
      g.fill();
      g.restore();
    });
    inCell(g, DECAL.glass + v, 4, () => {
      // Fractured but whole: crushed white centre, never a dark opening.
      halo(1.5, 0.35, 34);
      const rays = 11,
        angles = Array.from(
          { length: rays },
          (_, i) => ((i + rand() * 0.6) / rays) * 6.283,
        );
      for (const a of angles)
        line(a, 3, 34 + rand() * 28, 1.1 + rand(), tone(1.95, 0.9), 0.1);
      for (const r of [13, 24, 37])
        angles.forEach((a, i) => {
          if (rand() < 0.25) return;
          const b = angles[(i + 1) % rays]! + (i + 1 === rays ? 6.283 : 0),
            k = r * (0.9 + rand() * 0.2);
          g.strokeStyle = tone(1.9, 0.65);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
          g.lineTo(64 + Math.cos(b) * k, 64 + Math.sin(b) * k);
          g.stroke();
        });
      g.fillStyle = tone(1.98, 0.9);
      jagged(g, rand, 7, 0.3, 9);
      g.fill();
    });
    inCell(g, DECAL.machinery + v, 4, () => {
      // Paint flaked off to primer, then to metal.
      for (let i = 0; i < 5; i++) {
        const a = rand() * 6.283,
          d = 22 + rand() * 12;
        g.fillStyle = tone(0.42, 0.8);
        jagged(
          g,
          rand,
          5 + rand() * 7,
          0.4,
          7,
          64 + Math.cos(a) * d,
          64 + Math.sin(a) * d,
        );
        g.fill();
      }
      g.fillStyle = tone([0.55, 0.45, 0.4], 0.92);
      jagged(g, rand, 31, 0.32, 12);
      g.fill();
      g.fillStyle = tone(1.9, 0.85);
      jagged(g, rand, 18, 0.25, 11);
      g.fill();
      g.fillStyle = tone(0.12, 0.95);
      jagged(g, rand, 11, 0.18, 11);
      g.fill();
    });
  }
  inCell(g, DECAL.rubber, 4, () => {
    // It closes up again: a small torn star.
    halo(0.6, 0.5, 30);
    for (let i = 0; i < 5; i++)
      line(
        (i / 5) * 6.283 + rand() * 0.6,
        0,
        14 + rand() * 9,
        3,
        tone(0.2, 0.9),
        0.1,
      );
    g.fillStyle = tone(0.12, 0.9);
    jagged(g, rand, 7, 0.3, 8);
    g.fill();
  });
  inCell(g, DECAL.scorch, 4, () => {
    for (let i = 0; i < 10; i++) {
      const a = rand() * Math.PI * 2,
        d = rand() * 22;
      radial(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 30 + rand() * 20, [
        [0, tone(0.15, 0.5)],
        [0.7, tone(0.2, 0.22)],
        [1, tone(0.2, 0)],
      ]);
    }
    halo(0.1, 0.7, 30);
  });
  decals = new THREE.CanvasTexture(c);
  // Factors, not colours.
  decals.colorSpace = THREE.NoColorSpace;
  decals.anisotropy = 4;
  return decals;
}
