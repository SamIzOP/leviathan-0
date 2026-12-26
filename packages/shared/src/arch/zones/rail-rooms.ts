import type { LevelKit } from '../../level-kit';
import { roomFrame, wallFrame } from '../registry';
import type { Arch, Facade } from '../builder';
import {
  blindArch,
  bracket,
  cornice,
  downpipe,
  over,
  piers,
  pipeRun,
  stiffeners,
} from './rail-parts';
/** Gate portals and the outsides of the two enterable rooms. */
export function gatesAndRooms(k: LevelKit) {
  southGate(k);
  valeGate(k);
  freightDepot(k);
  signalControl(k);
  cornerBay(k);
}
/** Boiler flue in the slot between the gate and the engine house. */
function cornerBay(k: LevelKit) {
  const a = wallFrame(k, 'corner-bay', 'rail', -202.2, -71.5, 2),
    f = a.face('front', 0);
  f.trim(0, 0, 6.8, 24.6, 0.12, 'brick', { tier: 0, tone: 0.84 });
  f.trim(0, 0, 6.9, 1.4, 0.2, 'concrete', { tier: 0 });
  for (const y of [8.4, 16.2, 24.4])
    f.trim(0, y, 6.9, 0.45, 0.3, 'trim', { tier: 0 });
  a.box('flue-base', 1.6, 0, 0.8, 2.2, 3.4, 1.6, 'brickSoot');
  a.trim('cylinder', 1.6, 3.4, 0.8, 1.2, 26, 1.2, 'rust', { tier: 0 });
  for (const y of [9, 16.8, 25])
    a.trim('box', 1.6, y, 0.5, 1.5, 0.2, 1.1, 'iron');
  blindArch(f, -1.6, 9.6, 2.2, 4, 'brickPale', 'brickSoot', 0.3);
  over(f, 0.13).opening(-1.6, 17.6, 1.8, 3.6, 'louvre', { frame: 'trim' });
  over(f, 0.21).opening(-1.6, 0.05, 1.5, 2.6, 'plankDoor', {
    frame: 'trim',
    sill: false,
  });
  f.decal(-1.2, 3, 4, 4.6, 'soot', { out: 0.14 });
}
/** Gate 02: twin brick pylons, a plate girder and a stepped bell-cote. */
function southGate(k: LevelKit) {
  const a = wallFrame(k, 'gate-02-portal', 'rail', -190, -71.5, 2),
    f = a.face('front', 0);
  for (const s of [-1, 1]) {
    a.box('pylon-base', s * 7, 0, 0.9, 3.5, 1.6, 2, 'concrete');
    a.box('pylon', s * 7, 1.6, 0.8, 3.1, 12.6, 1.6, 'brick', { tone: 0.9 });
    a.box('pylon-cap', s * 7, 14.2, 0.9, 3.7, 0.6, 2.2, 'trim');
    a.mass('pylon-head', 'pyramid', s * 7, 14.8, 0.9, 3.3, 2.4, 1.9, 'slate');
    a.trim('box', s * 5.5, 0, 0.8, 0.22, 7.4, 1.7, 'iron', { tier: 0 });
    a.face('front', 1.6).decal(s * 7, 1.8, 2.6, 4, 'streakA');
    a.face('front', 1.6).trim(s * 7, 8.4, 2, 2.8, 0.16, 'trim');
    a.face('front', 1.6).window(s * 7, 8.6, 1.6, 2.4, 'louvre', { out: 0.18 });
    a.trim('box', s * 5.9, 5.6, 1.9, 0.5, 0.7, 0.5, 'iron');
  }
  a.box('portal-girder', 0, 7.3, 0.8, 11, 2.3, 1.3, 'steel');
  stiffeners(a, -5.4, 5.4, 7.35, 2.2, 1.42, 2.16);
  a.face('front', 1.45).text(0, 7.55, 9.8, 1.8, 'KAINOS FREIGHT', {
    out: 0.1,
  });
  f.trim(0, 9.6, 17, 14.6, 0.14, 'brick', { tier: 0, tone: 0.86 });
  f.shape('archRing', 0, 10.4, 11, 5.4, 0.7, 'brickPale', { tier: 0 });
  f.shape('archFill', 0, 10.4, 9, 4.4, 0.2, 'brickSoot', {
    tier: 1,
    tone: 0.8,
  });
  f.text(0, 11.1, 3.6, 2.2, '03', { out: 0.26 });
  piers(f, [-8, 8], 15, 24.4, 1.3, 0.7, 'brickSoot', { cap: 'trim' });
  for (const u of [-4.6, 0, 4.6])
    over(f, 0.15).opening(u, 18, 2.2, 3.4, u ? 'sash' : 'bricked', {
      frame: 'trim',
    });
  cornice(f, 0, 24.6, 18, 0.9);
  a.box('cote', 0, 25, 0.1, 9, 2.6, 1.5, 'brick', { tone: 0.86 });
  for (const s of [-1, 1])
    a.box('cote-pier', s * 1.7, 27.6, 0.1, 0.9, 2.6, 1.2, 'brick', {
      tone: 0.86,
    });
  a.mass('cote-roof', 'prismZ', 0, 30.2, 0.1, 5, 1.7, 1.8, 'slate');
  a.trim('dome', 0, 28.5, 0.1, 1.2, 1.1, 1, 'rust', { tier: 0 });
  a.bar([0, 29.4, 0.1], [0, 30.4, 0.1], 0.14, 'iron', { tier: 0 });
}
/** Gate 03: an iron portal. Riveted stanchions, lattice head and signal lamps. */
function valeGate(k: LevelKit) {
  const a = wallFrame(k, 'gate-03-portal', 'rail', -61.5, -220, 3),
    f = a.face('front', 0);
  for (const s of [-1, 1]) {
    a.box('stanchion-base', s * 6.2, 0, 0.9, 1.9, 1.2, 1.9, 'concrete');
    a.box('stanchion', s * 6.2, 1.2, 0.8, 1.3, 12.4, 1.4, 'steel');
    f.trim(s * 7.6, 0, 1.5, 11, 0.32, 'brickSoot', { tier: 0 });
    a.trim('box', s * 6.2, 13.6, 0.8, 1.6, 0.4, 1.8, 'iron', { tier: 0 });
    a.trim('cylinder', s * 6.2, 14, 0.8, 0.7, 1.2, 0.7, 'iron', { tier: 0 });
    a.trim('cone', s * 6.2, 15.2, 0.8, 1, 0.5, 1, 'iron');
    a.face('front', 1.5).decal(s * 6.2, 1.4, 1.2, 4, 'rustStreak');
  }
  for (const y of [7.4, 11.6])
    a.box('portal-beam', 0, y, 0.8, 11.4, 0.7, 1.1, 'steel');
  for (let i = 0; i < 6; i++) {
    const u = -5.4 + i * 1.8;
    a.bar(
      [u, i % 2 ? 8 : 11.7, 0.8],
      [u + 1.8, i % 2 ? 11.7 : 8, 0.8],
      0.3,
      'steel',
      { tier: 0 },
    );
  }
  const g = a.face('front', 1.05);
  g.trim(0, 8.5, 9.4, 2.6, 0.16, 'corrugatedDark', { tier: 0 });
  g.text(0, 8.8, 8.8, 2, 'VALE BRANCH', { out: 0.22 });
  f.trim(0, 12.6, 16.6, 11.6, 0.14, 'corrugated', { tier: 0, tone: 0.95 });
  over(f, 0.15).opening(-3.4, 16.4, 4.2, 3.4, 'gridBroken', { frame: 'steel' });
  over(f, 0.15).opening(3.4, 16.4, 4.2, 3.4, 'grid', { frame: 'steel' });
  for (const u of [-7.8, 0, 7.8])
    f.trim(u, 12.6, 0.8, 12, 0.5, 'steel', { tier: 0 });
  cornice(f, -1.6, 24.6, 14.2, 0.95, 'iron');
  a.mass('portal-crest', 'vaultZ', 0, 25, 0.1, 13, 3.8, 1.6, 'corrugatedDark');
  a.face('front', 0.9).window(0, 25.3, 5, 2.2, 'louvre');
  // North flank up to the bonded store.
  f.trim(-15.4, 0, 12.6, 1.2, 0.2, 'concrete', { tier: 0 });
  f.trim(-15.4, 8.8, 12.6, 0.4, 0.3, 'trim', { tier: 0 });
  f.trim(-15.4, 3.6, 4, 3.6, 0.16, 'corrugatedDark', { tier: 0 });
  f.decal(-15.4, 9.2, 6, 5, 'streakA', { out: 0.14 });
  pipeRun(a, -21, -10.6, [7.6], 0.12, 0.5);
  f.trim(-15.4, 0, 12.6, 24.6, 0.12, 'brick', { tier: 0, tone: 0.88 });
  over(f, 0.13).opening(-14, 11, 3, 4.6, 'sashBoarded', { frame: 'trim' });
  over(f, 0.21).opening(-12.6, 0.05, 1.5, 2.6, 'steelDoor', {
    frame: 'trim',
    sill: false,
  });
  f.trim(-10.2, 0, 0.9, 25.4, 0.34, 'brickSoot', { tier: 0 });
}
/** Shelter over a room door: a sheeted awning on raking brackets, high enough
 * to leave the whole opening clear. */
