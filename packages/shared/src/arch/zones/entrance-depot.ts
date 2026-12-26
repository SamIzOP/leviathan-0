import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { building } from '../registry';
import { course, disc, downpipe, spoke, type P3 } from './entrance-kit';
/** TRAM DEPOT on the south wall: three barrel-vaulted bays, big, middling and
 * small. The small one, nearest the spawn, has lost its roof. Front faces
 * north, so local x runs west. */
export function tramDepot(k: LevelKit): void {
  const t = building(k, 'entrance', {
    id: 'ravel-tram-depot',
    name: 'TRAM DEPOT / BARREL VAULTS',
    x: 37,
    z: 79.6,
    turn: 2,
    w: 38,
    d: 12.4,
    h: 14,
    roof: 'collapsed',
    damage: 0.8,
  });
  vault(t.at(-11.4, 0, 0), 15.2, 7.6, 5.4, 'corrugated', 2);
  vault(t.at(2.35, 0, 0), 12.3, 6.9, 4.3, 'slate', 1);
  ruin(t.at(13.75, 0, 0));
  for (const [u, h] of [
    [-18.75, 9.4],
    [-3.8, 9.4],
    [8.5, 8.6],
    [18.75, 7.8],
  ] as const)
    pier(t, u, h);
  yard(t);
}
const D = 12.4,
  F = D / 2;
