import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RELOAD_KIND, WEAPONS } from '@leviathan/shared';
import {
  Spring,
  TickClock,
  aimPose,
  profileOf,
} from '../packages/client/src/combat/weapon-anim';
import {
  MAX_REACH,
  armSolution,
  solveArm,
  wristBend,
} from '../packages/client/src/combat/arms';
import {
  FOREARM,
  UPPER_ARM,
} from '../packages/client/src/combat/glove-geometry';
import { handPose, solveGrip } from '../packages/client/src/combat/hand-pose';
import { WeaponRig } from '../packages/client/src/combat/weapon-rig';
import {
  WEAPON_SPECS,
  buildWeapon,
  countTriangles,
  remoteWeaponGeometry,
} from '../packages/client/src/combat/weapon-models';
import {
  ScenarioRun,
  TICK,
} from '../packages/client/src/combat/weapon-scenarios';
import { armGeometry } from '../packages/client/src/combat/remote-weapons';
const material = new THREE.MeshBasicMaterial();
const rig = new WeaponRig(material);
/** Run a script, rendering `perTick` frames for each simulation tick. */
function play(
  slot: number,
  name: string,
  seconds: number,
  each: (run: ScenarioRun, r: WeaponRig) => void = () => {},
  perTick = 1,
) {
  const run = new ScenarioRun(slot, name);
  rig.reset();
  while (run.time < seconds - 1e-9) {
    const step = run.step();
    const start = (run.tick - 1) * TICK * 1000;
    for (const s of step.shots) rig.fire(s.weapon, run.ads, s.seq, start);
    for (let i = 1; i <= perTick; i++) {
      const dt = TICK / perTick;
      rig.update({
        dt,
        now: start + i * dt * 1000,
        local: run.entity,
        rules: run.rules,
        ads: run.aim(dt),
        look: { yaw: run.look.yaw / perTick, pitch: 0 },
      });
      each(run, rig);
    }
  }
  return run;
}
const root = () => rig.active!.model.root;
describe('springs and clocks', () => {
  it('give the same motion at 30, 60, 144 and 240 frames per second', () => {
    for (const zeta of [0.55, 1, 1.4]) {
      const at = [30, 60, 144, 240].map((fps) => {
        const s = new Spring(22, zeta);
        s.punch(1);
        for (let i = 0; i < fps / 6; i++) s.step(1 / fps, 0.3);
        return s.x;
      });
      for (const x of at) expect(x).toBeCloseTo(at[0]!, 9);
    }
  });
  it('peak at the requested punch and settle', () => {
    const s = new Spring(30, 0.62);
    s.punch(0.1);
    let peak = 0;
    for (let i = 0; i < 2000; i++) peak = Math.max(peak, s.step(0.0005));
    expect(peak).toBeCloseTo(0.1, 4);
    expect(Math.abs(s.x)).toBeLessThan(1e-6);
  });
  it('a tick clock stays within one tick of the simulation', () => {
    const c = new TickClock();
    for (let f = 0; f < 480; f++) {
      const ticks = Math.floor(f / 4),
        v = c.update(1, ticks, 1 / 240);
      expect(v).toBeGreaterThanOrEqual(ticks * TICK - 1e-9);
      expect(v).toBeLessThanOrEqual((ticks + 1) * TICK + 1e-9);
    }
  });
});
describe('sight alignment', () => {
  const project = (p: readonly number[], fov: number, aspect: number) => {
    const camera = new THREE.PerspectiveCamera(fov, aspect, 0.01, 10);
    return new THREE.Vector3(p[0]! / 1000, p[1]! / 1000, -p[2]! / 1000)
      .applyMatrix4(root().matrix)
      .project(camera);
  };
  it.each(WEAPONS.map((w, i) => [w.id, i] as const))(
    '%s puts both sight points on the screen centre when aimed',
    (id, slot) => {
      const spec = WEAPON_SPECS[id]!;
      for (const aspect of [4 / 3, 16 / 10, 16 / 9, 21 / 9, 32 / 9])
        for (const fov of [40, profileOf(id).aimFov, 58, 75]) {
          rig.aspect = aspect;
          play(slot, 'aim', 1);
          for (const point of [spec.rear, spec.front]) {
            const p = project(point, fov, aspect);
            expect(Math.hypot(p.x, p.y)).toBeLessThan(1e-6);
          }
        }
      rig.aspect = 16 / 9;
    },
  );
  it('stays centred while aiming in a slide and on a wall', () => {
    const p = aimPose(WEAPON_SPECS.riveter!, 0.2);
    expect(p.position.x).toBeCloseTo(0);
    for (const spec of Object.values(WEAPON_SPECS))
      expect(spec.rear[0]).toBe(spec.front[0]);
  });
});
describe('arms', () => {
  it('reach every target without stretching, and never jump', () => {
    const hand = handPose(),
      s = armSolution(),
      shoulder = new THREE.Vector3(0.2, -0.3, 0.1),
      hint = new THREE.Vector3(0.55, -0.8, 0.2).normalize(),
      last = new THREE.Vector3();
    for (let i = 0; i <= 2000; i++) {
      const t = i / 2000;
      hand.position.set(
        0.35 * Math.sin(t * 9),
        -0.3 + 0.35 * Math.cos(t * 7),
        -0.1 - 0.7 * t,
      );
      hand.quaternion.setFromEuler(
        new THREE.Euler(0.4 * Math.sin(t * 5), 0.5 * Math.cos(t * 4), t),
      );
      solveArm(shoulder, hand, hint, s);
      expect(s.shoulder.distanceTo(s.elbow)).toBeCloseTo(UPPER_ARM, 6);
      expect(s.elbow.distanceTo(hand.position)).toBeCloseTo(FOREARM, 6);
      expect(s.shoulder.distanceTo(hand.position)).toBeLessThanOrEqual(
        MAX_REACH + 1e-9,
      );
      if (i) expect(s.elbow.distanceTo(last)).toBeLessThan(0.03);
      last.copy(s.elbow);
    }
  });
  it('fingers close on every grip without sinking into the weapon', () => {
    for (const spec of Object.values(WEAPON_SPECS)) {
      // Millimetres into a padded glove, which would give at least that much.
      expect(solveGrip(spec.right, 1).penetration).toBeLessThan(0.003);
      for (const g of [spec.support, spec.load, spec.rack])
        if (g) expect(solveGrip(g, -1).penetration).toBeLessThan(0.003);
    }
  });
  it('wrists stay believable and hands keep their grip through every script', () => {
    for (const slot of [0, 1, 2])
      for (const name of [
        'idle',
        'sprint',
        'reload',
        'empty',
        'switch',
        'fire',
      ]) {
        let worst = 0;
        play(slot, name, 2.6, (_run, r) => {
          for (const arm of [r.arms.right, r.arms.left])
            worst = Math.max(worst, wristBend(arm.solution, arm.hand));
        });
        expect(worst, `${WEAPONS[slot]!.id} ${name}`).toBeLessThan(1.25);
      }
  });
});
describe('layers', () => {
  it('look the same at 30 and 240 frames per second', () => {
    for (const name of ['reload', 'fire', 'slide', 'jump', 'turn']) {
      const at: THREE.Vector3[] = [];
      for (const perTick of [1, 4]) {
        play(1, name, 0.7, () => {}, perTick);
        at.push(root().position.clone());
      }
      expect(at[0]!.distanceTo(at[1]!), name).toBeLessThan(0.004);
    }
  });
  it('bring a sprinting weapon up on the very frame it fires', () => {
    play(1, 'sprint', 0.9);
    const lowered = root().rotation.y;
    let fired: number | undefined;
    play(1, 'sprintfire', 0.64, (run, r) => {
      if (run.entity.combat!.shots && fired === undefined)
        fired = r.active!.model.root.rotation.y;
    });
    expect(lowered).toBeGreaterThan(0.4);
    expect(fired).toBeLessThan(0.15);
  });
  it('move in small steps through reloads, cancels and interruptions', () => {
    for (const slot of [0, 1, 2])
      for (const name of ['reload', 'empty', 'interrupt', 'aimreload']) {
        const last = new THREE.Vector3(),
          hand = new THREE.Vector3();
        let first = true;
        play(slot, name, 3, (run, r) => {
          const p = r.active!.model.root.position,
            h = r.arms.left.hand.position,
            shot = run.entity.combat!.shots > 0;
          if (!first && !shot) {
            expect(
              p.distanceTo(last),
              `${slot} ${name} ${run.time}`,
            ).toBeLessThan(0.03);
            expect(
              h.distanceTo(hand),
              `${slot} ${name} ${run.time}`,
            ).toBeLessThan(0.075);
          }
          first = false;
          last.copy(p);
          hand.copy(h);
        });
      }
  });
  it("the pump works for its own shot, never for another weapon's cooldown", () => {
    const { model } = rig.held[2]!,
      pumped = (owner: number) => {
        let most = 0;
        play(2, 'fire', 1.2, (run, r) => {
          run.entity.combat!.cooldownSlot = owner;
          most = Math.max(
            most,
            r.active!.model.parts.action!.position.distanceTo(
              model.home.action!,
            ),
          );
        });
        return most;
      };
    expect(pumped(2)).toBeGreaterThan(0.05);
    expect(pumped(0)).toBeLessThan(0.002);
  });
  it('show the magazine home before a reload, gone in the middle, home after', () => {
    for (const slot of [0, 1]) {
      const { model } = rig.held[slot]!,
        home = model.home.magazine!,
        w = WEAPONS[slot]!;
      play(slot, 'reload', 4, (run) => {
        const { combat } = run.entity,
          away = model.parts.magazine!.position.distanceTo(home),
          t = combat!.reload ? 1 - combat!.reload / combat!.reloadTotal : -1;
        if (combat!.reloadKind === RELOAD_KIND.none)
          expect(away).toBeLessThan(1e-9);
        if (t > w.reloadMarks.out + 0.12 && t < w.reloadMarks.in - 0.12)
          expect(away).toBeGreaterThan(0.08);
        if (t > w.reloadMarks.in + 0.03) expect(away).toBeLessThan(0.002);
      });
    }
  });
  it('a cancelled reload leaves the next weapon in its normal pose', () => {
    play(1, 'cancel', 2.5);
    const settled = root().position.clone();
    play(2, 'idle', 2.5);
    expect(settled.distanceTo(root().position)).toBeLessThan(0.004);
  });
});
describe('budgets', () => {
  it('the arms of other players face outwards', () => {
    const p = armGeometry().getAttribute('position'),
      [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()) as THREE.Vector3[];
    let volume = 0;
    for (let i = 0; i < p.count; i += 3) {
      a!.fromBufferAttribute(p, i);
      b!.fromBufferAttribute(p, i + 1);
      c!.fromBufferAttribute(p, i + 2);
      volume += a!.dot(b!.cross(c!)) / 6;
    }
    expect(volume).toBeGreaterThan(0);
  });
  it('first person 6k to 14k triangles, remote under 1,500', () => {
    for (const id of ['kestrel', 'riveter', 'breaker']) {
      const full = countTriangles(buildWeapon(id, material).root),
        far = remoteWeaponGeometry(id).getAttribute('position').count / 3;
      expect(full).toBeGreaterThan(6000);
      expect(full).toBeLessThan(14000);
      expect(far).toBeLessThan(1500);
    }
  });
});
