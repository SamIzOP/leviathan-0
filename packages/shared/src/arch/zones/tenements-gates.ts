import type { LevelKit } from '../../level-kit';
import { oculus } from './pumps-kit';
import { wallFrame } from '../registry';
import { downpipe, gable, grime, pane, row, stack } from './tenements-kit';
/** Portals on this side of gate 01 and gate 02. The openings are 10 x 7 m; all
 * masonry stands outside them or above 7.1 m. */
export function buildPortals(k: LevelKit) {
  gateHouse(k);
  northGate(k);
}
/** Gate 01, from inside: a stone portal under three floors of flats. */
function gateHouse(k: LevelKit) {
  const a = wallFrame(k, 'ravel-portal', 'tenements', -61.5, 10, 3),
    f = a.face('front', 0);
  for (const s of [-1, 1]) {
    f.mass('jamb', 'box', s * 6.15, 0, 2, 7.15, 1.7, 'brickSoot');
    f.trim(s * 6.15, 0, 2.2, 1.2, 1.82, 'concreteDark', { tier: 0 });
    f.trim(s * 6.15, 5.6, 2.2, 0.35, 1.85, 'trim', { tier: 0 });
    a.face('front', 1.7).trim(s * 6.15, 1.2, 0.9, 4.4, 0.16, 'brick');
  }
  f.mass('lintel', 'box', 0, 7.15, 14.3, 1.9, 1.7, 'trim');
  f.mass('gate-flats', 'box', 0, 9.05, 14.3, 15.4, 1.3, 'brick');
  const g = a.face('front', 1.3),
    stone = a.face('front', 1.7);
  stone.text(0, 7.45, 10.4, 1.3, 'BRACKEN COURTS', { plate: true });
  stone.decal(1, 7.2, 9, 1.8, 'streakA', { out: 0.05 });
  g.trim(0, 9.05, 14.7, 0.35, 0.75, 'trim', { tier: 0 });
  // Relieving arch over the lintel, then paired flats.
  g.shape('archRing', 0, 9.4, 9.4, 2.7, 0.3, 'brickPale', { tier: 0 });
  g.window(0, 9.45, 1.4, 1.6, 'louvre');
  row(g, 0, 13, 13, 'pp.x.pP', { w: 1.05, h: 1.65 });
  row(g, 0, 13, 16.5, 'ppp.ppp', { w: 1.05, h: 1.65 });
  row(g, 0, 13, 20, 'pP.p.xp', { w: 1.05, h: 1.65 });
  for (const s of [-1, 1])
    g.trim(s * 6.7, 9.4, 0.8, 14.6, 0.3, 'brickSoot', { tier: 0 });
  g.trim(0, 24, 14.8, 0.5, 0.5, 'trim', { tier: 0 });
  gable(a, 0, 24.45, -0.05, 14.4, 5.6, 2.7, 'brick', 'slate', {
    over: 0.2,
    lap: 0.3,
    far: true,
  });
  oculus(g, 0, 26.8, 2, 'void', { tier: 1 });
  for (const s of [-1, 1])
    stack(a, s * 6.3, 23.6, 0.1, 1.5, 7.4, 1.1, 3, 'brickSoot', 0);
  downpipe(g, 5.4, 9.4, 23.8);
  grime(a.face('front', 1.7), -6.1, 2, 1, 0.14);
}
/** Gate 02: twin watch turrets and a glazed bridge over the way to the yards. */
function northGate(k: LevelKit) {
  const a = wallFrame(k, 'freight-portal', 'tenements', -190, -68.5, 0),
    f = a.face('front', 0);
  for (const s of [-1, 1]) {
    // West turret stands taller; both keep clear of the ten-metre opening.
    const h = s < 0 ? 26.4 : 23.8,
      x = s * 6.85,
      t = a.at(x, 0, 0),
      front = t.face('front', 3.6);
    t.box('turret-foot', 0, 0, 1.7, 3.6, 1.3, 4, 'concreteDark');
    t.box('turret', 0, 1.3, 1.6, 3.4, h - 1.3, 4, 'brickSoot');
    t.trim('pyramid', 0, h, 1.4, 4.2, 5, 5, 'slate', { tier: 0 });
    t.trim('box', 0, h - 0.4, 1.5, 4, 0.5, 4.7, 'trim', { tier: 0 });
    for (const y of [7.1, 13.6])
      t.trim('box', 0, y, 1.6, 3.7, 0.4, 4.3, 'trim', { tier: 0 });
    for (const [i, y] of [3, 9.4, 15.6, 20].entries())
      pane(
        front,
        0,
        y,
        1,
        2,
        (i + (s > 0 ? 1 : 0)) % 3 === 1 ? 'sashBoarded' : 'sash',
        { arch: i === 3 },
      );
    grime(front, 0, 3.4, s + 3, 0.11);
    downpipe(front, s * 1.3, 0, h - 0.8);
  }
  f.mass('lintel', 'box', 0, 7.15, 10.3, 1.7, 1.9, 'trim');
  f.mass('bridge', 'box', 0, 8.85, 10.3, 5.2, 1.5, 'timber');
  f.shape('shedN', 0, 14.05, 10.4, 2.2, 1.9, 'slate', { tier: 0 });
  const b = a.face('front', 1.5);
  row(b, 0, 10, 10, 'gGgg', { w: 2.1, h: 2.4, head: 'none' });
  for (const u of [-5, -2.5, 0, 2.5, 5])
    b.trim(u, 8.9, 0.24, 5, 0.16, 'timber', { tier: 0 });
  b.trim(0, 12.6, 10.2, 0.3, 0.2, 'trim', { tier: 0 });
  a.face('front', 1.9).text(0, 7.36, 9.2, 1.15, 'BRACKEN COURTS', {
    plate: true,
  });
  // Above the bridge the old yard sign faces the lane.
  f.trim(0, 17, 10, 8, 0.4, 'brick', { tier: 0 });
  const wall = a.face('front', 0.4);
  wall.text(0, 20.4, 9, 1.3, 'FREIGHT YARD');
  wall.trim(0, 24.6, 10.4, 0.6, 0.4, 'trim', { tier: 0 });
  wall.decal(0, 17, 8, 7, 'streakA', { out: 0.06 });
  row(wall, 0, 8, 17.6, 'x.px', { w: 1.1, h: 1.7 });
  a.stain(-6, 0, 5.4, 5, 4, 'damp');
}
