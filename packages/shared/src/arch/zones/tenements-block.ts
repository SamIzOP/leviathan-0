import type { Arch, Facade } from '../builder';
import type { FinishName } from '../finishes';
import {
  crowSteps,
  dormer,
  gable,
  grime,
  mansard,
  PLINTH,
  row,
  stack,
} from './tenements-kit';
/** One house grown against a boundary wall. The callers in tenements-walls.ts
 * compose the street; this only knows how a plain brick house is put together. */
export interface Block {
  /** Centre along the wall, width, projection from the wall, eaves height. */
  u: number;
  w: number;
  d: number;
  h: number;
  finish: FinishName;
  /** Openings per storey from the ground up (see TILE in the kit). */
  rows: string[];
  roof:
    'mansard' | 'gable' | 'twin' | 'crow' | 'hip' | 'parapet' | 'lean' | 'torn';
  /** Rise of the roof above the eaves. */
  rise?: number;
  slate?: FinishName;
  /** Window size, first sill, storey height. */
  win?: [number, number];
  sill?: number;
  storey?: number;
  frame?: FinishName;
  /** End piers in this finish. */
  piers?: FinishName;
  /** Chimney stacks: offset along the house, height above the eaves, pots. */
  stacks?: [number, number, number][];
  arches?: boolean;
  /** Stone courses: sill and lintel bands, sills only, or a lintel per window. */
  courses?: 'both' | 'sills' | 'heads';
  tone?: number;
  /** Damp patches to leave out (see `grime`). */
  skip?: number[];
}
/** Walls are 3-4 m thick; what rises above them stops at their centre line. */
const BEHIND = 1.4;
export function block(a: Arch, s: Block): Facade {
  const { u, w, d, h, finish, frame = 'trim' } = s,
    [ww, wh] = s.win ?? [1.05, 1.6],
    storey = s.storey ?? 3.45,
    rise = s.rise ?? 4,
    courses = s.courses ?? 'sills',
    slate = s.slate ?? 'slate',
    b = a.at(u, 0, 0),
    f = b.face('front', d),
    cz = (d - 0.3) / 2,
    depth = d + 0.3,
    // Roofs and heads run back over the wall, so nothing looks like scenery.
    rz = (d - BEHIND) / 2,
    rd = d + BEHIND;
  b.box('house', 0, 0, cz, w, h, depth, finish, { tone: s.tone });
  if (h > 26)
    b.box(
      'house-back',
      0,
      24.9,
      -BEHIND / 2 - 0.1,
      w,
      h - 24.9,
      BEHIND,
      finish,
    );
  f.trim(0, 0, w, 0.9, PLINTH, 'concreteDark');
  f.trim(0, 4.05, w + 0.06, 0.28, 0.2, frame);
  if (s.piers)
    for (const side of [-1, 1])
      f.trim(side * (w / 2 - 0.32), 0.9, 0.66, h - 1.5, 0.22, s.piers, {
        tier: 0,
      });
  s.rows.forEach((pattern, i) => {
    if (!/\w/.test(pattern)) return;
    const y = (s.sill ?? 1.25) + i * storey + (i ? 0.25 : 0),
      top = i === s.rows.length - 1;
    row(f, 0, w - (s.piers ? 1.5 : 0.5), y, pattern, {
      w: ww,
      h: wh,
      full: i === 0,
      head:
        s.arches && (i === 0 || top)
          ? 'arch'
          : courses === 'heads'
            ? 'flat'
            : 'none',
      sill: courses !== 'heads',
      foot: i === 1 ? 4.33 : 0,
      frame,
    });
    if (i && courses === 'both')
      f.trim(0, y + wh, w - (s.piers ? 1.4 : 0.3), 0.22, 0.12, frame);
  });
  if (s.roof !== 'gable' && s.roof !== 'twin') {
    f.trim(0, h - 0.35, w + 0.24, 0.4, 0.46, frame, { tier: 0 });
  }
  switch (s.roof) {
    case 'mansard': {
      const run = Math.min(2.2, d * 0.75);
      mansard(b, 0, h, w, rise, -BEHIND, d + 0.15, run, false, true);
      const n = Math.max(1, Math.round(w / 4.6));
      for (let i = 0; i < n; i++)
        dormer(
          b.face('front', d - run * 0.62),
          (i - (n - 1) / 2) * (w / n),
          h + 0.55,
          1.6,
          1.7,
          run * 0.5,
          i % 3 === 1 ? 'pairBoarded' : 'pair',
        );
      break;
    }
    case 'gable':
      gable(b, 0, h, rz, w, rise, rd, finish, slate, {
        over: 0.35,
        lap: 0.25,
        far: true,
      });
      f.window(0, h + rise * 0.22, 0.95, 1.5, 'louvre');
      f.trim(0, h + rise * 0.22 - 0.2, 1.4, 0.2, 0.18, frame);
      f.trim(0, h - 0.15, w, 0.3, 0.2, frame, { tier: 0 });
      break;
    case 'twin':
      for (const side of [-1, 1]) {
        const x = (side * w) / 4;
        gable(
          b,
          x,
          h,
          rz,
          w / 2,
          rise * (side < 0 ? 1 : 0.86),
          rd,
          finish,
          slate,
          { over: 0.02, lap: 0.25, far: true },
        );
        f.window(x, h + 0.7, 0.8, 1.2, side < 0 ? 'pair' : 'pairBoarded');
      }
      f.trim(0, h - 0.15, w, 0.3, 0.2, frame, { tier: 0 });
      break;
    case 'crow':
      crowSteps(b, 0, h, d - 0.5, w, rise, 0.9, 5, finish);
      b.trim(
        'prismZ',
        0,
        h,
        (d - 1 - BEHIND) / 2,
        w - 0.6,
        rise * 0.86,
        d - 1 + BEHIND,
        slate,
        { tier: 0 },
      );
      f.window(0, h + rise * 0.2, 1, 1.5, 'void');
      f.trim(0, h + rise * 0.2 + 1.5, 1.5, 0.26, 0.16, frame);
      break;
    case 'hip':
      b.trim('taper', 0, h, rz, w + 0.5, rise, rd + 0.4, slate, { tier: 0 });
      b.trim(
        'box',
        0,
        h + rise - 0.05,
        rz,
        w * 0.6 + 0.4,
        0.22,
        rd * 0.6 + 0.4,
        frame,
        { tier: 0 },
      );
      break;
    case 'parapet':
      b.box('parapet', 0, h, d - 0.25, w, rise * 0.4, 0.5, finish);
      b.box(
        'parapet',
        0,
        h + rise * 0.4,
        d - 0.25,
        w * 0.42,
        rise * 0.6,
        0.5,
        finish,
      );
      f.trim(0, h + rise - 0.02, w * 0.42 + 0.2, 0.2, 0.16, frame, { tier: 0 });
      for (const side of [-1, 1])
        f.trim(
          side * w * 0.355,
          h + rise * 0.4 - 0.02,
          w * 0.29,
          0.18,
          0.14,
          frame,
          { tier: 0 },
        );
      break;
    case 'lean':
      b.trim('shedN', 0, h, cz, w + 0.3, rise, depth + 0.3, slate, { tier: 0 });
      break;
    case 'torn': {
      // Roof gone: ragged head and a few rafters against the sky.
      const teeth = [2.6, 1.5, 3.4, 0.8, 1.9, 2.8];
      teeth.forEach((t, i) => {
        const x = (i - 2.5) * (w / 6);
        b.box(
          'ragged',
          x,
          h,
          d - 0.3,
          w / 6 + 0.02,
          Math.max(0.4, (t * rise) / 4),
          0.6,
          finish,
        );
        if (i % 2)
          b.bar([x, h, d - 0.4], [x + 0.2, h + rise, -0.6], 0.18, 'timber', {
            tier: 0,
          });
      });
      b.box('ragged-back', 0, h, -0.5, w, rise * 0.62, 0.6, finish);
      break;
    }
  }
  for (const [x, up, pots] of s.stacks ?? [])
    stack(
      b,
      x,
      h - 0.1,
      Math.min(0.2, d - 1.2),
      pots > 3 ? 2.6 : 1.7,
      up,
      1.05,
      Math.min(pots, 3), // tier 0 budget: three pots read as a row from the street
      'brickSoot',
      0,
    );
  grime(f, 0, w, Math.round(Math.abs(u)), PLINTH + 0.03, s.skip);
  return f;
}
