import * as THREE from 'three';
import {
  ACTION,
  BUTTON,
  FIRE_BUTTON,
  MOVE,
  RELOAD_KIND,
  WEAPONS,
  fireInterval,
  reloadPhase,
  type CombatRules,
  type CombatState,
  type Entity,
} from '@leviathan/shared';
import { Arm } from './arms';
import {
  blendPose,
  copyPose,
  handPose,
  solveGrip,
  type HandPose,
} from './hand-pose';
import {
  Spring,
  TickClock,
  aimPose,
  clamp01,
  lerp,
  profileOf,
  sample,
  smooth,
  type Profile,
  type ReloadTrack,
  type Station,
} from './weapon-anim';
import { buildWeapon, type WeaponModel } from './weapon-models';
import type { PartName } from './weapon-parts';
const TICK = 1 / 60;
/** How long the weapon stays up after a shot taken while sprinting, seconds. */
const FIRING_HOLD = 0.5;
export interface RigFrame {
  dt: number;
  now: number;
  local: Entity;
  rules: CombatRules;
  /** Eased aim fraction and look change this frame (radians). */
  ads: number;
  look: { yaw: number; pitch: number };
  /** 0 to 1 scale on bob, sway and breathing (REDUCE MOTION). */
  motion?: number;
}
interface Held {
  model: WeaponModel;
  profile: Profile;
  aim: ReturnType<typeof aimPose>;
  right: HandPose;
  grips: Record<Exclude<Station, 'pouch'>, HandPose>;
  on: Record<Exclude<Station, 'pouch'>, PartName>;
}
/** The reload as shown; kept while a weapon is put away half-loaded. */
interface Shown {
  kind: number;
  t: number;
}
/** Everything about the held weapon except drawing it: layered pose, moving parts
 * and both hands. Pure with respect to the frame inputs; runs in Node for tests. */
