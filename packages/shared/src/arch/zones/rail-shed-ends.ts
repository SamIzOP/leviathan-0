import type { Arch } from '../builder';
import type { WindowTile } from '../finishes';
import { archedLight, bufferStop, track, wagonDoor } from './rail-parts';
/** Basket-handle vault: springing height, axis and half axes (outer skin). The
 * builder's arch band is 18% thick, so the soffit is the same curve at 82%. */
export const BAY = 9.5,
  BAYS = 8,
  HALF = (BAY * BAYS) / 2,
  SPRING = 19.2,
  AXIS = -2.6,
  SPAN = 12.4,
  RISE = 8.6,
  FRONT = 9,
  // Bay whose sheeting has gone; its neighbours keep ragged ends.
  STRIPPED = 5;
export const curve = (t: number, scale = 1) => ({
  y: SPRING + RISE * scale * Math.sin(t),
  z: AXIS + SPAN * scale * Math.cos(t),
});
/** Soffit height above local z, or 0 outside the vault. */
export const soffit = (z: number) => {
  const r = (z - AXIS) / (SPAN * 0.82);
  return Math.abs(r) >= 1 ? 0 : SPRING + RISE * 0.82 * Math.sqrt(1 - r * r);
};
export const bayCentre = (i: number) => -HALF + (i + 0.5) * BAY;
/** Glazed tympanum over the wagon roads. `a` faces outwards at the gable; `flip`
 * maps its u axis back to the shed's z (east end +1, west end -1). */
