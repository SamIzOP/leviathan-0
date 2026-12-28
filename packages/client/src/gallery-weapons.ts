import * as T from 'three';
import { WEAPONS } from '@leviathan/shared';
import { PART_NAMES } from './combat/weapon-parts';
import { countTriangles, remoteWeaponGeometry } from './combat/weapon-models';
import { ScenarioRun, TICK, scenarioNames } from './combat/weapon-scenarios';
import { Viewmodel } from './combat/viewmodel';
import { weaponMaterial } from './combat/weapon-material';
/** Weapon section of the developer gallery: the game's own first-person rig, played
 * from scripted inputs and seen from outside or through the player's eyes. */
const VIEWS = ['FINISHED', 'CLAY', 'BASE COLOUR', 'NORMALS'] as const;
const EYE = 1.65;
export class WeaponGallery {
  panel = document.createElement('div');
  stage = new T.Group();
  active = false;
  private vm = new Viewmodel();
  private weapon = select(
    'Weapon',
    WEAPONS.map((w) => w.name),
  );
  private script = select('Weapon animation', scenarioNames);
  private view = select('Weapon material view', VIEWS);
  private time = range('Animation time');
  private play = check('Play animation', true);
  private first = check('First-person preview');
  private far = check('Remote model');
  private arms = check('Show arms', true);
  private tree = document.createElement('div');
  private readout = document.createElement('pre');
  private remote = new T.Mesh<T.BufferGeometry, T.Material>(
    new T.BufferGeometry(),
    weaponMaterial(),
  );
  private views: Record<(typeof VIEWS)[number], T.Material> = {
    FINISHED: weaponMaterial(),
    CLAY: new T.MeshStandardMaterial({ color: '#9aa1a3', roughness: 0.8 }),
    'BASE COLOUR': new T.MeshBasicMaterial({ vertexColors: true }),
    NORMALS: new T.MeshNormalMaterial(),
  };
  private hidden = new Set<string>();
  private run?: ScenarioRun;
  constructor() {
    this.readout.className = 'forge-readout';
    const row = (label: string, input: HTMLElement) => {
      const l = document.createElement('label');
      l.textContent = label;
      l.append(input);
      return l;
    };
    this.panel.append(
      this.weapon,
      this.script,
      this.view,
      this.time,
      row('PLAY', this.play),
      row('FIRST PERSON', this.first),
      row('REMOTE MODEL', this.far),
      row('ARMS', this.arms),
      this.tree,
      this.readout,
    );
    this.panel.hidden = this.stage.visible = false;
    this.remote.position.set(0, EYE - 0.15, -0.4);
    this.stage.add(this.remote);
    // Links open one pose: ?gallery=1&weapon=riveter&animation=reload&time=0.8&fp=1
    const q = new URLSearchParams(location.search),
      asked = WEAPONS.findIndex((w) => w.id === q.get('weapon'));
    if (asked >= 0) this.weapon.selectedIndex = asked;
    const name = q.get('animation');
    if (name && scenarioNames.includes(name)) this.script.value = name;
    this.first.checked = q.get('fp') === '1';
    if (q.has('time')) this.play.checked = false;
    this.weapon.onchange = () => {
      this.hidden.clear();
      this.restart();
    };
    this.script.onchange = () => this.restart();
    this.time.oninput = () => {
      this.play.checked = false;
      this.seek(Number(this.time.value));
    };
    for (const o of [this.view, this.first, this.far, this.arms])
      o.onchange = () => this.refresh();
    this.restart();
    if (q.has('time')) this.seek(Number(q.get('time')) || 0);
  }
  private get slot() {
    return this.weapon.selectedIndex;
  }
  private restart() {
    this.run = new ScenarioRun(this.slot, this.script.value);
    this.time.max = String(ScenarioRun.length(this.script.value, this.slot));
    this.vm.reset();
    this.advance();
    this.refresh();
  }
  /** Pose at one moment: always replayed from the start, so it is repeatable. */
  private seek(t: number) {
    this.restart();
    while (this.run!.time < t) this.advance();
    this.time.value = String(t);
  }
  private advance() {
    const run = this.run!,
      step = run.step(),
      now = run.time * 1000;
    for (const s of step.shots) this.vm.fire(s.weapon, run.ads, s.seq, now);
    for (const cue of step.cues) this.vm.cue(cue, now);
    this.vm.update({
      dt: TICK,
      now,
      local: run.entity,
      rules: run.rules,
      ads: run.aim(TICK),
      look: run.look,
      dead: false,
    });
  }
  /** Apply the view options and list the parts. */
  private refresh() {
    const { rig } = this.vm,
      model = rig.held[this.slot]!.model,
      fp = this.first.checked;
    if (fp) this.vm.scene.add(rig.group);
    else this.stage.add(rig.group);
    rig.group.position.y = fp ? 0 : EYE;
    this.remote.visible = this.far.checked && !fp;
    rig.group.visible = !this.remote.visible;
    this.remote.geometry.dispose();
    this.remote.geometry = remoteWeaponGeometry(model.spec.id);
    const material = this.views[this.view.value as (typeof VIEWS)[number]];
    this.remote.material = material;
    for (const root of [rig.group, model.root])
      root.traverse((o) => {
        if (
          o instanceof T.Mesh &&
          !(o.material instanceof T.MeshBasicMaterial && o.material.map)
        )
          o.material = material;
      });
    rig.arms.right.mesh.visible = rig.arms.left.mesh.visible =
      this.arms.checked;
    this.tree.replaceChildren(
      ...PART_NAMES.filter((n) => model.parts[n]).map((name) => {
        const part = model.parts[name]!,
          l = document.createElement('label'),
          box = check(`Part ${name}`, !this.hidden.has(name));
        l.textContent = `${name.toUpperCase()} / ${countTriangles(part).toLocaleString()}`;
        for (const o of part.children) o.visible = box.checked;
        box.onchange = () => {
          if (box.checked) this.hidden.delete(name);
          else this.hidden.add(name);
          for (const o of part.children) o.visible = box.checked;
        };
        l.append(box);
        return l;
      }),
    );
    const size = new T.Box3()
      .setFromObject(model.root)
      .getSize(new T.Vector3());
    this.readout.textContent = `${countTriangles(model.root).toLocaleString()} WEAPON / ${(this.vm.triangles() - countTriangles(model.root)).toLocaleString()} ARMS\n${countTriangles(this.remote).toLocaleString()} REMOTE\n${size.z.toFixed(2)} M DEEP AS POSED\nMUZZLE ${model.spec.muzzle.join(' ')} MM`;
    Reflect.set(window, 'weaponGallery', {
      ready: true,
      id: model.spec.id,
      triangles: countTriangles(model.root),
      remote: countTriangles(this.remote),
    });
  }
  set(on: boolean) {
    this.active = this.stage.visible = on;
    this.panel.hidden = !on;
  }
  wireframe(on: boolean) {
    for (const m of Object.values(this.views))
      (m as T.MeshStandardMaterial).wireframe = on;
  }
  /** Advance by whole ticks and loop. */
  private owed = 0;
  frame(dt: number) {
    if (!this.active || !this.play.checked) return;
    this.owed = Math.min(0.1, this.owed + dt);
    while (this.owed >= TICK) {
      this.owed -= TICK;
      this.advance();
      if (this.run!.time > Number(this.time.max)) this.restart();
    }
    this.time.value = String(this.run!.time);
  }
  get firstPerson() {
    return this.active && this.first.checked;
  }
  overlay(renderer: T.WebGLRenderer, environment: T.Texture | null) {
    if (this.firstPerson) this.vm.render(renderer, environment);
  }
}
function select(label: string, options: readonly string[]) {
  const s = document.createElement('select');
  s.setAttribute('aria-label', label);
  for (const o of options) s.add(new Option(o.toUpperCase(), o));
  return s;
}
function check(label: string, on = false) {
  const i = document.createElement('input');
  i.type = 'checkbox';
  i.checked = on;
  i.setAttribute('aria-label', label);
  return i;
}
function range(label: string) {
  const i = document.createElement('input');
  i.type = 'range';
  i.min = '0';
  i.step = String(TICK);
  i.style.width = '100%';
  i.setAttribute('aria-label', label);
  return i;
}
