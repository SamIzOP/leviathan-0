import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { roomFrame, wallFrame } from '../registry';
import { buttress, course, handrail, ladder } from './core-kit';
/** Outside of the enterable control room, and the portal of gate 06. */
export function buildControl(k: LevelKit) {
  controlRoom(k);
  gatePortal(k);
}
/** Brutal control centre: ribbed concrete skin over the brick box, a glazed
 * bridge above each door, a hipped concrete roof with a lookout cab. */
function controlRoom(k: LevelKit) {
  const { arch: a, w, d, h } = roomFrame(k, 'vesper-control'),
    fz = d / 2 + 0.3,
    fx = w / 2 + 0.3;
  for (const side of ['front', 'back'] as const) {
    const f = a.face(side, fz),
      south = side === 'front';
    // Battered end pylons, then ribs in pairs that stop short of the door.
    for (const s of [-1, 1]) {
      buttress(f, s * 11.9, 2.2, 13.6, 1.6, 'render', { tone: 0.78 });
      for (const u of [5.2, 8.6])
        f.mass('rib', 'box', s * u, 0, 1, 12.4, 0.75, 'render', { tone: 0.78 });
      f.trim(s * 7, 0, 9, 0.9, 0.3, 'concreteDark', { tier: 0 });
      f.window(s * 6.9, 2.6, 1.6, 3.6, south === s > 0 ? 'louvre' : 'bricked');
      f.trim(s * 6.9, 6.2, 2.2, 0.3, 0.34, 'concreteDark');
      f.trim(s * 6.9, 2.3, 2.2, 0.3, 0.34, 'concreteDark');
      f.decal(s * 10, 1, 1.8, 5, s > 0 ? 'streakA' : 'rustStreak');
      f.decal(s * 5.2, 1.4, 0.9, 3, 'spall', { out: 0.8 });
    }
    // Door: portal ribs, lintel, thick canopy on tie rods.
    for (const s of [-1, 1])
      f.trim(s * 2.35, 0, 0.7, 4.2, 0.34, 'concreteDark', { tier: 0 });
    f.trim(0, 3.7, 5.4, 0.7, 0.4, 'concreteDark', { tier: 0 });
    f.mass('canopy', 'box', 0, 4.4, 7, 0.55, 2.5, 'concreteDark');
    f.trim(0, 4.35, 7.2, 0.2, 2.6, 'rust', { tier: 1 });
    f.text(0, 5.05, 6.6, 1.1, south ? 'VESPER CONTROL' : 'CONTROL 07', {
      out: 1.75,
      tone: 1.15,
    });
    f.trim(0, 4.95, 6.9, 1.3, 1.7, 'iron', { tier: 0 });
    // Glazed bridge: the operators watched the yard from here.
    f.mass('bridge', 'box', 0, 7.6, south ? 19 : 14, 4.6, 1.9, 'render', {
      tone: 0.68,
    });
    const g = a.face(side, fz + 1.9),
      bw = south ? 19 : 14;
    g.trim(0, 7.6, bw + 0.4, 0.7, 0.3, 'concreteDark', { tier: 0 });
    g.trim(0, 11.5, bw + 0.6, 0.7, 0.6, 'concreteDark', { tier: 0 });
    (south
      ? (['grid', 'gridLit', 'gridBroken', 'grid', 'shutter'] as const)
      : (['gridBroken', 'grid', 'shutter'] as const)
    ).forEach((tile, i, all) => {
      const pitch = (bw - 1) / all.length,
        u = (i - (all.length - 1) / 2) * pitch;
      g.window(u, 8.7, pitch - 0.5, 2.5, tile);
      g.trim(u + pitch / 2, 8.3, 0.4, 3.2, 0.3, 'iron', { tier: 0 });
      if (i % 2) g.decal(u, 7.6, 2.6, 0.7, 'streakA', { out: 0.32 });
    });
    for (const s of [-1, 0, 1])
      f.shape('shedS', (s * (bw - 3)) / 2, 5.9, 0.7, 1.7, 1.7, 'concreteDark', {
        rx: Math.PI,
      });
  }
  for (const side of ['left', 'right'] as const) {
    const f = a.face(side, fx),
      east = side === 'right';
    for (const u of [-10, -5.4, -0.8, 3.8, 8.4])
      f.mass('rib', 'box', u, 0, 1.2, 13.4, 0.8, 'render', { tone: 0.78 });
    f.trim(0, 0, d, 1, 0.3, 'concreteDark', { tier: 0 });
    f.trim(0, 12.6, d + 0.8, 0.9, 1, 'concreteDark', { tier: 0 });
    for (const [u, y, ww, hh, tile] of [
      [-7.7, 5.2, 2.2, 5.2, east ? 'gridBroken' : 'louvre'],
      [-3.1, 8.6, 2.2, 1.8, 'ribbon'],
      [1.5, 8.6, 2.2, 1.8, east ? 'void' : 'ribbon'],
      [6.1, 5.2, 2.2, 5.2, east ? 'bricked' : 'gridBroken'],
    ] as const)
      f.opening(u, y, ww, hh, tile, { frame: 'concreteDark', proud: 0.3 });
    f.decal(1.5, 3, 2.6, 5, 'rustStreak');
    f.decal(-3.1, 2, 2.8, 4.4, 'streakA');
    // Cable trunk on the east side, condenser on the west.
    if (east) {
      a.pipe(
        [
          [fx + 1.2, 0.2, -3.4],
          [fx + 1.2, 11.2, -3.4],
          [fx + 0.4, 12.6, -3.4],
        ],
        0.34,
        'iron',
        { joint: 2.4 },
      );
      a.box('trunk', fx + 0.9, 0, -3.4, 0.9, 2.6, 0.9, 'iron');
      a.model('cabinet', 'electrical-cabinet', fx + 0.5, 0, 3.1, {
        quarter: 1,
      });
    } else a.model('condenser', 'heat-exchanger', -fx - 1.3, 0, -1.6);
  }
  controlRoof(a, w, h);
}
function controlRoof(a: Arch, w: number, h: number) {
  const y = h + 0.35;
  a.trim('box', 0, h - 0.5, 0, w + 1.7, 0.55, 23.7, 'concreteDark', {
    tier: 0,
  });
  a.mass('hip', 'taper', 0, y, 0, 24.6, 5, 21.4, 'concreteDark');
  // Board-marked ribs up the slopes.
  for (const s of [-1, 1])
    for (const u of [-6, 0, 6])
      a.bar([u * 1.5, y, s * 10.6], [u, y + 5, s * 6.5], 0.4, 'render', {
        tier: 0,
        tone: 0.8,
      });
  a.box('lookout', 1.5, y + 5, 0, 9, 3, 7.4, 'render', { tone: 0.75 });
  a.box('lookout-slab', 1.5, y + 8, 0, 11, 0.7, 9.4, 'concreteDark');
  for (const [side, plane, off, ww] of [
    ['front', 3.7, 1.5, 7.6],
    ['back', 3.7, -1.5, 7.6],
    ['right', 6, 0, 6],
    ['left', 3, 0, 6],
  ] as const) {
    const f = a.face(side, plane);
    f.window(off, y + 6.1, ww, 1.3, 'ribbon');
    f.trim(off, y + 5.7, ww + 0.8, 0.4, 0.3, 'concreteDark');
  }
  handrail(
    a,
    [
      [-7, -6],
      [-7, 6],
    ],
    y + 5,
  );
  ladder(a, 0.4, y + 5.2, y + 8.6, 3.9, [0, 1]);
  a.box('plant', -4.9, y + 5, 1.6, 2.4, 1.7, 3, 'corrugatedDark');
  a.trim('cylinder', 4.6, y + 8.7, -2, 1.2, 1.2, 1.2, 'rust', { tier: 0 });
  a.bar([-1.4, y + 8.7, 2.4], [-1.4, y + 17, 2.4], 0.24, 'iron', { tier: 0 });
  for (const [dy, l] of [
    [12.6, 1.7],
    [14.4, 1.2],
    [16, 0.8],
  ] as const)
    a.bar([-1.4 - l, y + dy, 2.4], [-1.4 + l, y + dy, 2.4], 0.1, 'iron', {
      tier: 0,
    });
}
/** Gate 06 from the inside: battered pylons above the wall line, a deep lintel
 * and the winding cabin that worked the shutter. */