function awning(
  a: Arch,
  f: Facade,
  w: number,
  finish: 'corrugated' | 'corrugatedDark' | 'rust',
) {
  const side = f.side === 'front' ? a : a.at(0, 0, 0, 2),
    z = f.plane;
  side.trim('box', 0, 4.25, z + 1.25, w, 0.14, 2.7, finish, {
    tier: 0,
    rx: 0.14,
  });
  side.trim('box', 0, 3.86, z + 2.5, w, 0.34, 0.1, 'timber', { tone: 0.8 });
  for (const s of [-1, 1])
    bracket(side, s * (w / 2 - 0.3), 4.2, z, 2.3, 1, 0.13, 'iron');
}
function doorcase(f: Facade, finish: 'trim' | 'timber' | 'steel') {
  for (const s of [-1, 1]) f.trim(s * 2.28, 0, 0.46, 3.7, 0.26, finish);
  f.trim(0, 3.62, 5, 0.3, 0.34, finish);
}
/** Freight depot: iron-sheeted walls in a timber frame under twin gables. */
function freightDepot(k: LevelKit) {
  const { arch: a, w, d, h, roof } = roomFrame(k, 'freight-depot');
  for (const side of ['front', 'back'] as const) {
    const f = a.face(side, d / 2 + 0.3);
    f.trim(-(w + 4) / 4, 0, (w - 5) / 2 - 0.1, 1.1, 0.16, 'brickSoot', {
      tier: 0,
    });
    f.trim((w + 4) / 4, 0, (w - 5) / 2 - 0.1, 1.1, 0.16, 'brickSoot', {
      tier: 0,
    });
    for (const u of [-13, -8.6, -4.4, 4.4, 8.6, 13])
      f.trim(u, 0, 0.5, h, 0.3, 'timber', { tier: 0, tone: 0.85 });
    for (const y of [5.4, 9.3])
      f.trim(0, y, w + 0.4, 0.34, 0.26, 'timber', { tier: 0, tone: 0.8 });
    doorcase(f, 'timber');
    awning(a, f, 6.4, side === 'front' ? 'corrugated' : 'rust');
    if (side === 'back') {
      f.opening(-10.8, 6.2, 2.6, 2.4, 'louvre', { frame: 'timber' });
      f.opening(6.5, 6.2, 2.6, 2.4, 'gridBroken', { frame: 'timber' });
      continue;
    }
    // Front: loading door at upper level, uneven lights, a patch and a name.
    f.opening(-10.8, 1.9, 2.6, 2.6, 'grid', { frame: 'timber' });
    f.opening(-6.5, 1.9, 2.4, 2.6, 'sashBoarded', { frame: 'timber' });
    f.opening(6.5, 1.9, 2.4, 2.6, 'gridBroken', { frame: 'timber' });
    f.trim(10.8, 1.3, 3.7, 3.9, 0.12, 'rust', { tier: 0 });
    f.opening(0, 5.8, 2.6, 3.2, 'plankDoor', { frame: 'timber', sill: false });
    f.trim(0, 5.6, 3.4, 0.2, 0.8, 'timber', { tone: 0.7 });
    for (const [i, u] of [-10.8, -6.5, 6.5, 10.8].entries())
      f.opening(u, 6.2, 2.7, 2.2, i === 2 ? 'louvre' : 'ribbon', {
        frame: 'timber',
      });
    f.trim(0, 9.75, 21, 1.8, 0.32, 'corrugatedDark', { tier: 0, tone: 0.9 });
    f.text(0, 9.95, 20, 1.4, 'FREIGHT DEPOT A', { out: 0.35 });
    f.decal(-6.5, 0.4, 3.2, 1.6, 'streakA', { out: 0.18 });
    f.decal(10.8, 1.5, 3.4, 3.6, 'rustStreak', { out: 0.14 });
  }
  for (const side of ['left', 'right'] as const) {
    const f = a.face(side, w / 2 + 0.3);
    f.trim(0, 0, d, 1.1, 0.16, 'brickSoot', { tier: 0 });
    for (const u of [-8.8, -3, 3, 8.8])
      f.trim(u, 0, 0.5, h, 0.28, 'timber', { tier: 0, tone: 0.85 });
    f.opening(-6, 4.6, 3.2, 2.6, 'ribbon', { frame: 'timber' });
    f.opening(6, 4.6, 3.2, 2.6, side === 'left' ? 'gridBroken' : 'louvre', {
      frame: 'timber',
    });
    f.trim(0, 2, 4, 5, 0.12, side === 'left' ? 'rust' : 'corrugatedDark', {
      tier: 0,
    });
    f.decal(0, 3, 4, 5, 'streakA', { out: 0.16 });
  }
  // Twin gables swallow the roof tank; the side parapets become gutters.
  for (const [i, s] of [-1, 1].entries()) {
    const x = s * 6.75,
      rise = i ? 3.8 : 4.8;
    a.mass('depot-gable', 'prismZ', x, roof, 0, 13.4, rise, d + 0.9, 'timber', {
      tone: 1,
    });
    const run = Math.hypot(6.7, rise),
      pitch = Math.atan2(rise, 6.7);
    for (const t of [-1, 1])
      a.trim(
        'box',
        x + t * 3.35,
        roof + rise / 2 + 0.06,
        0,
        run + 0.5,
        0.2,
        d + 2,
        i ? 'corrugatedDark' : 'slate',
        { tier: 0, rz: -t * pitch },
      );
    a.box('depot-vent', x, roof + rise - 0.4, -2, 1.6, 1.3, 5, 'iron');
    a.face('front', d / 2 + 0.45).opening(x, roof + 0.7, 2.2, 1.7, 'louvre', {
      frame: 'timber',
    });
    a.face('back', d / 2 + 0.45).opening(-x, roof + 0.7, 2.2, 1.7, 'louvre', {
      frame: 'timber',
    });
  }
  a.trim('cylinder', 10.6, roof + 1, -5, 0.6, 5, 0.6, 'rust', { tier: 0 });
  for (const u of [-13.2, 13.2])
    downpipe(a, u - Math.sign(u) * 0.8, d / 2 + 0.3, 1.2, h - 0.2);
  a.stain(-7, 0, d / 2 + 2.4, 6, 4, 'oilA');
  a.stain(8, 0, d / 2 + 2.2, 7, 4, 'damp');
}
/** Signal control: brick below, a glazed control floor over the road, and one
 * long north light above it. The flat strip behind keeps the roof tank. */
