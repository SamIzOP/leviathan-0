import { v, type LevelKit } from '../level-kit';
import type { Skin } from '../level';
import type { Vec3 } from '../types';
import { isLayered, type LayeredShape } from '../solid-shapes';
import { forgeFootprint } from '../forge-sizes';
import {
  FINISHES,
  type DecalTile,
  type FinishName,
  type WindowTile,
} from './finishes';
/** Quarter turns: the front (local +z) faces south, east, north or west. */
export type Turn = 0 | 1 | 2 | 3;
export type Tier = 0 | 1 | 2;
export type Face = 'front' | 'back' | 'left' | 'right';
export type SolidShape = 'box' | 'cylinder' | 'cylinderX' | LayeredShape;
/** Render-only shapes. `frustum:0.7` = cylinder whose top radius is 70%. */
export type TrimShape =
  | SolidShape
  | 'cylinderZ'
  | 'dome'
  | 'cone'
  | 'ball'
  | 'archRing' // half-annulus band standing on its springing line
  | 'archFill' // filled half-disc
  | 'elbow' // quarter bend: enters at -y, leaves at +x
  | 'ring' // open vertical tube wall
  | `frustum:${number}`;
export interface MassOptions {
  tone?: number;
  /** Named walkable top. Leave off for everything players should not rely on. */
  platform?: boolean;
}
export interface TrimOptions {
  /** 0 silhouette (always drawn), 1 mid distance (default), 2 close only. */
  tier?: Tier;
  tone?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}
const QUARTER: Record<LayeredShape, LayeredShape> = {
  prismX: 'prismZ',
  prismZ: 'prismX',
  vaultX: 'vaultZ',
  vaultZ: 'vaultX',
  shedE: 'shedN',
  shedN: 'shedW',
  shedW: 'shedS',
  shedS: 'shedE',
  taper: 'taper',
  pyramid: 'pyramid',
};
/** Authoring frame for one building, landmark or wall frontage.
 * Local axes: x = along the front, y = up, z = towards the viewer of the front.
 * Every `y` argument is the BOTTOM of the piece. Masses are rendered and
 * collide; trim, windows, decals and text are render-only and must stay
 * attached to a mass (arch/audit.ts enforces support and walking clearance). */