function pier(t: Arch, x: number, h: number) {
  const b = { x, z: F - 0.1, w: 1.5, d: 1.5 };
  t.box('pier', x, 0, b.z, b.w, h, b.d, 'brick', { tone: 0.67 });
  course(t, b, 0, 1.2, 0.14, 'concreteDark');
  course(t, b, 4.9, 0.35, 0.1, 'trim', { tone: 0.85 });
  course(t, b, h - 0.3, 0.45, 0.22, 'trim');
  t.trim('pyramid', x, h + 0.15, b.z, 1.7, 0.9, 1.7, 'trim', { tier: 0 });
}
/** One whole bay: brick front, glazed lunette and `doors` tram doorways. */
function vault(
  t: Arch,
  w: number,
  spring: number,
  rise: number,
  roof: 'corrugated' | 'slate',
  doors: 1 | 2,
) {
  const f = t.face('front', F),
    lunette = w * 0.66;
  t.box('bay', 0, 0, 0, w, spring, D, 'brick', { tone: 0.84 });
  t.mass('vault', 'vaultZ', 0, spring, -0.35, w, rise, D - 0.4, roof, {
    tone: 0.85,
  });
  // Brick end wall a little higher than the roof, coped in stone.
  f.shape('archFill', 0, spring - 0.02, w, rise + 0.35, 0.1, 'brick', {
    tier: 0,
    tone: 0.82,
  });
  f.shape('archRing', 0, spring - 0.02, w + 0.5, rise + 0.7, 0.5, 'trim', {
    tier: 0,
    tone: 0.9,
  });
  f.trim(0, spring - 0.4, w, 0.45, 0.3, 'trim', { tier: 0, tone: 0.85 });
  // Lunette glazing with radiating bars.
  const y = spring + 0.35,
    h = rise * 0.62;
  f.shape('archFill', 0, y, lunette, h, 0.16, 'iron', { tier: 0, tone: 0.3 });
  f.shape('archRing', 0, y, lunette + 0.4, h + 0.2, 0.34, 'trim', { tier: 0 });
  for (const e of f.bays(lunette * 0.86, lunette / 7)) {
    const top = h * Math.sqrt(1 - (e / (lunette / 2)) ** 2);
    f.trim(e, y, 0.11, top, 0.24, 'steelPale', { tone: 0.6 });
  }
  f.trim(0, y + h * 0.45, lunette * 0.86, 0.1, 0.25, 'steelPale', {
    tone: 0.6,
  });
  f.trim(0, y - 0.05, lunette + 0.6, 0.2, 0.42, 'trim');
  // Doorways 3.8 m wide between stone jambs, shutters set back.
  const at = doors === 2 ? [-3.5, 3.5] : [0.4];
  for (const [i, u] of at.entries()) {
    f.window(u, 0.05, 3.8, 4.4, i ? 'plankDoor' : 'shutter', { out: 0.03 });
    for (const e of [-1, 1]) {
      f.trim(u + e * 2.15, 0, 0.5, 4.5, 0.34, 'trim', { tone: 0.8 });
      f.trim(u + e * 2.15, 0, 0.62, 0.9, 0.35, 'iron');
    }
    f.trim(u, 4.45, 5, 0.6, 0.4, 'plate', { tier: 0, tone: 0.8 });
    f.trim(u, 5.05, 5.2, 0.16, 0.5, 'trim', { tier: 0 });
    f.decal(u, 0.1, 3.6, 3, 'rustStreak');
    f.decal(u, 5.4, 3, 1.8, 'soot');
    if (doors === 2)
      f.text(u, 4.47, 1.5, 0.56, i ? 'No.2' : 'No.1', { out: 0.43 });
  }
  if (doors === 1) f.opening(-4.2, 2, 1.6, 2.6, 'sashBroken', { proud: 0.2 });
  else f.text(0, spring - 1.55, 9, 0.95, 'RAVEL TRAMWAYS');
  // Raised smoke vent along the crown.
  t.box(
    'smoke-vent',
    0,
    spring + rise - 0.35,
    -0.8,
    2,
    1.1,
    8,
    'corrugatedDark',
  );
  t.trim('prismZ', 0, spring + rise + 0.75, -0.8, 2.8, 0.7, 8.4, roof, {
    tier: 0,
  });
  for (const s of [-1, 1]) downpipe(f, s * (w / 2 - 1.2), 0, spring - 0.9);
}
/** The collapsed bay: ragged front, bare ribs, the roof lying inside. */
function ruin(t: Arch) {
  const w = 9.8,
    spring = 6.2,
    rise = 3.6,
    half = w / 2;
  t.box('rear', 0, 0, -F + 0.4, w, 7.4, 0.8, 'brick', { tone: 0.72 });
  t.box('side', half - 0.3, 0, -0.4, 0.7, 6.4, D - 0.8, 'brick', {
    tone: 0.74,
  });
  // Front wall in stubs of uneven height; the doorway is choked with rubble.
  const stubs: [number, number, number][] = [
    [-4.3, 1.4, 7],
    [-3, 1.3, 6],
    [2.6, 1.2, 5.6],
    [3.6, 1, 6.6],
    [4.5, 1, 5.8],
  ];
  for (const [x, sw, h] of stubs) {
    t.box('stub', x, 0, F - 0.4, sw, h, 0.8, 'brick', { tone: 0.74 });
    t.trim('box', x + 0.1, h - 0.1, F - 0.4, sw * 0.6, 0.45, 0.7, 'brickSoot', {
      rz: x > 0 ? 0.16 : -0.2,
      ry: 0.2,
      tier: 1,
    });
  }
  t.box('choke', 0, 0, F - 1.5, 5, 5.2, 1.8, 'brickSoot', { tone: 0.6 });
  t.model('fallen', 'collapsed-wall', -0.1, 0, F + 0.5);
  t.model('spill', 'rebar-rubble', 0.9, 0, F + 2.9);
  t.bar([-1.4, 1.9, F + 0.5], [1.4, 3.4, F - 0.4], 0.24, 'rust', { tier: 0 });
  t.bar([1.5, 1.9, F + 0.45], [-0.8, 3, F - 0.3], 0.2, 'rust', { tier: 0 });
  t.trim('box', -0.7, 1.75, F + 0.85, 2.2, 0.1, 1.5, 'corrugated', {
    rx: 0.85,
    rz: 0.1,
    tier: 0,
  });
  t.trim('box', 1.3, 2.7, F - 0.5, 1.8, 0.1, 1.5, 'corrugated', {
    rx: 0.6,
    rz: -0.3,
    tier: 0,
  });
  flank(t.face('right', half + 0.05));
  const f = t.face('front', F);
  f.trim(2.6, 4.4, 1.2, 0.4, 0.25, 'trim');
  f.trim(-3.6, 4.9, 2.6, 0.4, 0.25, 'trim', { tier: 0 });
  f.decal(-3.6, 1.4, 2.4, 3, 'spall');
  f.decal(3.6, 2.4, 2.2, 3.6, 'crack');
  // Rubble floor and fallen sheets, high enough to fill the shell.
  t.box('rubble', 0, 0, -1, w - 1, 2.6, D - 4, 'concreteDark', { tone: 0.8 });
  t.model('slab', 'broken-slab', -1.6, 2.6, 0.6);
  t.model('spill', 'rebar-rubble', 1.6, 2.6, -1.8, { quarter: 1 });
  t.model('stub', 'collapsed-wall', -0.8, 2.6, -3.9);
  // Roof sheets slumped over the choked doorway.
  for (const [x, rz, y] of [
    [-1.5, 0.16, 4.9],
    [1.2, -0.22, 5],
  ] as const)
    t.trim('box', x, y, F - 1.6, 2.9, 0.12, 2.7, 'corrugated', {
      rz,
      rx: 0.24,
      tier: 0,
      tone: 0.8,
    });
  for (const [x, z, rz, rx] of [
    [-2.6, -1.4, 0.4, 0.1],
    [2.2, 1, -0.3, 0.2],
  ] as const)
    t.trim('box', x, 3.1, z, 3, 0.12, 2.6, 'corrugated', { rz, rx, tier: 0 });
  // Ribs: two still span, two have snapped.
  const rib = (z: number, from: number, to: number) => {
    const n = 8,
      at = (i: number): P3 => [
        -Math.cos((i / n) * Math.PI) * (half + 0.1),
        spring + Math.sin((i / n) * Math.PI) * rise,
        z,
      ];
    for (let i = from; i < to; i++)
      t.bar(at(i), at(i + 1), 0.3, 'rust', { tier: 0 });
    return at;
  };
  t.bar([-half - 0.1, 5, 1.6], [-half - 0.1, spring + 0.1, 1.6], 0.3, 'rust');
  rib(-5.4, 0, 8);
  rib(-2.4, 0, 8);
  rib(1.6, 0, 3);
  rib(1.6, 6, 8);
  rib(4.6, 5, 8);
  const p = rib(-2.4, 0, 0);
  for (const i of [1, 2, 4, 6])
    t.bar([p(i)[0], p(i)[1], -5.6], [p(i)[0], p(i)[1], -1.4], 0.16, 'rust', {
      tier: 0,
    });
  t.trim('box', -3.4, 8.55, -3.9, 2.3, 0.1, 3, 'corrugated', {
    rz: 0.85,
    tier: 0,
  });
}
/** Outer wall of the ruin, the first thing beside the spawn: piers, bricked
 * lights, a ragged head and old notices. */
