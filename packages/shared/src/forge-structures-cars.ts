import type { Recipe } from './forge-data';
import type { Rig, Build, Roll } from './forge-structures-kit';
import {
  TYRE,
  carWheel,
  doorEnd,
  flank,
  lamp,
  shards,
  engine,
  steering,
  greenhouse,
  bed,
  type Car,
  type Damage,
  type Wheel,
} from './forge-structures-car-parts';
function car(m: Rig, c: Car, d: Damage, roll: Roll) {
  const [front, back] = [-c.length / 2 + 0.12, c.length / 2 - 0.1],
    [zf, zr] = c.axles,
    [foot, , , tail] = c.cabin,
    w = c.width - 0.06,
    x = w / 2 - 0.05,
    sill = 0.27,
    belt = c.belt,
    // With both front wheels gone the car kneels on its drums.
    kneel =
      d.wheels[0] === 'off' && d.wheels[1] === 'off'
        ? -Math.asin(0.19 / (zr - zf))
        : 0;
  m.group([0, zr * Math.sin(kneel), 0], [kneel, 0, 0], (g) => {
    g.box(
      0,
      sill + 0.04,
      (front + back) / 2,
      w - 0.2,
      0.08,
      back - front - 0.3,
      'iron',
    );
    d.wheels.forEach((state, i) =>
      carWheel(g, (i % 2 ? 1 : -1) * (x - 0.09), i < 2 ? zf : zr, state),
    );
    for (const z of [zf, zr]) g.box(0, TYRE / 2, z, w - 0.5, 0.1, 0.12, 'iron');
    for (const s of [-1, 1]) {
      const rear = doorEnd(c),
        skin = s === d.doorless ? d.odd : d.paint;
      flank(g, s * x, front, zf + 0.42, sill + 0.04, belt, zf, d.paint);
      flank(
        g,
        s * x,
        zr - 0.42,
        back,
        sill + 0.08,
        c.pickup ? belt + 0.02 : belt,
        zr,
        skin,
      );
      if (s === d.doorless) {
        g.box(
          s * x,
          sill + 0.05,
          (zf + 0.42 + rear) / 2,
          0.12,
          0.12,
          rear - zf - 0.42,
          'rust',
        );
        g.box(
          s * (x - 0.02),
          (sill + belt) / 2,
          zf + 0.46,
          0.08,
          belt - sill,
          0.05,
          'iron',
          true,
        );
      } else
        g.box(
          s * x,
          (sill + belt) / 2 + 0.02,
          (zf + 0.42 + rear) / 2,
          0.11,
          belt - sill - 0.04,
          rear - zf - 0.46,
          d.paint,
        );
      if (zr - 0.42 - rear > 0.05)
        g.box(
          s * x,
          (sill + belt) / 2 + 0.02,
          (rear + zr - 0.42) / 2,
          0.11,
          belt - sill - 0.04,
          zr - 0.42 - rear - 0.03,
          d.paint,
        );
      if (s !== d.doorless) {
        g.box(
          s * (x + 0.06),
          belt - 0.16,
          rear - 0.16,
          0.03,
          0.035,
          0.15,
          'galvanized',
          true,
        );
        g.box(
          s * (x + 0.057),
          sill + 0.17,
          (zf + 0.42 + rear) / 2,
          0.012,
          0.16,
          0.7,
          'rust',
          true,
        );
      }
      // Rounded wing crowns, a waist strip and the sill's rust line.
      const crown = (z0: number, z1: number) =>
        g.add(
          'vaultZ',
          s * (x - 0.1),
          belt + 0.045,
          (z0 + z1) / 2,
          0.3,
          0.09,
          z1 - z0,
          d.paint,
        );
      crown(front + 0.02, foot + 0.02);
      if (!c.pickup) crown(tail - 0.25, back - 0.02);
      const strip = (z0: number, z1: number) =>
        g.box(
          s * (x + 0.055),
          belt - 0.07,
          (z0 + z1) / 2,
          0.016,
          0.03,
          z1 - z0,
          'galvanized',
          true,
        );
      if (s === d.doorless) {
        strip(front + 0.05, zf + 0.42);
        strip(rear + 0.02, back - 0.05);
      } else strip(front + 0.05, back - 0.05);
      lamp(
        g,
        s * (x - 0.13),
        belt - 0.13,
        front - 0.01,
        0.2,
        s > 0 === d.crushed >= 0,
      );
      g.box(
        s * (x - 0.08),
        belt - 0.15,
        back + 0.005,
        0.12,
        0.16,
        0.03,
        s === d.doorless ? 'iron' : 'rust',
        true,
      );
    }
    // Nose: slam panel, grille recess and bars.
    g.box(0, belt - 0.03, front + 0.04, w - 0.42, 0.12, 0.09, d.paint);
    g.box(0, sill + 0.13, front + 0.05, w - 0.2, 0.14, 0.09, d.paint);
    g.box(0, belt - 0.21, front + 0.09, w - 0.5, 0.26, 0.06, 'iron');
    for (let i = 0; i < 4; i++)
      if (i !== (d.crushed ? 2 : 1))
        g.box(
          0,
          belt - 0.3 + i * 0.065,
          front + 0.045,
          w - 0.62,
          0.02,
          0.03,
          'galvanized',
          true,
        );
    // Bonnet lid hinged at the scuttle.
    const lid = foot - front - 0.06,
      rise = Math.min(
        0.7,
        Math.asin(Math.min(0.95, (c.height - belt - 0.14) / lid)),
      );
    g.box(0, belt + 0.02, foot + 0.02, w - 0.24, 0.1, 0.14, d.paint);
    g.box(0, 0.555, foot + 0.03, w - 0.3, belt - 0.45, 0.05, 'iron');
    if (d.bonnet !== 'gone')
      g.group(
        [0, belt + 0.03, foot - 0.05],
        [
          d.bonnet === 'sprung' ? rise : 0.012,
          0,
          d.bonnet === 'sprung' ? 0.03 : 0,
        ],
        (q) => {
          q.box(
            0,
            0.0,
            -lid / 2,
            w - 0.52,
            0.03,
            lid,
            d.bonnet === 'sprung' ? d.odd : d.paint,
          );
          q.add(
            'vaultZ',
            0,
            0.05,
            -lid / 2,
            w - 0.62,
            0.075,
            lid - 0.04,
            d.bonnet === 'sprung' ? d.odd : d.paint,
          );
          q.box(0, 0.093, -lid / 2, 0.035, 0.02, lid - 0.1, 'galvanized', true);
        },
      );
    if (d.bonnet !== 'shut') {
      engine(g, 0.6, (front + foot) / 2 + 0.1);
      g.box(0, 0.58, front + 0.2, w - 0.8, 0.46, 0.06, 'rust');
      g.box(-0.55, 0.66, foot - 0.3, 0.2, 0.18, 0.28, 'rubber', true);
    } else g.box(0, 0.55, (front + foot) / 2, w - 0.5, 0.3, lid - 0.3, 'iron');
    greenhouse(g, c, d, belt, w, roll);
    // Seats down to springs, dash and wheel.
    for (const s of [-1, 1]) {
      g.box(s * 0.36, 0.47, foot + 0.86, 0.56, 0.26, 0.5, 'rubber');
      g.tilt(
        'box',
        [s * 0.36, 0.82, foot + 1.13],
        [0.54, 0.5, 0.1],
        [0.2, 0, 0],
        s > 0 ? 'rubber' : 'iron',
      );
    }
    g.box(0, belt - 0.08, foot + 0.2, w - 0.3, 0.16, 0.18, 'iron');
    steering(g, [-0.36, belt + 0.02, foot + 0.42], 0.36, 0.9, 'rubber');
    g.beam(
      [-0.36, belt - 0.08, foot + 0.25],
      [-0.36, belt + 0.02, foot + 0.42],
      0.03,
      'iron',
      true,
    );
    if (c.pickup) bed(g, c, d, back, w, roll);
    else {
      const deck = back - tail - 0.04,
        up = Math.min(
          0.8,
          Math.asin(Math.min(0.95, (c.height - belt - 0.12) / deck)),
        );
      if (tail - foot > 1.6)
        g.box(0, 0.55, tail - 0.52, w - 0.34, 0.24, 0.5, 'rubber');
      g.box(0, 0.58, tail - 0.08, w - 0.2, belt - 0.5, 0.05, 'iron');
      g.box(0, belt + 0.02, tail, w - 0.24, 0.09, 0.1, d.paint);
      g.box(
        0,
        (sill + belt) / 2 - 0.1,
        back - 0.03,
        w - 0.2,
        belt - sill - 0.24,
        0.08,
        d.paint,
      );
      if (d.boot !== 'gone')
        g.group(
          [0, belt + 0.03, tail + 0.03],
          [d.boot === 'sprung' ? -up : 0.03, 0, 0],
          (q) => {
            q.box(0, 0, deck / 2, w - 0.42, 0.03, deck, d.paint);
            q.add(
              'vaultZ',
              0,
              0.045,
              deck / 2,
              w - 0.5,
              0.07,
              deck - 0.03,
              d.paint,
            );
            q.box(0, -0.1, deck, w - 0.44, 0.22, 0.04, d.paint);
          },
        );
      else
        g.heap(
          [0, 0.44, (tail + back) / 2],
          0.5,
          deck * 0.4,
          0.14,
          10,
          0.2,
          ['rust', 'iron'],
          roll,
          true,
        );
      g.box(0, 0.4, (tail + back) / 2, w - 0.3, 0.1, deck, 'iron');
    }
    // Bumpers: chrome gone dull, one end dropped on the worst.
    const chrome = d.paint === 'rust' ? 'rust' : 'galvanized';
    g.tilt(
      'box',
      [0, 0.44, front - 0.06],
      [c.width - 0.02, 0.13, 0.09],
      [0, 0, d.bonnet === 'gone' ? 0.1 : 0],
      chrome,
    );
    g.tilt(
      'box',
      [0, 0.46, back + 0.05],
      [c.width - 0.08, 0.12, 0.09],
      [0, 0, d.crushed ? -0.09 : 0],
      chrome,
    );
    for (const s of [-1, 1]) {
      g.box(s * 0.42, 0.46, front - 0.075, 0.06, 0.2, 0.1, 'iron', true);
      g.box(s * 0.5, 0.42, front + 0.04, 0.06, 0.08, 0.2, 'iron', true);
    }
    g.box(0.12, 0.6, back + 0.02, 0.36, 0.11, 0.03, 'pale', true);
    g.beam(
      [0.5, 0.28, back - 1.2],
      [0.52, 0.24, back + 0.03],
      0.05,
      'rust',
      true,
    );
  });
  // Glass and scale shed around the car, inside its own outline.
  for (let i = 0; i < 10; i++)
    m.tilt(
      'box',
      [roll(-0.42, 0.42) * c.width, 0, roll(-0.4, 0.4) * c.length],
      [roll(0.05, 0.16), 0.02, roll(0.05, 0.14)],
      [0, roll(0, 3), 0],
      i % 3 ? 'glass' : 'rust',
      true,
    );
}
const DAMAGE: Damage[] = [
  {
    paint: 'steel',
    odd: 'rust',
    bonnet: 'sprung',
    boot: 'shut',
    crushed: 0,
    doorless: 0,
    wheels: ['off', 'off', 'flat', 'on'],
  },
  {
    paint: 'rust',
    odd: 'iron',
    bonnet: 'shut',
    boot: 'sprung',
    crushed: 1,
    doorless: -1,
    wheels: ['flat', 'flat', 'on', 'flat'],
  },
  {
    paint: 'tarp',
    odd: 'rust',
    bonnet: 'gone',
    boot: 'gone',
    crushed: 0,
    doorless: 1,
    wheels: ['on', 'flat', 'block', 'block'],
  },
];
const build =
  (c: Car): Build =>
  (m, v, roll) =>
    car(m, c, DAMAGE[v]!, roll);