export class WeaponRig {
  group = new THREE.Group();
  held: Held[] = [];
  arms: { right: Arm; left: Arm };
  /** Model on screen, and how far it is lowered out of view. */
  active?: Held;
  stowed = 1;
  /** Aim fraction after reloads and switches have taken their share. */
  aim = 0;
  fov = 58;
  aspect = 16 / 9;
  private slot = -1;
  private raiseAt = -1e9;
  private firedAt = -1e9;
  private now = 0;
  private lastMode = 'GROUND';
  private lastVy = 0;
  private phase = 0;
  private reload: Shown = { kind: 0, t: 0 };
  private track?: { key: string; value: ReloadTrack };
  private clocks = {
    reload: new TickClock(),
    draw: new TickClock(),
    cycle: new TickClock(),
  };
  private s = {
    sprint: new Spring(15, 1),
    slide: new Spring(13, 0.85),
    wall: new Spring(11, 0.9),
    mantle: new Spring(16, 1),
    blocked: new Spring(16, 0.9),
    bob: new Spring(9, 1),
    air: new Spring(9, 0.75),
    land: new Spring(17, 0.55),
    swayYaw: new Spring(13, 0.62),
    swayPitch: new Spring(13, 0.62),
    strafe: new Spring(8, 0.9),
    back: new Spring(30, 0.7),
    rise: new Spring(30, 0.7),
    roll: new Spring(26, 0.6),
    yaw: new Spring(26, 0.6),
    trigger: new Spring(60, 1),
  };
  /** Residual of the last jump in the reload pose, decaying to nothing. */
  private jump = { at: -1e9, pose: [0, 0, 0, 0, 0, 0], hand: handPose() };
  private jumping = false;
  private shownPose = [0, 0, 0, 0, 0, 0];
  private shownHand = handPose();
  private lastFrame?: RigFrame;
  private right = handPose();
  private left = handPose();
  private a = handPose();
  private b = handPose();
  private scratch = [0, 0, 0, 0, 0, 0];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler(0, 0, 0, 'YXZ');
  private v = new THREE.Vector3();
  private shoulders = {
    right: new THREE.Vector3(),
    left: new THREE.Vector3(),
  };
  constructor(material?: THREE.Material) {
    this.held = WEAPONS.map((w) => {
      const model = buildWeapon(w.id, material),
        { spec } = model,
        profile = profileOf(w.id),
        support = solveGrip(spec.support, -1),
        on = {
          support: spec.supportOn,
          load: (spec.parts.magazine ? 'magazine' : 'shell') as PartName,
          rack: spec.rackOn ?? spec.supportOn,
        };
      model.root.visible = false;
      this.group.add(model.root);
      return {
        model,
        profile,
        aim: aimPose(spec, profile.aim),
        right: solveGrip(spec.right, 1),
        grips: {
          support,
          load: spec.load ? solveGrip(spec.load, -1) : support,
          rack: spec.rack ? solveGrip(spec.rack, -1) : support,
        },
        on,
      };
    });
    this.arms = { right: new Arm(1, material), left: new Arm(-1, material) };
    this.group.add(this.arms.right.mesh, this.arms.left.mesh);
  }
  /** A shot: every kick starts here and a sprinting weapon is up at once. */
  fire(slot: number, ads: number, seq: number, now: number) {
    const h = this.held[slot];
    if (!h) return;
    const [back, rise, roll, yaw] = h.profile.kick,
      hip = 1 - 0.78 * ads,
      // Alternating but uneven: the golden ratio never settles into a rhythm.
      side = ((seq * 0.618034) % 1) * 2 - 1;
    for (const s of [this.s.back, this.s.rise]) s.tune(...h.profile.kickSpring);
    this.s.back.punch(back * (1 - 0.45 * ads));
    this.s.rise.punch(rise * hip);
    this.s.roll.punch(roll * side * hip);
    this.s.yaw.punch(yaw * side * hip);
    this.s.trigger.reset(1);
    this.firedAt = now;
    this.s.sprint.reset();
    // Re-pose now, so this shot's muzzle is where the weapon will be drawn.
    if (this.lastFrame && slot === this.slot)
      this.update({
        ...this.lastFrame,
        dt: 0,
        now,
        look: { yaw: 0, pitch: 0 },
      });
  }
  raise(now: number) {
    this.raiseAt = now;
  }
  /** Small physical answers to the simulation's own reload cues. */
  bump(rise: number, roll: number) {
    this.s.land.v += rise;
    this.s.roll.v += roll;
  }
  reset() {
    this.slot = -1;
    this.reload = { kind: 0, t: 0 };
    this.active = undefined;
    this.jumping = false;
    this.lastFrame = undefined;
    this.firedAt = this.raiseAt = -1e9;
    this.shownPose.fill(0);
    for (const s of Object.values(this.s)) s.reset();
  }
  update(f: RigFrame) {
    const c = f.local.combat!,
      dt = Math.min(0.25, Math.max(0, f.dt));
    this.now = f.now;
    this.lastFrame = f;
    const fresh = this.slot < 0;
    this.slot = c.slot;
    // A switch lowers `from`, then raises `slot`.
    const drawing = c.draw > 0,
      elapsed = this.clocks.draw.update(
        drawing ? c.slot * 8 + c.from : -1,
        drawing ? c.drawTotal - c.draw : 0,
        dt,
      ),
      holster =
        drawing && c.from !== c.slot
          ? Math.min(
              c.drawTotal * TICK,
              f.rules.table[c.from]?.holsterTime ?? 0,
            )
          : 0,
      leaving = drawing && elapsed < holster;
    const h = this.held[leaving ? c.from : c.slot] ?? this.held[0]!,
      changed = h !== this.active;
    this.active = h;
    this.stowed = leaving
      ? (elapsed / holster) ** 1.7
      : drawing
        ? (1 -
            clamp01(
              (elapsed - holster) /
                Math.max(TICK, c.drawTotal * TICK - holster),
            )) **
          2.4
        : 0;
    this.stowed = Math.max(
      this.stowed,
      (1 - clamp01((f.now - this.raiseAt) / 450)) ** 2.4,
    );
    for (const o of this.held) o.model.root.visible = o === h;
    this.reloadState(c, f.rules, leaving, dt);
    const track = this.trackFor(h, c, f.rules);
    const suspend = track
      ? sample(track.suspend, this.reload.t, this.scratch)[0]!
      : 0;
    this.aim = f.ads * (1 - suspend) * (1 - this.stowed);
    const weapon = track
      ? sample(track.weapon, this.reload.t, [0, 0, 0, 0, 0, 0])
      : [0, 0, 0, 0, 0, 0];
    this.parts(h, c, f, track, dt);
    this.leftHand(h, track, this.left);
    this.settle(weapon, this.left, fresh || changed, f.now);
    this.compose(h, weapon, f, dt);
    this.hands(h);
  }
  private reloadState(
    c: CombatState,
    rules: CombatRules,
    leaving: boolean,
    dt: number,
  ) {
    // The outgoing weapon keeps the pose its cancelled reload was in.
    if (leaving) return;
    const p = reloadPhase(c, rules.table[c.slot]!),
      stage = p.kind ? c.slot * 8 + p.kind : -1,
      total = Math.max(1, c.reloadTotal);
    // Repeated shells share a stage: a timer that ran backwards is a new one.
    if (p.kind === this.reload.kind && p.t < this.reload.t - 0.3)
      this.clocks.reload.update(-2, 0, 0);
    const elapsed = this.clocks.reload.update(stage, p.t * total, dt),
      t = p.kind ? Math.min(1, elapsed / (total * TICK)) : 0;
    // Never show the magazine seated before the rounds have moved.
    const marks = rules.table[c.slot]!.reloadMarks,
      shown =
        (p.kind === RELOAD_KIND.tactical || p.kind === RELOAD_KIND.empty) &&
        !p.inserted
          ? Math.min(t, marks.in - 0.001)
          : t;
    if (p.kind !== this.reload.kind || shown < this.reload.t - 0.02)
      this.capture();
    this.reload = { kind: p.kind, t: shown };
  }
  private trackFor(h: Held, c: CombatState, rules: CombatRules) {
    const { kind } = this.reload;
    if (!kind) return undefined;
    const slot = this.held.indexOf(h),
      marks =
        rules.table[slot]?.reloadMarks ?? rules.table[c.slot]!.reloadMarks,
      name = `${slot}/${kind}/${marks.out}/${marks.in}/${marks.rack}`;
    if (this.track?.key !== name)
      this.track = { key: name, value: h.profile.reload(kind, marks) };
    return this.track.value;
  }
  /** Slide, bolt, pump, trigger and the loose magazine or shell. */
  private parts(
    h: Held,
    c: CombatState,
    f: RigFrame,
    track: ReloadTrack | undefined,
    dt: number,
  ) {
    const { parts, home, spec } = h.model,
      slot = this.held.indexOf(h),
      w = f.rules.table[slot]!,
      pump = spec.id === 'breaker',
      cycling =
        pump && slot === c.slot && slot === c.cooldownSlot && c.cooldown > 0;
    let open = 0;
    if (track) open = sample(track.action, this.reload.t, this.scratch)[0]!;
    else if (!pump && h.profile.travel && c.ammo[slot]?.mag === 0) open = 0.86;
    const interval = fireInterval(w, TICK),
      since = this.clocks.cycle.update(
        cycling ? c.shots : -1,
        Math.max(0, interval - c.cooldown),
        dt,
      );
    if (cycling && !track) {
      // The slide handle works while the shot's interval runs down.
      const t = since / (interval * TICK);
      open = smooth((t - 0.3) / 0.2) * (1 - smooth((t - 0.6) / 0.26));
    } else if (h.profile.cycle && !track) {
      const t = (f.now - this.firedAt) / 1000 / h.profile.cycle;
      if (t < 1)
        open = Math.max(
          open,
          smooth(t / 0.3) * (1 - smooth((t - 0.45) / 0.55)),
        );
    }
    const travel = open * h.profile.travel;
    if (parts.action) parts.action.position.z = home.action!.z + travel;
    if (parts.charging)
      parts.charging.position.z = home.charging!.z + travel * (pump ? 0.62 : 1);
    const pull =
      !!(c.buttons & FIRE_BUTTON.fire) && !this.reload.kind ? 0.8 : 0;
    this.s.trigger.step(dt, pull);
    if (parts.trigger)
      parts.trigger.rotation.x = 0.3 * clamp01(this.s.trigger.x);
    const load = parts.magazine ?? parts.shell,
      name = parts.magazine ? 'magazine' : 'shell';
    if (!load) return;
    const rest = spec.parts[name]?.rot ?? [0, 0, 0];
    const o = track
      ? sample(track.load, this.reload.t, this.scratch)
      : this.scratch.fill(0);
    if (name === 'shell') {
      // The tube mouth sits behind the gate, in line with the magazine tube.
      this.v.set(-0.008, 0.003, -0.062);
      load.position.set(this.v.x + o[0]!, this.v.y + o[1]!, this.v.z + o[2]!);
    } else
      load.position.set(
        home[name]!.x + o[0]!,
        home[name]!.y + o[1]!,
        home[name]!.z + o[2]!,
      );
    load.rotation.set(rest[0] + o[3]!, rest[1] + o[4]!, rest[2] + o[5]!);
    load.visible = track
      ? !track.hidden.some(([a, b]) => this.reload.t >= a && this.reload.t < b)
      : name === 'magazine';
  }
  /** A grip carried along by the part it belongs to, in weapon space. */
  private station(h: Held, name: Station, out: HandPose) {
    const key = name === 'pouch' ? 'load' : name,
      grip = h.grips[key],
      part = h.on[key],
      node = h.model.parts[part] ?? h.model.parts.body!,
      o = name === 'pouch' ? this.track?.value.pouch : undefined;
    this.v.copy(node.position);
    this.q.copy(node.quaternion);
    if (o) {
      const rest = h.model.spec.parts[part]?.rot ?? [0, 0, 0];
      this.v.copy(h.model.home[part]!);
      this.v.set(this.v.x + o[0], this.v.y + o[1], this.v.z + o[2]);
      this.q.setFromEuler(
        this.e.set(rest[0] + o[3], rest[1] + o[4], rest[2] + o[5]),
      );
    }
    out.position.copy(grip.position).applyQuaternion(this.q).add(this.v);
    out.quaternion.multiplyQuaternions(this.q, grip.quaternion);
    out.joints.set(grip.joints);
    return out;
  }
  private leftHand(h: Held, track: ReloadTrack | undefined, out: HandPose) {
    if (!track) return this.station(h, 'support', out);
    const { hand } = track,
      t = this.reload.t;
    let i = 0;
    while (i + 1 < hand.length && hand[i + 1]![0] <= t) i++;
    const from = hand[i]!,
      to = hand[Math.min(i + 1, hand.length - 1)]!;
    this.station(h, from[1], out);
    if (from[1] === to[1]) return out;
    const k = smooth((t - from[0]) / Math.max(1e-6, to[0] - from[0]));
    copyPose(this.a, out);
    this.station(h, to[1], this.b);
    blendPose(out, this.a, this.b, k);
    // Swing clear of the weapon and open the hand on the way.
    const arc = Math.sin(Math.PI * k);
    out.position.x -= 0.035 * arc;
    out.position.y -= 0.02 * arc;
    for (let j = 5; j < out.joints.length; j++)
      if (j % 4) out.joints[j]! *= 1 - 0.45 * arc;
    return out;
  }
  /** Remember the pose on screen; the difference to the new one then fades. */
  private capture() {
    this.jumping = true;
    this.jump.at = this.now;
    this.jump.pose = [...this.shownPose];
    copyPose(this.jump.hand, this.shownHand);
  }
  private settle(weapon: number[], hand: HandPose, cut: boolean, now: number) {
    if (cut) this.jumping = false;
    if (this.jumping) {
      const t = Math.max(0, now - this.jump.at) / 1000,
        // A critically damped fade; done within about a quarter of a second.
        k = (1 + 26 * t) * Math.exp(-26 * t);
      if (k < 0.002) this.jumping = false;
      else {
        for (let i = 0; i < 6; i++)
          weapon[i] = lerp(weapon[i]!, this.jump.pose[i]!, k);
        blendPose(hand, copyPose(this.a, hand), this.jump.hand, k);
      }
    }
    for (let i = 0; i < 6; i++) this.shownPose[i] = weapon[i]!;
    copyPose(this.shownHand, hand);
  }
  /** Sum the layers into the weapon's camera-space transform. */
  private compose(h: Held, reload: number[], f: RigFrame, dt: number) {
    const { profile } = h,
      { s } = this,
      e = f.local,
      a = this.aim,
      free = 1 - a,
      motion = f.motion ?? 1,
      weight = profile.weight;
    const mode = e.move?.mode ?? 'GROUND',
      speed = Math.hypot(e.velocity.x, e.velocity.z),
      grounded = mode === 'GROUND' || mode === 'CROUCH',
      right = e.velocity.x * Math.cos(e.yaw) - e.velocity.z * Math.sin(e.yaw);
    if (mode !== this.lastMode) {
      const airborne = this.lastMode === 'AIR' || this.lastMode === 'WALLRUN';
      if (airborne && mode !== 'AIR' && mode !== 'WALLRUN')
        s.land.v -= Math.min(0.75, Math.max(0, -this.lastVy) * 0.055) * motion;
      else if (!airborne && mode === 'AIR' && e.velocity.y > 2)
        s.land.v -= 0.24 * motion;
      this.lastMode = mode;
    }
    this.lastVy = e.velocity.y;
    // Sprinting lowers the weapon, but never while it is wanted.
    const c = e.combat!,
      busy =
        f.now - this.firedAt < FIRING_HOLD * 1000 ||
        !!(c.buttons & (FIRE_BUTTON.fire | FIRE_BUTTON.ads)) ||
        c.reload > 0 ||
        c.draw > 0;
    const running =
      grounded &&
      (c.lowered ||
        (!!((e.move?.buttons ?? 0) & BUTTON.sprint) &&
          speed > MOVE.walk + 0.25));
    s.sprint.step(dt, running && !busy ? 1 : 0);
    s.slide.step(dt, mode === 'SLIDE' ? 1 : 0);
    s.mantle.step(dt, mode === 'MANTLE' ? 1 : 0);
    s.blocked.step(dt, (e.action ?? 0) & ACTION.blocked ? 1 : 0);
    let side = 0;
    const wall = e.move?.wall;
    if (mode === 'WALLRUN' && wall)
      side =
        (Math.cos(e.yaw) * (wall.axis === 'x' ? 1 : 0) -
          Math.sin(e.yaw) * (wall.axis === 'z' ? 1 : 0)) *
          wall.dir >
        0
          ? 1
          : -1;
    s.wall.step(dt, side);
    s.bob.step(dt, grounded ? Math.min(1.25, speed / MOVE.sprint) : 0);
    s.air.step(
      dt,
      mode === 'AIR' ? Math.max(-1, Math.min(1, -e.velocity.y / 11)) : 0,
    );
    s.land.step(dt);
    s.strafe.step(dt, grounded ? Math.max(-1, Math.min(1, right / 8)) : 0);
    // The weapon trails the view: look speed is the spring's target.
    const rate = dt > 0 ? 1 / dt : 0,
      limit = (v: number) => Math.max(-7, Math.min(7, v));
    if (dt > 0) {
      s.swayYaw.step(dt, limit(f.look.yaw * rate));
      s.swayPitch.step(dt, limit(f.look.pitch * rate));
    }
    for (const k of [s.back, s.rise, s.roll, s.yaw]) k.step(dt);
    if (grounded) this.phase += dt * speed * 1.15;
    const p = [0, 0, 0, 0, 0, 0],
      add = (o: ArrayLike<number>, k: number) => {
        for (let i = 0; i < 6; i++) p[i]! += o[i]! * k;
      };
    const sprint = s.sprint.x * (1 - this.stowed),
      slide = clamp01(s.slide.x),
      time = f.now / 1000,
      still = 1 - Math.min(1, s.bob.x);
    add(reload, 1);
    add(profile.sprint, sprint * free);
    add(profile.slide, slide * free);
    add(profile.blocked, s.blocked.x * free);
    add([0.01, -0.085, 0.04, -0.4, 0.35, 0.2], s.mantle.x);
    add(profile.stowed, this.stowed);
    // Stride: a sideways figure of eight, wider and lazier in a sprint.
    const bob = s.bob.x * motion * free * weight ** 0.4,
      sx = Math.sin(this.phase),
      sy = Math.cos(this.phase * 2);
    add(
      [
        0.0085 * sx,
        -0.0055 * (1 + sy) * 0.5,
        0.002 * sy,
        0.006 * sy,
        0.012 * sx,
        0.012 * sx,
      ],
      bob * (1 + 0.9 * sprint),
    );
    add(
      [
        0.0009 * Math.sin(time * 0.9),
        0.0017 * Math.sin(time * 1.55),
        0,
        0.0045 * Math.sin(time * 1.55 - 0.7),
        0.003 * Math.sin(time * 0.9),
        0,
      ],
      still * free * motion,
    );
    const lag = motion * free * weight ** 0.5;
    add([0.0045, 0, 0, 0, -0.013, 0.008], s.swayYaw.x * lag);
    add([0, -0.0035, 0, -0.011, 0, 0], s.swayPitch.x * lag);
    add([0, 0.03, 0, 0.09, 0, 0], s.air.x * free * motion);
    add([0, 1, 0.1, 0.6, 0, 0], s.land.x * free * weight ** 0.3);
    add([-0.012, 0, 0, 0, 0, -0.035], s.strafe.x * free * motion);
    add([0, 0.006 / 0.1, 0, 1, 0, 0], s.rise.x);
    add([0, 0, 0, 0, 0, 1], s.roll.x);
    add([0, 0, 0, 0, 1, 0], s.yaw.x);
    p[2]! += s.back.x - s.land.x * 0.05 * a;
    const hip = profile.hip,
      wide = clamp01((this.aspect - 1) / 0.78),
      root = h.model.root;
    // Aiming follows a shallow arc so the weapon has some weight on the way up.
    const k = a,
      arc = Math.sin(Math.PI * k);
    root.position
      .set(hip[0] * lerp(0.72, 1, wide), hip[1], hip[2])
      .lerp(h.aim.position, k);
    root.position.x += p[0]!;
    root.position.y += p[1]! - 0.006 * arc;
    root.position.z += p[2]!;
    this.q.setFromEuler(this.e.set(hip[3], hip[4], hip[5]));
    root.quaternion
      .slerpQuaternions(this.q, h.aim.quaternion, k)
      .multiply(
        this.q.setFromEuler(this.e.set(p[3]!, p[4]!, p[5]! - 0.04 * arc)),
      );
    // Lean about the line of sight, which keeps the sights on the centre.
    const lean =
      (0.2 * slide - 0.13 * s.wall.x) * (1 - 0.55 * a) * lerp(0.4, 1, motion);
    this.q.setFromAxisAngle(this.v.set(0, 0, 1), lean);
    root.position.applyQuaternion(this.q);
    root.quaternion.premultiply(this.q);
    root.position.x -= 0.02 * s.wall.x * free;
    this.fov = lerp(58, profile.aimFov, a);
    root.updateMatrix();
  }
  private hands(h: Held) {
    const root = h.model.root,
      place = (from: HandPose, out: HandPose) => {
        out.position
          .copy(from.position)
          .applyQuaternion(root.quaternion)
          .add(root.position);
        out.quaternion.multiplyQuaternions(root.quaternion, from.quaternion);
        out.joints.set(from.joints);
        return out;
      };
    place(h.right, this.right);
    // Trigger finger follows the blade.
    this.right.joints[6]! += 0.16 * clamp01(this.s.trigger.x);
    place(this.shownHand, this.a);
    const drop = this.stowed * 0.12;
    this.shoulders.right.set(0.2, -0.3 - drop, 0.12);
    this.shoulders.left.set(-0.17, -0.3 - drop, 0.1);
    this.arms.right.pose(this.right, this.shoulders.right);
    this.arms.left.pose(this.a, this.shoulders.left);
  }
  dispose() {
    for (const h of this.held)
      h.model.root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    this.arms.right.dispose();
    this.arms.left.dispose();
  }
}