function gatePortal(k: LevelKit) {
  const a = wallFrame(k, 'core-gate-06', 'core', 185, -68.5, 0),
    f = a.face('front', 0);
  for (const s of [-1, 1]) {
    const x = s * 7.3;
    a.box('pylon', x, 0, 1.2, 4, 13.6, 2.4, 'render', { tone: 0.8 });
    a.box('pylon', x, 13.6, 0.9, 3.4, 13.9, 1.8, 'render', { tone: 0.76 });
    course(a, x, 13.2, 1.2, 4, 0.6, 2.4, 0.3, 'concreteDark');
    course(a, x, 27.1, 0.9, 3.4, 0.7, 1.8, 0.4, 'concreteDark');
    a.trim('box', x, 0, 1.2, 4.4, 1.1, 2.8, 'concreteDark', { tier: 0 });
    const p = a.face('front', 2.4);
    p.shape('shedN', x, 2.7, 2.2, 10.4, 0.9, 'render', { tier: 0, tone: 0.85 });
    p.decal(x - s * 1.55, 0.3, 0.8, 2.6, 'hazard');
    p.decal(x, 13.8, 2.6, 5, 'streakA', { out: -0.55 });
    a.trim('cylinderX', x, 27.8, 0.9, 0.5, 2.4, 2.4, 'iron', { tier: 0 });
    a.trim('box', x, 27.8, 0.9, 1.1, 1.2, 0.5, 'iron', { tier: 0 });
    // Shutter ropes from the sheaves to the lintel.
    a.bar([x - s * 0.3, 28.8, 2.1], [x - s * 1.6, 13, 1.6], 0.09, 'iron');
  }
  a.box('lintel', 0, 7.6, 1.1, 10.7, 5.2, 2.2, 'concreteDark', { tone: 1.1 });
  const l = a.face('front', 2.2);
  l.trim(0, 7.4, 10.6, 0.6, 0.5, 'rust', { tier: 0 });
  l.trim(0, 12.3, 10.6, 0.6, 0.45, 'render', { tier: 0, tone: 0.8 });
  l.text(0, 8.9, 10, 2.1, 'VESPER CORE', { tone: 1.2 });
  l.decal(-3, 8, 4, 4.4, 'rustStreak');
  a.box('cabin', 0, 14.6, 0.9, 7.6, 4, 1.8, 'corrugatedDark');
  a.mass('cabin-roof', 'shedN', 0, 18.6, 1, 8.4, 1.4, 2.4, 'slate');
  a.trim('box', 0, 12.8, 0.9, 1.6, 1.9, 1.4, 'iron', { tier: 0 });
  a.face('front', 1.8).window(0, 15.9, 6.4, 1.5, 'gridBroken');
  f.decal(0, 20, 8, 5, 'streakA');
  a.stain(0, 0, 4.6, 8, 5, 'crack');
  for (const s of [-1, 1]) {
    a.box('bollard', s * 5.35, 0, 3.6, 0.5, 1.1, 0.5, 'iron');
    a.stain(s * 7.4, 0, 4.6, 3, 3, 'damp');
  }
}
