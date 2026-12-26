import type { Recipe } from './forge-data';
import { QUARTER, type Build, type Rig } from './forge-structures-kit';
import {
  wheelset,
  bogie,
  underframe,
  brakeStaff,
  rungs,
} from './forge-structures-rail-gear';
const hopperWagon: Build = (m, v, roll) => {
  const skin: Recipe = v === 1 ? 'rust' : 'steel',
    end = 3.28;
  underframe(m, 8, 2.86, v === 1 ? 3 : 0);
  for (const z of [-2.35, 2.35]) {
    wheelset(m, z, 1.1);
    for (const s of [-1, 1]) {
      // Leaf springs and W-iron guards on the solebars.
      for (let i = 0; i < 3; i++)
        m.box(
          s * 1.16,
          0.66 + i * 0.05,
          z,
          0.12,
          0.04,
          0.55 + i * 0.28,
          'iron',
          true,
        );
      for (const q of [-1, 1])
        m.beam(
          [s * 1.22, 0.95, z + q * 0.42],
          [s * 1.22, 0.34, z + q * 0.17],
          0.07,
          'steel',
        );
    }
  }
  // Body: straight band above, floors sloping to two bottom doors.
  const mid = 2.5,
    low = 1.24;
  for (const s of [-1, 1]) {
    const torn = v === 1 && s > 0;
    if (torn) {
      // One side sheet has burst outwards at the far end.
      m.box(1.36, (mid + 3.46) / 2, -0.8, 0.06, 3.46 - mid, 4.9, skin);
      m.tilt(
        'box',
        [1.42, 2.9, 2.42],
        [0.05, 0.86, 1.5],
        [0.12, 0.09, 0.05],
        skin,
      );
    } else
      m.box(s * 1.36, (mid + 3.46) / 2, 0, 0.06, 3.46 - mid, end * 2, skin);
    m.box(s * 1.35, (mid + low) / 2, 0, 0.05, mid - low, 2.6, skin);
    for (const e of [-1, 1]) {
      // Triangular side sheets under the straight band.
      m.tilt(
        e > 0 ? 'shedN' : 'shedS',
        [s * 1.35, (mid + low) / 2, e * 2.27],
        [0.05, mid - low, 1.94],
        [0, 0, Math.PI],
        skin,
      );
      m.box(
        s * 1.3,
        (mid + 1.16) / 2,
        e * (end - 0.06),
        0.12,
        mid - 1.16,
        0.12,
        'iron',
      );
      m.beam(
        [s * 1.22, 1.2, e * 2.1],
        [s * 1.22, mid, e * (end - 0.1)],
        0.07,
        'iron',
        true,
      );
    }
    m.box(s * 1.42, 3.46, 0, 0.12, 0.1, end * 2 + 0.12, 'iron');
    m.box(s * 1.41, mid, 0, 0.07, 0.09, end * 2, 'iron', true);
    for (let i = 0; i < 8; i++)
      if (!(torn && i > 5))
        m.box(
          s * 1.42,
          (mid + 3.46) / 2,
          -3.1 + i * 0.885,
          0.08,
          0.92,
          0.09,
          'iron',
          true,
        );
    for (const z of [-1.2, 0, 1.2])
      m.box(s * 1.4, (mid + low) / 2, z, 0.07, mid - low, 0.08, 'iron', true);
    // The burst sheet has taken its rivets along.
    m.rivets(
      [s * 1.4, 2.62, -3.1],
      [s * 1.4, 2.62, torn ? 1.33 : 3.1],
      torn ? 11 : 15,
      0.035,
    );
    // Ends and their sloping floors.
    m.box(0, (mid + 3.46) / 2, s * end, 2.68, 3.46 - mid, 0.06, skin);
    m.box(0, 3.46, s * (end + 0.02), 2.84, 0.1, 0.12, 'iron');
    m.tilt(
      'box',
      [0, (mid + low) / 2, s * 2.27],
      [2.66, 0.05, Math.hypot(1.94, mid - low)],
      [-s * Math.atan2(mid - low, 1.94), 0, 0],
      skin,
    );
    for (const x of [-0.7, 0, 0.7])
      m.box(x, 2.98, s * (end + 0.06), 0.08, 0.9, 0.07, 'iron', true);
    // Discharge chutes and their door gear.
    m.tilt(
      'taper',
      [0, 0.95, s * 0.62],
      [1.5, 0.62, 1.05],
      [Math.PI, 0, 0],
      skin,
    );
    if (v === 2 && s > 0)
      m.tilt('box', [0.1, 0.5, 0.95], [0.86, 0.04, 0.62], [1.1, 0, 0], 'iron');
    else m.box(0, 0.63, s * 0.62, 0.96, 0.05, 0.7, 'iron', true);
    m.rod('x', 0, 0.86, s * 1.12, 0.06, 2.6, 'galvanized', true);
    m.handwheel('x', 1.3, 0.86, s * 1.12, 0.36, 'rust');
  }
  m.box(0, low, 0, 2.6, 0.06, 2.7, 'iron');
  brakeStaff(m, -1.05, 3.5, 2.6);
  rungs(m, 0.95, 3.42, 1.2, 3.5);
  rungs(m, -0.95, -3.42, 1.2, 3.5);
  if (v === 0) {
    m.box(0, 2.98, 0, 2.66, 0.3, 6.4, 'iron');
    m.add('prismZ', 0, 3.22, -0.4, 2.3, 0.44, 4.9, 'iron');
    m.heap(
      [0, 3.12, 0],
      1.1,
      3,
      0.28,
      46,
      0.36,
      ['iron', 'rust', 'iron'],
      roll,
    );
  } else if (v === 2) {
    // Banked against one end and run down to the open door, one even slope
    // from the hopper floor up.
    const slope = 0.43,
      rise = 2.6 * Math.tan(slope);
    m.add('shedN', 0, 1.27 + rise / 2, 0, 2.6, rise, 2.6, 'rust');
    m.group([0, 1.27 + rise, -1.3], [slope, 0, 0], (g) => {
      g.box(0, -0.3, -0.85, 2.6, 0.6, 2.3, 'rust');
      g.add('pyramid', 0, 0.1, -0.6, 1.9, 0.3, 2.4, 'rust');
      g.heap([0, 0, 0.1], 1, 2, 0.12, 26, 0.32, ['rust', 'iron'], roll);
    });
    m.heap(
      [0.1, 0.05, 0.8],
      1,
      0.8,
      0.36,
      22,
      0.24,
      ['rust', 'iron'],
      roll,
      true,
    );
    m.add('pyramid', 0.1, 0.2, 0.8, 1.7, 0.4, 1.4, 'rust', true);
  } else
    m.heap(
      [0, 1.28, 0],
      0.9,
      1.2,
      0.04,
      18,
      0.26,
      ['rust', 'iron'],
      roll,
      true,
    );
  // Raised greedy boards or the rim itself set the height.
  for (const s of [-1, 1])
    m.box(
      s * 1.38,
      3.555,
      v === 2 ? -0.7 : 0,
      0.05,
      0.09,
      v === 2 ? 5 : 6.3,
      'wood',
    );
};
const flatWagon: Build = (m, v, roll) => {
  underframe(m, 10, 2.94, v === 2 ? -1 : 0);
  bogie(m, -3.1, 1.75, v === 1 ? -1 : 0);
  bogie(m, 3.1, 1.75);
  for (const z of [-3.1, -1.5, 0, 1.5, 3.1])
    m.box(0, 1.08, z, 2.5, 0.12, 0.12, 'iron', true);
  // Deck of worn planks laid across; the damaged stretch shows the frame.
  const count = 31,
    pitch = 8.94 / count;
  for (let i = 0; i < count; i++) {
    const z = -4.47 + (i + 0.5) * pitch,
      gap = v === 1 ? i > 11 && i < 18 : roll() < 0.07;
    if (gap && i !== 14) continue;
    m.tilt(
      'box',
      [roll(-0.02, 0.02), 1.215 + roll(-0.008, 0.008), z],
      [2.86, 0.07, pitch - 0.02],
      [0, i === 14 && v === 1 ? 0.13 : 0, 0],
      'wood',
    );
  }
  // Stake pockets, some stanchions bent or lost.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = -4.05 + i * 1.62;
      m.box(s * 1.42, 1.08, z, 0.1, 0.24, 0.15, 'iron', true);
      m.box(s * 1.4, 1.05, z + 0.5, 0.08, 0.12, 0.05, 'rust', true);
      if (roll() < 0.3) continue;
      const lean = roll() < 0.35 ? roll(-0.35, 0.35) : 0;
      m.tilt(
        'box',
        [s * 1.42, 1.42, z + lean * 0.22],
        [0.08, 0.5, 0.09],
        [lean, 0, 0],
        'rust',
      );
    }
  brakeStaff(m, -1.1, -4.5, 1.7);
  if (v === 0) {
    // Billets on bearers, chained down.
    for (const z of [-2.1, 0.4]) m.box(0, 1.29, z, 2.2, 0.08, 0.14, 'wood');
    for (let i = 0; i < 6; i++)
      m.box(
        -0.88 + i * 0.34,
        1.44,
        -0.85 + roll(-0.25, 0.25),
        0.24,
        0.22,
        3.7,
        i % 3 ? 'rust' : 'iron',
      );
    for (let i = 0; i < 3; i++)
      m.box(
        -0.5 + i * 0.42,
        1.62,
        -0.6 + roll(-0.3, 0.3),
        0.24,
        0.14,
        3.4,
        'iron',
      );
    for (const z of [-1.7, 0.2]) {
      m.beam([-1.3, 1.26, z], [-0.62, 1.7, z], 0.05, 'iron', true);
      m.beam([-0.62, 1.7, z], [0.5, 1.7, z], 0.05, 'iron', true);
      m.beam([0.5, 1.7, z], [1.3, 1.26, z], 0.05, 'iron', true);
    }
  } else if (v === 1) {
    for (let i = 0; i < 6; i++)
      m.tilt(
        'box',
        [
          -0.2 + roll(-0.1, 0.1),
          1.35 + Math.floor(i / 4) * 0.16,
          2.2 + (i % 4) * 0.33,
        ],
        [2.3, 0.15, 0.26],
        [0, roll(-0.09, 0.09), 0],
        'wood',
      );
    m.heap(
      [0.3, 1.21, -2.8],
      0.8,
      0.9,
      0.14,
      14,
      0.24,
      ['iron', 'rust'],
      roll,
      true,
    );
  } else {
    // Bent plates sliding off their bearers, thin battens on the deck.
    for (const z of [0.3, 2.4]) m.box(0, 1.26, z, 2.7, 0.04, 0.12, 'wood');
    for (let i = 0; i < 4; i++)
      m.tilt(
        'box',
        [0.05 * i, 1.29 + i * 0.036, 1.4 - i * 0.12],
        [2.3 - i * 0.1, 0.035, 3.6],
        [0, 0.03 * i - 0.05, 0],
        i % 2 ? 'rust' : 'steel',
      );
    m.tilt(
      'box',
      [0.1, 1.5, 1.2],
      [1.9, 0.03, 2.8],
      [-0.06, 0.14, 0.05],
      'rust',
    );
    m.rod('z', -0.95, 1.37, -2.6, 0.22, 2.9, 'rust');
    m.rod('z', -0.68, 1.37, -2.5, 0.22, 2.7, 'iron');
    m.rod('z', -0.81, 1.56, -2.4, 0.22, 2.8, 'rust');
  }
};
/** Big round along z. Unlike a rod it stays twelve-sided at lod 1, like the
 * domed ends of the tank. */
