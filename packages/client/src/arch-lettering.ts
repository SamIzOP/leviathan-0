import * as T from 'three';
import type { UvRect } from './arch-atlas';
import { canvas, dataTexture } from './arch-surface';
/** Condensed bold lettering from the bundled font, else the nearest system face. */
const LETTERING = 'FoundryLetters, Oswald, Impact, "Arial Narrow", sans-serif';
export async function loadLettering() {
  try {
    const face = await new FontFace(
      'FoundryLetters',
      'url(/fonts/oswald-latin-700-normal.woff2)',
    ).load();
    (document.fonts as unknown as Set<FontFace>).add(face);
  } catch {
    /* system fallback above */
  }
}
/** Solid cell for plates and their borders. */
const SOLID = '\u0000';
/** One letter of a sign, in units of the sign's own quad. */
export interface Glyph {
  uv: UvRect;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Part of the enamel plate behind the letters. */
  back?: boolean;
}
/** Every character the level uses, once. Signs are laid out letter by letter,
 * so any amount of lettering costs half a megabyte; the shader wears it. */
export class TextAtlas {
  private static WIDTH = 1024;
  private static CELL = 128;
  private static EM = 100;
  private static PAD = 6;
  private height = TextAtlas.CELL;
  private glyphs = new Map<
    string,
    { x: number; y: number; w: number; advance: number }
  >();
  /** Coverage of every character of `texts`, white on nothing. */
  draw(texts: Iterable<string>): T.DataTexture {
    const { WIDTH, CELL, EM, PAD } = TextAtlas,
      font = `700 ${EM}px ${LETTERING}`,
      ruler = canvas(8).getContext('2d')!;
    ruler.font = font;
    let x = 0,
      y = 0;
    for (const char of [SOLID, ...[...new Set([...texts].join(''))].sort()]) {
      const advance = char === SOLID ? CELL / 4 : ruler.measureText(char).width,
        w = Math.ceil(advance) + PAD * 2;
      if (x + w > WIDTH) {
        x = 0;
        y += CELL;
      }
      this.glyphs.set(char, { x, y, w, advance });
      x += w;
    }
    this.height = y + CELL;
    const c = canvas(WIDTH, this.height).getContext('2d')!;
    c.font = font;
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    for (const [char, g] of this.glyphs)
      if (char === SOLID) c.fillRect(g.x, g.y, g.w, CELL);
      else c.fillText(char, g.x + PAD, g.y + CELL * 0.55);
    const ink = c.getImageData(0, 0, WIDTH, this.height).data,
      out = new Uint8Array(WIDTH * this.height);
    for (let row = 0; row < this.height; row++)
      for (let i = 0; i < WIDTH; i++)
        out[(this.height - 1 - row) * WIDTH + i] =
          ink[(row * WIDTH + i) * 4 + 3]!;
    return dataTexture(out, WIDTH, this.height, T.RedFormat, false);
  }
  private cell(char: string, inset = 0): UvRect {
    const g = this.glyphs.get(char);
    if (!g) throw new Error(`Character not drawn: ${char}`);
    return [
      (g.x + inset) / TextAtlas.WIDTH,
      1 - (g.y + TextAtlas.CELL - inset) / this.height,
      (g.x + g.w - inset) / TextAtlas.WIDTH,
      1 - (g.y + inset) / this.height,
    ];
  }
  /** Letters of a sign `w` by `h` metres, squeezed to fit its width. */
  layout(text: string, plate: boolean, w: number, h: number): Glyph[] {
    const { CELL, EM, PAD } = TextAtlas,
      px = ((plate ? 0.56 : 0.8) * h) / EM / w,
      total = [...text].reduce(
        (sum, char) => sum + this.glyphs.get(char)!.advance * px,
        0,
      ),
      squeeze = Math.min(1, (plate ? 0.8 : 0.93) / total),
      out: Glyph[] = plate ? this.plate(h / w) : [];
    let x = (-total * squeeze) / 2;
    for (const char of text) {
      const g = this.glyphs.get(char)!;
      if (char !== ' ')
        out.push({
          uv: this.cell(char),
          x: x + (g.w / 2 - PAD) * px * squeeze,
          y: 0,
          w: g.w * px * squeeze,
          h: (px * CELL * w) / h,
        });
      x += g.advance * px * squeeze;
    }
    return out;
  }
  private plate(aspect: number): Glyph[] {
    const uv = this.cell(SOLID, 8),
      line = 0.035,
      x = 0.5 - 0.1 * aspect,
      bar = (x: number, y: number, w: number, h: number) => ({
        uv,
        x,
        y,
        w,
        h,
      });
    return [
      { ...bar(0, 0, 1, 1), back: true },
      bar(0, 0.4, x * 2, line),
      bar(0, -0.4, x * 2, line),
      bar(-x, 0, line * aspect, 0.8),
      bar(x, 0, line * aspect, 0.8),
    ];
  }
}
