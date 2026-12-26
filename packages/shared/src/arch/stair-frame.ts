import type { Arch } from './builder';
import { railing } from './zones/tenements-kit';
/** `end` faces away from the flights, `inner` is the drop beside the flight
 * that reaches the last landing. */
export type LandingEdge = 'end' | 'east' | 'west' | 'inner';
interface FrameOptions {
  /** Extra height of the posts behind the last landing, to carry a roof. */
  roof?: number;
  /** Where a deck laid over the last flight cuts its rails short. */
  railEnd?: { y: number; z: number };
}
const RUN = 8.4,
  RISE = 3,
  EAST = 6.72,
  WELL = 2.25,
  // Rail lines, just outside the treads and landings.
  RAIL_EAST = 6.6,
  RAIL_WEST = -2.1;
/** Dresses a bare LevelKit.stairTower: corner posts on feet, bracing, edge
 * beams, stringers and rails. `a` is a world-aligned frame on the tower origin;
 * the flights run along z and the first landing lies at +z. `open` names the
 * edges of a landing (0 = first) that stay without a guard. A west side open
 * all the way up stands against a building and gets no frame of its own.
 * Nothing stands on a tread, on a landing or in the way in. */
export function stairFrame(
  a: Arch,
  flights: number,
  open: (landing: number) => readonly LandingEdge[],
  options: FrameOptions = {},
): void {
  const landings = Array.from({ length: flights }, (_, i) => open(i)),
    west = landings.some((edges) => !edges.includes('west'));
  posts(a, flights, west, options.roof ?? 0);
  bracing(a, flights, west);
  for (let i = 0; i < flights; i++) {
    const last = i === flights - 1;
    flightRails(a, i, west, last ? options.railEnd : undefined);
    landingGuards(a, i, west, landings[i]!, last);
  }
}
function posts(a: Arch, flights: number, west: boolean, roof: number) {
  const top = flights * RISE + 0.2,
    behindLast = (z: number) => (flights % 2 ? z > 12 : z < 0),
    at = [
      ...[-4.15, 0.1, 8.3, 12.55].map((z) => ({ x: EAST, z, foot: EAST })),
      // The west feet stand outwards, clear of the first treads.
      ...(west
        ? [12.55, 8.3, 0.1, -4.15].map((z) => ({ x: -2.22, z, foot: -2.35 }))
        : [{ x: -2.15, z: 12.55, foot: -2.15 }]),
    ];
  for (const { x, z, foot } of at) {
    const h = top + (behindLast(z) ? roof : 0);
    a.box('post', x, 0, z, 0.24, h, 0.24, 'steel');
    a.box('post-foot', foot, 0, z, 0.7, 0.3, 0.7, 'concrete');
  }
}
/** Edge beams at every storey, raking bracing above head height. */
function bracing(a: Arch, flights: number, west: boolean) {
  for (let i = 0; i < flights; i++) {
    const y = i * RISE + 0.2,
      flip = i % 2;
    for (const [x, out] of west
      ? ([
          [EAST, 1],
          [-2.22, -1],
        ] as const)
      : ([[EAST, 1]] as const)) {
      if (i)
        a.bar(
          [x + out * 0.16, y, flip ? 0.1 : 8.3],
          [x + out * 0.16, y + 3, flip ? 8.3 : 0.1],
          0.13,
          'steel',
        );
      a.trim('box', x + out * 0.02, y + 2.55, 4.2, 0.16, 0.24, 16.7, 'iron');
    }
    a.trim('box', WELL, y + 2.55, 12.56, 8.9, 0.24, 0.16, 'iron');
    // A free-standing tower is tied at the near end too, above the way in.
    if (i && west)
      a.trim('box', WELL, y + 2.55, -4.16, 8.9, 0.24, 0.16, 'iron');
    if (flip) a.bar([-2.1, y, 12.7], [EAST, y + 2.6, 12.7], 0.11, 'steel');
  }
}
/** Rails and stringers in the well and on the open flanks of one flight. */
function flightRails(
  a: Arch,
  i: number,
  west: boolean,
  railEnd: FrameOptions['railEnd'],
) {
  const odd = i % 2,
    y = i * RISE,
    z0 = odd ? RUN : 0,
    z1 = odd ? 0 : RUN,
    steps = 13;
  for (const x of odd
    ? [WELL + 0.02, RAIL_EAST]
    : west
      ? [WELL - 0.02, RAIL_WEST]
      : [WELL - 0.02]) {
    if (i === 0) {
      // The first flight starts at the ground: its guard is solid.
      for (let j = 0; j < steps; j++) {
        const t = (j + 0.5) / steps;
        a.box('baluster', x, 0, RUN * t, 0.1, 3 * t + 1.1, 0.1, 'iron');
      }
      a.bar([x, 1.3, 0.6], [x, 4.05, RUN], 0.09, 'iron');
    } else
      railing(
        a,
        [x, y + 0.35, z0 + (z1 - z0) * 0.09],
        railEnd
          ? [x, railEnd.y, railEnd.z]
          : [x, y + 2.95, z1 - (z1 - z0) * 0.03],
        { post: 1.4 },
      );
    a.bar(
      [x, y + (i ? 0 : 0.4), z0 + (z1 - z0) * (i ? 0 : 0.13)],
      [x, y + 2.9, z1],
      0.2,
      'steel',
    );
  }
}
/** Guards stand just outside the edges they protect. */
function landingGuards(
  a: Arch,
  i: number,
  west: boolean,
  open: readonly LandingEdge[],
  last: boolean,
) {
  const odd = i % 2,
    top = (i + 1) * RISE,
    za = odd ? -4.08 : 12.48,
    zb = odd ? 0 : RUN;
  if (!open.includes('end'))
    railing(a, [west ? RAIL_WEST : -1.9, top, za], [RAIL_EAST, top, za], {
      post: 1.4,
      bars: 0.2,
    });
  if (!open.includes('east'))
    railing(a, [RAIL_EAST, top, za], [RAIL_EAST, top, zb], { post: 1.4 });
  if (!open.includes('west'))
    railing(a, [RAIL_WEST, top, za], [RAIL_WEST, top, zb], { post: 1.4 });
  if (last && !open.includes('inner')) {
    const z = odd ? 0.06 : RUN - 0.06;
    railing(
      a,
      [odd ? RAIL_WEST : WELL, top, z],
      [odd ? WELL : RAIL_EAST, top, z],
      {
        post: 1.4,
        bars: 0.2,
      },
    );
  }
}