const barrel = (g: Rig, z: number, dia: number, length: number, skin: Recipe) =>
  g.tilt('cylinderX', [0, 0, z], [length, dia, dia], [0, QUARTER, 0], skin);
const tankWagon: Build = (m, v, roll) => {
  underframe(m, 9, 2.96, v === 1 ? 1 : 0);
  bogie(m, -2.75, 1.7);
  bogie(m, 2.75, 1.7, v === 2 ? 1 : 0);
  const y = 2.24,
    half = 3.35,
    skin: Recipe = v === 0 ? 'iron' : v === 1 ? 'rust' : 'steel';
  for (const z of [-2.5, 0, 2.5]) {
    m.add('taper', 0, 1.33, z, 2.1, 0.46, 0.42, 'iron');
    m.rivets([-0.9, 1.22, z + 0.22], [0.9, 1.22, z + 0.22], 6);
  }
  m.group([0, y, 0], v === 2 ? [0.012, 0.02, 0.05] : [0, 0, 0], (g) => {
    barrel(g, 0, 2.04, half * 2, skin);
    // The same barrel turned half a facet rounds the outline close up.
    g.tilt(
      'cylinderZ',
      [0, 0, 0],
      [2.04, 2.04, half * 2 - 0.02],
      [0, 0, Math.PI / 12],
      skin,
      true,
    );
    for (const s of [-1, 1]) {
      const caved = v === 1 && s > 0;
      if (caved) {
        barrel(g, half - 0.03, 1.9, 0.1, 'iron');
        for (let i = 0; i < 5; i++)
          g.tilt(
            'box',
            [0.4 - i * 0.16, 0.2 - i * 0.12, half + 0.05],
            [0.3, 0.42, 0.03],
            [0.5, 0.2, 0.9 * i],
            'rust',
            true,
          );
      } else
        g.tilt(
          'dome',
          [0, 0, s * (half + 0.17)],
          [2.02, 0.36, 2.02],
          [s * QUARTER, 0, 0],
          skin,
        );
      g.hoop('z', 0, 0, s * (half - 0.05), 2.09, 0.09, 'rust');
      // Tie-down straps to the solebars.
      g.beam([s * 1.02, 0.1, -2.5], [s * 1.18, -1, -2.5], 0.06, 'iron', true);
      g.beam([s * 1.02, 0.1, 2.5], [s * 1.18, -1, 2.5], 0.06, 'iron', true);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      g.box(
        Math.cos(a) * 1.03,
        Math.sin(a) * 1.03,
        1.72,
        0.05,
        0.05,
        0.05,
        'rust',
        true,
      );
      g.box(
        Math.cos(a) * 1.03,
        Math.sin(a) * 1.03,
        -1.48,
        0.05,
        0.05,
        0.05,
        'rust',
        true,
      );
    }
    // Expansion dome, manlid and safety valve.
    g.rod('y', 0, 1.12, 0, 0.95, 0.36, skin);
    g.hoop('y', 0, 1.0, 0, 1.08, 0.06, 'rust');
    if (v === 1) {
      g.rod('y', 0, 1.28, 0, 0.8, 0.06, 'iron', true);
      g.tilt(
        'cylinder',
        [0.6, 1.02, 0.1],
        [0.72, 0.06, 0.72],
        [0, 0, 1.25],
        'rust',
        true,
      );
    } else {
      g.rod('y', 0, 1.33, 0, 0.8, 0.06, 'rust');
      for (let i = 0; i < 6; i++)
        g.box(
          Math.cos(i * 1.05) * 0.4,
          1.32,
          Math.sin(i * 1.05) * 0.4,
          0.07,
          0.05,
          0.07,
          'iron',
          true,
        );
    }
    g.rod('y', 0.2, 1.16, -0.85, 0.12, 0.34, 'galvanized', true);
    // Lagging bands: half the cladding is gone on the third wagon.
    if (v === 2) {
      barrel(g, -1.7, 2.12, 2.9, 'galvanized');
      for (const z of [-3, -1.7, -0.4])
        g.hoop('z', 0, 0, z, 2.15, 0.06, 'rust');
      g.tilt(
        'box',
        [1.1, -0.5, 0.35],
        [0.03, 1, 0.8],
        [0, 0.35, -0.3],
        'galvanized',
        true,
      );
    }
  });
  // Roof walk, handrails and side ladders.
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      if (v === 1 && s > 0 && q > 0) continue;
      m.box(s * 0.62, y + 0.98, q * 1.55, 0.3, 0.05, 2, 'wood', true);
      for (const z of [0.7, 2.4])
        m.box(s * 0.62, y + 0.86, q * z, 0.34, 0.2, 0.06, 'iron', true);
    }
    m.box(s * 1.42, 1.22, 0, 0.12, 0.05, 1.3, 'iron');
    m.beam(
      [s * 1.42, 1.2, s * 0.35],
      [s * 0.72, y + 0.96, s * 0.35],
      0.045,
      'iron',
      true,
    );
    m.beam(
      [s * 1.42, 1.2, s * -0.05],
      [s * 0.72, y + 0.96, s * -0.05],
      0.045,
      'iron',
      true,
    );
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      m.box(
        s * (1.42 - 0.7 * t),
        1.2 + (y - 0.24) * t,
        s * 0.15,
        0.035,
        0.035,
        0.4,
        'iron',
        true,
      );
    }
  }
  // Bottom outlet and its valve.
  m.rod('y', 0, 0.98, 0.6, 0.2, 0.5, 'rust');
  m.rod('x', 0.4, 0.78, 0.6, 0.16, 1, 'rust', true);
  m.handwheel('x', 0.91, 0.78, 0.6, 0.3);
  brakeStaff(m, 1.1, -4, 2.3);
  // Height datum: the vent pipe beside the dome.
  m.rod('y', 0, y + 1.18, 0.75, 0.1, 0.36, 'iron');
  if (v === 1)
    for (let i = 0; i < 5; i++)
      m.lump([roll(-1, 1), 0.05, roll(-0.8, 1.2)], 0.2, 'rust', roll, true);
};
/** Covered goods wagon, drawn along z and turned so its length runs along x. */
const freightCar: Build = (rig, v, roll) =>
  rig.group([0, 0, 0], [0, QUARTER, 0], (m) => {
    const end = 6.42,
      wood = v !== 1,
      skin: Recipe = wood ? 'wood' : 'steel',
      floor = 1.24,
      eaves = 3.2;
    underframe(m, 14, 2.9, v === 2 ? 1 : 0);
    bogie(m, -4.5, 1.9);
    bogie(m, 4.5, 1.9, v === 2 ? 1 : 0);
    m.box(0, floor - 0.05, 0, 2.84, 0.09, end * 2, 'wood');
    m.box(0, floor + 0.02, 0, 2.5, 0.03, 2.1, 'iron', true);
    const side = (x: number, z0: number, z1: number) => {
      const planks = wood ? 8 : 1,
        h = (eaves - floor) / planks;
      for (let i = 0; i < planks; i++) {
        const y = floor + (i + 0.5) * h;
        if (v === 2 && x > 0 && z0 > 0 && (i === 4 || i === 5)) {
          // Smashed planks: a stub at each end of the hole.
          m.box(
            x,
            y,
            z0 + 0.7 + i * 0.05,
            0.05,
            h - 0.015,
            1.4 + i * 0.1,
            skin,
          );
          m.box(x, y, z1 - 0.5, 0.05, h - 0.015, 1, skin);
          continue;
        }
        m.box(x + (i % 2) * 0.012, y, (z0 + z1) / 2, 0.05, h, z1 - z0, skin);
      }
      const bays = 4;
      for (let i = 0; i <= bays; i++) {
        const z = z0 + ((z1 - z0) * i) / bays;
        m.box(
          x + Math.sign(x) * 0.06,
          (floor + eaves) / 2,
          z,
          0.09,
          eaves - floor,
          0.1,
          'iron',
          i > 0 && i < bays,
        );
        if (i === bays) continue;
        if (wood) {
          const next = z + (z1 - z0) / bays,
            up = z0 < 0 === i < 2;
          m.beam(
            [x + Math.sign(x) * 0.055, floor + 0.05, up ? z : next],
            [x + Math.sign(x) * 0.055, eaves - 0.05, up ? next : z],
            0.06,
            'iron',
            true,
          );
        } else
          for (const q of [0.33, 0.66])
            m.box(
              x + Math.sign(x) * 0.04,
              2.2,
              z + ((z1 - z0) / bays) * q,
              0.05,
              1.7,
              0.14,
              'steel',
              true,
            );
      }
    };
    for (const s of [-1, 1]) {
      side(s * 1.4, -end, -1.08);
      side(s * 1.4, 1.08, end);
      m.box(s * 1.44, floor - 0.04, 0, 0.1, 0.12, end * 2, 'iron');
      m.box(s * 1.44, eaves, 0, 0.1, 0.12, end * 2 + 0.06, 'iron');
      // Door runners set the wagon's full width.
      m.box(s * 1.57, eaves - 0.035, 0.9, 0.16, 0.13, 4.6, 'iron');
      m.box(s * 1.555, floor - 0.06, 0.9, 0.13, 0.08, 4.6, 'iron', true);
      for (const z of [-1.3, 0.2, 1.7, 3.1])
        m.box(s * 1.5, eaves - 0.03, z, 0.14, 0.06, 0.07, 'iron', true);
      const open = s < 0 ? 0 : v ? 0.7 : 1.5;
      if (v !== 1 || s < 0)
        m.group(
          [s * 1.55, eaves - 0.08, open],
          [v === 2 && s > 0 ? 0.09 : 0, 0, s * (v === 2 ? 0.05 : 0)],
          (g) => {
            g.box(0, -0.98, 0, 0.05, 1.92, 2.2, skin);
            for (const z of [-1.05, 0, 1.05])
              g.box(s * 0.04, -0.98, z, 0.05, 1.92, 0.09, 'iron', true);
            for (const y of [-0.12, -0.98, -1.84])
              g.box(s * 0.045, y, 0, 0.05, 0.09, 2.18, 'iron', true);
            g.beam(
              [s * 0.045, -1.8, -1],
              [s * 0.045, -0.15, 1],
              0.05,
              'iron',
              true,
            );
            g.box(s * 0.07, -1, -0.92, 0.06, 0.3, 0.05, 'galvanized', true);
          },
        );
      // Ends.
      for (let i = 0; i < (wood ? 8 : 1); i++) {
        const h = (eaves - floor) / (wood ? 8 : 1);
        m.box(
          0,
          floor + (i + 0.5) * h,
          s * (end + 0.02 + (i % 2) * 0.012),
          2.78,
          h,
          0.06,
          skin,
        );
      }
      for (const x of [-0.95, 0, 0.95])
        m.box(x, 2.2, s * (end + 0.07), 0.1, 1.94, 0.08, 'iron', true);
      if (!wood)
        for (let i = 0; i < 6; i++)
          m.box(
            0,
            1.5 + i * 0.3,
            s * (end + 0.055),
            2.6,
            0.12,
            0.06,
            'steel',
            true,
          );
      m.add('prismZ', 0, eaves + 0.17, s * end, 2.8, 0.34, 0.06, skin);
      rungs(m, s * 1.1, s * (end + 0.12), 1.2, 3.3);
    }
    // Roof sheets over the ridge, one sheet lifted or fallen in by variant.
    const sheets = 6,
      run = (end * 2 + 0.16) / sheets,
      pitch = Math.atan2(0.34, 1.46);
    for (let i = 0; i < sheets; i++)
      for (const s of [-1, 1]) {
        const z = -end - 0.08 + (i + 0.5) * run,
          hole = v === 2 && s > 0 && i === 3,
          lifted = v === 1 && s > 0 && i === 4;
        if (hole) {
          // Fallen in, one edge on the floor and the other against the side.
          m.tilt(
            'box',
            [0.92, 1.86, z],
            [1.4, 0.04, run - 0.1],
            [0.03, 0.03, 0.95],
            'rust',
          );
          continue;
        }
        m.tilt(
          'box',
          [s * 0.74, eaves + 0.2 + (lifted ? 0.05 : 0), z],
          [1.5, 0.045, run - 0.015],
          [lifted ? 0.05 : 0, 0, -s * pitch],
          i % 3 === v ? 'rust' : 'iron',
        );
        m.tilt(
          'box',
          [s * 0.74, eaves + 0.23, z - run / 2],
          [1.48, 0.05, 0.07],
          [0, 0, -s * pitch],
          'rust',
          true,
        );
      }
    for (const x of [-0.17, 0.17])
      m.box(
        x,
        eaves + 0.43,
        v === 2 ? -1.6 : 0,
        0.24,
        0.05,
        v === 2 ? 9.4 : end * 2 - 0.4,
        'wood',
      );
    for (let i = 0; i < 8; i++)
      m.box(0, eaves + 0.38, -5.4 + i * 1.5, 0.6, 0.07, 0.06, 'iron', true);
    brakeStaff(m, -0.9, end + 0.2, 3);
    if (v === 0)
      for (const [x, z] of [
        [-0.5, 3.4],
        [0.4, 3.9],
        [-0.3, -3.6],
      ] as [number, number][])
        m.box(x, floor + 0.36, z, 0.9, 0.7, 0.8, 'wood', true);
    m.heap(
      [0, floor + 0.02, 0.4],
      0.9,
      1.6,
      0.1,
      12,
      0.18,
      ['wood', 'rust'],
      roll,
      true,
    );
  });
export const RAIL: Record<string, Build> = {
  'hopper-wagon': hopperWagon,
  'flat-wagon': flatWagon,
  'tank-wagon': tankWagon,
  'freight-car': freightCar,
};
