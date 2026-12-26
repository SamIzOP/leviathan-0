import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { building } from '../registry';
import { doorway, lattice, sheetX } from './hall-kit';
/** GAS PRODUCER HOUSE: four squat riveted producers standing in the open under
 * a charging gallery, their stacks behind. Front faces the east lane. */
export function producerHouse(k: LevelKit): void {
  const w = 26,
    b = building(k, 'hall', {
      id: 'gas-producers',
      name: 'GAS PRODUCER HOUSE / FOUR IN LINE',
      x: 160,
      z: -88.4,
      turn: 1,
      w,
      d: 20,
      h: 18,
      roof: 'stepped',
    }),
    line = [-9.6, -3.2, 3.2, 9.6];
  for (const [i, x] of line.entries()) producer(b, x, 5.6, i);
  gallery(b, w);
  engineHouse(b, w);
  // Gas main on posts behind the producers.
  b.mass('gas-main', 'cylinderX', 0, 6, 1.4, w - 2, 1.7, 1.7, 'rust');
  for (const x of [-11, -6.4, 0, 6.4, 11]) {
    b.box('main-post', x, 0, 1.4, 0.4, 6.1, 0.4, 'steel');
    b.trim('cylinderX', x + 1.4, 5.9, 1.4, 0.24, 1.94, 1.94, 'iron');
  }
  for (const [i, x] of line.entries()) stack(b, x + 0.6, i);
  b.stain(0, 0, 9.4, 26, 6, 'soot');
  b.stain(-6, 0, 11, 9, 5, 'oilA');
  b.stain(8, 0, 11.4, 5, 3, 'damp');
  // Clinker tipped beside the last ash door.
  b.mass('clinker', 'pyramid', 12.6, 0, 7.6, 3.4, 1.4, 3.2, 'rust', {
    tone: 0.6,
  });
  b.model('valves', 'valve-station', -13.6, 0, 3.6, { quarter: 3 });
}
/** One producer: plinth, banded shell, coned top, ash door and poke holes. */
function producer(b: Arch, x: number, z: number, i: number) {
  const r = 2.35,
    patched = i === 2;
  b.box('base', x, 0, z, 5.4, 0.7, 5.2, 'concrete');
  b.mass(
    'producer',
    'cylinder',
    x,
    0.7,
    z,
    r * 2,
    5,
    r * 2,
    patched ? 'rust' : 'plate',
    // Lifted a little: the charging floor keeps them in permanent shade.
    { tone: 1.35 },
  );
  b.trim('frustum:0.42', x, 5.7, z, r * 2, 1.3, r * 2, 'iron', { tier: 0 });
  b.trim('cylinder', x, 6.9, z, 1.6, 1.4, 1.6, 'rust', { tier: 0 });
  for (const y of [0.72, 2.7, 4.1, 5.5])
    b.trim('cylinder', x, y, z, r * 2 + 0.16, 0.16, r * 2 + 0.16, 'iron', {
      tier: y > 5 ? 1 : 2,
    });
  for (let n = 0; n < 5; n++) {
    const t = ((n + 0.5) / 5 - 0.5) * 2.4;
    b.trim(
      'box',
      x + Math.sin(t) * (r + 0.02),
      0.8,
      z + Math.cos(t) * (r + 0.02),
      0.12,
      4.7,
      0.12,
      'iron',
      { ry: t },
    );
  }
  // Ash door in a cast frame, dropped open on the third.
  b.trim('box', x, 1, z + r - 0.05, 1.5, 1.3, 0.34, 'iron');
  b.quad(
    x,
    1.65,
    z + r + 0.14,
    1.1,
    0.95,
    0,
    'window',
    {},
    {
      tile: patched ? 'void' : 'steelDoor',
    },
  );
  b.trim('cylinderZ', x - 0.9, 3.05, z + r - 0.1, 0.5, 0.5, 0.36, 'rust');
  b.trim('cylinderZ', x + 0.9, 3.05, z + r - 0.1, 0.5, 0.5, 0.36, 'rust');
  // Down-leg to the gas main.
  b.bar([x + 1.4, 5.8, z - 1.2], [x + 1.4, 6.9, 1.6], 0.9, 'rust', {
    tier: 0,
    round: true,
  });
}
/** Charging gallery: deck on posts, coal hoppers and a stepped monitor. */
function gallery(b: Arch, w: number) {
  const z = 5.2,
    y = 8.2,
    d = 8.4;
  for (const x of [-12.7, -6.4, 0, 6.4, 12.7]) {
    b.box('gallery-post', x, 0, z + 4, 0.5, y, 0.5, 'steel');
    b.box('post-foot', x, 0, z + 4, 1, 0.3, 1, 'concrete');
    b.trim('box', x, y - 0.6, z, 0.36, 0.6, d, 'iron', { tier: 0 });
    b.bar([x, y - 2.4, z + 3.8], [x, y - 0.4, z + 1.8], 0.2, 'iron');
    for (const s of [-1, 1])
      if (Math.abs(x + s * 2) < 13)
        b.bar([x, y - 1.9, z + 4], [x + s * 1.9, y - 0.3, z + 4], 0.18, 'iron');
  }
  b.box('charging-floor', 0, y, z, w + 0.4, 0.5, d, 'iron');
  // The monitor steps up over the two middle producers for the coal hoists.
  b.box('charging-house', 0, y + 0.5, z, w, 3.8, d - 0.6, 'corrugated');
  b.box('hoist-house', 1.6, y + 4.3, z, 11.2, 3.2, d - 1.4, 'corrugatedDark');
  b.mass('hoist-roof', 'prismX', 1.6, y + 7.5, z, 12, 2, d - 0.4, 'slate');
  for (const [cx, len, finish] of [
    [-8.6, 9.6, 'corrugatedDark'],
    [10.2, 6.6, 'rust'],
  ] as const)
    b.mass(
      'charging-roof',
      'prismX',
      cx,
      y + 4.3,
      z,
      len,
      1.8,
      d + 0.4,
      finish,
    );
  const f = b.face('front', z + d / 2 - 0.3),
    h = b.face('front', z + d / 2 - 0.7);
  for (const [u, len, tile] of [
    [-10.4, 3.6, 'ribbon'],
    [-6.2, 3.6, 'gridBroken'],
    [-1.4, 2, 'void'],
    [4.6, 3.6, 'ribbon'],
    [9.8, 4.4, 'louvre'],
  ] as const) {
    f.window(u, y + 2.2, len, 1.4, tile);
    f.trim(u, y + 2.02, len + 0.3, 0.16, 0.18, 'iron');
    f.trim(u, y + 3.6, len + 0.3, 0.14, 0.24, 'iron');
    f.decal(u, y + 0.5, len, 1.5, 'rustStreak');
  }
  h.window(-1.6, y + 5.1, 3.4, 1.6, 'gridBroken');
  h.window(3, y + 5.1, 3.4, 1.6, 'grid');
  f.text(-7.6, y + 0.72, 8.6, 1, 'GAS PRODUCERS');
  f.trim(0, y + 0.42, w + 0.3, 0.2, 0.36, 'iron', { tier: 0 });
  // Coal chutes from the house down on to each producer's bell.
  for (const x of [-9.6, -3.2, 3.2, 9.6])
    b.trim('pyramid', x, y - 0.95, z + 0.4, 2, 1, 2, 'iron', { rx: Math.PI });
  // South end: the coal conveyor climbs out of the district wall.
  const g = b.at(-w / 2, 0, z),
    out = -4.4,
    foot = 3.4 + ((y - 2.4) * (7.4 + out)) / 7.4;
  lattice(g, [out, foot, 1.1], [0, y + 1, 1.1], [0, 1.6, 0], 3, 0.16, 'steel');
  lattice(
    g,
    [out, foot, -1.1],
    [0, y + 1, -1.1],
    [0, 1.6, 0],
    3,
    0.16,
    'steel',
  );
  sheetX(g, [out, foot], [0, y + 1], 0, 2, 0.14, 'rust');
  sheetX(g, [out, foot + 1.8], [0, y + 2.8], 0, 2.6, 0.1, 'corrugatedDark');
}
/** Brick blowing-engine house behind the line, with a clerestory. */
function engineHouse(b: Arch, w: number) {
  const z = -5.4,
    d = 9,
    h = 9.4;
  b.box('house-plinth', 0, 0, z, w + 0.3, 1, d + 0.3, 'concrete');
  b.box('house', 0, 1, z, w, h - 1, d, 'brickSoot');
  b.mass('house-roof', 'shedS', 0, h, z, w + 0.9, 2.6, d + 1, 'slate');
  const back = b.face('back', 9.9),
    end = b.at(0, 0, z).face('left', w / 2),
    south = b.at(0, 0, z).face('right', w / 2),
    front = b.face('front', -0.9);
  back.trim(0, h - 0.4, w + 0.2, 0.4, 0.3, 'trim', { tier: 0 });
  for (const u of [-12.4, -7.4, -1.9, 1.9, 7.4, 12.4])
    back.mass('buttress', 'box', u, 0, 0.8, 8, 0.5, 'brick');
  for (const [u, tile] of [
    [-10, 'sash'],
    [-4.6, 'bricked'],
    [4.6, 'sashBroken'],
    [10, 'sashBoarded'],
  ] as const)
    back.opening(u, 2.2, 2.4, 3.8, tile, { arched: true, frame: 'brickPale' });
  back.window(0, 1, 2, 2.6, 'steelDoor');
  back.trim(0, 3.6, 2.8, 0.3, 0.24, 'trim');
  back.decal(4.6, 0, 3, 2.1, 'streakA');
  end.opening(-2.2, 2.4, 2, 3.8, 'sash', { arched: true, frame: 'brickPale' });
  end.opening(1.6, 2.4, 2, 3.8, 'sashBroken', {
    arched: true,
    frame: 'brickPale',
  });
  end.trim(0, h - 0.4, d, 0.4, 0.24, 'trim', { tier: 0 });
  south.opening(0, 2.4, 2.4, 3.8, 'bricked', { frame: 'brickPale' });
  for (const [u, tile] of [
    [-6.4, 'louvre'],
    [0, 'steelDoor'],
    [6.4, 'gridBroken'],
  ] as const)
    front.window(u, 1.2, 2.6, 2.8, tile);
}
/** Guyed steel stacks of four different lives. */
function stack(b: Arch, x: number, i: number) {
  const z = -1.1,
    top = [22.5, 20, 15.4, 21.2][i]!,
    dia = i === 2 ? 1.25 : 1.1;
  b.box('stack-base', x, 0, z, 1.7, 7.4, 1.6, 'brickSoot');
  b.trim(
    'cylinder',
    x,
    7.4,
    z,
    dia,
    top - 7.4,
    dia,
    i === 2 ? 'rust' : 'iron',
    {
      tier: 0,
    },
  );
  for (let y = 9.6; y < top; y += 3)
    b.trim('cylinder', x, y, z, dia + 0.18, 0.18, dia + 0.18, 'rust', {
      tier: 2,
    });
  b.trim('cylinder', x, 7.4, z, dia + 0.6, 0.6, dia + 0.6, 'iron');
  if (i === 2) return;
  b.trim('frustum:1.35', x, top, z, dia + 0.05, 0.7, dia + 0.05, 'iron', {
    tier: 0,
  });
  for (const s of [-1, 1])
    b.bar([x, top - 3, z], [x + s * 4.2, 11, z - 4.6], 0.05, 'iron', {
      tier: 1,
    });
}
/** RECTIFIER STATION: three pale concrete blocks stepping up to the lane, all
 * vertical: fins, slots and blind windows. Front faces west. */
