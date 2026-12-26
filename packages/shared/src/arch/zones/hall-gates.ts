import type { LevelKit } from '../../level-kit';
import type { Arch } from '../builder';
import { wallFrame } from '../registry';
import { lattice } from './hall-kit';
/** The two ways through Narrow Iron: a masonry arch from the slag yards and a
 * lifted plate shutter towards Vesper. Neither enters its 10 m opening. */
export function gatePortals(k: LevelKit): void {
  slagPortal(wallFrame(k, 'hall-portal-west', 'hall', 61.5, -85, 1));
  vesperPortal(wallFrame(k, 'hall-portal-south', 'hall', 185, -71.5, 2));
}
/** Rusticated jambs, a deep lintel, relieving arch and stepped gable. */
function slagPortal(a: Arch) {
  const f = a.face('front', 0);
  for (const s of [-1, 1]) {
    a.box('jamb', s * 6.3, 0, 0.8, 2.4, 10.6, 1.6, 'concrete');
    a.trim('box', s * 6.3, 0, 0.8, 2.8, 1.1, 1.96, 'concreteDark', { tier: 0 });
    for (const y of [2.4, 4.4, 6.4, 8.4])
      a.trim('box', s * 6.3, y, 0.8, 2.6, 0.9, 1.8, 'trim');
    a.trim('box', s * 6.3, 10.6, 0.8, 3, 0.6, 2.2, 'trim', { tier: 0 });
    a.trim('pyramid', s * 6.3, 11.2, 0.8, 2.2, 1.8, 1.6, 'concrete', {
      tier: 0,
    });
    // Hinge pintles where the yard gates used to hang.
    for (const y of [1.6, 5])
      a.trim('box', s * 5.02, y, 1.2, 0.2, 0.5, 0.4, 'rust');
  }
  a.box('lintel', 0, 7.2, 0.7, 10.2, 2.4, 1.4, 'steel');
  for (const y of [7.16, 9.5])
    a.trim('box', 0, y, 0.75, 10.2, 0.16, 1.7, 'iron', { tier: 0 });
  a.face('front', 1.4).text(0, 7.6, 9.2, 1.5, '06 NARROW IRON');
  f.shape('archFill', 0, 11.4, 9, 4.5, 0.08, 'iron', { tier: 0 });
  f.shape('archRing', 0, 11.4, 11, 5.5, 0.4, 'brickPale', { tier: 0 });
  f.window(0, 11.6, 4.4, 2.6, 'gridBroken', { out: 0.1 });
  a.box('gate-gable', 0, 18.4, 0.5, 10, 9, 1, 'brick');
  a.trim('prismZ', 0, 27.4, 0.5, 10, 3, 1, 'brick', { tier: 0 });
  a.trim('box', 0, 18.2, 0.6, 10.6, 0.4, 1.5, 'trim', { tier: 0 });
  const g = a.face('front', 1);
  for (const u of [-3, 0, 3])
    g.opening(u, 20.6, 1.6, 3.4, u ? 'louvre' : 'bricked', {
      arched: true,
      frame: 'brickPale',
    });
  for (const s of [-1, 1]) {
    f.decal(s * 6.8, 12, 3, 8, 'streakA');
    f.trim(s * 8.8, 0, 1, 24.6, 0.32, 'brickSoot', { tier: 0 });
  }
  a.stain(0, 0, 3, 9, 5, 'damp');
  for (const s of [-1, 1]) a.model('bollard', 'bollard', s * 5.6, 0, 2.8);
}
/** Riveted pylons, a winch bridge and a shutter jammed fully open. */
function vesperPortal(a: Arch) {
  const f = a.face('front', 0);
  for (const s of [-1, 1]) {
    const x = s * 6.4;
    a.box('pylon', x, 0, 1.1, 1.8, 19, 2.2, 'steel');
    a.trim('box', x, 0, 1.1, 2.3, 0.7, 2.7, 'concrete', { tier: 0 });
    a.trim('box', x, 19, 1.1, 2.4, 0.5, 2.8, 'iron', { tier: 0 });
    for (const e of [-0.92, 0.92])
      a.trim('box', x + e, 0.7, 1.1, 0.12, 18.3, 2.44, 'iron');
    for (let y = 2.4; y < 18; y += 2.6) {
      a.trim('box', x, y, 2.22, 1.7, 0.3, 0.1, 'iron');
      a.bar([x - 0.8, y + 0.3, 2.26], [x + 0.8, y + 2.4, 2.26], 0.1, 'iron');
    }
    // Shutter guides run down beside the opening.
    a.trim('box', s * 5.3, 0, 0.14, 0.4, 16, 0.32, 'rust', { tier: 0 });
    // Sheave and counterweight hanging outside the pylon.
    a.trim('cylinderZ', x, 19.4, 1.1, 1.7, 1.7, 0.5, 'rust', { tier: 0 });
    a.box('weight', s * 8.4, 9, 0.8, 1.5, 3.4, 1.4, 'concreteDark');
    a.bar([s * 8.4, 12.4, 0.8], [s * 7, 20.4, 1.1], 0.08, 'iron', { tier: 0 });
  }
  // The shutter itself: ribbed plate, hazard edge, hung above the lane.
  a.box('shutter', 0, 8, 0.45, 10.3, 7.4, 0.5, 'rust');
  const g = a.face('front', 0.7);
  for (let i = 0; i < 5; i++)
    g.trim(0, 8.6 + i * 1.5, 10.2, 0.26, 0.2, 'iron', { tier: 0 });
  for (const u of [-3.4, 0, 3.4]) g.trim(u, 8, 0.24, 7.4, 0.24, 'iron');
  g.decal(-2.6, 8, 5, 0.6, 'hazard', { out: 0.22 });
  g.decal(2.6, 8, 5, 0.6, 'hazard', { out: 0.22 });
  g.decal(1, 9, 6, 6, 'rustStreak', { out: 0.06 });
  a.box('sign-girder', 0, 15.9, 1.6, 11, 1.9, 0.6, 'plate');
  a.face('front', 1.9).text(0, 16.1, 9.4, 1.5, '07 VESPER CORE');
  lattice(a, [-6, 18.6, 1.6], [6, 18.6, 1.6], [0, 1.8, 0], 8, 0.2, 'steel');
  a.box('winch-house', 0, 20.6, 1.4, 6, 4.4, 2.8, 'corrugatedDark');
  a.mass('winch-roof', 'prismX', 0, 25, 1.4, 6.8, 2, 3.6, 'slate');
  a.face('front', 2.8).window(0, 22, 4, 1.8, 'gridBroken');
  for (const s of [-1, 1])
    a.bar([s * 2.4, 22.8, 1.2], [s * 6.4, 21, 1.1], 0.09, 'iron', { tier: 0 });
  f.trim(0, 24.2, 19, 0.8, 0.5, 'trim', { tier: 0 });
  a.stain(0, 0, 4, 9, 5, 'oilA');
}
