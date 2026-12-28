import { shotRandom } from './hitscan';
import type { WeaponStats } from './weapons';
/** The view kick lands over this long, so it reads as a push and not a jump. */
const KICK_SECONDS = 0.05;
/** Settling slows down over the last part instead of stopping dead. */
const EASE_SECONDS = 0.1;
/** Bounded per-shot variation, as a share of the pattern step. */
const VARIATION = 0.08;
const LOOP = 8;
const DEG = Math.PI / 180;
export interface Kick {
  pitch: number;
  yaw: number;
}
/** View kick of one shot in degrees (up, right). `burst` is the shot's index in its
 * burst and `ads` how far the weapon is aimed, 0 to 1. */
export function recoilKick(
  w: WeaponStats,
  burst: number,
  seed: number,
  ads: number,
): Kick {
  const pattern = w.recoilPattern,
    n = pattern.length,
    loop = Math.min(LOOP, n);
  const [pitch, yaw] =
    pattern[burst < n ? burst : n - loop + ((burst - n) % loop)]!;
  const rand = shotRandom(seed ^ Math.imul(burst + 1, 0x85ebca6b)),
    scale = 1 + (w.recoilAds - 1) * Math.max(0, Math.min(1, ads)),
    vary = () => 1 + (rand() * 2 - 1) * VARIATION;
  return { pitch: pitch * scale * vary(), yaw: yaw * scale * vary() };
}
interface Axis {
  /** Kick still to be added, and kick already added that the player has not undone. */
  pending: number;
  owed: number;
  /** Speed that lands the pending kick within KICK_SECONDS. */
  speed: number;
}
const axis = (): Axis => ({ pending: 0, owed: 0, speed: 0 });
/** Turns kicks into changes of the player's real aim, in radians. The result is added to
 * the same yaw and pitch the mouse drives, so the crosshair, the camera and the shot can
 * never disagree. Afterwards it gives back only what the player has not already pulled
 * down, and gives up the moment the player steers the other way. */
export class RecoilController {
  private pitch: Axis = axis();
  private yaw: Axis = axis();
  private quiet = 0;
  private delay = 0;
  private rate = 0;
  kick(w: WeaponStats, kick: Kick) {
    this.pitch.pending += kick.pitch * DEG;
    // Positive kick yaw is to the right; the game's yaw grows to the left.
    this.yaw.pending -= kick.yaw * DEG;
    for (const a of [this.pitch, this.yaw])
      a.speed = Math.abs(a.pending) / KICK_SECONDS;
    this.quiet = 0;
    this.delay = w.recoilDelay;
    this.rate = w.recoilRecover * DEG;
  }
  /** Kick added to the aim and not yet undone or returned, in degrees. */
  get offset(): Kick {
    return { pitch: this.pitch.owed / DEG, yaw: -this.yaw.owed / DEG };
  }
  /** Aim change for this frame. `look` is the player's own mouse movement in the frame
   * and `pitch` the current aim, which stays inside ±`limit`. */
  update(dt: number, look: Kick, pitch: number, limit = 1.5): Kick {
    this.quiet += dt;
    const settle = this.quiet > this.delay;
    const out = {
      pitch: this.advance(this.pitch, dt, look.pitch, settle),
      yaw: this.advance(this.yaw, dt, look.yaw, settle),
    };
    if (Math.abs(pitch + out.pitch) > limit) {
      // Kick that could not be shown must not be "returned" later.
      this.pitch.owed = 0;
      out.pitch = Math.sign(out.pitch) * limit - pitch;
    }
    return out;
  }
  private advance(a: Axis, dt: number, look: number, settle: boolean) {
    if (look && a.owed) {
      // Against the kick: the player is compensating. With it: they chose to go there.
      if (Math.sign(look) === Math.sign(a.owed)) {
        if (settle) a.owed = 0;
      } else a.owed = Math.abs(look) >= Math.abs(a.owed) ? 0 : a.owed + look;
    }
    let move = 0;
    if (a.pending) {
      move = Math.sign(a.pending) * Math.min(Math.abs(a.pending), a.speed * dt);
      a.pending -= move;
      a.owed += move;
    } else if (settle && a.owed) {
      const left = Math.abs(a.owed),
        speed = Math.min(this.rate, left / EASE_SECONDS),
        step = left < 1e-5 ? left : Math.min(left, speed * dt);
      move = -Math.sign(a.owed) * step;
      a.owed += move;
    }
    return move;
  }
  /** Focus loss, respawn, weapon change or a new room: forget everything. */
  reset() {
    this.pitch = axis();
    this.yaw = axis();
    this.quiet = 0;
  }
}
