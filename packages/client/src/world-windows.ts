import * as T from 'three';
import { surface } from './surface-shader';
/** How a pane is drawn:
 * - room: interior-mapped, only where nothing enterable lies behind the wall;
 * - sash: the same with factory glazing bars and workshop contents;
 * - frosted: opaque dirty glass on buildings the player can really enter;
 * - daylit: the inner face of that glass, lit from outside;
 * - plain: vehicle and cabin glass. */
export type WindowMode = 'room' | 'sash' | 'frosted' | 'daylit' | 'plain';
const MODES: WindowMode[] = ['room', 'sash', 'frosted', 'daylit', 'plain'];
const PARS = /* glsl */ `
uniform float uMode;
`;
export const FURNITURE = /* glsl */ `
float boxMask(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return 1.0 - smoothstep(-0.015, 0.015, max(d.x, d.y)); }
/** Flat silhouettes on a plane inside the room: rough furniture and plant. */
float furniture(vec2 p, float type, float h, float floorY) {
  float y = p.y - floorY, m = 0.0;
  if (type < 1.0) { // residential: table, chair, wardrobe
    m = boxMask(vec2(p.x, y), vec2(-0.4 + h * 0.7, 0.72), vec2(0.6, 0.05)) + boxMask(vec2(p.x, y), vec2(-0.85 + h * 0.7, 0.36), vec2(0.04, 0.36)) + boxMask(vec2(p.x, y), vec2(0.1 + h * 0.7, 0.36), vec2(0.04, 0.36));
    m += boxMask(vec2(p.x, y), vec2(1.1 - h * 2.4, 0.95), vec2(0.42, 0.95)) * step(0.35, h);
  } else if (type < 2.0) { // office, control desk with instrument bank
    m = boxMask(vec2(p.x, y), vec2(0.0, 0.42), vec2(1.1, 0.42)) + boxMask(vec2(p.x, y), vec2(h - 0.5, 1.12), vec2(0.34, 0.28));
  } else if (type < 3.0) { // storage: racking with uneven stock
    vec2 q = vec2(p.x * 1.6, y * 1.9), c = floor(q), f = fract(q);
    float stock = step(f.y, 0.25 + 0.6 * hash1(c + h * 17.0)) * step(0.12, f.x) * step(0.2, hash1(c + h * 5.0));
    m = max(stock, max(step(0.93, f.y), step(0.94, f.x))) * step(y, 2.35);
  } else { // workshop: machine body, flywheel, bench
    m = boxMask(vec2(p.x, y), vec2(-0.5 + h, 0.7), vec2(0.45, 0.7)) + (1.0 - smoothstep(0.42, 0.45, length(vec2(p.x + 0.1 - h * 0.6, y - 1.15)))) + boxMask(vec2(p.x, y), vec2(0.7, 0.45), vec2(0.7, 0.07));
  }
  return min(m, 1.0);
}
`;
const BODY = /* glsl */ `
float gMask = 0.0, gWetness = 0.0, gWater = 0.0;
{
  bool wx = abs(gN.x) > abs(gN.z);
  vec2 p = vec2(wx ? vLP.z : vLP.x, vLP.y), hs = vec2(wx ? vHS.z : vHS.x, vHS.y);
  vec3 origin = vWP - vLP; // the pane's own centre: one seed per window
  float seed = hash1(floor(vec2(origin.x + origin.z * 1.7, origin.y * 3.1 + origin.z) * 4.0));
  float seed2 = fract(seed * 57.31), seed3 = fract(seed * 193.7);
  float dist = distance(vWP, cameraPosition), aa = max(fwidth(p.x), fwidth(p.y));
  float detail = 1.0 - smoothstep(50.0, 95.0, dist);
  float sash = uMode > 0.5 && uMode < 1.5 ? 1.0 : 0.0;
  vec2 count = uMode > 3.5 ? vec2(1.0) : max(vec2(1.0), floor(hs * 2.0 / (sash > 0.5 || uMode > 1.5 ? vec2(0.62, 0.55) : vec2(0.92, 1.05)) + 0.5));
  vec2 g = (p / hs * 0.5 + 0.5) * count, cell = floor(g), gf = (fract(g) - 0.5) * hs * 2.0 / count, gh = hs / count;
  float bar = min(gh.x - abs(gf.x), gh.y - abs(gf.y)), rim = min(hs.x - abs(p.x), hs.y - abs(p.y));
  float frame = max(1.0 - smoothstep(0.018, 0.018 + aa, bar), 1.0 - smoothstep(0.055, 0.055 + aa, rim));
  float pane = hash1(cell + seed * 91.0);
  vec4 nz = texture2D(uNoise, vec2(p.x, p.y) * 0.21 + seed * 7.0);
  float missing = (uMode < 1.5 ? step(pane, 0.05 + 0.13 * step(0.6, seed2)) : 0.0);
  // Broken panes keep jagged shards around the bars.
  missing *= step(0.03 + 0.17 * abs(sin(atan(gf.y, gf.x) * 4.0 + pane * 40.0)) * nz.g, bar);
  float boarded = uMode < 0.5 ? step(seed3, 0.1) : 0.0;
  float crack = (1.0 - smoothstep(0.0, 0.05, abs(texture2D(uNoise, p * 0.5 + seed * 3.0).b - 0.04))) * step(0.72, pane) * detail;
  float grime = 0.06 + 0.2 * seed2 * seed2 + 0.4 * smoothstep(0.45, 0.85, nz.r) + 0.24 * smoothstep(0.14, 0.0, bar) + 0.16 * smoothstep(0.1, -1.0, p.y / hs.y) + 0.35 * step(0.8, fract(pane * 13.7));
  if (uMode > 1.5 && uMode < 3.5) grime = 0.88;
  grime = clamp(grime + crack * 0.4, 0.0, 0.95) * (1.0 - missing);
  vec3 inside = vec3(0.0);
  float dayOut = gOpenEstimate(gVis);
  if (uMode < 1.5 && uInterior > 0.5 && boarded < 0.5) {
    vec3 v = normalize(vWP - cameraPosition);
    vec3 rd = vec3(wx ? v.z : v.x, v.y, max(-dot(v, gN), 0.02));
    vec3 ro = vec3(p, 0.0);
    float type = floor(sash > 0.5 ? 2.0 + seed2 * 1.99 : seed2 * 3.4);
    float deep = 2.6 + 3.2 * seed3 + sash * 2.0;
    vec2 lo = vec2(-hs.x - 0.35 - seed, -hs.y - 0.85), hi = vec2(hs.x + 0.35 + seed3, hs.y + 0.65);
    vec3 far = vec3(rd.x > 0.0 ? hi.x : lo.x, rd.y > 0.0 ? hi.y : lo.y, deep);
    vec3 t3 = (far - ro) / (abs(rd) + 1e-4) * sign(rd);
    t3 = (far - ro) / vec3(abs(rd.x) < 1e-4 ? 1e-4 : rd.x, abs(rd.y) < 1e-4 ? 1e-4 : rd.y, rd.z);
    float t = min(t3.x, min(t3.y, t3.z));
    vec3 hit = ro + rd * t;
    vec3 paint = mix(vec3(0.36, 0.35, 0.3), mix(vec3(0.24, 0.3, 0.27), vec3(0.3, 0.27, 0.22), seed3), step(0.4, seed));
    vec3 wall = paint; vec2 huv = hit.xy;
    if (t == t3.y) { wall = rd.y > 0.0 ? vec3(0.4) : vec3(0.15, 0.125, 0.1); huv = hit.xz; }
    else if (t == t3.x) { wall = paint * 0.86; huv = hit.zy; }
    else {
      float door = boxMask(hit.xy, vec2(lo.x + 1.0 + seed * 1.2, lo.y + 1.0), vec2(0.42, 1.0));
      wall = mix(wall, vec3(0.05, 0.05, 0.048), door * 0.85);
    }
    vec4 dirt = texture2D(uNoise, huv * 0.19 + seed * 5.0);
    wall *= 0.55 + 0.75 * dirt.r;
    // Fallen plaster and damp on some walls.
    wall = mix(wall, vec3(0.13, 0.1, 0.085), smoothstep(0.62, 0.66, dirt.g) * step(0.45, seed2) * 0.8);
    float corner = min(min(hit.x - lo.x, hi.x - hit.x), min(hit.y - lo.y, hi.y - hit.y));
    float light = 0.11 + 0.78 * exp(-hit.z * 0.42);
    light *= 0.55 + 0.45 * smoothstep(0.0, 0.7, max(corner, step(t3.z, t) * 0.0 + (deep - hit.z) * 0.6));
    inside = wall * light;
    if (uQuality > 0.5 && detail > 0.0) {
      float zf = deep * (0.42 + 0.3 * seed);
      vec3 fp = ro + rd * (zf / rd.z);
      if (zf / rd.z < t) inside = mix(inside, vec3(0.075, 0.07, 0.062) * (0.3 + exp(-zf * 0.5)), furniture(fp.xy, type, seed3, lo.y) * detail);
      if (uQuality > 1.5) {
        float zn = deep * 0.2; vec3 np = ro + rd * (zn / rd.z);
        if (zn / rd.z < t) inside = mix(inside, vec3(0.12, 0.11, 0.095) * 0.7, furniture(np.xy + vec2(seed * 2.0 - 1.0, 0.25), mod(type + 1.0, 4.0), seed2, lo.y) * step(0.45, seed3) * detail);
      }
      // A hanging lamp; very few still work.
      vec3 lp = ro + rd * (deep * 0.36 / rd.z); float lit = step(0.965, seed);
      float shade = boxMask(lp.xy, vec2(seed3 - 0.5, hi.y - 0.62), vec2(0.17, 0.06)) + boxMask(lp.xy, vec2(seed3 - 0.5, hi.y - 0.3), vec2(0.012, 0.3));
      inside = mix(inside, mix(vec3(0.04), vec3(2.6, 1.75, 0.95), lit), min(shade, 1.0) * step(deep * 0.36 / rd.z, t));
      inside += wall * vec3(1.0, 0.64, 0.33) * lit * 0.75 / (0.6 + dot(hit - vec3(seed3 - 0.5, hi.y - 0.7, deep * 0.36), hit - vec3(seed3 - 0.5, hi.y - 0.7, deep * 0.36)));
      // Curtains hang just behind the glass, drawn to different widths.
      if (type < 1.0 && seed3 > 0.3) {
        vec3 cp = ro + rd * (0.14 / rd.z); float open = 0.25 + 0.75 * seed;
        float cloth = smoothstep(open - 0.02, open, abs(cp.x / hs.x + 0.3 * (seed2 - 0.5))) * step(-hs.y * (0.6 + 0.5 * seed2), cp.y);
        inside = mix(inside, vec3(0.30, 0.285, 0.25) * (0.55 + 0.3 * sin(cp.x * 38.0 + seed * 9.0)) * (0.6 + 0.5 * dirt.g), cloth * 0.92);
      }
    } else inside *= 0.8;
    inside *= dayOut;
  } else if (uMode < 1.5) inside = vec3(0.07) * dayOut;
  if (uMode > 1.5 && uMode < 2.5) inside = vec3(0.06, 0.066, 0.068) * dayOut;
  if (uMode > 3.5) inside = vec3(0.045) * dayOut;
  vec3 film = mix(vec3(0.15, 0.15, 0.138), vec3(0.23, 0.24, 0.235), nz.g) * (0.75 + 0.35 * pane);
  vec3 c = film * grime; float rough = mix(0.06, 0.55, grime);
  if (uMode > 2.5 && uMode < 3.5) {
    // Daylight through filthy wired glass, seen from inside.
    float clean = 0.6 + 0.55 * nz.r - 0.35 * step(0.86, pane) - 0.2 * smoothstep(0.2, 0.0, bar);
    totalEmissiveRadiance += uAmbient[2] * vec3(0.90, 0.99, 1.0) * clean * 0.62 * (1.0 - frame);
    rough = 0.8; inside = vec3(0.0);
  }
  if (boarded > 0.5) {
    float plank = floor(p.y / 0.19 + seed * 3.0); float gap = smoothstep(0.02, 0.035, abs(fract(p.y / 0.19 + seed * 3.0) - 0.5) * -0.19 + 0.095);
    c = vec3(0.2, 0.165, 0.125) * (0.55 + 0.6 * hash1(vec2(plank, seed))) * (0.7 + 0.6 * nz.g) * gap; rough = 0.92; grime = 1.0; frame *= 0.0;
  }
  c = mix(c, vec3(0.115, 0.12, 0.118) * (0.7 + 0.6 * nz.r), frame); rough = mix(rough, 0.8, frame);
  // Every pane sits slightly out of true, so reflections break up.
  float loose = (1.0 - frame) * (1.0 - grime) * detail;
  sN = normalize(gN + (wx ? vec3(0.0, pane - 0.5, seed3 - 0.5) : vec3(seed3 - 0.5, pane - 0.5, 0.0)) * 0.09 * loose);
  if (missing > 0.5) rough = 1.0;
  float wet = uWet * gVis.z * (1.0 - frame);
  float drop = smoothstep(0.86, 0.97, texture2D(uNoise, p * 2.7 + vec2(seed, uTime * 0.012)).g) * wet * detail * (1.0 - missing);
  c += 0.05 * drop;
  totalEmissiveRadiance += inside * (1.0 - grime) * (1.0 - frame) * (1.0 - boarded);
  diffuseColor.rgb = c; roughnessFactor = clamp(rough, 0.05, 1.0); metalnessFactor = 0.0;
  gMask = grime; gWetness = wet;
}
`;
export class WorldWindows {
  private materials = new Map<WindowMode, T.MeshStandardMaterial>();
  get(mode: WindowMode) {
    let m = this.materials.get(mode);
    if (!m) {
      m = new T.MeshStandardMaterial({ color: '#ffffff' });
      surface(m, {
        kind: 'glass',
        body: BODY,
        pars:
          'float gOpenEstimate(vec4 v) { return dot(ambientCube(vec3(0.0, 1.0, 0.0)), vec3(0.333)) * mix(uAmbientFloor, 1.0, v.w) * 1.5; }\n' +
          PARS +
          FURNITURE,
        uniforms: { uMode: { value: MODES.indexOf(mode) } },
        key: 'window',
      });
      this.materials.set(mode, m);
    }
    return m;
  }
  dispose() {
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
  }
}