export function endScreen(a: Arch, flip: 1 | -1) {
  const u = (z: number) => -z * flip,
    f = a.face('front', 0),
    b = a.face('back', 0.2),
    sill = 8.1,
    cols = 8,
    pitch = 2.1,
    rowH = 2.6;
  // Lower wall: open roads to the east, one shut and one open door to the west.
  const piers: [number, number][] =
    flip > 0
      ? [
          [-8.7, 0.6],
          [4.2, 7.6],
        ]
      : [
          [-8.7, 0.6],
          [-3.55, 0.7],
          [4.9, 6.2],
        ];
  for (const [z, w] of piers)
    a.box('end-wall', u(z), 0, -0.45, w, 6.7, 0.9, 'brick');
  if (flip > 0) {
    a.box('road-column', u(-3.8), 0, -0.45, 0.5, 6.7, 0.5, 'iron');
    f.opening(u(4.4), 1.9, 2.4, 2.8, 'gridBroken', {
      frame: 'trim',
    });
    f.decal(u(4.4), 0.2, 3.4, 1.8, 'streakA');
  } else {
    a.box('end-door', u(-0.75), 0, -0.35, 5, 6.7, 0.4, 'corrugated');
    wagonDoor(a, a.face('front', -0.15), u(-0.75), 0.05, 4.4, 5.6, {
      slide: 2,
    });
    archedLight(f, u(5), 1.9, 2, 2.8, 'sash', { frame: 'brickPale' });
  }
  a.box('end-girder', u(-0.4), 6.7, -0.45, 17.2, 1.4, 1.1, 'steel');
  f.trim(u(-0.4), 8, 17.6, 0.2, 0.5, 'iron');
  f.text(u(-0.4), 6.85, 11, 1.1, flip > 0 ? 'GOODS INWARD' : 'EMPTIES OUT', {
    out: 0.16,
  });
  // Glazing bars clipped to the vault, a third of the panes gone.
  for (let c = 0; c <= cols; c++) {
    const z = -8.9 + c * pitch,
      top = soffit(z) || 20;
    a.trim(
      'box',
      u(z),
      sill,
      -0.1,
      c % 4 ? 0.16 : 0.34,
      top - sill + 0.4,
      c % 4 ? 0.22 : 0.4,
      'iron',
      { tier: 0 },
    );
  }
  for (let r = 0; r < 7; r++) {
    const y = sill + r * rowH;
    let lo = -8.9,
      hi = -8.9 + cols * pitch;
    while (lo < hi && y > 19 && soffit(lo) < y) lo += 0.3;
    while (hi > lo && y > 19 && soffit(hi) < y) hi -= 0.3;
    if (hi - lo > 1 && r)
      a.trim(
        'box',
        u((lo + hi) / 2),
        y - 0.08,
        -0.1,
        hi - lo,
        0.16,
        0.24,
        'iron',
        { tier: 0 },
      );
    for (let c = 0; c < cols; c++) {
      const z = -8.9 + (c + 0.5) * pitch,
        edge = Math.min(
          soffit(z - pitch / 2) || 22,
          soffit(z + pitch / 2) || 22,
        );
      let h = rowH - 0.16;
      if (y + 0.5 > edge) continue;
      h = Math.min(h, edge - y);
      const n = (c * 7 + r * 11 + (flip > 0 ? 0 : 5)) % 9;
      if (n < 3) continue;
      const tile: WindowTile =
        n === 5 ? 'gridBroken' : n === 7 && flip < 0 ? 'louvre' : 'grid';
      f.window(u(z), y + 0.08, pitch - 0.16, h, tile, {
        out: -0.08,
        tone: 0.85 + (n % 3) * 0.1,
      });
      b.window(-u(z), y + 0.08, pitch - 0.16, h, tile, {
        out: -0.06,
        tone: 0.7,
      });
    }
  }
}
export function interior(a: Arch) {
  const back = a.face('front', -9);
  for (let i = 0; i <= BAYS; i++)
    a.box(
      'wall-pier',
      -HALF + 0.6 + i * (BAY - 0.15),
      0,
      -8.75,
      0.8,
      21.5,
      0.5,
      'brickSoot',
    );
  back.trim(0, 0, HALF * 2, 1.6, 0.14, 'concreteDark', { tier: 0 });
  back.trim(0, 11.6, HALF * 2, 0.5, 0.24, 'trim', { tier: 0 });
  for (let i = 0; i < BAYS; i++) {
    const u = bayCentre(i);
    if (i % 3 === 1)
      archedLight(back, u, 3, 3, 4, i === 4 ? 'shutter' : 'bricked', {
        frame: 'brickSoot',
      });
    else back.decal(u, 1.6, 6, 7, i % 2 ? 'streakA' : 'soot', { tone: 1 });
    if (i % 2 === 0) back.text(u, 8.6, 2.6, 1.9, `${i / 2 + 1}`, { out: 0.05 });
  }
  // Runway beams and a hand-worked travelling crane parked mid-shed.
  for (const z of [-8.3, 7.7])
    a.trim('box', 0, 13.2, z, HALF * 2 - 1, 0.7, 0.4, 'steel', { tier: 0 });
  a.trim('box', -15, 13.9, -0.3, 0.7, 1, 16.4, 'steelPale', {
    tier: 0,
    tone: 0.8,
  });
  a.trim('box', -15, 12.9, -2.4, 1.6, 1, 1.4, 'iron');
  a.bar([-15, 13, -2.4], [-15, 8, -2.4], 0.08, 'iron');
  a.trim('box', -15, 7.4, -2.4, 0.5, 0.7, 0.4, 'rust');
  // Two roads run through the shed; the south one crosses the yard to the works.
  track(a, -HALF - 5, HALF + 14, -6);
  track(a, -HALF - 10, HALF + 27, -1.5);
  bufferStop(a, HALF + 14.5, -6, -1);
  a.model('hopper-wagon', 'hopper-wagon', -24, 0.1, -6, { quarter: 1 });
  a.model('flat-wagon', 'flat-wagon', 17, 0.1, -6, { quarter: 1 });
  a.model('tank-wagon', 'tank-wagon', HALF + 22, 0.1, -1.5, { quarter: 1 });
  for (const [x, z, w, h] of [
    [-13, 5.6, 1.6, 1.3],
    [-11.4, 6, 1.1, 0.9],
    [12, 5.9, 2.2, 1.1],
  ] as const)
    a.box('bale', x, 1.15, z, w, h, 1.3, 'timber', { tone: 0.7 });
  a.stain(-24, 0, -3.4, 11, 5, 'oilB');
  a.stain(5, 0, -4, 8, 6, 'oilA');
  a.stain(29, 0, 2, 7, 8, 'damp');
}
/** Square brick clock tower at the corner players turn around. */
export function clockTower(t: Arch) {
  const w = 5.4;
  t.mass('tower-plinth', 'box', 0, 0, 0, w + 0.5, 1.4, w + 0.5, 'concrete');
  t.box('tower-shaft', 0, 1.4, 0, w, 21.8, w, 'brick');
  t.box('tower-band', 0, 23.2, 0, w + 0.9, 0.7, w + 0.9, 'trim');
  t.box('belfry', 0, 23.9, 0, w - 0.5, 3.6, w - 0.5, 'brickSoot');
  t.box('belfry-eaves', 0, 27.5, 0, w + 0.7, 0.4, w + 0.7, 'trim');
  t.mass('belfry-cap', 'pyramid', 0, 27.9, 0, w + 0.5, 4.2, w + 0.5, 'slate');
  t.trim('cylinder', 0, 31.6, 0, 0.18, 2, 0.18, 'iron', { tier: 0 });
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const f = t.face(side, w / 2);
    for (const s of [-1, 1])
      f.trim(s * (w / 2 - 0.45), 1.4, 0.9, 21.8, 0.22, 'brickSoot', {
        tier: 0,
      });
    if (side !== 'left') {
      f.shape('cylinderZ', 0, 18.9, 3, 3, 0.24, 'trim', { tier: 0 });
      f.shape('cylinderZ', 0, 19.15, 2.5, 2.5, 0.3, 'iron', {
        tier: 0,
        tone: 0.55,
      });
      f.decal(0, 18.85, 3.1, 3.1, 'ring', { out: 0.31 });
      f.trim(0.16, 20.36, 0.16, 1.05, 0.33, 'trim', { rz: -0.3 });
      f.trim(-0.34, 20.2, 0.8, 0.18, 0.33, 'trim', { rz: -0.35 });
      archedLight(f, 0, 14.2, 1, 2.7, 'sash', { frame: 'trim' });
      f.decal(0, 10.6, 3.4, 3.4, 'streakA');
    }
    for (const s of [-1, 1]) {
      f.window(s * 1.05, 24.5, 1.3, 2.3, 'louvre', { out: -0.22 });
    }
  }
  const f = t.face('front', w / 2);
  f.window(0, 1.4, 1.3, 2.5, 'plankDoor');
  for (const y of [0.35, 0.7, 1.05])
    f.trim(0, y, 0.6, 0.05, 0.5, 'rust', { tier: 2 });
  f.trim(0, 3.9, 2.2, 0.35, 0.3, 'trim');
  for (const s of [-1, 1]) f.trim(s * 0.82, 1.4, 0.32, 2.5, 0.24, 'trim');
  archedLight(f, 0, 7.4, 0.9, 2.4, 'sashBroken', { frame: 'trim' });
  f.decal(1.4, 1.4, 1.6, 3, 'crack');
}