export class Arch {
  private serial = 0;
  constructor(
    readonly k: LevelKit,
    readonly owner: string,
    readonly zone: string,
    readonly x: number,
    readonly z: number,
    readonly turn: Turn = 0,
    readonly y = 0,
  ) {}
  /** World position of a local point. */
  world(lx: number, ly: number, lz: number): Vec3 {
    const [x, z] = [
      [lx, lz],
      [lz, -lx],
      [-lx, -lz],
      [-lz, lx],
    ][this.turn]!;
    return v(this.x + x!, this.y + ly, this.z + z!);
  }
  /** The same owner at a shifted local origin (wings, bays, repeated units). */
  at(lx: number, ly: number, lz: number, quarter: Turn = 0): Arch {
    const p = this.world(lx, ly, lz),
      child = new Arch(
        this.k,
        this.owner,
        this.zone,
        p.x,
        p.z,
        ((this.turn + quarter) % 4) as Turn,
        p.y,
      );
    // Children share the counter so ids stay unique per owner.
    child.next = () => this.next();
    return child;
  }
  private next = () => this.serial++;
  /** Number for an id made outside this class; unique within the owner. */
  serialId() {
    return this.next();
  }
  /** Collidable, rendered mass. */
  mass(
    name: string,
    shape: SolidShape,
    lx: number,
    y: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    finish: FinishName,
    options: MassOptions = {},
  ) {
    const p = this.world(lx, y, lz),
      odd = this.turn % 2 === 1,
      id = `${this.owner}/${name}-${this.next()}`,
      { surface } = FINISHES[finish],
      zone = this.k.zone;
    this.k.zone = this.zone;
    if (shape === 'cylinder')
      this.k.cylinder(id, p.x, p.y, p.z, w / 2, h, surface);
    else if (shape === 'cylinderX')
      // Round section of diameter h lying along local x, length w.
      this.k.lyingCylinder(id, p.x, p.y, p.z, h / 2, w, odd ? 'z' : 'x');
    else if (isLayered(shape)) {
      let turned: LayeredShape = shape;
      for (let i = 0; i < this.turn; i++) turned = QUARTER[turned];
      this.k.layered(
        id,
        turned,
        p.x,
        p.y,
        p.z,
        odd ? d : w,
        h,
        odd ? w : d,
        surface,
      );
    } else
      this.k.box(
        id,
        p.x,
        p.y,
        p.z,
        odd ? d : w,
        h,
        odd ? w : d,
        surface,
        !!options.platform,
      );
    this.k.zone = zone;
    Object.assign(this.k.level.solids!.at(-1)!, {
      finish,
      tone: options.tone ?? 1,
      owner: this.owner,
    });
    return id;
  }
  /** Shorthand for the common box mass. */
  box(
    name: string,
    lx: number,
    y: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    finish: FinishName,
    options?: MassOptions,
  ) {
    return this.mass(name, 'box', lx, y, lz, w, h, d, finish, options);
  }
  private skin(
    shape: string,
    lx: number,
    centreY: number,
    lz: number,
    size: Vec3,
    finish: string,
    options: TrimOptions,
    extra?: Partial<Skin>,
  ) {
    const { rx = 0, ry = 0, rz = 0 } = options;
    // A negative size would turn the shape inside out.
    if (Math.min(size.x, size.y, size.z) <= 0)
      throw new Error(`${this.owner}: ${shape} has no size`);
    // 47,000 of these: assigned, because spreading into each is far slower.
    const skin = {
      owner: this.owner,
      zone: this.zone,
      shape,
      position: this.world(lx, centreY, lz),
      size,
    } as Skin;
    if (rx || ry || rz) skin.rotation = v(rx, ry, rz);
    skin.turn = this.turn;
    skin.finish = finish;
    skin.tone = options.tone ?? 1;
    skin.tier = options.tier ?? 1;
    if (extra) Object.assign(skin, extra);
    this.k.level.skins!.push(skin);
  }
  /** Render-only detail. `rx/ry/rz` rotate about the piece's own centre. */
  trim(
    shape: TrimShape,
    lx: number,
    y: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    finish: FinishName,
    options: TrimOptions = {},
  ) {
    this.skin(shape, lx, y + h / 2, lz, v(w, h, d), finish, options);
  }
  /** Straight member between two local points: braces, lattice, pipes, cables. */
  bar(
    a: [number, number, number],
    b: [number, number, number],
    thickness: number,
    finish: FinishName,
    options: { tier?: Tier; tone?: number; round?: boolean } = {},
  ) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      length = Math.hypot(dx, dy, dz);
    if (length < 1e-4) return;
    // Local +y is laid along the member: tilt about x, then turn about y.
    const tilt = Math.acos(Math.max(-1, Math.min(1, dy / length))),
      heading = Math.atan2(dx, dz);
    this.skin(
      options.round ? 'cylinder' : 'box',
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      v(thickness, length, thickness),
      finish,
      { tier: options.tier, tone: options.tone, rx: tilt, ry: heading },
    );
  }
  /** Round pipe through local points, with a ball at every bend and a flange
   * collar every `joint` metres (0 = none). */
  pipe(
    points: [number, number, number][],
    diameter: number,
    finish: FinishName,
    options: { tier?: Tier; tone?: number; joint?: number } = {},
  ) {
    const { tier = 1, tone, joint = 3 } = options;
    points.forEach((b, i) => {
      if (!i) return;
      const a = points[i - 1]!,
        length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      this.bar(a, b, diameter, finish, { tier, tone, round: true });
      if (i < points.length - 1)
        this.trim(
          'ball',
          b[0],
          b[1] - diameter * 0.54,
          b[2],
          diameter * 1.08,
          diameter * 1.08,
          diameter * 1.08,
          finish,
          { tier, tone },
        );
      const n = joint ? Math.floor(length / joint) : 0,
        at = (t: number): [number, number, number] => [
          a[0] + ((b[0] - a[0]) * t) / length,
          a[1] + ((b[1] - a[1]) * t) / length,
          a[2] + ((b[2] - a[2]) * t) / length,
        ];
      for (let j = 1; j <= n; j++) {
        const t = ((j - 0.5) / n) * length;
        this.bar(at(t - 0.05), at(t + 0.05), diameter * 1.4, 'iron', {
          // A 10 cm collar on a narrow pipe is invisible past the near tier.
          tier: diameter < 0.85 ? 2 : (Math.max(tier, 1) as Tier),
          round: true,
        });
      }
    });
  }
  /** Blocking forge model (docs/environment/CONTRACT.md lists the families)
   * fitted to its real footprint. Its collider is the whole box, so use closed,
   * compact machines here and build open frames from masses. `y` must be a
   * surface. Returns the size used. */
  model(
    name: string,
    family: string,
    lx: number,
    y: number,
    lz: number,
    options: { quarter?: Turn; scale?: number; tint?: number } = {},
  ) {
    const p = this.world(lx, y, lz),
      size = forgeFootprint(family),
      scale = options.scale ?? 1,
      turn = (this.turn + (options.quarter ?? 0)) % 4,
      odd = turn % 2 === 1,
      zone = this.k.zone;
    this.k.zone = this.zone;
    this.k.box(
      `${this.owner}/${name}-${this.next()}`,
      p.x,
      p.y,
      p.z,
      (odd ? size.z : size.x) * scale,
      size.y * scale,
      (odd ? size.x : size.z) * scale,
      'metal',
    );
    this.k.zone = zone;
    Object.assign(this.k.level.solids!.at(-1)!, {
      prop: `prop.${family}`,
      fallback: `prop.${family}`,
      yaw: (turn * Math.PI) / 2,
      tint: options.tint ?? 0.5,
      owner: this.owner,
    });
    return size;
  }
  /** Facade helper: `plane` is the wall face's distance from the local origin. */
  face(face: Face, plane: number): Facade {
    return new Facade(this, face, plane);
  }
  quad(
    lx: number,
    centreY: number,
    lz: number,
    w: number,
    h: number,
    heading: number,
    finish: 'window' | 'decal' | 'text',
    options: { tier?: Tier; tone?: number; tilt?: number },
    extra: Partial<Skin>,
  ) {
    this.skin(
      'quad',
      lx,
      centreY,
      lz,
      v(w, h, 0.01),
      finish,
      {
        tier: options.tier,
        tone: options.tone,
        rx: options.tilt ?? 0,
        ry: heading,
      },
      extra,
    );
  }
  /** Flat decal on the ground or a roof (oil, puddle edge, cracks, scorch). */
  stain(
    lx: number,
    y: number,
    lz: number,
    w: number,
    d: number,
    tile: DecalTile,
    options: { tier?: Tier; tone?: number; spin?: number } = {},
  ) {
    this.quad(
      lx,
      y + 0.02,
      lz,
      w,
      d,
      options.spin ?? 0,
      'decal',
      { tier: options.tier ?? 1, tone: options.tone, tilt: -Math.PI / 2 },
      { tile },
    );
  }
}
const HEADING: Record<Face, number> = {
  front: 0,
  right: Math.PI / 2,
  back: Math.PI,
  left: -Math.PI / 2,
};
/** One wall face. `u` runs left to right as seen by someone facing the wall,
 * `y` is the bottom of the piece, `proud` is how far it stands off the wall. */
