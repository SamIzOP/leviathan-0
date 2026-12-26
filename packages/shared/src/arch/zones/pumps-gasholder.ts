import type { LevelKit } from '../../level-kit';
import { landmark } from '../registry';
import type { Arch } from '../builder';
import { TAU, archBand, drum, facet, hoop, onRing, type P3 } from './pumps-kit';
import { strut, pipeRun } from './pumps-pipes';
/** VALE GASHOLDER: a telescoped bell stranded halfway up a ring of cast
 * columns. Nothing but guide iron stands above the crown, so the sky shows
 * through the top forty metres from every district. */
const COLUMNS = 12,
  RING = 10.7,
  TANK = 9.75,
  TIERS = [0, 21, 41, 59, 75] as const,
  TOP = 75,
  CROWN = 32.2,
  STEP = TAU / COLUMNS,
  // Half a step off north: no column stands in front of the pump-house door.
  angle = (i: number) => (i + 0.5) * STEP;
export function buildGasholder(k: LevelKit): void {
  const a = landmark(k, 'vale-gasholder', 'pumps', 27, -152.6, 78, {
    prop: 'prop.gas-holder',
    w: 26,
    d: 26,
  });
  tank(a);
  bell(a);
  guideFrame(a);
  yard(a);
}
/** Masonry water tank: battered foot, panelled wall, heavy coping. */
function tank(a: Arch) {
  drum(a, 'tank', 0, 0, 0, TANK, 7.2, 'render', { foot: 'concreteDark' });
  hoop(a, 0, 5.9, 0, TANK + 0.14, 0.35, 'trim', 1);
  hoop(a, 0, 6.9, 0, TANK + 0.42, 0.55, 'trim', 0);
  for (let i = 0; i < COLUMNS; i++) {
    const f = facet(a, 0, 0, TANK, i * STEP),
      patch = i % 7 === 3;
    // Blind arches between the columns; some leak, two are patched in brick.
    if (patch) f.trim('box', 0, 2.9, 2.5, 2.6, 0.1, 'brick');
    else {
      archBand(f, 0, 4.2, 2.9, 1.45, 0.2, 'trim', { tier: 2 });
      for (const s of [-1, 1])
        f.trim('box', s * 1.32, 2.7, 0.26, 1.5, 0.2, 'trim');
    }
    // Above the plinth, and proud of the brick where there is a patch.
    facet(a, 0, 0, TANK + (patch ? 0.08 : 0), i * STEP).decal(
      0,
      2.95,
      2.2,
      2.8,
      i % 3 ? 'streakA' : 'rustStreak',
    );
    // On one flat stave of the plinth.
    if (i % 4 === 1)
      facet(
        a,
        0,
        0,
        TANK * Math.cos(TAU / 48) + 0.12,
        i * STEP - TAU / 48,
      ).decal(0, 0.2, 2.2, 2.4, 'streakB');
  }
}
/** Two riveted lifts and a ribbed crown. */
function bell(a: Arch) {
  const lifts = [
    [7.2, 9.1, 13],
    [20.2, 8.55, 12],
  ] as const;
  for (const [n, [y, r, h]] of lifts.entries()) {
    drum(a, 'lift', 0, y, 0, r, h, n ? 'plate' : 'steel');
    // Lapped plate courses, then the water cup that seals each lift.
    for (let c = 1; c < h / 2.6; c++)
      hoop(a, 0, y + c * 2.6, 0, r + 0.05, 0.12, 'iron');
    hoop(a, 0, y + h - 0.75, 0, r + 0.3, 0.75, n ? 'steelPale' : 'rust', 0);
    if (!n) hoop(a, 0, y, 0, r + 0.12, 1.5, 'rust');
    for (let i = 0; i < 32; i++) {
      const f = facet(a, 0, 0, r, (i * TAU) / 32);
      f.trim('box', 0, y, 0.16, h - 0.5, 0.12, 'iron');
      if (i % 4 === 0) f.decal(0.6, y + h - 6.2, 2, 5.4, 'rustStreak');
      if (i % 5 === 2) f.decal(0, y + 0.5, 2.2, 5, 'streakA');
    }
    // Roller carriages reach from the cup to every guide column.
    for (let i = 0; i < COLUMNS; i++) {
      const top = y + h - 0.4,
        t = angle(i);
      a.bar(onRing(r, t, top), onRing(RING - 0.4, t, top), 0.3, 'iron', {
        tier: 1,
      });
      a.bar(onRing(r, t, top + 0.9), onRing(RING - 0.4, t, top), 0.14, 'iron', {
        tier: 2,
      });
    }
  }
  const crown = CROWN,
    rise = 2.5,
    r = 8.55;
  a.trim('dome', 0, crown, 0, r * 2, rise, r * 2, 'plate', { tier: 0 });
  for (let i = 0; i < 16; i++) {
    const t = (i * TAU) / 16,
      at = (f: number): P3 =>
        onRing(r * f, t, crown + 0.05 + rise * Math.sqrt(1 - f * f));
    a.bar(at(1), at(0.72), 0.2, 'iron');
    a.bar(at(0.72), at(0.1), 0.2, 'iron');
  }
  a.trim('cylinder', 0, crown + rise - 0.1, 0, 2.2, 0.5, 2.2, 'iron', {
    tier: 0,
  });
  a.trim('cylinder', 1.6, crown + rise - 0.3, 1.2, 0.35, 1.8, 0.35, 'rust');
  // Dial board: how far the bell has risen, read from the yard.
  // It sits between two guide columns.
  const f = facet(a, 0, 0, 9.2, 8 * STEP);
  f.trim('box', 0, 11.2, 4.7, 1.6, 0.04, 'iron', { tier: 0, sink: 0.8 });
  f.text(0, 11.4, 4.5, 1.2, 'VALE GAS No.2');
}
function guideFrame(a: Arch) {
  const girth = [1.2, 1, 0.84, 0.7] as const;
  for (let i = 0; i < COLUMNS; i++) {
    const t = angle(i),
      [x, , z] = onRing(RING, t, 0);
    a.box('column-base', x, 0, z, 1.6, 1.3, 1.6, 'concrete');
    a.box('column-base', x, 1.3, z, 1.25, 1.5, 1.25, 'trim');
    a.box('column', x, 2.8, z, 0.5, TOP - 2.4, 0.5, 'iron');
    for (const [n, w] of girth.entries()) {
      const y0 = n ? TIERS[n]! : 2.8,
        y1 = TIERS[n + 1]!;
      a.trim('frustum:0.88', x, y0, z, w, y1 - y0, w, 'iron', { tier: 0 });
      a.trim('cylinder', x, y0, z, w * 1.4, 0.7, w * 1.4, 'iron', { tier: 2 });
      a.trim('cylinder', x, y1 - 0.9, z, w * 1.55, 0.9, w * 1.55, 'iron', {
        tier: n === 3 ? 1 : 2,
      });
    }
    a.trim('cylinder', x, TOP, z, 1, 0.8, 1, 'iron');
    a.trim('cone', x, TOP + 0.7, z, 0.6, 2.3, 0.6, 'iron');
    bay(a, i);
  }
}
/** Ring girders and wind bracing between column `i` and the next. */
function bay(a: Arch, i: number) {
  const s = angle(i),
    e = angle(i + 1),
    p = (t: number, y: number, out = 0): P3 => {
      const c = onRing(RING + out, s, y),
        d = onRing(RING + out, e, y);
      return [c[0] + (d[0] - c[0]) * t, y, c[2] + (d[2] - c[2]) * t];
    };
  for (const [n, top] of TIERS.slice(1).entries()) {
    const deep = n === 3 ? 2 : 1.6;
    for (const y of [top - 0.2, top - deep])
      a.bar(p(0, y), p(1, y), 0.34, 'iron', { tier: 0 });
    for (let j = 0; j < 4; j++)
      a.bar(
        p(j / 4, j % 2 ? top - 0.2 : top - deep),
        p((j + 1) / 4, j % 2 ? top - deep : top - 0.2),
        0.15,
        'iron',
        { tier: n === 2 ? 2 : 1 },
      );
    // One bay in the top tier has lost a brace; its mate hangs by one bolt.
    const foot = n ? TIERS[n]! : 8,
      head = top - deep,
      broken = n === 3 && i === 10;
    a.bar(p(0, foot, 0.12), p(1, head, 0.12), 0.17, 'iron', { tier: 0 });
    if (broken)
      a.bar(p(1, foot, -0.1), p(0.72, foot + 5, -0.1), 0.17, 'rust', {
        tier: 0,
      });
    else a.bar(p(1, foot, -0.12), p(0, head, -0.12), 0.17, 'iron', { tier: 0 });
    const [x, y, z] = p(0.5, (foot + head) / 2);
    a.trim('box', x, y - 0.4, z, 0.6, 0.8, 0.6, 'iron', { tier: 2 });
  }
}
/** Inlet mains, gauge house, crane-lorry debris and standing water. */
function yard(a: Arch) {
  // Riser pair on the north-west quarter, tied back to the tank coping.
  for (const [i, t] of [3.62, 3.76].entries()) {
    const [x, , z] = onRing(TANK + 0.75, t, 0);
    a.box('riser', x, 0, z, 0.55, 2.8, 0.55, 'rust');
    pipeRun(
      a,
      [[x, 0, z], [x, 8.4 + i * 0.8, z], onRing(TANK - 1, t, 8.4 + i * 0.8)],
      0.75,
      i ? 'rust' : 'steelPale',
      { tier: 1, joint: 2.6 },
    );
  }
  for (const s of [-1, 1])
    strut(a, [s * 11.6, 0, 3.4], [s * 9.9, 5.4, 3.1], 0.42, 'timber');
  a.stain(0, 0, 12.6, 9, 4, 'damp');
  a.stain(-12.5, 0, -2, 5, 9, 'damp', { spin: 0.3 });
  a.stain(12.6, 0, 3, 4, 7, 'oilA');
}
