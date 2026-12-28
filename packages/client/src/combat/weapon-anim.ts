import * as THREE from 'three';
import type { WeaponSpec } from './weapon-parts';
/** Animation maths and per-weapon motion data. Everything is a closed form of
 * elapsed time, so results do not depend on the frame rate. Reload tracks are read
 * at the shared `reloadPhase`; nothing here feeds back into the simulation. */
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Damped spring advanced by its exact solution: stable at any step. */
export class Spring {
  x = 0;
  v = 0;
  constructor(
    private omega: number,
    private zeta: number,
  ) {}
  tune(omega: number, zeta: number) {
    this.omega = omega;
    this.zeta = zeta;
  }
  step(dt: number, target = 0) {
    const w = this.omega,
      z = this.zeta,
      y = this.x - target,
      v = this.v;
    if (z >= 1) {
      const e = Math.exp(-w * dt),
        c = v + w * y;
      this.x = target + (y + c * dt) * e;
      this.v = (v - w * c * dt) * e;
      return this.x;
    }
    const a = w * z,
      b = w * Math.sqrt(1 - z * z),
      e = Math.exp(-a * dt),
      c = Math.cos(b * dt),
      s = Math.sin(b * dt);
    this.x = target + e * (y * c + ((v + a * y) / b) * s);
    this.v = e * (v * c - ((a * v + w * w * y) / b) * s);
    return this.x;
  }
  /** Push that peaks at `amount` when it starts from rest. */
  punch(amount: number) {
    const z = Math.min(0.999, this.zeta),
      r = Math.sqrt(1 - z * z);
    this.v += amount * this.omega * Math.exp((z / r) * Math.acos(z));
  }
  reset(x = 0) {
    this.x = x;
    this.v = 0;
  }
}
/** Follows a timer that only moves in whole ticks: advances with real time but is
 * never more than one tick ahead of the simulation nor behind it. */
export class TickClock {
  value = 0;
  private stage = -1;
  update(stage: number, elapsedTicks: number, dt: number, tick = 1 / 60) {
    const raw = elapsedTicks * tick;
    if (stage !== this.stage) this.value = raw;
    else this.value = Math.max(raw, Math.min(raw + tick, this.value + dt));
    this.stage = stage;
    return this.value;
  }
}
/** Keyframes: time, then one value per channel. Eased between keys. */
export type Keys = readonly (readonly number[])[];
export function sample(keys: Keys, t: number, out: number[]) {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1]![0]! <= t) i++;
  const a = keys[i]!,
    b = keys[Math.min(i + 1, keys.length - 1)]!,
    span = b[0]! - a[0]!,
    k = span > 0 ? smooth((t - a[0]!) / span) : 1;
  for (let c = 1; c < a.length; c++) out[c - 1] = lerp(a[c]!, b[c]!, k);
  return out;
}
/** Six channels: metres right, up, back, then radians about x, y, z. */
export type Pose6 = readonly [number, number, number, number, number, number];
/** What the left hand holds: its rest grip, the loose magazine or shell, or the
 * slide / charging handle. */
/** Where the left hand is; `pouch` is the loading grip at the track's `pouch`. */
export type Station = 'support' | 'load' | 'rack' | 'pouch';
export interface ReloadTrack {
  /** Weapon offset from its firing pose. */
  weapon: Keys;
  /** Loose magazine or shell: offset from home, and whether it is drawn. */
  load: Keys;
  hidden: readonly (readonly [number, number])[];
  /** Load offset at the pouch, for a hand that gets there before the load does. */
  pouch?: Pose6;
  hand: readonly (readonly [number, Station])[];
  /** Slide, bolt handle or pump travel, 0 to 1. */
  action: Keys;
  /** How far aiming is suspended. */
  suspend: Keys;
}
export interface Marks {
  out: number;
  in: number;
  rack: number;
}
export interface Profile {
  hip: Pose6;
  /** Eye to rear sight, metres, and the viewmodel field of view when aimed. */
  aim: number;
  aimFov: number;
  sprint: Pose6;
  slide: Pose6;
  blocked: Pose6;
  stowed: Pose6;
  /** Kick peaks per shot at the hip: back (m), rise, roll, yaw (rad). */
  kick: readonly [number, number, number, number];
  kickSpring: readonly [number, number];
  /** Sway, bob and settling: 1 is the rifle. Heavier weapons lag more. */
  weight: number;
  /** Travel of the action in metres and its cycle after a shot in seconds. */
  travel: number;
  cycle: number;
  /** Reload motion for magazines, or for each stage of shell loading. */
  reload: (kind: number, m: Marks) => ReloadTrack;
}
const Z: Pose6 = [0, 0, 0, 0, 0, 0];
const key = (t: number, p: Pose6) => [t, ...p] as const;
/** Shared magazine choreography; the weapons differ in poses and in who removes
 * the old magazine. `drop` lets it fall free, otherwise the hand carries it. */
