import type { Primitive, Recipe } from './forge-data';
import { above, type Rig, type P3, type Roll } from './forge-structures-kit';
/** Exposed reinforcing bar: a run of short straights that wanders off course. */
export function rebar(
  m: Rig,
  from: P3,
  dir: P3,
  length: number,
  roll: Roll,
  detail = true,
  size = 0.032,
) {
  const n = 3,
    d = [...dir] as P3;
  let a = from;
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(...d) || 1,
      b = a.map((c, j) => c + (d[j]! / l) * (length / n)) as P3;
    b[1] = Math.max(0.03, b[1]);
    m.beam(a, b, size, 'rust', detail);
    a = b;
    d[0] += roll(-0.6, 0.6);
    d[1] -= roll(0, 0.7);
    d[2] += roll(-0.6, 0.6);
  }
}
/** Broken floor slab: a plate with toothed edges, a mesh of bars at the breaks
 * and a paler screed on top. Origin at its centre. */
export function plate(
  m: Rig,
  w: number,
  h: number,
  d: number,
  breaks: ('e' | 'w' | 'n' | 's')[],
  roll: Roll,
  bars = true,
) {
  m.box(0, 0, 0, w, h, d, 'concrete');
  // What is left of the floor finish, and a crack or two of raised screed.
  for (let i = 0; i < 3; i++)
    m.tilt(
      'box',
      [roll(-0.26, 0.26) * w, h / 2 + 0.006 + i * 0.003, roll(-0.26, 0.26) * d],
      [w * roll(0.2, 0.4), 0.02, d * roll(0.2, 0.42)],
      [0, roll(-0.3, 0.3), 0],
      i ? 'concrete' : 'tarp',
      true,
    );
  m.tilt(
    'box',
    [roll(-0.2, 0.2) * w, h / 2, 0],
    [0.03, 0.025, d * 0.9],
    [0, roll(-0.4, 0.4), 0],
    'iron',
    true,
  );
  for (const side of breaks) {
    const alongX = side === 'n' || side === 's',
      s = side === 'e' || side === 's' ? 1 : -1,
      run = alongX ? w : d,
      n = Math.max(3, Math.round(run / 0.42));
    for (let i = 0; i < n; i++) {
      const t = -run / 2 + ((i + 0.5) * run) / n,
        out = roll(0.08, 0.26),
        wide = (run / n) * roll(0.7, 1.15),
        c = (alongX ? d : w) / 2,
        shape: Primitive = alongX
          ? s > 0
            ? 'shedN'
            : 'shedS'
          : s > 0
            ? 'shedW'
            : 'shedE';
      m.tilt(
        shape,
        alongX
          ? [t, roll(-0.01, 0.01), s * (c + out / 2 - 0.01)]
          : [s * (c + out / 2 - 0.01), roll(-0.01, 0.01), t],
        alongX ? [wide, h * 0.96, out] : [out, h * 0.96, wide],
        [0, 0, 0],
        'concrete',
        true,
      );
      if (bars && i % 2 === 0) {
        const l = roll(0.25, 0.6),
          q = roll(-0.1, 0.1);
        rebar(
          m,
          alongX ? [t + q, 0, s * c] : [s * c, 0, t + q],
          alongX
            ? [roll(-0.2, 0.2), roll(-0.1, 0.4), s]
            : [s, roll(-0.1, 0.4), roll(-0.2, 0.2)],
          l,
          roll,
        );
      }
    }
  }
}
/** Small stuff ringing a pile: chips lying flat on the ground. */
export function skirt(
  m: Rig,
  rx: number,
  rz: number,
  count: number,
  size: number,
  recipes: Recipe[],
  roll: Roll,
) {
  for (let i = 0; i < count; i++) {
    const a = roll(0, 6.28),
      r = roll(0.62, 1),
      s = size * roll(0.4, 1.3);
    m.tilt(
      (['box', 'shedE', 'prismX', 'taper'] as Primitive[])[i % 4]!,
      [Math.cos(a) * r * rx, s * 0.22, Math.sin(a) * r * rz],
      [s, s * 0.5, s * roll(0.5, 1)],
      [roll(-0.2, 0.2), roll(0, 6), roll(-0.2, 0.2)],
      recipes[i % recipes.length]!,
      true,
    );
  }
}
/** Angular block with a wedge broken off one corner, bars where it tore. */
export function chunk(
  m: Rig,
  p: P3,
  w: number,
  h: number,
  d: number,
  r: P3,
  roll: Roll,
  bars = 0,
  recipe: Recipe = 'concrete',
) {
  m.group([p[0], above(p[1], [w, h, d], r), p[2]], r, (g) => {
    g.box(0, 0, 0, w, h, d, recipe);
    const e = roll(0.15, 0.4) * w;
    g.tilt(
      'shedW',
      [w / 2 + e / 2 - 0.01, -h * 0.05, roll(-0.1, 0.1) * d],
      [e, h * 0.86, d * 0.82],
      [0, 0, 0],
      recipe,
      true,
    );
    g.tilt(
      'shedS',
      [roll(-0.1, 0.1) * w, h * 0.04, -d / 2 - e * 0.3],
      [w * 0.7, h * 0.84, e * 0.6],
      [0, 0, 0],
      recipe,
      true,
    );
    for (let i = 0; i < bars; i++)
      rebar(
        g,
        [
          w / 2 - 0.03,
          roll(-0.3, 0.3) * h,
          (i / Math.max(1, bars - 1) - 0.5) * d * 0.8,
        ],
        [1, roll(-0.2, 0.7), roll(-0.4, 0.4)],
        roll(0.35, 0.75),
        roll,
      );
  });
}
