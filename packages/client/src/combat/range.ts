import * as THREE from 'three';
import {
  COMBAT,
  STATUS,
  type CombatEvent,
  type CombatRules,
  type Entity,
  type HitZone,
} from '@leviathan/shared';
import {
  RANGE_BOARDS,
  RANGE_BOARD_DISTANCE,
  RANGE_STATIONS,
  type RangeStation,
} from '../../../shared/src/firing-range';
import type { DevPanel } from '../dev-panel';
import type { InputReader } from '../input';
import type { CombatClient } from './index';
import { RangeTargets } from './range-targets';
type Board = keyof typeof RANGE_BOARDS;
interface Mark {
  x: number;
  y: number;
}
const DEG = Math.PI / 180,
  PIXELS = 96,
  MAX_MARKS = 240,
  ZONES: HitZone[] = ['head', 'torso', 'arms', 'legs'];
/** A flat board that records accepted shots in order, with a ruler in degrees. */
class MarkBoard {
  readonly marks: Mark[] = [];
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private context: CanvasRenderingContext2D;
  private texture: THREE.CanvasTexture;
  constructor(private kind: Board) {
    const { w, h, centre } = RANGE_BOARDS[kind];
    const canvas = document.createElement('canvas');
    canvas.width = w * PIXELS;
    canvas.height = h * PIXELS;
    this.context = canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: this.texture, color: '#9a9a96' }),
    );
    this.mesh.position.set(centre.x, centre.y, centre.z + 0.015);
    this.draw();
  }
  /** Records a world point if it lies on this board. */
  add(p: { x: number; y: number; z: number }) {
    const { w, h, centre } = RANGE_BOARDS[this.kind];
    const x = p.x - centre.x,
      y = p.y - centre.y;
    if (
      Math.abs(p.z - centre.z) > 0.05 ||
      Math.abs(x) > w / 2 ||
      Math.abs(y) > h / 2
    )
      return false;
    this.marks.push({ x, y });
    if (this.marks.length > MAX_MARKS) this.marks.shift();
    return true;
  }
  clear() {
    this.marks.length = 0;
    this.draw();
  }
  draw() {
    const c = this.context,
      { w, h, centre } = RANGE_BOARDS[this.kind],
      W = w * PIXELS,
      H = h * PIXELS,
      at = (m: Mark) => [W / 2 + m.x * PIXELS, H / 2 - m.y * PIXELS] as const;
    c.fillStyle = '#c8c9c2';
    c.fillRect(0, 0, W, H);
    // One line per degree seen from the station, around eye height.
    const eye = 1.65 - centre.y;
    c.font = '15px "IBM Plex Mono", monospace';
    for (let d = -45; d <= 45; d++) {
      const off = Math.tan(d * DEG) * RANGE_BOARD_DISTANCE;
      c.strokeStyle = d % 5 ? 'rgba(40,50,56,0.18)' : 'rgba(40,50,56,0.6)';
      c.lineWidth = d === 0 ? 3 : 1;
      c.fillStyle = '#28323a';
      const [x] = at({ x: off, y: 0 }),
        [, y] = at({ x: 0, y: eye + off });
      c.beginPath();
      if (Math.abs(off) < w / 2) {
        c.moveTo(x, 0);
        c.lineTo(x, H);
        if (d % 5 === 0 && d) c.fillText(`${d}°`, x + 4, H - 8);
      }
      if (y > 0 && y < H) {
        c.moveTo(0, y);
        c.lineTo(W, y);
        if (d % 5 === 0 && d) c.fillText(`${d}°`, 6, y - 5);
      }
      c.stroke();
    }
    if (this.kind === 'recoil' && this.marks.length > 1) {
      c.strokeStyle = 'rgba(150,60,40,0.7)';
      c.lineWidth = 2;
      c.beginPath();
      for (const m of this.marks) c.lineTo(...at(m));
      c.stroke();
    }
    this.marks.forEach((m, i) => {
      const [x, y] = at(m);
      c.fillStyle = i === this.marks.length - 1 ? '#c23a22' : '#12181c';
      c.beginPath();
      c.arc(x, y, 5, 0, Math.PI * 2);
      c.fill();
      if (this.kind === 'recoil' && (i < 10 || i % 5 === 4))
        c.fillText(String(i + 1), x + 8, y + 5);
    });
    c.fillStyle = '#28323a';
    c.font = '20px "IBM Plex Mono", monospace';
    c.fillText(
      `${this.kind.toUpperCase()} // ${RANGE_BOARD_DISTANCE} M  ${this.caption()}`,
      14,
      28,
    );
    this.texture.needsUpdate = true;
  }
  /** Extent and mean radius of the group, seen from the station. */
  group() {
    if (!this.marks.length) return null;
    const xs = this.marks.map((m) => m.x),
      ys = this.marks.map((m) => m.y),
      mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length,
      mx = mean(xs),
      my = mean(ys),
      degrees = (m: number) => Math.atan(m / RANGE_BOARD_DISTANCE) / DEG;
    return {
      count: this.marks.length,
      width: degrees(Math.max(...xs) - Math.min(...xs)),
      height: degrees(Math.max(...ys) - Math.min(...ys)),
      radius: degrees(
        mean(this.marks.map((m) => Math.hypot(m.x - mx, m.y - my))),
      ),
    };
  }
  caption() {
    const g = this.group();
    return g
      ? `${g.count} HITS  W ${g.width.toFixed(1)}°  H ${g.height.toFixed(1)}°  MEAN R ${g.radius.toFixed(2)}°`
      : 'NO HITS';
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.texture.dispose();
  }
}
const HELP: Record<RangeStation['kind'], string> = {
  weapon: 'E // TAKE',
  ammo: 'WALK OVER THE CRATE',
  timing: 'E // RESET MEASUREMENTS',
  recoil: 'E // CLEAR BOARD',
  spread: 'E // CLEAR BOARD',
  surfaces: 'E // CLEAR MARKS',
  cover: 'E // RESET TARGETS',
};
/** Client half of the firing range: pads, boards, mechanical targets, measurements. */
export class RangeClient {
  private boards = {
    recoil: new MarkBoard('recoil'),
    spread: new MarkBoard('spread'),
  };
  private targets = new RangeTargets();
  private panel = document.createElement('aside');
  private table = document.createElement('pre');
  private prompt = document.createElement('p');
  private station?: RangeStation;
  private due = 0;
  private shots = 0;
  constructor(
    scene: THREE.Scene,
    private combat: CombatClient,
    private dev: DevPanel,
    private input: InputReader,
  ) {
    for (const b of Object.values(this.boards)) scene.add(b.mesh);
    const title = document.createElement('strong');
    title.textContent = 'RANGE // MEASURED';
    this.panel.id = 'range-panel';
    this.panel.append(title, this.table, this.prompt);
    document.body.append(this.panel);
    input.onInteract = () => this.interact();
  }
  events(events: CombatEvent[], localId: string) {
    const changed = new Set<MarkBoard>();
    for (const e of events) {
      if (e.t !== 'shot' || e.shooter !== localId) continue;
      e.ends.forEach((end, i) => {
        if (!e.flesh[i])
          for (const b of Object.values(this.boards))
            if (b.add(end)) changed.add(b);
      });
    }
    for (const b of changed) b.draw();
  }
  /** Dress a target's avatar as a mechanical range target. */
  target(e: Entity, avatar: THREE.Group) {
    if (e.type === 'robot') this.targets.dress(e, avatar);
  }
  private interact() {
    const s = this.station;
    if (!s) return;
    switch (s.kind) {
      case 'weapon': {
        const slot = RANGE_STATIONS.filter((x) => x.kind === 'weapon').indexOf(
          s,
        );
        this.dev.command('give-weapon', { weapon: slot });
        this.input.owned |= 1 << slot;
        this.input.selectSlot(slot);
        this.combat.shooting.reset(this.shots);
        break;
      }
      case 'timing':
        this.combat.shooting.reset(this.shots);
        break;
      case 'recoil':
      case 'spread':
        this.boards[s.kind].clear();
        this.combat.clearDecals();
        break;
      case 'surfaces':
        this.combat.clearDecals();
        break;
      case 'cover':
        this.dev.command('reset-targets');
        break;
      case 'ammo':
        break;
    }
  }
  frame(now: number, local: Entity | undefined, rules: CombatRules) {
    const p = local?.position;
    this.shots = local?.combat?.shots ?? 0;
    this.panel.hidden = !local || !!((local.status ?? 0) & STATUS.dead);
    if (!p || now < this.due) return;
    this.due = now + 100;
    this.station = RANGE_STATIONS.find(
      (s) => Math.hypot(p.x - s.position.x, p.z - s.position.z) <= s.radius,
    );
    this.prompt.textContent = this.station
      ? `${this.station.label} // ${HELP[this.station.kind]}`
      : '';
    this.table.textContent = this.text(local, rules);
  }
  private text(local: Entity, rules: CombatRules) {
    const s = this.combat.shooting,
      w = rules.table[local.combat?.slot ?? 0]!,
      value = (v: number | undefined, unit: string, digits: number) =>
        v === undefined ? '—' : `${v.toFixed(digits)}${unit}`,
      row = (label: string, v: string, data = '') =>
        label.padEnd(12) + v.padStart(9) + data.padStart(10),
      total = Math.max(1, s.hits);
    return [
      row(w.name, 'MEASURED', 'DATA'),
      row('FIRE RATE', value(s.rpm, '', 0), `${w.rpm}`),
      row(
        'RELOAD',
        value(s.reload, ' S', 2),
        w.reloadPerRound
          ? `${w.reloadPerRound}/RD`
          : `${w.reloadTime}-${w.reloadEmpty}`,
      ),
      row('SWITCH', value(s.swap, ' S', 2), `EQ ${w.drawTime}`),
      row('AIM', value(s.aim, ' S', 2), `${w.adsTime}`),
      row(
        'DMG / HIT',
        value(s.damagePerShot, '', 1),
        w.pellets > 1 ? `${w.pellets}x${w.damage}` : `${w.damage}`,
      ),
      row(
        'DPS',
        value(s.dps, '', 0),
        `${Math.round((w.damage * w.pellets * w.rpm) / 60)}`,
      ),
      row(
        'ACCURACY',
        value(s.accuracy && s.accuracy * 100, ' %', 0),
        `${s.pelletHits}/${s.pellets}`,
      ),
      ZONES.map(
        (z) =>
          `${z.toUpperCase()} ${Math.round((100 * (s.zones[z] ?? 0)) / total)}%`,
      ).join(' '),
      `RECOIL ${this.boards.recoil.caption()}`,
      `SPREAD ${this.boards.spread.caption()}`,
    ].join('\n');
  }
  stats() {
    return {
      station: this.station?.id,
      recoil: this.boards.recoil.group(),
      spread: this.boards.spread.group(),
      targets: this.targets.count,
      targetHealth: COMBAT.dummyHealth,
    };
  }
  dispose() {
    for (const b of Object.values(this.boards)) b.dispose();
    this.targets.dispose();
    this.panel.remove();
    this.input.onInteract = undefined;
  }
}
