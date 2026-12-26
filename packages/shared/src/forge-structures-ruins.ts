import type { Primitive, Recipe } from './forge-data';
import { above, type Rig, type Build, type P3 } from './forge-structures-kit';
import { rebar, skirt, chunk } from './forge-structures-breakage';
const brokenColumn: Build = (m, v, roll) => {
  const round = v === 2,
    top = [1.7, 1.45, 1.9][v]!;
  m.box(0, 0.09, 0, 1.24, 0.18, 1.24, 'concrete');
  m.box(0, 0.27, 0, 0.86, 0.2, 0.86, 'concrete');
  // Sound shaft, then a spalled neck, then the bare cage.
  if (round) m.rod('y', 0, (0.36 + top) / 2, 0, 0.7, top - 0.36, 'concrete');
  else m.box(0, (0.36 + top) / 2, 0, 0.6, top - 0.36, 0.6, 'concrete');
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      h = roll(0.18, 0.5),
      reach = round ? 0.2 : 0.17;
    m.tilt(
      (['shedE', 'prismX', 'taper', 'shedS'] as Primitive[])[i % 4]!,
      [Math.cos(a) * reach, top + h / 2 - 0.05, Math.sin(a) * reach],
      [roll(0.2, 0.34), h, roll(0.18, 0.3)],
      [roll(-0.12, 0.12), a, roll(-0.12, 0.12)],
      'concrete',
      i > 3,
    );
  }
  m.tilt(
    'taper',
    [0.02, top + 0.2, 0],
    [0.34, 0.5, 0.32],
    [0.06, 0.4, 0.08],
    'concrete',
  );
  // Spalled faces: dark patches with stirrups showing. The round shaft has
  // twelve narrow flats, so there they are slimmer and centred on one.
  const [x, z, w, turn] = round
    ? [0, 0.32, 0.2, Math.PI / 12]
    : [0.12, 0.292, 0.3, 0];
  for (const [y, face] of [
    [0.85, turn],
    [1.12, turn + Math.PI],
  ] as const)
    m.group([0, y, 0], [0, face, 0], (g) => {
      g.box(x, 0, z, w, 0.42, 0.05, 'iron', true);
      for (const q of [-1, 1])
        g.box(x + (q * w) / 3, 0, z + 0.03, 0.03, 0.46, 0.03, 'rust', true);
      for (const q of [-0.14, 0, 0.14])
        g.box(x, q, z + 0.04, w + 0.02, 0.02, 0.02, 'rust', true);
    });
  // Main bars splay outwards; the straightest carries the full height.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3,
      r = 0.21,
      base: P3 = [Math.cos(a) * r, top - 0.1, Math.sin(a) * r],
      tall = i % 4 === 0,
      lean = roll(0.08, 0.5) * (tall ? 0.35 : 1),
      y1 = tall ? 2.3 - i * 0.02 : top + roll(0.3, 0.5),
      mid: P3 = [
        base[0] + Math.cos(a) * lean * 0.4,
        y1,
        base[2] + Math.sin(a) * lean * 0.4,
      ],
      y2 = tall ? 2.57 - i * 0.03 : y1 + roll(-0.12, 0.25),
      tip: P3 = [
        mid[0] + Math.cos(a) * lean * 0.75,
        Math.min(y2, 2.57),
        mid[2] + Math.sin(a) * lean * 0.75,
      ];
    m.beam(base, mid, tall ? 0.052 : 0.04, 'rust', !tall);
    m.beam(mid, tip, tall ? 0.052 : 0.04, 'rust', !tall);
  }
  for (const h of [0.22, 0.42]) {
    const r = 0.22 + h * 0.1;
    for (const s of [-1, 1]) {
      m.tilt(
        'box',
        [0, top + h, s * r],
        [r * 2, 0.022, 0.022],
        [0, 0, 0.08],
        'rust',
        true,
      );
      m.tilt(
        'box',
        [s * r, top + h, 0],
        [0.022, 0.022, r * 2],
        [0.08, 0, 0],
        'rust',
        true,
      );
    }
  }
  if (v === 1) {
    // The snapped length has come down against the plinth.
    m.tilt(
      'box',
      [0.3, 0.52, 0.34],
      [0.44, 0.42, 0.84],
      [0.8, 0.5, 0.1],
      'concrete',
    );
    for (let i = 0; i < 3; i++)
      rebar(m, [0.3 + i * 0.1, 0.2, 0.62], [0.2 * i, 0.1, 0.4], 0.3, roll);
  }
  // Four fallen pieces mark out the footprint.
  chunk(m, [-0.6, 0.16, 0.24], 0.28, 0.3, 0.28, [0.1, 0.5, 0.15], roll, 1);
  chunk(m, [0.58, 0.16, -0.3], 0.34, 0.26, 0.26, [0.12, -0.6, 0.1], roll);
  chunk(m, [0.12, 0.13, 0.63], 0.32, 0.22, 0.2, [0.08, 0.4, -0.1], roll);
  chunk(m, [-0.3, 0.14, -0.6], 0.3, 0.24, 0.28, [-0.1, 0.7, 0.1], roll);
  m.heap([0, 0.18, 0], 0.62, 0.62, 0.12, 14, 0.2, ['concrete'], roll, true);
  skirt(m, 0.72, 0.72, 22, 0.1, ['concrete', 'concrete', 'rust'], roll);
};
const collapsedWall: Build = (m, v, roll) => {
  // Standing brickwork drawn as strips whose tops step like broken courses.
  const course = 0.15,
    z = -0.28,
    thick = 0.36,
    // Heights in courses, left to right.
    tops = (
      [
        [16, 16, 15, 13, 13, 11, 8, 7, 5, 4, 2, 2],
        [14, 13, 10, 6, 4, 2, 3, 5, 9, 12, 16, 15],
        [5, 7, 12, 15, 16, 16, 16, 14, 14, 9, 6, 3],
      ] as number[][]
    )[v]!,
    step = 4.9 / tops.length;
  tops.forEach((n, i) => {
    const x = -2.45 + (i + 0.5) * step,
      h = n * course;
    if (v === 2 && (i === 5 || i === 6)) {
      // Window opening: sill below, a cracked lintel still bridging it.
      m.box(x, 0.45, z, step, 0.9, thick, 'brick');
      m.box(x, 2.18, z, step, 0.44, thick, 'brick');
    } else
      m.box(
        x,
        h / 2,
        z,
        step + 0.004 * (i % 2),
        h,
        thick - 0.012 * (i % 2),
        'brick',
      );
    // Toothed bricks left on every break, plus a few loose ones.
    let bedded = false;
    for (let k = 0; k < 3; k++) {
      // The middle brick only rides up when the one beside it is there.
      const lift = k === 1 && bedded ? 1 : 0;
      if ((n >= 16 && k) || roll() < 0.4) continue;
      bedded = true;
      m.tilt(
        'box',
        [
          x + (k - 1) * 0.14,
          h + 0.036 + lift * 0.074 - (n >= 16 ? 0.07 : 0),
          z + roll(-0.1, 0.1),
        ],
        [0.21, 0.07, 0.1],
        [0, roll(-0.25, 0.25) + (k % 2) * 1.5, 0],
        'brick',
        true,
      );
    }
  });
  // Corbel, plaster remains, and header courses to break the face up.
  for (const [x, y, w, h] of (
    [
      [
        [-1.6, 1.1, 1.1, 1.2],
        [-0.5, 0.7, 0.7, 0.8],
      ],
      [
        [-2, 0.9, 0.7, 1.1],
        [1.9, 1.2, 0.9, 1.4],
      ],
      [
        [-1.2, 0.9, 0.8, 1.1],
        [1.1, 0.8, 0.8, 1.2],
      ],
    ] as [number, number, number, number][][]
  )[v]!)
    for (let i = 0; i < 6; i++)
      m.box(
        x + roll(-0.32, 0.32) * w,
        y + roll(-0.34, 0.34) * h,
        z + thick / 2 + 0.01 + i * 0.002,
        w * roll(0.25, 0.6),
        h * roll(0.2, 0.6),
        0.022,
        'concrete',
        true,
      );
  for (let i = 0; i < 9; i++) {
    const n = tops[(i * 5) % tops.length]!,
      x = -2.45 + (((i * 5) % tops.length) + 0.5) * step;
    if (n > 3 && !(v === 2 && ((i * 5) % 12 === 5 || (i * 5) % 12 === 6)))
      m.box(
        x,
        roll(0.2, n * course - 0.15),
        z + thick / 2 + 0.008,
        0.21,
        0.07,
        0.03,
        'brick',
        true,
      );
  }
  if (v === 2) {
    m.box(-0.0, 1.93, z, 1.3, 0.14, thick + 0.03, 'concrete');
    m.box(0, 0.93, z + 0.03, 1.0, 0.07, thick + 0.1, 'concrete');
    m.tilt(
      'box',
      [0.15, 1.42, z],
      [0.07, 0.98, 0.07],
      [0, 0, 0.2],
      'wood',
      true,
    );
    m.tilt(
      'box',
      [-0.36, 1.42, z],
      [0.07, 0.94, 0.07],
      [0, 0, 0],
      'wood',
      true,
    );
  } else if (v === 0) {
    // Buttress pier with a cut-off steel joist in its pocket.
    m.box(-2.12, 0.95, z + 0.28, 0.56, 1.9, 0.32, 'brick');
    m.add('shedN', -2.12, 2.03, z + 0.28, 0.56, 0.28, 0.32, 'concrete');
    m.box(-1.2, 1.9, z + 0.3, 0.14, 0.2, 0.42, 'rust');
  } else {
    m.tilt(
      'box',
      [0.1, 0.62, 0.2],
      [2.7, 0.2, 0.16],
      [0.1, 0.18, -0.24],
      'wood',
    );
    m.box(2.2, 0.4, z + 0.27, 0.46, 0.8, 0.3, 'brick');
  }
  // Fallen masonry: bonded lumps first, single bricks over and round them.
  const low = tops.indexOf(Math.min(...tops)),
    cx = Math.max(-1.3, Math.min(1.3, -2.45 + low * step));
  m.mound([cx, 0, 0.16], 2.2, 0.34, 0.72, 'brick', roll);
  m.mound([cx * 0.4, 0, 0.2], 2.6, 0.14, 0.7, 'concrete', roll);
  const lumps: [number, number, number, number][] = [
    [cx - 0.7, 0.18, 0.32, 0.55],
    [cx + 0.15, 0.24, 0.36, 0.62],
    [cx + 0.8, 0.14, 0.25, 0.42],
    [cx * -0.5, 0.12, 0.42, 0.34],
  ];
  for (const [x, y, lz, s] of lumps) {
    const size: P3 = [s, s * 0.62, s * 0.55],
      r: P3 = [roll(-0.35, 0.35), roll(-0.8, 0.8), roll(-0.3, 0.3)];
    m.tilt('box', [x, above(y, size, r), lz], size, r, 'brick');
  }
  // Front, end and back pieces that fix the footprint.
  m.tilt(
    'box',
    [cx - 0.3, 0.12, 0.62],
    [0.42, 0.18, 0.24],
    [0.1, 0.35, 0.05],
    'brick',
  );
  m.box(cx + 0.45, 0.06, -0.63, 0.44, 0.12, 0.34, 'brick');
  m.box(2.36, 0.06, 0.1, 0.24, 0.12, 0.3, 'brick');
  for (let i = 0; i < 62; i++) {
    const near = i % 4 ? 1 : 2.1,
      x = Math.max(-2.3, Math.min(2.3, cx + roll(-1.2, 1.2) * near)),
      bz = roll(-0.02, 0.66),
      pile = Math.max(
        0,
        0.3 - Math.abs(x - cx) * 0.2 - Math.abs(bz - 0.2) * 0.35,
      );
    m.tilt(
      'box',
      [x, 0.045 + pile + (i % 5 === 0 ? 0.05 : 0), bz],
      [0.215, 0.07, 0.1],
      [roll(-0.35, 0.35), roll(0, 3.1), roll(-0.35, 0.35)],
      i % 7 ? 'brick' : 'concrete',
      true,
    );
  }
};
const rebarBundle: Build = (m, v, roll) => {
  for (const z of [-1.55, 1.45])
    m.box(roll(-0.02, 0.02), 0.05, z, 0.8, 0.1, 0.13, 'wood');
  const bar = (
    x: number,
    y: number,
    z0: number,
    z1: number,
    t = 0.052,
    detail = false,
    recipe: Recipe = 'rust',
  ) =>
    m.tilt(
      'box',
      [x, y, (z0 + z1) / 2],
      [t, t, z1 - z0],
      [0, roll(-0.006, 0.006), roll(0, 1.5)],
      recipe,
      detail,
    );
  if (v === 2) {
    // Welded mesh mats, sprung at the corners, on battens.
    for (let l = 0; l < 4; l++) {
      const y = 0.115 + l * 0.085,
        dx = roll(-0.03, 0.03);
      m.group([dx, y, 0], [0, roll(-0.015, 0.015), 0], (g) => {
        for (let i = 0; i < 5; i++)
          g.box(
            -0.34 + i * 0.17,
            0,
            0,
            0.03,
            0.03,
            4.9,
            'rust',
            l < 3 && i % 4 !== 0,
          );
        for (let i = 0; i < 14; i++)
          g.box(
            0,
            0.024,
            -2.35 + i * 0.36,
            0.74,
            0.025,
            0.025,
            i % 5 ? 'rust' : 'iron',
            l < 2 || i % 3 !== 0,
          );
      });
      if (l < 3)
        for (const z of [-1.55, 1.45])
          m.box(dx, y + 0.052, z, 0.74, 0.04, 0.08, 'wood');
    }
    for (let i = 0; i < 6; i++)
      bar(
        -0.24 + i * 0.09,
        0.43 + (i % 2) * 0.03,
        -2.5 + roll(0, 0.4),
        2.45 - roll(0, 0.5),
      );
    m.box(0.1, 0.14, 0, 0.06, 0.06, 5, 'rust');
  } else {
    // Bars stacked in a rough triangle between the bearers' ends.
    const rows = v ? 4 : 5;
    for (let l = 0; l < rows; l++) {
      const n = 11 - l;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.062 + roll(-0.008, 0.008),
          outer = l === rows - 1 || i === 0 || i === n - 1;
        bar(
          x,
          0.128 + l * 0.055,
          -2.5 + (l === 0 && i === 4 ? 0 : roll(0, 0.35)),
          2.5 - (l === 0 && i === 4 ? 0 : roll(0, 0.35)),
          0.052,
          !outer && !(l === 0 && i === 4),
          (i + l) % 6 ? 'rust' : 'iron',
        );
      }
    }
    // Ties twisted round the bundle, some parted.
    for (const z of v ? [-1.9] : [-1.9, -0.2, 1.8])
      for (const s of [-1, 1]) {
        m.beam(
          [s * 0.37, 0.12, z],
          [s * 0.2, 0.13 + rows * 0.056, z + 0.02],
          0.02,
          'iron',
          true,
        );
        m.beam(
          [s * 0.2, 0.13 + rows * 0.056, z + 0.02],
          [0, 0.15 + rows * 0.056, z + 0.03],
          0.02,
          'iron',
          true,
        );
      }
    // Bent strays riding on top or fanning off the open end.
    for (let i = 0; i < (v ? 7 : 3); i++) {
      const x = roll(-0.24, 0.24),
        y = 0.16 + rows * 0.055,
        up = v ? roll(0.05, 0.11) : 0.03,
        turn = roll(-0.09, 0.09);
      m.beam([x, y, roll(-2.3, -1.2)], [x + turn, y, 0.6], 0.05, 'rust', i > 1);
      m.beam(
        [x + turn, y, 0.6],
        [x + turn * 2.4, y + up, 2.35 - i * 0.12],
        0.05,
        'rust',
        i > 1,
      );
    }
    if (v) m.box(0.05, 0.445, -0.6, 0.5, 0.1, 0.09, 'wood');
    else
      m.tilt('box', [0.02, 0.476, 0.2], [0.3, 0.05, 0.5], [0, 0.3, 0], 'iron');
  }
};
/** Rolled I section along z, origin at its centre. */
function girder(
  m: Rig,
  p: P3,
  r: P3,
  w: number,
  h: number,
  l: number,
  recipe: Recipe,
  riveted: boolean,
) {
  m.group(p, r, (g) => {
    g.box(0, 0, 0, 0.035, h - 0.06, l, recipe);
    for (const s of [-1, 1]) {
      g.box(0, s * (h / 2 - 0.025), 0, w, 0.05, l, recipe);
      if (!riveted) continue;
      g.box(0, s * (h / 2 - 0.075), 0, 0.17, 0.06, l - 0.02, 'iron', true);
      for (let i = 0; i < 12; i++)
        for (const q of [-1, 1])
          g.box(
            q * w * 0.3,
            s * (h / 2 + 0.006),
            -l / 2 + ((i + 0.5) * l) / 12,
            0.045,
            0.028,
            0.045,
            'iron',
            true,
          );
    }
    for (let i = 0; i < 3; i++)
      g.box(
        0,
        0,
        -l * 0.33 + i * l * 0.33,
        w * 0.86,
        h - 0.11,
        0.03,
        'iron',
        !riveted || i !== 1,
      );
  });
}
const girderStack: Build = (m, v, roll) => {
  for (const z of [-2.1, 0.1, 2.2])
    m.box(roll(-0.02, 0.02), 0.07, z, 1.98, 0.14, 0.2, 'wood');
  const h = 0.4,
    y = 0.14 + h / 2,
    skin = (i: number): Recipe => ((i + v) % 3 ? 'rust' : 'steel');
  for (let i = 0; i < 4; i++)
    girder(
      m,
      [-0.76 + i * 0.5, y, roll(-0.1, 0.1) * (i ? 1 : 0)],
      [0, roll(-0.012, 0.012), 0],
      0.4,
      h,
      i ? 5.7 : 6,
      skin(i),
      i === 3 || (v === 1 && i === 1),
    );
  if (v === 0) {
    for (const z of [-1.8, 1.7]) m.box(-0.1, 0.565, z, 1.7, 0.05, 0.12, 'wood');
    girder(m, [-0.42, 0.79, 0.12], [0, 0.02, 0], 0.36, 0.4, 5.4, 'rust', true);
    girder(
      m,
      [0.22, 0.79, -0.2],
      [0, -0.03, 0],
      0.36,
      0.4,
      5.0,
      'steel',
      false,
    );
    m.tilt('box', [0.76, 0.6, 0.2], [0.2, 0.1, 4.4], [0, 0.02, 0], 'iron');
  } else if (v === 1) {
    // One flung across the others, one cut short with a ragged end.
    girder(
      m,
      [0.1, 0.76, 0.3],
      [0.03, 0.16, 0.05],
      0.36,
      0.36,
      5.1,
      'rust',
      true,
    );
    girder(
      m,
      [-0.5, 0.64, -1.5],
      [0, -0.08, Math.PI / 2],
      0.3,
      0.36,
      2.4,
      'steel',
      false,
    );
    for (let i = 0; i < 4; i++)
      m.tilt(
        'shedS',
        [-0.62 + i * 0.09, 0.64, -0.26],
        [0.07, 0.24, 0.12],
        [0, 0, 0],
        'steel',
        true,
      );
  } else {
    // Bent and flattened salvage: channels, a rail, a buckled plate girder.
    girder(
      m,
      [-0.44, 0.75, -1.2],
      [0.035, 0.05, 0],
      0.34,
      0.36,
      2.9,
      'rust',
      true,
    );
    girder(
      m,
      [-0.42, 0.76, 1.45],
      [-0.03, -0.09, 0.06],
      0.34,
      0.36,
      2.6,
      'rust',
      true,
    );
    for (let i = 0; i < 3; i++) {
      m.box(0.32 + i * 0.24, 0.565, roll(-0.4, 0.4), 0.17, 0.05, 4.6, 'iron');
      m.box(0.32 + i * 0.24, 0.65, roll(-0.02, 0.02), 0.05, 0.12, 4.4, 'iron');
    }
    m.tilt(
      'box',
      [0.42, 0.76, 0.3],
      [0.8, 0.05, 2.2],
      [0.05, 0.12, -0.16],
      'steel',
    );
  }
  m.box(
    [0.72, 0.8, 0.62][v]!,
    v ? 0.58 : 0.7,
    -2.1,
    0.32,
    0.1,
    0.36,
    'rust',
    true,
  );
  for (let i = 0; i < 2; i++)
    m.beam(
      [-0.95, 0.2, -1.1 + i * 2.2],
      [-0.95, 0.52, -1.1 + i * 2.2],
      0.05,
      'iron',
      true,
    );
};
export const RUINS: Record<string, Build> = {
  'broken-column': brokenColumn,
  'collapsed-wall': collapsedWall,
  'rebar-bundle': rebarBundle,
  'girder-stack': girderStack,
};