function magazineReload(o: {
  tilt: Pose6;
  rackPose: Pose6;
  axis: readonly [number, number, number];
  pouch: Pose6;
  drop: boolean;
}) {
  const along = (d: number, r = 0): Pose6 => [
    o.axis[0] * d,
    o.axis[1] * d,
    o.axis[2] * d,
    r,
    0,
    0,
  ];
  return (kind: number, m: Marks): ReloadTrack => {
    const empty = kind === 2,
      swap = lerp(m.out, m.in, 0.46),
      enter = m.in - 0.09,
      bump: Pose6 = [
        o.tilt[0],
        o.tilt[1] + 0.014,
        o.tilt[2],
        o.tilt[3] + 0.05,
        o.tilt[4],
        o.tilt[5] + 0.05,
      ],
      dip: Pose6 = [
        o.tilt[0],
        o.tilt[1] - 0.008,
        o.tilt[2],
        o.tilt[3] - 0.05,
        o.tilt[4],
        o.tilt[5] - 0.06,
      ];
    // The weapon keeps moving a little while the hand is away.
    const wait: Pose6 = [
      o.tilt[0] + 0.004,
      o.tilt[1] - 0.012,
      o.tilt[2],
      o.tilt[3] - 0.03,
      o.tilt[4] + 0.05,
      o.tilt[5] - 0.05,
    ];
    return {
      weapon: empty
        ? [
            key(0, Z),
            key(m.out * 0.85, o.tilt),
            key(m.out + 0.05, dip),
            key(swap, wait),
            key(m.in - 0.05, o.tilt),
            key(m.in + 0.025, bump),
            key(m.rack - 0.09, o.rackPose),
            key(m.rack, o.rackPose),
            key(m.rack + 0.03, [
              o.rackPose[0],
              o.rackPose[1],
              o.rackPose[2] - 0.012,
              o.rackPose[3] - 0.05,
              o.rackPose[4],
              o.rackPose[5],
            ]),
            key(1, Z),
          ]
        : [
            key(0, Z),
            key(m.out * 0.85, o.tilt),
            key(m.out + 0.05, dip),
            key(swap, wait),
            key(m.in - 0.05, o.tilt),
            key(m.in + 0.03, bump),
            key(m.in + 0.12, o.tilt),
            key(1, Z),
          ],
      load: o.drop
        ? [
            key(m.out, Z),
            // Free fall: eased keys approximate the acceleration.
            key(m.out + 0.045, along(0.03)),
            key(m.out + 0.1, along(0.15, -0.15)),
            key(m.out + 0.16, along(0.42, -0.5)),
            key(m.out + 0.17, o.pouch),
            key(swap, o.pouch),
            key(enter, along(0.118, 0.06)),
            key(enter + 0.035, along(0.095)),
            key(m.in, Z),
          ]
        : [
            key(m.out, Z),
            key(m.out + 0.05, along(0.07)),
            key(m.out + 0.08, along(0.13, 0.1)),
            key(swap, o.pouch),
            key(swap + 0.02, o.pouch),
            key(enter - 0.02, along(0.15, 0.12)),
            key(enter + 0.03, along(0.1)),
            key(m.in, Z),
          ],
      hidden: o.drop ? [[m.out + 0.16, swap]] : [],
      pouch: o.pouch,
      hand: [
        [0, 'support'],
        ...(o.drop
          ? ([
              [m.out * 0.6, 'support'],
              // The old magazine falls on its own; the hand goes for the new one.
              [swap, 'pouch'],
              [swap, 'load'],
            ] as const)
          : ([
              [0.02, 'support'],
              [m.out * 0.85, 'load'],
            ] as const)),
        [m.in + 0.03, 'load'],
        ...(empty
          ? ([
              [m.rack - 0.09, 'rack'],
              [m.rack + 0.005, 'rack'],
              [0.97, 'support'],
            ] as const)
          : ([[Math.min(0.94, m.in + 0.27), 'support']] as const)),
      ],
      action: empty
        ? [
            [0, 0.86],
            [m.rack - 0.085, 0.86],
            [m.rack - 0.015, 1],
            [m.rack, 1],
            [m.rack + 0.022, 0],
          ]
        : [[0, 0]],
      suspend: [
        [0, 0],
        [m.out * 0.7, 1],
        [empty ? m.rack + 0.03 : m.in + 0.1, 1],
        [1, 0],
      ],
    };
  };
}
/** Shell by shell: 3 raise to the gate, 4 one shell, 5 close the action. */
function shellReload(tilt: Pose6, pouch: Pose6) {
  const nudge: Pose6 = [
    tilt[0] + 0.004,
    tilt[1] + 0.006,
    tilt[2] - 0.01,
    tilt[3] + 0.03,
    tilt[4] - 0.02,
    tilt[5],
  ];
  // Offsets run from the seated shell: behind the gate, then forward into it.
  const mouth: Pose6 = [-0.02, 0, 0.088, 0, -0.12, 0],
    guide: Pose6 = [-0.05, -0.02, 0.12, 0.12, -0.3, 0],
    // Shells follow each other without a pause, so one ends where the next begins.
    away: Pose6 = [-0.045, -0.02, 0.05, 0.05, -0.12, 0];
  return (kind: number): ReloadTrack => {
    if (kind === 3)
      return {
        weapon: [key(0, Z), key(1, tilt)],
        load: [key(0, away)],
        hidden: [[0, 2]],
        hand: [
          [0, 'support'],
          [0.15, 'support'],
          [1, 'load'],
        ],
        action: [[0, 0]],
        suspend: [
          [0, 0],
          [0.6, 1],
        ],
      };
    if (kind === 4)
      return {
        weapon: [key(0, tilt), key(0.55, tilt), key(0.84, nudge), key(1, tilt)],
        load: [
          key(0, away),
          key(0.25, pouch),
          key(0.54, guide),
          key(0.65, mouth),
          key(0.88, Z),
          key(0.9, Z),
          key(1, away),
        ],
        hidden: [
          [0, 0.1],
          [0.9, 1],
        ],
        hand: [[0, 'load']],
        action: [[0, 0]],
        suspend: [[0, 1]],
      };
    return {
      weapon: [
        key(0, tilt),
        key(0.35, [0, 0.005, 0.01, 0.03, 0, 0.05]),
        key(0.6, [0, -0.004, 0.02, 0.05, 0, 0.02]),
        key(1, Z),
      ],
      load: [key(0, away)],
      hidden: [[0, 2]],
      hand: [
        [0, 'load'],
        [0.34, 'support'],
      ],
      action: [
        [0, 0],
        [0.34, 0],
        [0.6, 1],
        [0.68, 1],
        [0.92, 0],
      ],
      suspend: [
        [0, 1],
        [1, 0],
      ],
    };
  };
}
const kestrel: Profile = {
  hip: [0.118, -0.128, -0.42, 0.02, 0.05, 0],
  aim: 0.4,
  aimFov: 46,
  sprint: [-0.02, -0.055, 0.03, -0.5, 0.42, 0.2],
  slide: [-0.03, 0.012, 0.01, 0.02, 0.02, 0],
  blocked: [0.005, -0.03, 0.1, -0.42, 0.34, 0.1],
  stowed: [0.03, -0.25, 0.06, -0.8, 0.25, 0.2],
  kick: [0.026, 0.115, 0.05, 0.02],
  kickSpring: [30, 0.62],
  weight: 0.7,
  travel: 0.034,
  cycle: 0.085,
  reload: magazineReload({
    tilt: [-0.055, 0.082, 0, 0.16, 0.24, -0.5],
    rackPose: [-0.055, 0.035, 0.04, 0.14, 0.3, 0.16],
    axis: [0, -Math.cos(0.27), Math.sin(0.27)],
    pouch: [-0.09, -0.17, 0.08, -0.35, 0.2, 0.3],
    drop: true,
  }),
};
const riveter: Profile = {
  hip: [0.112, -0.15, -0.34, 0.012, 0.035, 0],
  aim: 0.23,
  aimFov: 48,
  sprint: [-0.02, -0.045, 0.035, -0.26, 0.62, 0.26],
  slide: [-0.03, 0.01, 0.015, 0.02, 0.03, 0],
  blocked: [0.01, -0.02, 0.1, -0.34, 0.42, 0.12],
  stowed: [0.05, -0.32, 0.06, -0.85, 0.35, 0.25],
  kick: [0.015, 0.021, 0.016, 0.008],
  kickSpring: [34, 0.75],
  weight: 1,
  travel: 0.062,
  cycle: 0.072,
  reload: magazineReload({
    tilt: [-0.035, 0.066, 0.01, 0.1, 0.2, -0.52],
    rackPose: [-0.03, 0.025, 0.02, 0.1, 0.05, 0.28],
    axis: [0, -0.995, -0.1],
    pouch: [-0.1, -0.2, 0.12, -0.3, 0.25, 0.25],
    drop: false,
  }),
};
const breaker: Profile = {
  hip: [0.125, -0.152, -0.33, 0.012, 0.035, 0],
  aim: 0.24,
  aimFov: 50,
  sprint: [-0.01, -0.05, 0.03, -0.24, 0.6, 0.3],
  slide: [-0.03, 0.008, 0.015, 0.02, 0.03, 0],
  blocked: [0.01, -0.02, 0.1, -0.34, 0.42, 0.12],
  stowed: [0.05, -0.34, 0.06, -0.85, 0.35, 0.3],
  kick: [0.062, 0.155, 0.055, 0.03],
  kickSpring: [19, 0.6],
  weight: 1.45,
  travel: 0.085,
  cycle: 0,
  reload: shellReload(
    [-0.05, 0.062, 0.02, 0.06, 0.22, -0.62],
    [-0.15, -0.13, 0.17, 0.4, -0.5, 0],
  ),
};
const longline: Profile = {
  ...riveter,
  hip: [0.125, -0.15, -0.34, 0.01, 0.03, 0],
  aim: 0.12,
  aimFov: 50,
  kick: [0.045, 0.09, 0.03, 0.015],
  kickSpring: [22, 0.65],
  weight: 1.3,
  travel: 0,
};
const slag: Profile = {
  ...longline,
  hip: [0.17, -0.17, -0.36, 0.01, 0.02, 0],
  aim: 0.26,
  aimFov: 52,
  kick: [0.075, 0.13, 0.04, 0.02],
  kickSpring: [15, 0.62],
  weight: 1.8,
  reload: magazineReload({
    tilt: [-0.03, 0.05, 0.04, 0.22, 0.1, -0.36],
    rackPose: [0, 0, 0, 0, 0, 0],
    axis: [0, -1, 0],
    pouch: [-0.12, -0.3, 0.16, -0.2, 0.2, 0.2],
    drop: false,
  }),
};
const PROFILES: Record<string, Profile> = {
  kestrel,
  riveter,
  breaker,
  longline,
  slag,
};
export const profileOf = (id: string) => PROFILES[id] ?? riveter;
/** Pose that puts the rear and front sight points on the camera axis. */
export function aimPose(spec: WeaponSpec, distance: number) {
  const rear = new THREE.Vector3(spec.rear[0], spec.rear[1], -spec.rear[2]),
    front = new THREE.Vector3(spec.front[0], spec.front[1], -spec.front[2]);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    front.sub(rear).normalize(),
    new THREE.Vector3(0, 0, -1),
  );
  const position = rear
    .multiplyScalar(-0.001)
    .applyQuaternion(quaternion)
    .add(new THREE.Vector3(0, 0, -distance));
  return { position, quaternion };
}
