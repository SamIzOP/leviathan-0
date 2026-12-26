import type { Recipe } from './forge-data';
import {
  along,
  Pipework,
  type Axis,
  type Dir,
  type P3,
} from './forge-plant-kit';
const RAD = Math.PI / 180;
export interface ValveOptions {
  /** Direction of the bonnet and stem. */
  up?: Dir;
  /** Handwheel diameter, 0 when it has been stolen. */
  wheel?: number;
  bolts?: boolean;
}
/** Valves, gauges, manholes, ladders and rails for the plant families. */
export class Plant extends Pipework {
  /** Spoked handwheel, seen along `axis`. */
  handwheel(
    axis: Axis,
    x: number,
    y: number,
    z: number,
    diameter: number,
    recipe: Recipe = 'rust',
  ) {
    if (this.lod || !diameter) return;
    const rim = Math.max(0.025, diameter * 0.09),
      span = diameter * 0.93,
      t = rim * 0.6;
    this.tube(axis, x, y, z, diameter, rim, recipe, true, 'ring');
    if (axis === 'y') {
      this.box(x, y, z, span, t, t, recipe, true);
      this.box(x, y, z, t, t * 0.9, span, recipe, true);
      this.box(x, y, z, rim * 2.1, rim * 1.5, rim * 2.1, 'iron', true);
    } else {
      this.box(x, y, z, t, span, t, recipe, true);
      if (axis === 'z') this.box(x, y, z, span, t, t * 0.9, recipe, true);
      else this.box(x, y, z, t * 0.9, t, span, recipe, true);
      this.box(x, y, z, rim * 1.6, rim * 2.1, rim * 1.6, 'iron', true);
    }
  }
  /** Pressure gauge: bezel, dirty dial and needle. (x, y, z) is its back. */
  gauge(x: number, y: number, z: number, diameter: number, dir: Dir = '+z') {
    const axis = dir[1] as Axis,
      depth = Math.max(0.05, diameter * 0.28),
      at = (d: number) => along([x, y, z], dir, d),
      turn = (this.random() - 0.5) * 4.2,
      dial = this.random() < 0.4 ? 'galvanized' : 'pale';
    this.rod(axis, ...at(depth / 2), diameter, depth, 'iron', true);
    this.rod(axis, ...at(depth - 0.006), diameter * 0.82, 0.03, dial, true);
    this.add(
      'box',
      ...at(depth + 0.012),
      axis === 'x' ? 0.012 : diameter * 0.06,
      diameter * 0.62,
      axis === 'x' ? diameter * 0.06 : 0.012,
      'iron',
      true,
      axis === 'x' ? { x: turn, y: 0, z: 0 } : { x: 0, y: 0, z: turn },
    );
  }
  /** Branch from a shell: stub, flange, and a blind cover when closed off. */
  nozzle(
    p: P3,
    dir: Dir,
    length: number,
    diameter: number,
    recipe: Recipe = 'steel',
    blind = false,
    bolts = 6,
    detail = false,
  ) {
    const axis = dir[1] as Axis,
      wide = diameter * 1.65,
      t = Math.max(0.04, diameter * 0.16);
    this.rod(
      axis,
      ...along(p, dir, length / 2),
      diameter,
      length - 0.02,
      recipe,
      detail,
    );
    this.flange(
      axis,
      ...along(p, dir, length - t / 2 + (blind ? 0 : 0.004)),
      wide,
      bolts,
      'iron',
      t,
      detail,
    );
    if (blind)
      this.dish(
        dir,
        ...along(p, dir, length),
        diameter * 1.1,
        t * 0.7,
        'iron',
        true,
      );
    else
      this.rod(
        axis,
        ...along(p, dir, length + 0.004),
        diameter * 0.8,
        0.012,
        'rubber',
        true,
      );
  }
  /** Bolted inspection cover, or its open rim with the lid swung aside. */
  manhole(
    p: P3,
    dir: Dir,
    diameter: number,
    open = false,
    recipe: Recipe = 'steel',
    reach = 0.16,
  ) {
    const axis = dir[1] as Axis,
      at = (d: number) => along(p, dir, d),
      side: P3 = axis === 'x' ? [0, 0, 1] : [1, 0, 0],
      wide = diameter * 1.28;
    if (!open) {
      this.rod(axis, ...at(reach / 2), diameter, reach, recipe);
      this.flange(axis, ...at(reach), wide, 8, 'iron', 0.07);
      const h = at(reach + 0.05);
      this.box(
        ...h,
        axis === 'x' ? 0.06 : diameter * 0.45,
        axis === 'y' ? 0.06 : 0.035,
        axis === 'x' ? diameter * 0.45 : axis === 'y' ? 0.035 : 0.06,
        'rust',
        true,
      );
    } else {
      this.tube(axis, ...at(reach / 2), diameter * 1.1, reach, recipe);
      this.rod(
        axis,
        ...at(reach * 0.46),
        diameter * 0.94,
        reach * 0.86,
        'rubber',
        true,
      );
      this.tube(axis, ...at(reach), wide, 0.06, 'iron');
      this.studs(axis, ...at(reach + 0.03), wide * 0.86, 8, 0.03, 'rust');
    }
    if (this.lod || axis === 'y') return;
    // Davit arm carrying the lid; swung a lid's width aside when open.
    const out = open ? wide * 1.02 : 0,
      hinge = at(reach * 0.5),
      top = at(reach + 0.03),
      lift = wide * 0.62,
      hang: P3 = [
        top[0] + side[0] * out,
        top[1] + lift,
        top[2] + side[2] * out,
      ],
      post: P3 = [
        hinge[0] + side[0] * wide * 0.5,
        hinge[1],
        hinge[2] + side[2] * wide * 0.5,
      ];
    this.beam(hinge, post, 0.06, 'iron', true);
    this.beam(post, [post[0], hang[1], post[2]], 0.045, 'iron', true);
    this.beam([post[0], hang[1], post[2]], hang, 0.045, 'iron', true);
    this.beam(
      hang,
      [hang[0], hang[1] - lift * (open ? 0.5 : 1), hang[2]],
      0.03,
      'iron',
      true,
    );
    if (open) {
      const lid: P3 = [hang[0], hang[1] - wide * 0.75, hang[2]];
      this.rod(axis, ...lid, wide, 0.06, 'iron', true);
    }
  }
  /** Gate valve in a pipe of `diameter`: body, flanges, bonnet, stem, wheel. */
  valve(p: P3, axis: Axis, diameter: number, o: ValveOptions = {}) {
    const { up = '+y', wheel = diameter * 2.4, bolts = true } = o,
      d = diameter,
      stem = up[1] as Axis,
      end = (s: number): P3 => along(p, `+${axis}`, s);
    this.rod(axis, ...p, d * 1.45, d * 1.7, 'iron');
    for (const s of [-1, 1])
      this.flange(
        axis,
        ...end(s * d * 0.95),
        d * 1.9,
        bolts ? 5 : 0,
        'iron',
        d * 0.28,
        !bolts,
      );
    this.rod(stem, ...along(p, up, d * 1.05), d * 1.05, d * 0.9, 'iron');
    this.rod(stem, ...along(p, up, d * 1.45), d * 1.6, d * 0.24, 'iron', true);
    this.beam(
      along(p, up, d * 1.5),
      along(p, up, d * 2.75),
      d * 0.5,
      'iron',
      !wheel,
    );
    this.beam(
      along(p, up, d * 2.7),
      along(p, up, d * 3.45),
      d * 0.24,
      'steel',
      true,
    );
    if (wheel) this.handwheel(stem, ...along(p, up, d * 3.1), wheel);
  }
  /** Spring relief valve on a stub, `h` tall, discharging towards `out`. */
  relief(x: number, y: number, z: number, h: number, out: Dir = '+x') {
    const d = h * 0.26;
    this.rod('y', x, y + h / 2, z, d, h, 'iron');
    if (this.lod) return;
    const axis = out[1] as Axis,
      mouth = along([x, y + h * 0.42, z], out, h * 0.3);
    this.box(x, y + h * 0.17, z, d * 1.8, h * 0.08, d * 1.8, 'iron', true);
    this.box(x, y + h * 0.4, z, d * 1.5, h * 0.24, d * 1.5, 'steel', true);
    this.box(x, y + h * 0.56, z, d * 1.7, h * 0.07, d * 1.7, 'iron', true);
    this.rod(axis, ...mouth, d * 0.8, h * 0.5, 'steel', true);
    this.rod(axis, ...along(mouth, out, h * 0.24), d * 1.4, 0.03, 'iron', true);
    // Test lever.
    this.beam(
      along([x, y + h * 0.93, z], out, h * 0.42),
      along([x, y + h * 0.86, z], out, -d * 0.4),
      0.025,
      'rust',
      true,
    );
  }
  /** Rung ladder facing `degrees` (from +z towards +x), `gap` off its wall. */
  climb(
    x: number,
    z: number,
    bottom: number,
    top: number,
    degrees = 0,
    cage = false,
    gap = 0.18,
    solid = false,
  ) {
    const a = degrees * RAD,
      turn = { x: 0, y: a, z: 0 },
      at = (side: number, out: number): [number, number] => [
        x + Math.cos(a) * side + Math.sin(a) * out,
        z - Math.sin(a) * side + Math.cos(a) * out,
      ],
      put = (
        side: number,
        y: number,
        out: number,
        w: number,
        h: number,
        d: number,
        detail = true,
      ) => {
        const [px, pz] = at(side, out);
        this.add('box', px, y, pz, w, h, d, 'galvanized', detail, turn);
      };
    for (const s of [-0.23, 0.23])
      put(s, (bottom + top) / 2, 0, 0.05, top - bottom, 0.06, !solid);
    if (this.lod) return;
    for (let y = bottom + 0.3; y < top - 0.05; y += 0.3)
      put(0, y, 0, 0.44, 0.03, 0.03);
    for (let y = bottom + 0.5; y < top; y += 2.1)
      for (const s of [-0.23, 0.23])
        put(s, y, -gap / 2, 0.045, 0.05, gap + 0.02);
    if (!cage) return;
    const hoop: [number, number][] = [
        [-0.25, 0],
        [-0.33, 0.4],
        [0, 0.66],
        [0.33, 0.4],
        [0.25, 0],
      ],
      from = bottom + 2.2;
    for (let y = from; y < top + 0.02; y += (top - from) / 4)
      hoop.forEach(([s, o], i) => {
        if (!i) return;
        const [ax, az] = at(...hoop[i - 1]!),
          [bx, bz] = at(s, o);
        this.beam([ax, y, az], [bx, y, bz], 0.035, 'galvanized', true);
      });
    for (const [s, o] of hoop.slice(1, 4))
      put(s, (from + top) / 2, o, 0.035, top - from, 0.03);
  }
  /** Posts with top and knee rails through points at deck level. */
  railing(
    points: P3[],
    height = 1.05,
    closed = false,
    skip: number[] = [],
    recipe: Recipe = 'galvanized',
  ) {
    if (this.lod) return;
    const n = points.length;
    points.forEach((p, i) => {
      this.box(p[0], p[1] + height / 2, p[2], 0.05, height, 0.05, recipe, true);
      const q = points[(i + 1) % n]!;
      if ((!closed && i === n - 1) || skip.includes(i)) return;
      for (const h of [height - 0.02, height * 0.52])
        this.beam(
          [p[0], p[1] + h, p[2]],
          [q[0], q[1] + h, q[2]],
          0.045,
          recipe,
          true,
        );
    });
  }
  /** Rolled section between two points, drawn as web and two flanges. */
  joist(a: P3, b: P3, depth: number, recipe: Recipe = 'steel') {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      mid: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      alongX = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]),
      upright = Math.abs(b[1] - a[1]) > length * 0.7,
      t = Math.max(0.05, depth * 0.12);
    if (this.lod) {
      this.box(
        ...mid,
        upright ? depth : alongX ? length : depth * 0.7,
        upright ? length : depth,
        upright ? depth : alongX ? depth * 0.7 : length,
        recipe,
      );
      return;
    }
    if (upright) {
      this.box(...mid, t, length, depth - t * 2 + 0.01, recipe);
      for (const s of [-1, 1])
        this.box(
          mid[0],
          mid[1],
          mid[2] + (s * (depth - t)) / 2,
          depth,
          length,
          t,
          recipe,
        );
      return;
    }
    const w = depth * 0.7;
    this.box(
      ...mid,
      alongX ? length : t,
      depth - t * 2 + 0.01,
      alongX ? t : length,
      recipe,
    );
    for (const s of [-1, 1])
      this.box(
        mid[0],
        mid[1] + (s * (depth - t)) / 2,
        mid[2],
        alongX ? length : w,
        t,
        alongX ? w : length,
        recipe,
      );
  }
  /** Maker's plate; its raised line is the serial strip forge-data adds. */
  plate(x: number, y: number, z: number, w = 0.42, h = 0.2) {
    this.box(x, y, z, w, h, 0.05, 'galvanized', true);
  }
  /** Maker's plate lying on a round shell, `p` and `degrees` as for cleat().
   * It draws its own line: forge-data only marks a plate that is not turned. */
  shellPlate(
    axis: Axis,
    p: P3,
    diameter: number,
    degrees: number,
    w = 0.42,
    h = 0.2,
  ) {
    const put = (
      wide: number,
      high: number,
      proud: number,
      recipe: Recipe,
    ): void =>
      this.cleat(
        axis,
        ...p,
        diameter,
        degrees,
        axis === 'y' ? wide : high,
        axis === 'y' ? high : wide,
        proud,
        recipe,
      );
    put(w, h, 0.03, 'galvanized');
    put(w * 0.2, 0.035, 0.045, this.variant === 2 ? 'tarp' : 'rust');
  }
}