function flank(f: Facade) {
  for (const u of [-3.1, 0.9, 4.9])
    f.mass('pier', 'box', u, 0, 0.9, 5.9, 0.35, 'brick', { tone: 0.72 });
  f.trim(0.4, 0, 11.4, 1.1, 0.12, 'concreteDark');
  f.trim(0.4, 4.7, 11.4, 0.3, 0.2, 'trim', { tone: 0.8 });
  f.opening(-1.1, 1.8, 2, 2.4, 'bricked', { proud: 0.16 });
  f.opening(2.9, 1.8, 2, 2.4, 'sashBoarded', { proud: 0.16 });
  for (const [u, h, z] of [
    [-3.6, 0.9, 0.1],
    [-1.4, 0.4, -0.12],
    [2.2, 0.7, 0.14],
    [4.6, 1.2, -0.08],
  ] as const)
    f.shape('box', u, 5.95, 1.9, h + 0.3, 0.42, 'brick', {
      rz: z,
      tier: 0,
      tone: 0.74,
    });
  f.decal(-4.6, 1.4, 1.6, 1.6, 'bills', { out: 0.05 });
  f.decal(0.9, 1.2, 0.88, 3.4, 'crack', { out: 0.38 });
  f.decal(-1.1, 0.2, 2.2, 1.6, 'streakA', { out: 0.14 });
}
/** Rails out of every doorway, a dead tram and the depot's ground marks. */
function yard(t: Arch) {
  for (const x of [-14.9, -7.9, 2.75])
    for (const e of [-0.72, 0.72])
      t.trim('box', x + e, 0, F + 5.4, 0.1, 0.06, 11, 'steelPale', {
        tone: 0.7,
        tier: 0,
      });
  for (const x of [-14.9, -7.9, 2.75])
    t.trim('box', x, 0, F + 5.4, 2.5, 0.03, 10.6, 'concreteDark', { tier: 0 });
  t.stain(-14.9, 0.03, F + 4, 3, 7, 'oilA');
  t.stain(2.75, 0.03, F + 5, 3, 6, 'oilB');
  tram(t.at(-7.9, 0, F + 8));
}
/** Single-deck car, 8 m long, its windows gone. */
function tram(t: Arch) {
  t.box('truck-frame', 0, 0, 0, 1.7, 0.75, 5.2, 'iron');
  t.box('car', 0, 0.75, 0, 2.3, 2.2, 8, 'steel', { tone: 0.75 });
  t.mass('car-roof', 'vaultZ', 0, 2.95, 0, 2.5, 1, 8.2, 'corrugatedDark');
  for (const side of ['left', 'right'] as const) {
    const f = t.face(side, 1.15);
    for (const u of [-2.7, -1.35, 0, 1.35, 2.7])
      f.window(u, 1.75, 1.05, 0.95, Math.abs(u) < 2 ? 'pair' : 'void');
    f.trim(0, 1.45, 7.9, 0.12, 0.06, 'steelPale');
    f.decal(1, 0.8, 4, 1.8, 'rustStreak', { out: 0.07 });
  }
  for (const side of ['front', 'back'] as const) {
    const f = t.face(side, 4);
    f.window(0, 1.7, 1.7, 1, 'sashBroken');
    f.trim(0, 0.55, 2, 0.3, 0.3, 'iron');
    disc(f, 0, 1.35, 0.2, 0.14, 'steelPale', { tier: 2 });
    spoke(f, 0, 2.85, 0, 0, 1.2, 0.3, 0.1, 'iron', { tier: 1 });
  }
  t.bar([0, 3.9, 0.6], [0.3, 5.6, -1.6], 0.09, 'iron', { tier: 1 });
}