function signalControl(k: LevelKit) {
  const { arch: a, w, d, h, roof } = roomFrame(k, 'signal-control');
  for (const side of ['front', 'back'] as const) {
    const f = a.face(side, d / 2 + 0.3),
      road = side === 'back';
    for (const s of [-1, 1]) {
      f.trim((s * (w + 5)) / 4, 0, (w - 5) / 2 - 0.1, 5, 0.12, 'brick', {
        tier: 0,
        tone: 0.92,
      });
      f.trim((s * (w + 5)) / 4, 0, (w - 5) / 2 - 0.1, 0.9, 0.2, 'concrete');
      f.trim(s * (w / 2 - 0.1), 0, 0.9, h, 0.28, 'brickSoot', { tier: 0 });
    }
    f.trim(0, 5, w + 0.7, 0.5, 0.3, 'trim', { tier: 0 });
    doorcase(f, 'trim');
    awning(a, f, 5.8, 'corrugatedDark');
    for (const [i, u] of [-9.4, -5.4, 5.4, 9.4].entries())
      over(f, 0.13).opening(
        u,
        1.7,
        1.7,
        2.3,
        road
          ? (['sash', 'sashBroken', 'pair', 'bricked'] as const)[i]!
          : (['bricked', 'sash', 'sashBoarded', 'louvre'] as const)[i]!,
        { frame: 'trim', proud: 0.1 },
      );
    // Control floor: a continuous band of lights over boarded spandrels.
    f.trim(0, 5.5, w - 1, 1.5, 0.16, 'timber', { tier: 0, tone: 0.95 });
    for (const [i, u] of f.bays(w - 1.6, 3.7).entries()) {
      f.window(
        u,
        7.1,
        3.5,
        2.5,
        i === (road ? 4 : 1) ? 'gridBroken' : i === 0 ? 'louvre' : 'grid',
      );
      f.trim(u - 1.87, 7, 0.22, 2.7, 0.2, 'timber', { tone: 0.75 });
      if (i % 2) f.decal(u, 5.4, 3, 1.6, 'streakA', { out: 0.2 });
    }
    f.trim(0, 9.65, w - 1, 0.26, 0.24, 'timber', { tier: 0, tone: 0.75 });
    f.trim(0, 10, 15.4, 1.7, 0.16, 'corrugatedDark', { tier: 0 });
    f.text(0, 10.15, 14.6, 1.4, 'SIGNAL CONTROL', { out: 0.22 });
  }
  for (const side of ['left', 'right'] as const) {
    const f = a.face(side, w / 2 + 0.3);
    f.trim(0, 0, d - 0.4, 5, 0.12, 'brick', { tier: 0, tone: 0.92 });
    f.trim(0, 5, d + 0.7, 0.5, 0.3, 'trim', { tier: 0 });
    f.opening(-2.6, 7, 2.8, 2.5, 'grid', { frame: 'timber' });
    f.opening(2.6, 7, 2.8, 2.5, side === 'left' ? 'louvre' : 'gridBroken', {
      frame: 'timber',
    });
    over(f, 0.13).opening(0, 1.8, 1.8, 2.2, 'bricked', {
      frame: 'trim',
      proud: 0.1,
    });
  }
  // North light over the road side only.
  a.mass('north-light', 'shedN', 0, roof, -2.5, w + 1.6, 4.2, 8.2, 'slate');
  const n = a.face('back', 6.6);
  for (const [i, u] of n.bays(w, 4).entries()) {
    n.window(u, roof + 0.6, 3.7, 2.9, i === 4 ? 'gridBroken' : 'skylight', {
      tone: 1.05,
    });
    n.trim(u - 2, roof + 0.2, 0.2, 3.6, 0.16, 'iron');
  }
  n.trim(0, roof + 3.7, w + 1.8, 0.4, 0.5, 'iron', { tier: 0 });
  // Signal mast with crossarms and a relay house on the flat strip.
  a.box('relay-house', 6.4, roof, 3.7, 4.4, 2.6, 3.2, 'corrugated');
  a.box('mast', 10, roof, 4, 0.4, 9, 0.4, 'steel');
  for (const [y, len] of [
    [5.4, 3.4],
    [7.4, 2.4],
  ] as const) {
    a.trim('box', 10, roof + y, 4, len, 0.2, 0.2, 'steel', { tier: 0 });
    for (const s of [-1, 1])
      a.trim(
        'cylinder',
        10 + (s * len) / 2.4,
        roof + y + 0.2,
        4,
        0.2,
        0.5,
        0.2,
        'trim',
        { tier: 2 },
      );
  }
  a.trim('box', 10.9, roof + 3.4, 4, 1.9, 0.45, 0.1, 'steelPale', {
    tier: 0,
    rz: 0.4,
  });
  // Coke bunker against the road wall beside the corner.
  a.box('bunker', 10.9, 0, -7.1, 2.2, 2.9, 1.6, 'timber', { tone: 0.85 });
  a.trim('box', 10.9, 2.9, -7.1, 2.5, 0.12, 1.9, 'iron');
  a.stain(4, 0, -9.4, 6, 4, 'oilA');
  a.stain(-7, 0, -8.6, 7, 3.4, 'damp');
}
