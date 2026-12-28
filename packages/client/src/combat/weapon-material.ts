import * as THREE from 'three';
import { lighting } from '../world-lighting';
/** One physically based material for every weapon and glove. Colour, metalness,
 * roughness and wear come from the vertices; chips, scratches, grime and cloth
 * grain from the world's own noise texture; stencils and engravings from a small
 * canvas atlas. Two programs in all: rigid parts and skinned gloves. */
const W = 1024,
  H = 256;
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const PALE = '#c4cac8',
  AMBER = '#b98a3a',
  RED = '#9a4a38';
const text =
  (value: string, color: string, weight = 600, engraved = false): Draw =>
  (g, w, h) => {
    g.font = `${weight} ${h * 0.86}px "IBM Plex Mono", monospace`;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    const squeeze = Math.min(1, (w * 0.96) / g.measureText(value).width);
    g.translate(w / 2, h * 0.54);
    g.scale(squeeze, 1);
    if (engraved) {
      // A lit lower lip makes the cut read as depth.
      g.fillStyle = 'rgba(200,206,206,.55)';
      g.fillText(value, 0, 1.6);
      g.fillStyle = 'rgba(12,14,15,.92)';
    } else g.fillStyle = color;
    g.fillText(value, 0, 0);
  };
const stripes =
  (color: string): Draw =>
  (g, w, h) => {
    g.fillStyle = color;
    for (let x = -h; x < w; x += h * 0.9) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + h, 0);
      g.lineTo(x + h * 1.45, 0);
      g.lineTo(x + h * 0.45, h);
      g.fill();
    }
  };
const arrow =
  (color: string): Draw =>
  (g, w, h) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w * 0.45, 0);
    g.lineTo(w * 0.45, h * 0.3);
    g.lineTo(w, h * 0.3);
    g.lineTo(w, h * 0.7);
    g.lineTo(w * 0.45, h * 0.7);
    g.lineTo(w * 0.45, h);
    g.fill();
  };
const gauge: Draw = (g, w, h) => {
  g.fillStyle = PALE;
  for (let i = 0; i <= 10; i++)
    g.fillRect((i * (w - 3)) / 10, 0, 3, i % 5 ? h * 0.45 : h);
};
const solid =
  (color: string): Draw =>
  (g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
  };