/** Forward-control van: snub nose, split screen, barn doors. */
const van: Build = (m, v, roll) => {
  const d = DAMAGE[v]!,
    paint: Recipe = v === 1 ? 'rust' : v === 2 ? 'galvanized' : 'steel',
    [front, back] = [-2.42, v === 1 ? 2.1 : 2.46],
    w = 2.02,
    x = w / 2 - 0.05,
    belt = 1.2,
    top = 2.18,
    [zf, zr] = [-1.62, 1.32],
    wheels: Wheel[][] = [
      ['flat', 'on', 'off', 'off'],
      ['flat', 'flat', 'flat', 'flat'],
      ['block', 'block', 'on', 'flat'],
    ];
  const squat = v === 0 ? 0.2 / (zr - zf) : 0;
  m.group([0, zf * squat, 0], [Math.asin(squat), 0, 0], (g) => {
    g.box(
      0,
      0.36,
      (front + back) / 2,
      w - 0.2,
      0.1,
      back - front - 0.3,
      'iron',
    );
    wheels[v]!.forEach((state, i) =>
      carWheel(
        g,
        (i % 2 ? 1 : -1) * (x - 0.1),
        i < 2 ? zf : zr,
        state,
        0.68,
        0.2,
      ),
    );
    for (const z of [zf, zr]) g.box(0, 0.34, z, w - 0.5, 0.1, 0.12, 'iron');
    for (const s of [-1, 1]) {
      flank(g, s * x, front + 0.06, zf + 0.42, 0.34, belt, zf, paint);
      flank(g, s * x, zr - 0.42, back, 0.34, belt, zr, paint);
      // The load door is out on one side of the first van.
      const open = v === 0 && s > 0,
        z0 = zf + 0.42,
        z1 = zr - 0.42,
        cut = 0.42;
      if (!open)
        g.box(
          s * x,
          (0.32 + belt) / 2,
          (z0 + z1) / 2,
          0.1,
          belt - 0.32,
          z1 - z0,
          s === d.doorless ? d.odd : paint,
        );
      else {
        g.box(s * x, 0.36, (z0 + z1) / 2, 0.12, 0.12, z1 - z0, 'rust');
        g.box(s * x, (0.32 + top) / 2, z1 - 0.05, 0.09, top - 0.32, 0.1, paint);
        g.box(
          s * x,
          (0.32 + top) / 2,
          z0 + 0.05,
          0.08,
          top - 0.32,
          0.08,
          paint,
        );
      }
      // Upper side: cab window, then blank or glazed panels.
      const u0 = open ? z1 - 0.1 : z0 + cut - 0.1;
      g.tilt(
        'box',
        [s * (x - 0.035), (belt + top) / 2, (u0 + back) / 2],
        [0.07, top - belt, back - u0],
        [0, 0, s * 0.07],
        paint,
      );
      g.box(
        s * (x - 0.02),
        (belt + top) / 2,
        z0 + 0.06,
        0.07,
        top - belt,
        0.08,
        paint,
      );
      g.beam(
        [s * (x - 0.02), belt, front + 0.1],
        [s * (x - 0.1), top, front + 0.42],
        0.08,
        paint,
      );
      g.box(
        s * (x - 0.05),
        top,
        (front + 0.4 + back) / 2,
        0.12,
        0.1,
        back - front - 0.42,
        paint,
      );
      // Waist strip and shut lines; an open doorway has neither.
      const strip = (a: number, b: number) =>
        g.box(
          s * (x + 0.055),
          belt - 0.02,
          (a + b) / 2,
          0.02,
          0.05,
          b - a,
          v === 2 ? 'rust' : 'galvanized',
          true,
        );
      if (open) {
        strip(front + 0.08, z0 + 0.09);
        strip(z1 - 0.1, back - 0.08);
      } else strip(front + 0.08, back - 0.08);
      for (const z of open ? [] : [z0 + 0.02, u0 + 0.02, 0.35])
        g.box(s * (x + 0.056), 0.8, z, 0.014, 0.8, 0.018, 'iron', true);
      g.box(
        s * (x + 0.07),
        belt - 0.16,
        z0 - 0.15,
        0.03,
        0.04,
        0.15,
        'galvanized',
        true,
      );
      for (let i = 0; i < 5; i++)
        g.tilt(
          'box',
          [s * (x + 0.01), 1.98, 0.9 + i * 0.16],
          [0.03, 0.2, 0.07],
          [0, 0, s * 0.07],
          'iron',
          true,
        );
      if (v === 2 && s < 0)
        // Sheet rusted through over the back wheel.
        for (let i = 0; i < 4; i++)
          g.tilt(
            'box',
            [s * (x + 0.05), 0.5 + (i % 2) * 0.17, back - 0.5 + i * 0.1],
            [0.03, 0.24, 0.17],
            [i * 0.6, 0, 0],
            'iron',
            true,
          );
      shards(
        g,
        [s * (x - 0.03), belt + 0.01, front + 0.2],
        [s * (x - 0.03), belt + 0.01, z0],
        6,
        roll,
      );
      lamp(g, s * 0.66, 0.86, front + 0.0, 0.22, s > 0 !== (v === 1));
    }
    // Nose with a shallow bow, split screen above.
    g.box(0, 0.78, front + 0.09, w - 0.14, 0.86, 0.14, paint);
    g.add('vaultX', 0, 1.22, front + 0.12, w - 0.16, 0.05, 0.2, paint);
    g.box(0, 0.86, front + 0.005, 0.7, 0.32, 0.04, 'iron', true);
    for (let i = 0; i < 4; i++)
      g.box(
        0,
        0.75 + i * 0.075,
        front - 0.015,
        0.66,
        0.02,
        0.03,
        'galvanized',
        true,
      );
    g.beam([0, belt, front + 0.09], [0, top, front + 0.4], 0.06, paint);
    for (const s of [-1, 1]) {
      const whole = v === 2 ? s < 0 : v === 0;
      if (whole)
        g.tilt(
          'box',
          [s * 0.44, (belt + top) / 2, front + 0.24],
          [0.8, 1, 0.016],
          [Math.atan2(0.31, top - belt), 0, 0],
          'glass',
          true,
        );
      else
        shards(
          g,
          [s * 0.08, belt + 0.04, front + 0.12],
          [s * 0.84, belt + 0.04, front + 0.12],
          6,
          roll,
        );
    }
    // Roof: shallow vault, rear half caved on the third van.
    const length = back - front - 0.36;
    if (v === 2) {
      g.add('vaultZ', 0, top + 0.1, front + 1.35, w - 0.3, 0.12, 1.98, paint);
      g.box(0, top + 0.03, front + 1.35, w - 0.24, 0.05, 2, paint);
      g.tilt(
        'box',
        [-0.42, top - 0.16, 1.2],
        [1, 0.05, 2.5],
        [0.03, 0, -0.42],
        'rust',
      );
      g.tilt(
        'box',
        [0.44, top - 0.16, 1.2],
        [0.96, 0.05, 2.46],
        [0.03, 0, 0.42],
        paint,
      );
    } else {
      g.box(
        0,
        top + 0.03,
        front + 0.38 + length / 2,
        w - 0.24,
        0.05,
        length,
        paint,
      );
      g.add(
        'vaultZ',
        0,
        top + 0.1,
        front + 0.38 + length / 2,
        w - 0.3,
        0.12,
        length - 0.04,
        paint,
      );
      for (let i = 0; i < 5; i++)
        g.box(0, top + 0.15, -1.6 + i * 0.8, w - 0.9, 0.035, 0.05, paint, true);
    }
    // Rear: barn doors, one swung right back on the second van.
    g.box(0, 0.42, back - 0.04, w - 0.12, 0.2, 0.1, paint);
    const leaf = (s: number, angle: number) =>
      g.group([s * (x - 0.05), 0, back - 0.03], [0, angle, 0], (q) => {
        q.box(-s * 0.46, 0.92, 0, 0.88, 0.8, 0.05, s > 0 ? d.odd : paint);
        for (const h of [1.36, 2.1])
          q.box(-s * 0.46, h, 0, 0.88, 0.1, 0.05, paint);
        for (const h of [0.05, 0.87])
          q.box(-s * h, 1.73, 0, 0.08, 0.68, 0.05, paint);
        q.box(-s * 0.8, 1.1, 0.04, 0.05, 0.16, 0.04, 'galvanized', true);
        if (angle) return;
        q.box(-s * 0.46, 1.73, 0, 0.76, 0.66, 0.014, 'glass', true);
      });
    if (v === 1) {
      leaf(-1, 0);
      leaf(1, 1.05);
    } else {
      leaf(-1, 0);
      if (v === 0) leaf(1, 0);
      else
        g.tilt(
          'box',
          [0.3, 0.72, back - 0.42],
          [0.86, 1.6, 0.05],
          [-1.25, 0.12, 0],
          'rust',
        );
    }
    // Cab and load.
    for (const s of [-1, 1]) {
      g.box(s * 0.5, 0.78, -1.35, 0.52, 0.18, 0.46, 'rubber');
      g.tilt(
        'box',
        [s * 0.5, 1.12, -1.08],
        [0.5, 0.56, 0.1],
        [0.14, 0, 0],
        s < 0 ? 'rubber' : 'iron',
      );
    }
    g.box(0, 0.56, -1.2, w - 0.24, 0.3, 0.9, 'iron');
    g.box(0, 1.1, front + 0.26, w - 0.3, 0.2, 0.2, 'iron');
    steering(g, [-0.5, 1.2, -1.8], 0.42, 0.45, 'rubber');
    g.beam([-0.5, 1.1, front + 0.3], [-0.5, 1.2, -1.8], 0.04, 'iron', true);
    g.box(0, 0.98, -0.86, w - 0.24, 1.1, 0.04, 'iron');
    g.heap(
      [0.1, 0.38, 0.6],
      0.6,
      1.1,
      0.35,
      16,
      0.4,
      ['wood', 'rust', 'iron'],
      roll,
      true,
    );
    g.tilt(
      'box',
      [0, 0.46, front - 0.045],
      [2.08, 0.14, 0.14],
      [0, 0, v === 2 ? 0.07 : 0],
      v === 0 ? 'galvanized' : 'rust',
    );
    g.box(0, 0.44, back + 0.06, 1.96, 0.12, 0.08, 'rust');
    g.box(0, 0.62, front - 0.005, 0.44, 0.11, 0.04, 'pale', true);
  });
  // Height datum: roof vent.
  m.box(0.3, top + 0.12, -0.6, 0.4, 0.08, 0.3, 'iron', v !== 2);
};
export const CARS: Record<string, Build> = {
  'sedan-wreck': build({
    length: 4.5,
    width: 1.9,
    height: 1.42,
    belt: 0.86,
    axles: [-1.42, 1.32],
    cabin: [-0.62, -0.18, 0.86, 1.32],
  }),
  'hatchback-wreck': build({
    length: 3.8,
    width: 1.84,
    height: 1.48,
    belt: 0.88,
    axles: [-1.18, 1.14],
    cabin: [-0.62, -0.22, 1.2, 1.54],
  }),
  'pickup-wreck': build({
    length: 4.58,
    width: 1.86,
    height: 1.8,
    belt: 1.02,
    axles: [-1.45, 1.35],
    cabin: [-0.72, -0.42, 0.24, 0.36],
    pickup: true,
  }),
  'van-wreck': van,
};