export class Facade {
  constructor(
    readonly arch: Arch,
    readonly side: Face,
    readonly plane: number,
  ) {}
  private local(u: number, out: number): [number, number] {
    const n = this.plane + out;
    switch (this.side) {
      case 'front':
        return [u, n];
      case 'back':
        return [-u, -n];
      case 'right':
        return [n, -u];
      case 'left':
        return [-n, u];
    }
  }
  /** Box standing `proud` metres off the wall: sills, lintels, bands, piers. */
  trim(
    u: number,
    y: number,
    w: number,
    h: number,
    proud: number,
    finish: FinishName,
    options: TrimOptions = {},
  ) {
    const [x, z] = this.local(u, proud / 2 - 0.01),
      side = this.side === 'left' || this.side === 'right';
    this.arch.trim(
      'box',
      x,
      y,
      z,
      side ? proud + 0.02 : w,
      h,
      side ? w : proud + 0.02,
      finish,
      options,
    );
  }
  /** Any trim shape turned to face outwards (archRing, archFill, dome ...). */
  shape(
    shape: TrimShape,
    u: number,
    y: number,
    w: number,
    h: number,
    depth: number,
    finish: FinishName,
    options: TrimOptions = {},
  ) {
    const [x, z] = this.local(u, depth / 2 - 0.01);
    this.arch.trim(shape, x, y, z, w, h, depth, finish, {
      ...options,
      ry: HEADING[this.side],
    });
  }
  /** Solid pier or buttress attached to this wall. */
  mass(
    name: string,
    shape: SolidShape,
    u: number,
    y: number,
    w: number,
    h: number,
    depth: number,
    finish: FinishName,
    options?: MassOptions,
  ) {
    const [x, z] = this.local(u, depth / 2),
      side = this.side === 'left' || this.side === 'right';
    return this.arch.mass(
      name,
      shape,
      x,
      y,
      z,
      side ? depth : w,
      h,
      side ? w : depth,
      finish,
      options,
    );
  }
  /** Bare atlas window. Prefer `opening` for a framed one. */
  window(
    u: number,
    y: number,
    w: number,
    h: number,
    tile: WindowTile,
    options: { tier?: Tier; tone?: number; out?: number } = {},
  ) {
    const [x, z] = this.local(u, options.out ?? 0.02);
    this.arch.quad(
      x,
      y + h / 2,
      z,
      w,
      h,
      HEADING[this.side],
      'window',
      { tier: options.tier ?? 0, tone: options.tone },
      { tile },
    );
  }
  /** Window with sill, head and jambs standing proud, so it reads as recessed.
   * `arched` adds a half-round head above the rectangle. */
  opening(
    u: number,
    y: number,
    w: number,
    h: number,
    tile: WindowTile,
    options: {
      frame?: FinishName;
      proud?: number;
      arched?: boolean;
      sill?: boolean;
      tone?: number;
      tier?: Tier;
    } = {},
  ) {
    const frame = options.frame ?? 'trim',
      proud = options.proud ?? 0.14,
      tier = options.tier ?? 1,
      bar = Math.min(0.28, w * 0.14);
    this.window(u, y, w, h, tile, { tone: options.tone });
    for (const side of [-1, 1])
      this.trim(u + (side * (w + bar)) / 2, y, bar, h, proud, frame, { tier });
    if (options.arched) {
      this.shape('archFill', u, y + h, w, w / 2, 0.03, 'iron', { tier: 0 });
      this.shape(
        'archRing',
        u,
        y + h,
        w + bar * 2,
        w / 2 + bar,
        proud + 0.04,
        frame,
        { tier },
      );
    } else this.trim(u, y + h, w + bar * 2, 0.3, proud + 0.05, frame, { tier });
    if (options.sill !== false)
      this.trim(u, y - 0.2, w + bar * 2.6, 0.2, proud + 0.1, frame, { tier });
  }
  decal(
    u: number,
    y: number,
    w: number,
    h: number,
    tile: DecalTile,
    options: { tier?: Tier; tone?: number; out?: number } = {},
  ) {
    const [x, z] = this.local(u, options.out ?? 0.035);
    this.arch.quad(
      x,
      y + h / 2,
      z,
      w,
      h,
      HEADING[this.side],
      'decal',
      { tier: options.tier ?? 1, tone: options.tone },
      { tile },
    );
  }
  /** Faded painted lettering; `plate` draws a dark enamel sign behind it. */
  text(
    u: number,
    y: number,
    w: number,
    h: number,
    text: string,
    options: { plate?: boolean; tone?: number; out?: number } = {},
  ) {
    const [x, z] = this.local(u, options.out ?? 0.04);
    this.arch.quad(
      x,
      y + h / 2,
      z,
      w,
      h,
      HEADING[this.side],
      'text',
      { tier: 0, tone: options.tone },
      { text, tile: options.plate ? 'plate' : 'paint' },
    );
  }
  /** Evenly spaced positions along `width`, centred: for (const u of f.bays(24, 4)). */
  bays(width: number, spacing: number): number[] {
    const n = Math.max(1, Math.round(width / spacing));
    return Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * width);
  }
}