/** Fictional markings: makers, serials, warnings. Sizes in atlas pixels. */
const SHEET = {
  kestrel: [330, 40, text('KESTREL-9', PALE, 700, true)],
  kestrelSerial: [330, 26, text('KA 71-0917  C1', PALE, 500, true)],
  riveter: [360, 48, text('RIVETER-30', PALE, 700)],
  riveterSerial: [360, 26, text('KAINOS WKS 30/4417', PALE, 500, true)],
  breaker: [330, 48, text('BREAKER-8', PALE, 700)],
  breakerSerial: [330, 26, text('SER 08-2260 LOT 4', PALE, 500, true)],
  service: [250, 26, text('SERVICE 09 / 14', PALE, 500)],
  safe: [90, 26, text('SAFE', PALE, 700)],
  fire: [90, 26, text('FIRE', RED, 700)],
  gauge30: [250, 24, gauge],
  thirty: [60, 36, text('30', PALE, 700)],
  nine: [60, 36, text('09', PALE, 700)],
  eight: [60, 36, text('08', PALE, 700)],
  bay: [120, 40, text('BAY 3', PALE, 600)],
  hazard: [240, 28, stripes(AMBER)],
  arrow: [70, 30, arrow(PALE)],
  amber: [16, 16, solid(AMBER)],
  pale: [16, 16, solid('#e4e8e2')],
  caution: [250, 26, text('KEEP CLEAR OF ACTION', AMBER, 600)],
  glove: [150, 34, text('KNS-4', PALE, 600)],
} satisfies Record<string, [number, number, Draw]>;
export type MarkKey = keyof typeof SHEET;
export interface Mark {
  w: number;
  h: number;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  x: number;
  y: number;
}
/** Shelf-packed once; geometry only needs the rectangles, so it builds in Node. */
export const MARKS = (() => {
  const out = {} as Record<MarkKey, Mark>;
  let x = 8,
    y = 8,
    row = 0;
  for (const [key, [w, h]] of Object.entries(SHEET) as [
    MarkKey,
    [number, number, Draw],
  ][]) {
    if (x + w + 8 > W) {
      x = 8;
      y += row + 8;
      row = 0;
    }
    out[key] = {
      w,
      h,
      x,
      y,
      u0: x / W,
      u1: (x + w) / W,
      v1: 1 - y / H,
      v0: 1 - (y + h) / H,
    };
    x += w + 8;
    row = Math.max(row, h);
  }
  if (y + row > H) throw new Error('Marking atlas is full');
  return out;
})();
function markTexture() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  for (const key of Object.keys(SHEET) as MarkKey[]) {
    const m = MARKS[key];
    g.save();
    g.translate(m.x, m.y);
    g.beginPath();
    g.rect(0, 0, m.w, m.h);
    g.clip();
    SHEET[key][2](g, m.w, m.h);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const VERTEX_HEAD = /* glsl */ `
attribute vec4 surf; attribute vec2 uv1;
varying vec4 vSurf; varying vec2 vGrain; varying vec2 vMark;`;
const FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D uNoise, uMarks; uniform float uGrime;
varying vec4 vSurf; varying vec2 vGrain; varying vec2 vMark;
float wMetal, wRough, wHeight;`;
/** Order matters: base tint, chipped edges and scratches, stencil (worn by the
 * same mask), then grime on top of everything. */
const SURFACE = /* glsl */ `
{
  // Leather grain is finer than metal grime; woven cloth is flagged by "metal".
  float woven = step(0.83, vSurf.w) * step(0.5, vSurf.x);
  vec4 a = texture2D(uNoise, vGrain * mix(1.7, 5.3, step(0.83, vSurf.w))), b = texture2D(uNoise, vec2(vGrain.x * 0.45, vGrain.y * 6.0) + 0.31);
  float kind = vSurf.w * 3.0, cloth = step(2.5, kind), poly = step(1.5, kind) - cloth, paint = step(0.5, kind) - step(1.5, kind), steel = 1.0 - step(0.5, kind);
  wMetal = vSurf.x * (1.0 - cloth); wRough = vSurf.y;
  float chip = a.g * 0.62 + a.a * 0.2 + b.g * 0.3;
  float edge = vSurf.z * smoothstep(0.38, 0.6, chip + 0.1);
  float scratch = smoothstep(0.70, 0.80, b.g + (a.a - 0.5) * 0.12) * (0.55 * paint + 0.35 * steel + 0.2 * poly);
  float flake = paint * smoothstep(0.80, 0.86, a.g * 0.8 + a.a * 0.12 + a.r * 0.18);
  float bare = max(max(edge, scratch * 0.7), flake);
  vec3 base = diffuseColor.rgb;
  // Broad fading, handling polish and heat tint keep large faces from looking flat.
  base *= 0.80 + 0.40 * a.r;
  base = mix(base, base * vec3(1.10, 1.0, 0.88), (a.g - 0.4) * 0.8);
  vec4 ink = texture2D(uMarks, vMark);
  base = mix(base, ink.rgb, ink.a * (1.0 - 0.8 * bare) * (0.72 + 0.28 * a.g));
  wMetal *= 1.0 - ink.a * 0.8;
  vec3 worn = mix(vec3(0.47, 0.48, 0.48), base * 1.9 + 0.05, poly + cloth);
  base = mix(base, worn, bare * mix(1.0, 0.55, poly + cloth));
  wMetal = mix(wMetal, 0.9, bare * (paint + steel));
  wRough = mix(wRough + (a.g - 0.5) * 0.22, 0.34, bare * (paint + steel));
  // Oil and soot collect in broad patches; rust only where paint has gone.
  float grime = smoothstep(0.52, 0.86, a.r * 0.75 + a.b * 0.1 + b.r * 0.25) * uGrime;
  base *= mix(vec3(1.0), vec3(0.50, 0.46, 0.41), grime * (1.0 - 0.6 * bare));
  wRough = mix(wRough, 0.42 + 0.3 * cloth, grime * 0.5 * (1.0 - cloth));
  base = mix(base, vec3(0.16, 0.085, 0.045), paint * smoothstep(0.35, 0.9, flake) * step(0.62, a.r) * 0.55);
  vec2 thread = vGrain * 620.0;
  float fade = 1.0 - smoothstep(0.8, 2.4, max(fwidth(thread.x), fwidth(thread.y)));
  float weave = sin(thread.x) * sin(thread.y) * fade;
  float grain = mix(a.b, 0.75 + 0.25 * weave, woven);
  wHeight = cloth * mix(a.b * 0.00022 + a.g * 0.0004, weave * 0.00012 + b.r * 0.0016, woven) + poly * a.a * 0.0001;
  base *= 1.0 - cloth * 0.28 * (1.0 - grain) - cloth * 0.18 * smoothstep(0.45, 0.8, b.r);
  diffuseColor.rgb = base;
}`;
/** Bump from screen-space derivatives: no tangents, no extra taps. */
const BUMP = /* glsl */ `
#include <normal_fragment_maps>
{
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
  float det = dot(px, r1);
  vec3 grad = sign(det) * (dFdx(wHeight) * r1 + dFdy(wHeight) * r2);
  vec3 bumped = abs(det) * normal - grad;
  if (dot(bumped, bumped) > 0.0) normal = normalize(mix(normal, normalize(bumped), 0.8));
}`;
let shared: THREE.MeshStandardMaterial | undefined;
export const weaponUniforms = {
  uNoise: lighting.uNoise,
  uMarks: { value: null as THREE.Texture | null },
  uGrime: { value: 1 },
};
export function weaponMaterial() {
  if (shared) return shared;
  weaponUniforms.uMarks.value = markTexture();
  shared = createWeaponMaterial();
  return shared;
}
/** A separate instance for the gallery (wireframe) and exports. */
export function createWeaponMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  m.toneMapped = false;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, weaponUniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>' + VERTEX_HEAD)
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSurf = surf; vGrain = uv; vMark = uv1;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + FRAGMENT_HEAD)
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>' + SURFACE,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = clamp(wRough, 0.12, 1.0);',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        'float metalnessFactor = clamp(wMetal, 0.0, 1.0);',
      )
      .replace('#include <normal_fragment_maps>', BUMP);
  };
  m.customProgramCacheKey = () => 'weapon-surface';
  return m;
}
