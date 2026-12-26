import type { LevelKit } from '../../level-kit';
import type { Arch, Facade } from '../builder';
import { wallFrame } from '../registry';
import type { FinishName } from '../finishes';
import { blindArch, wallPipe } from './hall-kit';
/** The furnace range: a 142 m divider turned into kilns, regenerators and a
 * coke battery, with stacks and charging sheds along its back. Both faces are
 * authored with u = distance along the wall in world z. */
export function furnaceRange(k: LevelKit): void {
  const west = wallFrame(k, 'furnace-range-west', 'hall', 128, 0, 3),
    east = wallFrame(k, 'furnace-range-east', 'hall', 142, 0, 1),
    top = wallFrame(k, 'furnace-range-top', 'hall', 135, 0, 0),
    north = wallFrame(k, 'furnace-range-north', 'hall', 135, -214, 2);
  regenerators(east, 202);
  kilns(east, [186, 178, 169.4, 161, 153], 1.3, true);
  cokeBattery(east, 130);
  greatArches(east, [104.4, 92, 79.6], 9);
  greatArches(west, [-206.2, -198.4], 5.6);
  kilns(west, [-189, -181, -172, -163.4, -155, -146.6, -138.4], 0.9, false);
  yardFurnaces(west);
  upperTier(west, -86.6, 29);
  roofline(top);
  northEnd(north);
}
/** Solid buttress with a weathered slope; tall enough never to be a step. */
function buttress(
  a: Arch,
  u: number,
  w: number,
  h: number,
  d: number,
  finish: FinishName = 'brickSoot',
) {
  a.box('buttress', u, 0, d / 2, w, h, d, finish);
  a.mass('buttress-cap', 'shedN', u, h, d / 2, w, d * 1.5, d, 'trim');
  a.trim('box', u, 0, d / 2, w + 0.24, 0.9, d + 0.24, 'concreteDark');
}
/** Round-headed kiln mouths between buttresses; each was sealed differently. */
function kilns(a: Arch, at: number[], depth: number, flue: boolean) {
  const f = a.face('front', 0),
    edge = at.map((u, i) => (i ? (u + at[i - 1]!) / 2 : u + 4));
  edge.push(at.at(-1)! - (at[0]! > at.at(-1)! ? 4 : -4));
  if (at[0]! < at.at(-1)!) edge[0] = at[0]! - 4;
  edge.forEach((u, i) =>
    buttress(a, u, i % 3 === 1 ? 1.8 : 1.3, i % 2 ? 11.4 : 9.6, depth),
  );
  at.forEach((u, i) => {
    const w = i % 3 === 2 ? 4.2 : 5,
      rise = i % 3 === 2 ? 3 : 2.6;
    blindArch(f, u, 0.2, w, rise, 'iron', i % 2 ? 'brickPale' : 'brick', 0.2);
    const seal = (['bricked', 'steelDoor', 'void', 'plankDoor'] as const)[
      (i * 3 + (flue ? 1 : 0)) % 4
    ]!;
    f.window(u, 0.2, w * 0.62, 2.7, seal, { out: 0.08 });
    f.trim(u, 2.9, w * 0.72, 0.24, 0.2, 'rust');
    f.decal(u, rise + w / 2 + 0.6, w, 4.6, 'soot', { out: 0.05 });
    // Damper eye and its cast ring above the crown.
    f.shape('cylinderZ', u, 9.6, 1.5, 1.5, 0.3, 'brickPale');
    f.shape('cylinderZ', u, 9.8, 1.1, 1.1, 0.34, 'iron');
    if (i % 2)
      f.opening(u, 14.2, 2.2, 3.4, i % 4 === 1 ? 'louvre' : 'bricked', {
        arched: i % 4 === 1,
        frame: 'brickPale',
      });
    else {
      f.trim(u, 13.6, 4.4, 5.6, 0.16, 'brickSoot', { tier: 0 });
      f.window(u, 14.6, 3.4, 2, 'gridBroken', { out: 0.18 });
    }
    a.stain(u, 0, depth + 1.4, w, 3.4, i % 2 ? 'scorch' : 'soot');
  });
  const lo = Math.min(...edge),
    hi = Math.max(...edge),
    mid = (lo + hi) / 2;
  f.trim(mid, 12.7, hi - lo, 0.5, 0.4, 'trim', { tier: 0 });
  f.trim(mid, 21.2, hi - lo, 0.8, 0.55, 'trim', { tier: 0 });
  f.trim(mid, 20.6, hi - lo, 0.6, 0.3, 'brickPale');
  if (!flue) return;
  // Common flue slung along the upper wall, stepping down where it was cut.
  wallPipe(a, lo + 1, mid + 6, 11.2, 1.1, 0, 1.25, 'rust', 8);
  wallPipe(a, mid + 6, hi - 1, 11.2, 1.1, 0, 1.25, 'plate', 8);
  for (const u of [lo + 1, hi - 1])
    a.bar([u, 11.8, 1.1], [u, 16.4, 0.3], 1.1, 'rust', { round: true });
}
/** Steel-cased regenerators, strapped by buckstays and tie rods. */
function regenerators(a: Arch, centre: number) {
  const f = a.face('front', 0);
  [
    [centre + 7, 6, 14.6, 1.8],
    [centre, 6.6, 17.4, 2.2],
    [centre - 7.2, 6, 12.8, 1.8],
  ].forEach(([u, w, h, d], i) => {
    a.box('regenerator', u!, 0, d! / 2, w!, h!, d!, i === 1 ? 'rust' : 'plate');
    a.mass('hopper', 'taper', u!, h!, d! / 2, w!, 1.6, d!, 'iron');
    const g = a.face('front', d!);
    for (const s of [-0.42, -0.14, 0.14, 0.42]) {
      g.trim(u! + s * w!, 0.4, 0.2, h! + 0.4, 0.3, 'iron', { tier: 1 });
      a.bar(
        [u! + s * w!, h! + 0.7, d! + 0.1],
        [u! + s * w!, h! + 0.7, 0],
        0.1,
        'iron',
        { tier: 2 },
      );
    }
    for (const y of [0, 4.4, 9]) g.trim(u!, y, w! + 0.2, 0.4, 0.2, 'iron');
    g.window(u!, 0.5, 1.5, 2, i ? 'steelDoor' : 'void');
    g.window(u!, 5.4, 1.3, 1.3, 'louvre');
    g.decal(u!, 5, w! * 0.8, 4, 'rustStreak');
    a.pipe(
      [
        [u!, h! + 1.4, d! / 2],
        [u!, h! + 2.8, d! / 2],
        [u!, h! + 2.8, 0],
      ],
      0.8,
      'rust',
      { joint: 0 },
    );
  });
  f.trim(centre, 21.2, 24, 0.8, 0.55, 'trim', { tier: 0 });
  f.decal(centre, 13, 14, 7, 'soot');
  a.stain(centre, 0, 4.6, 16, 5, 'scorch');
}
/** Coke battery: many narrow ovens behind a bench, standpipes, one main. */
function cokeBattery(a: Arch, centre: number) {
  const n = 12,
    pitch = 2.9,
    w = n * pitch + 1,
    d = 2.2,
    h = 5.4,
    f = a.face('front', d),
    wall = a.face('front', 0);
  a.box('battery', centre, 0, d / 2, w, h, d, 'brickSoot');
  f.trim(centre, h - 0.45, w + 0.2, 0.45, 0.24, 'iron', { tier: 0 });
  f.trim(centre, 0, w + 0.1, 0.5, 0.2, 'concreteDark');
  for (let i = 0; i <= n; i++)
    f.trim(centre + (i - n / 2) * pitch, 0, 0.26, h, 0.34, 'iron');
  for (let i = 0; i < n; i++) {
    const u = centre + (i - (n - 1) / 2) * pitch;
    f.window(u, 0.6, 1.4, 3.5, i === 4 || i === 9 ? 'void' : 'steelDoor');
    f.trim(u, 1.5, 1.8, 0.16, 0.2, 'rust');
    f.trim(u, 3.1, 1.8, 0.16, 0.2, 'rust');
    if (i % 4 === 1) f.decal(u, 2.2, 2.4, 3.1, 'soot');
    // Ascension pipe leaning back into the collecting main.
    if (i === 6) continue;
    a.bar([u, h, 1.4], [u, 9.3, 1.4], 0.55, i % 5 ? 'iron' : 'rust', {
      round: true,
    });
    a.trim('cylinder', u, 9.1, 1.4, 0.8, 0.4, 0.8, 'rust', { tier: 2 });
  }
  wallPipe(a, centre - w / 2, centre + w / 2, 9.3, 1.3, 0, 1.3, 'rust', 6);
  for (const s of [-0.36, -0.08, 0.2, 0.42])
    wall.opening(
      centre + s * w,
      13.8,
      2.6,
      4,
      s > 0.3 ? 'gridBroken' : s < -0.3 ? 'bricked' : 'grid',
      {
        frame: 'brickPale',
      },
    );
  for (const s of [-0.5, -0.22, 0.06, 0.32, 0.5])
    wall.trim(centre + s * w, 11.4, 1, 10.2, 0.42, 'brickSoot', { tier: 0 });
  wall.trim(centre, 21.2, w + 0.6, 0.8, 0.55, 'trim', { tier: 0 });
  // Name board carried across two of the piers.
  wall.trim(centre - 2.86, 18.6, 10.8, 2.1, 0.46, 'iron', { tier: 0 });
  wall.text(centre - 2.86, 18.8, 10.4, 1.7, 'COKE BATTERY 2', { out: 0.48 });
  a.stain(centre + 6, 0, d + 2.4, 14, 5, 'soot');
  a.stain(centre - 9, 0, d + 2, 10, 4, 'scorch');
}
/** Giant relieving arches with a bricked tympanum and small altered lights. */
function greatArches(a: Arch, at: number[], w: number) {
  const f = a.face('front', 0),
    // Face of the bricked tympanum, which the altered lights are set in.
    fill = a.face('front', 0.05),
    rise = 15.6 - w / 2;
  at.forEach((u, i) => {
    blindArch(
      f,
      u,
      0.6,
      w,
      rise,
      i % 2 ? 'brickSoot' : 'brick',
      'brickPale',
      0.34,
    );
    lights(fill, u, w, i);
    fill.decal(u, 1, w * 0.9, 6, i % 2 ? 'streakA' : 'streakB');
  });
  const lo = Math.min(...at) - w * 0.68,
    hi = Math.max(...at) + w * 0.68;
  f.trim((lo + hi) / 2, 21.2, hi - lo, 0.8, 0.55, 'trim', { tier: 0 });
  f.trim((lo + hi) / 2, 0, hi - lo, 0.7, 0.32, 'concrete');
}
function lights(f: Facade, u: number, w: number, i: number) {
  const tile = (['sashBroken', 'bricked', 'sash'] as const)[i % 3]!;
  for (const s of [-0.24, 0.24])
    f.opening(u + s * w, 4.4, w * 0.24, 3.8, tile, {
      frame: 'trim',
      proud: 0.18,
    });
  f.window(u, 10.4, w * 0.4, 2.4, 'louvre');
}
/** The face the yard sees: two chimney breasts, furnace fronts, lettering. */
function yardFurnaces(a: Arch) {
  const f = a.face('front', 0);
  for (const [u, w, h] of [
    [-128.6, 4.6, 26.6],
    [-107.4, 3.8, 27.4],
  ] as const) {
    a.box('breast', u, 0, 0.9, w, h, 1.8, 'brickSoot');
    a.trim('box', u, h, 0.6, w + 0.6, 0.6, 2.6, 'trim', { tier: 0 });
    const g = a.face('front', 1.8);
    for (const y of [6.2, 12.4, 18.6])
      g.trim(u, y, w + 0.3, 0.36, 0.16, 'iron', { tier: 1 });
    g.window(u, 0.1, 1.8, 2.4, 'steelDoor');
    g.trim(u, 2.5, 2.6, 0.36, 0.28, 'trim');
    g.decal(u, 12, w * 0.9, 9, 'soot');
    g.decal(u + 0.4, 3, 2.4, 3, 'crack');
  }
  for (const [i, u] of [-122.4, -117.2, -112.4].entries()) {
    a.box('furnace', u, 0, 1.4, 4, 6.2, 2.8, i === 1 ? 'rust' : 'plate');
    a.mass('furnace-hood', 'taper', u, 6.2, 1.3, 4, 3.4, 2.6, 'iron');
    const g = a.face('front', 2.8);
    for (const s of [-1.7, 1.7]) g.trim(u + s, 0, 0.28, 6.4, 0.3, 'iron');
    for (const y of [0.3, 3.7, 5.8]) g.trim(u, y, 4.1, 0.26, 0.18, 'iron');
    g.window(u, 0.8, 2.2, 1.7, i === 1 ? 'void' : 'steelDoor');
    g.trim(u, 2.6, 2.8, 0.3, 0.3, 'rust');
    g.decal(u, 2.8, 3, 2.8, 'scorch');
    a.trim('cylinder', u, 9.4, 1, 1.3, 9.2 - i * 2, 1.3, 'rust', { tier: 0 });
    a.trim('box', u, 14, 0.4, 1.8, 0.3, 1.4, 'iron');
    a.stain(u, 0, 5, 4.6, 5, i === 1 ? 'scorch' : 'soot');
  }
  f.text(-118, 19, 16, 1.9, 'FURNACES 1-3');
  f.trim(-118, 21.2, 30, 0.8, 0.55, 'trim', { tier: 0 });
  wallPipe(a, -125.6, -110, 16.6, 0.9, 0, 0.7, 'rust', 5);
}
/** Only the upper storey shows above the machine shop roof. */
function upperTier(a: Arch, centre: number, w: number) {
  const f = a.face('front', 0);
  f.trim(centre, 21.2, w, 0.8, 0.55, 'trim', { tier: 0 });
  for (const [i, u] of f.bays(w, 5.8).entries()) {
    if (i === 3) f.trim(centre + u, 14.4, 3.4, 4, 0.14, 'corrugatedDark');
    else
      f.opening(centre + u, 15, 2.4, 3.4, i % 2 ? 'bricked' : 'sashBroken', {
        arched: i % 2 === 0,
        frame: 'brickPale',
      });
    f.trim(centre + u + 2.9, 9, 0.9, 12.2, 0.36, 'brickSoot', { tier: 0 });
  }
}
/** Charging sheds, parapets and battered stacks break the 22 m line. */
function roofline(a: Arch) {
  for (const [z, len, h, finish] of [
    [-186, 26, 4.6, 'slate'],
    [-151, 18, 3.4, 'corrugatedDark'],
    [-108, 22, 5, 'slate'],
  ] as const) {
    a.box('charging-shed', 0, 22, z, 9.4, 2.7, len, 'brickSoot');
    a.mass('charging-roof', 'prismZ', 0, 24.7, z, 10.8, h, len + 1, finish);
    for (const side of ['left', 'right'] as const) {
      const f = a.at(0, 0, z).face(side, 4.7);
      for (const u of f.bays(len, 5.2)) f.window(u, 22.8, 3.4, 1.5, 'ribbon');
    }
    a.trim('box', 0, 24.7 + h - 0.6, z, 1.6, 1.3, len * 0.55, 'iron', {
      tier: 0,
    });
  }
  for (const [z, base, h] of [
    [-206, 4, 16],
    [-168, 4.6, 24],
    [-134.6, 4.2, 19],
  ] as const) {
    a.box('stack-base', 0, 22, z, base + 0.8, 3, base + 0.8, 'brick');
    a.mass('stack', 'taper', 0, 25, z, base, h, base, 'brickSoot');
    const top = base * 0.6;
    for (const t of [0.35, 0.68])
      a.trim(
        'box',
        0,
        25 + h * t,
        z,
        base * (1 - 0.4 * t) + 0.14,
        0.3,
        base * (1 - 0.4 * t) + 0.14,
        'iron',
        { tier: 0 },
      );
    a.trim('box', 0, 24.1 + h, z, top + 0.9, 1, top + 0.9, 'trim', {
      tier: 0,
    });
    a.trim('box', 0, 25 + h, z, top + 0.3, 0.5, top + 0.3, 'brickSoot', {
      tier: 0,
    });
  }
  // Broken stack by the Vesper gate: sheer from its foot, because a stepped
  // base would be a foothold on to the gate wall.
  a.box('stub', 0, 22, -88, 3.7, 13.4, 3.7, 'brickSoot');
  a.trim('box', 0, 22, -88, 4.3, 2.8, 4.3, 'brick', { tier: 0 });
  for (const y of [27.4, 31.6])
    a.trim('box', 0, y, -88, 3.86, 0.3, 3.86, 'iron', { tier: 0 });
  for (const [x, z, h] of [
    [-1.3, -89.2, 1.9],
    [-1.3, -87.6, 1.1],
    [0.2, -89.2, 0.7],
  ] as const)
    a.trim('box', x, 35.4, z, 1.1, h, 1.3, 'brickSoot', { tier: 0 });
}
/** Under the link gallery the range ends in a tunnel mouth and ash doors. */
function northEnd(a: Arch) {
  const f = a.face('front', 0);
  blindArch(f, 0, 0.1, 5, 2.4, 'iron', 'brickPale', 0.2);
  f.window(0, 0.1, 3, 2.6, 'void', { out: 0.08 });
  for (const s of [-1, 1]) {
    f.trim(s * 5.9, 0, 1.8, 21.2, 0.34, 'brickSoot', { tier: 0 });
    f.window(s * 4, 0.2, 1.1, 2.1, s > 0 ? 'steelDoor' : 'bricked');
    f.opening(s * 2.6, 7.6, 2, 2.6, s > 0 ? 'sashBroken' : 'bricked', {
      frame: 'brickPale',
    });
    f.opening(s * 2.6, 13.4, 2, 2.6, s > 0 ? 'louvre' : 'sash', {
      frame: 'brickPale',
    });
  }
  f.trim(0, 21.2, 14.4, 0.8, 0.5, 'trim', { tier: 0 });
  f.decal(0, 4.6, 6, 1, 'soot');
  a.stain(0, 0, 2.4, 8, 4, 'soot');
}
