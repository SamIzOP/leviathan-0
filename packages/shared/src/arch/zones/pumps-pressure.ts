import type { Arch } from '../builder';
import { TAU, archBand, boss, domeCap, drum, facet, hoop } from './pumps-kit';
import { strut } from './pumps-pipes';
/** Round pressure tower that ends the divider: dial, balcony and dome face
 * everyone who comes round the bend. */
export function pressureTower(a: Arch): void {
  const r = 4,
    h = 25;
  drum(a, 'pressure', 0, 0, 0, r, h, 'render', { foot: 'concreteDark' });
  for (const y of [9, 16.6]) hoop(a, 0, y, 0, r + 0.18, 0.45, 'trim', 1);
  for (const [i, t] of [-1.4, -0.785, -0.26, 0.26, 0.785, 1.4].entries()) {
    facet(a, 0, 0, r - 0.05, t).trim('box', 0, 2.8, 0.55, 13.8, 0.3, 'trim', {
      tier: 1,
    });
    // The two front strips pass behind the name board.
    facet(a, 0, 0, r + 0.25, t).decal(
      0,
      2.95,
      0.5,
      Math.abs(t) < 0.5 ? 1.85 : 5.4,
      i % 2 ? 'streakA' : 'rustStreak',
    );
  }
  // The outer pair clears the corner of the divider.
  for (const [i, t] of [-1.19, -0.5236, 0.5236, 1.19].entries()) {
    const f = facet(a, 0, 0, r, t);
    f.window(0, 10.4, 0.9, 3.4, i === 1 ? 'sashBroken' : 'sash');
    archBand(f, 0, 13.8, 1.2, 0.6, 0.2, 'trim', { tier: 2 });
    f.trim('box', 0, 10.1, 1.2, 0.3, 0.3, 'trim', { tier: 2 });
    f.window(0, 4.4, 0.9, 2.8, i === 2 ? 'bricked' : 'louvre');
  }
  // The dial everyone sets their valves by.
  const d = a.face('front', r - 0.12);
  boss(d, 'cylinder', 0, 12.7, 3.4, 0, 0.3, 'iron', 1);
  boss(d, 'cylinder', 0, 12.7, 2.9, 0, 0.36, 'steelPale', 1);
  boss(d, 'ring', 0, 12.7, 3.7, 0, 0.5, 'trim', 1);
  for (let i = 0; i < 9; i++) {
    const t = -2.1 + i * 0.525;
    d.trim(
      Math.sin(t) * 1.18,
      12.7 + Math.cos(t) * 1.18 - 0.15,
      0.1,
      0.3,
      0.4,
      'iron',
      { rz: -t, tier: 1 },
    );
  }
  a.bar([0.35, 12.3, r + 0.34], [-0.85, 13.6, r + 0.34], 0.13, 'rust', {
    tier: 1,
  });
  a.trim('box', 0, 4.85, 3.9, 3.2, 3.65, 0.84, 'iron', { tier: 0 });
  d.text(0, 7, 3, 1.3, 'VALE', { out: 0.46 });
  d.text(0, 5, 2.4, 1.9, '04', { out: 0.46 });
  // Corbelled balcony under a ring of round-headed lights.
  a.trim('frustum:1.16', 0, 17.8, 0, r * 2, 1.2, r * 2, 'trim', { tier: 0 });
  hoop(a, 0, 19, 0, r + 0.8, 0.3, 'concrete', 0);
  for (let i = -7; i <= 7; i++) {
    const g = facet(a, 0, 0, r + 0.68, i * 0.2618);
    g.trim('box', 0, 19.3, 0.09, 1, 0.09, 'iron', { tier: 2, sink: 0 });
  }
  a.trim('ring', 0, 20.25, 0, (r + 0.78) * 2, 0.1, (r + 0.78) * 2, 'iron', {
    tier: 1,
  });
  for (let i = -3; i <= 3; i++) {
    const turn = [0, 0.5236, 1.2, 1.5708][Math.abs(i)]!,
      g = facet(a, 0, 0, r, Math.sign(i) * turn);
    g.window(0, 19.5, 1, 2.8, i === 2 ? 'void' : 'sash');
    archBand(g, 0, 22.3, 1.3, 0.65, 0.2, 'trim', { tier: 2 });
  }
  hoop(a, 0, h - 0.6, 0, r + 0.35, 0.6, 'trim', 0);
  domeCap(a, 0, h, 0, r, 3.2, 'steelPale', 0);
  for (let i = 0; i < 12; i++) {
    const t = (i * TAU) / 12,
      p = (q: number): [number, number, number] => [
        Math.sin(t) * r * q,
        h + 0.43 + 3.2 * Math.sqrt(1 - q * q),
        Math.cos(t) * r * q,
      ];
    a.bar(p(0.98), p(0.7), 0.16, 'iron', { tier: 2 });
    a.bar(p(0.7), p(0.15), 0.16, 'iron', { tier: 2 });
  }
  strut(a, [-5.6, 0, 1.4], [-3.6, 6, 1], 0.3, 'timber');
  a.stain(0.5, 0, 4.4, 6, 2.6, 'damp');
}