export function rectifierStation(k: LevelKit): void {
  const b = building(k, 'hall', {
    id: 'rectifier-station',
    name: 'RECTIFIER STATION / STEPPED CONCRETE',
    x: 199.2,
    z: -231.7,
    turn: 3,
    w: 28,
    d: 13.4,
    h: 23.6,
    roof: 'stepped',
  });
  const back = -6.7;
  // [name, centre, width, height, depth], all backed on to the boundary wall.
  const blocks = [
    ['tower', 9.4, 9.2, 23, 13.4],
    ['hall', -1.2, 12, 17.2, 11.6],
    ['switch-room', -10.6, 6.8, 11, 9.6],
  ] as const;
  for (const [name, x, w, h, d] of blocks) {
    b.box(name, x, 0, back + d / 2, w, h, d, 'render');
    b.trim('box', x, 0, back + d / 2, w + 0.24, 0.9, d + 0.24, 'concreteDark', {
      tier: 0,
    });
    // Thin overhanging slab and a shadow gap: the only horizontal it owns.
    b.trim('box', x, h, back + d / 2 + 0.2, w + 0.9, 0.42, d + 0.9, 'trim', {
      tier: 0,
    });
    b.trim(
      'box',
      x,
      h - 0.5,
      back + d / 2,
      w + 0.12,
      0.5,
      d + 0.12,
      'concreteDark',
    );
  }
  towerFace(b, back + 13.4);
  hallFace(b, back + 11.6);
  switchFace(b, back + 9.6);
  southFace(b);
  roofGear(b);
  b.model('transformer', 'transformer-bank', -11.4, 0, 8.6, { tint: 0.3 });
  b.model('transformer', 'transformer-bank', -5.8, 0, 8.6, { tint: 0.7 });
  for (const x of [-11.4, -5.8]) {
    b.stain(x, 0, 8.6, 6, 5, 'oilB');
    for (const s of [-0.9, 0, 0.9])
      b.bar([x + s, 3.2, 8.4], [x + s * 1.4, 9.4, 3], 0.07, 'iron');
  }
}
function towerFace(b: Arch, plane: number) {
  const f = b.at(9.4, 0, 0).face('front', plane);
  // One stair slot the height of the tower, off centre, between deep blades.
  f.trim(-1.9, 1.2, 1.9, 19.8, 0.04, 'concreteDark', { tier: 0 });
  for (let i = 0; i < 5; i++)
    f.window(-1.9, 1.8 + i * 3.9, 1.3, 3.2, i === 3 ? 'sashBroken' : 'sash', {
      out: 0.06,
    });
  for (const u of [-3.3, -0.5])
    f.mass('blade', 'box', u, 0, 0.4, 24.2, 0.95, 'trim');
  f.trim(-1.9, 21.6, 2.4, 0.4, 0.8, 'trim', { tier: 0 });
  // Formwork lifts, tie holes, a door under a cantilevered slab.
  for (const y of [4.2, 8.4, 12.6, 16.8])
    f.trim(2.1, y, 4.6, 0.08, 0.04, 'concreteDark');
  doorway(f, 2.4, 1.8, 2.6, 'steelDoor', 0.12);
  f.trim(2.4, 2.9, 3.4, 0.3, 1.5, 'trim', { tier: 0 });
  f.text(2.1, 18.6, 4, 2, 'R', { tone: 0.8 });
  f.decal(2.6, 12.4, 2.4, 3, 'spall');
  f.decal(1.6, 5, 3.8, 6.4, 'streakA');
  f.decal(3.2, 19.8, 2.4, 3, 'crack');
}
function hallFace(b: Arch, plane: number) {
  const f = b.at(-1.2, 0, 0).face('front', plane);
  for (let i = 0; i <= 6; i++) {
    const u = -5.4 + i * 1.8;
    // The fifth fin was cut away for a cable riser.
    if (i === 4) {
      f.trim(u, 3, 0.3, 13, 0.24, 'rust');
      continue;
    }
    f.mass('fin', 'box', u, 2.8, 0.34, 13.6, 0.85, 'trim');
  }
  for (let i = 0; i < 6; i++) {
    const u = -4.5 + i * 1.8;
    f.trim(u, 3.2, 1.05, 11.8, 0.04, 'concreteDark', { tier: 0 });
    f.window(u, 3.4, 0.9, 2.4, i % 2 ? 'louvre' : 'void', { out: 0.06 });
    if (i === 1 || i === 4)
      f.window(u, 11.4, 0.9, 3.2, 'gridBroken', { out: 0.06 });
    f.decal(u, 6, 1, 4.4, i % 3 ? 'streakA' : 'rustStreak', { out: 0.075 });
  }
  f.trim(0, 2.7, 11.6, 0.45, 1, 'trim', { tier: 0 });
  doorway(f, -3.4, 2.6, 2.2, 'shutter', 0.12);
  doorway(f, 2.6, 2.6, 2.2, 'steelDoor', 0.12);
  f.decal(-0.4, 0.95, 2, 1.7, 'bills', { tier: 2 });
}
function switchFace(b: Arch, plane: number) {
  const f = b.at(-10.6, 0, 0).face('front', plane);
  for (const u of [-2.2, 0, 2.2]) {
    f.trim(u, 1.6, 1, 7.4, 0.04, 'concreteDark', { tier: 0 });
    f.window(u, 6.4, 0.84, 2.2, u ? 'louvre' : 'bricked', { out: 0.06 });
  }
  for (const u of [-3.2, -1.1, 1.1, 3.2])
    f.trim(u, 0.9, 0.3, 9, 0.34, 'trim', { tier: 0 });
  f.decal(1.8, 3, 3, 4, 'streakA', { out: 0.06 });
  // Wall bushings carry the lines in from the transformers.
  for (const u of [-1.6, 0, 1.6]) {
    f.shape('cylinder', u, 9.2, 0.34, 0.9, 0.34, 'trim');
    f.trim(u, 9.1, 0.5, 0.14, 0.5, 'iron');
  }
}
/** End wall on the axis of the north lane: blank concrete, badly weathered. */
function southFace(b: Arch) {
  const f = b.face('right', 14);
  for (const y of [4.2, 8.4, 12.6, 16.8, 20.6])
    f.trim(0, y, 13.4, 0.08, 0.04, 'concreteDark');
  for (const u of [-6.2, 6.2])
    f.mass('corner', 'box', u, 0, 1, 24.2, 0.5, 'trim');
  f.mass('riser', 'box', 1.8, 0, 2.4, 20.4, 0.7, 'concrete');
  const r = b.face('right', 14.7);
  for (let i = 0; i < 4; i++)
    r.window(-1.8 + 3.6, 3 + i * 4.4, 1.2, 1.8, i === 2 ? 'void' : 'louvre');
  f.text(-3, 14, 4.8, 1.2, '33 kV', { plate: true });
  f.decal(-3, 8, 3.4, 4, 'spall');
  f.decal(-2.6, 0.9, 6, 7, 'streakA');
  f.decal(4.4, 16, 2.4, 4, 'rustStreak');
}
/** Isolator frames and a lightning mast above the steps. */
function roofGear(b: Arch) {
  b.trim('box', 9.4, 23.42, 0, 4, 1.9, 5, 'concrete', { tier: 0 });
  b.bar([11.8, 23.3, 3], [11.8, 31, 3], 0.16, 'iron', { tier: 0 });
  for (const s of [-1, 1])
    b.bar([11.8, 28, 3], [11.8 + s * 2.6, 23.4, 3 + s], 0.05, 'iron');
  for (const x of [-5, 0.6]) {
    for (const z of [-3, 2])
      b.bar([x, 17.4, z], [x, 20.6, z], 0.2, 'steel', { tier: 0 });
    b.bar([x, 20.5, -3.6], [x, 20.5, 2.6], 0.24, 'steel', { tier: 0 });
    for (const z of [-2.4, -0.5, 1.4])
      b.trim('frustum:0.6', x, 19.7, z, 0.34, 0.8, 0.34, 'trim');
  }
  for (const z of [-2.4, -0.5, 1.4])
    b.bar([-5, 19.8, z], [0.6, 19.8, z], 0.06, 'iron', { tier: 0 });
}
