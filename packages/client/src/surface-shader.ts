import * as T from 'three';
import { lighting } from './world-lighting';
/** Layer rules per surface family (uKind in the shader). */
export const KIND = {
  asphalt: 0,
  concrete: 1,
  brick: 2,
  metal: 3,
  wood: 4,
  glass: 5,
  oil: 6,
  water: 7,
  prop: 8,
} as const;
export interface SurfaceOptions {
  kind: keyof typeof KIND;
  /** World-space maps (architecture) or the model's own UVs (imported props). */
  projected?: boolean;
  desaturate?: number;
  /** Extra rust, soot and pale ash, 0-1, from the district's rules. */
  rust?: number;
  soot?: number;
  ash?: number;
  /** Shader body that replaces the layer rules (windows). */
  body?: string;
  pars?: string;
  uniforms?: Record<string, T.IUniform>;
  key?: string;
}
export const SURFACE_PARS = /* glsl */ `
varying vec3 vWP; varying vec3 vWN; varying vec3 vLP; varying vec3 vHS;
uniform sampler2D uNoise; uniform highp sampler3D uVis; uniform highp sampler2DShadow uShadowMap;
uniform mat4 uShadowMatrix; uniform vec3 uVisMin, uVisInv, uSunDir, uSunColor, uFogColor, uFog;
uniform vec3 uAmbient[6]; uniform vec4 uLampPos[8]; uniform vec3 uLampColor[8]; uniform int uLampCount;
uniform float uTime, uQuality, uAmbientScale, uAmbientFloor, uReflect, uVisOn, uShadowTexel, uShadowOn, uWet, uRain, uSplat, uInterior, uScatter;
uniform float uDebug;
float sat1(float x) { return clamp(x, 0.0, 1.0); }
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 ambientCube(vec3 n) {
  vec3 s = n * n;
  return s.x * (n.x > 0.0 ? uAmbient[0] : uAmbient[1]) + s.y * (n.y > 0.0 ? uAmbient[2] : uAmbient[3]) + s.z * (n.z > 0.0 ? uAmbient[4] : uAmbient[5]);
}
/** xy bent light direction, z rain exposure, w visible share of the sky. */
vec4 skyVisibility(vec3 p, vec3 n) {
  if (uVisOn < 0.5) return vec4(0.0, 0.0, 1.0, 1.0);
  vec4 v = texture(uVis, ((p + n * 1.25 - uVisMin) * uVisInv).xzy);
  return vec4(v.xy, sat1(v.z * 1.15), sat1(v.w * 1.12));
}
float sunShadow(vec3 p, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec3 q = (uShadowMatrix * vec4(p + n * 0.16, 1.0)).xyz; q.z -= 0.00028;
  if (uQuality < 0.5) return texture(uShadowMap, q);
  float r = 1.4 * uShadowTexel, s = texture(uShadowMap, q);
  s += texture(uShadowMap, q + vec3(r, r * 0.5, 0.0)) + texture(uShadowMap, q + vec3(-r * 0.5, r, 0.0));
  s += texture(uShadowMap, q + vec3(-r, -r * 0.5, 0.0)) + texture(uShadowMap, q + vec3(r * 0.5, -r, 0.0));
  if (uQuality < 1.5) return s * 0.2;
  r *= 2.1;
  s += texture(uShadowMap, q + vec3(r, 0.0, 0.0)) + texture(uShadowMap, q + vec3(-r, 0.0, 0.0));
  s += texture(uShadowMap, q + vec3(0.0, r, 0.0)) + texture(uShadowMap, q + vec3(0.0, -r, 0.0));
  return s / 9.0;
}
/** Aerial perspective: wavelength-dependent extinction, height falloff and a
 * forward-scattering lobe towards the veiled sun. */
vec3 aerial(vec3 c, vec3 p, float open) {
  vec3 r = p - cameraPosition; float d = length(r); vec3 v = r / max(d, 0.001);
  float hy = r.y * uFog.y;
  float column = exp(-max(cameraPosition.y, 0.0) * uFog.y) * (abs(hy) > 0.001 ? (1.0 - exp(-hy)) / hy : 1.0);
  float od = uFog.x * d * (uFog.z + column * (1.0 - uFog.z)) * (0.45 + 0.55 * smoothstep(20.0, 170.0, d));
  vec3 t = exp(-od * mix(vec3(1.0), vec3(0.86, 1.0, 1.2), uScatter));
  float mu = dot(v, uSunDir) * 0.5 + 0.5;
  vec3 glow = uFogColor * (0.93 + 0.24 * uScatter * mu * mu * mu * mu);
  // Air inside a sealed building is not lit like the open street.
  glow *= mix(mix(0.3, 1.0, open), 1.0, smoothstep(35.0, 110.0, d));
  return c * t + glow * (1.0 - t);
}
vec3 lampLight(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= uLampCount) break;
    vec3 l = uLampPos[i].xyz - p; float d2 = dot(l, l), k = sat1(1.0 - d2 * uLampPos[i].w);
    sum += uLampColor[i] * (k * k / (1.0 + d2)) * sat1(dot(n, l) / sqrt(d2 + 0.01) * 0.75 + 0.25);
  }
  return sum;
}
`;
const PROJECTED_MAP = /* glsl */ `
vec3 gN = normalize(vWN), gA = abs(gN);
bool gUp = gA.y > 0.6; bool gX = !gUp && gA.x > gA.z;
vec2 gUv = gUp ? vWP.xz : gX ? vWP.zy : vWP.xy;
vec4 gPack = vec4(0.5, 0.5, 0.8, 1.0);
#ifdef USE_MAP
  vec2 tUv = gUv * uTile;
  vec3 tex = texture2D(map, tUv).rgb;
  #ifdef USE_ROUGHNESSMAP
    gPack = texture2D(roughnessMap, tUv);
  #endif
  // A second, rotated and rescaled copy hides the tile grid on open ground.
  if (gUp && uQuality > 0.5 && uSplat > 0.5) {
    float pick = smoothstep(0.42, 0.58, texture2D(uNoise, gUv * 0.057).g);
    vec2 r = mat2(0.819, 0.574, -0.574, 0.819) * tUv * 0.63 + 0.31;
    tex = mix(tex, texture2D(map, r).rgb, pick);
  }
  // Mineral photographs carry strong algae casts; the district tint sets the hue.
  if (uKind < 1.5) tex = mix(vec3(dot(tex, vec3(0.2126, 0.7152, 0.0722))), tex, 0.4);
  diffuseColor.rgb *= mix(vec3(uAverage), tex, uKeep);
#endif
`;
const LAYERS = /* glsl */ `
float gMask = 0.0, gWater = 0.0, gWetness = 0.0;
{
  vec2 w = abs(sN.y) > 0.6 ? vWP.xz : abs(sN.x) > abs(sN.z) ? vWP.zy : vWP.xy;
  bool up = gN.y > 0.6;
  vec4 nA = texture2D(uNoise, w * 0.041 + 0.13), nB = texture2D(uNoise, w * 0.29 + nA.rg * 0.06);
  float top = vHS.y > 0.0 ? vHS.y - vLP.y : 6.0, foot = vHS.y > 0.0 ? vHS.y + vLP.y : max(vWP.y, 0.0), edge = 9.0;
  if (vHS.x > 0.0) { vec3 e = vHS - abs(vLP); edge = e.x + e.y + e.z - min(e.x, min(e.y, e.z)) - max(e.x, max(e.y, e.z)); }
  vec3 c = diffuseColor.rgb; float rough = roughnessFactor, metal = metalnessFactor;
  float porous = uKind < 0.5 ? 0.62 : uKind < 2.5 ? 0.55 : uKind < 3.5 ? 0.12 : uKind < 4.5 ? 0.6 : 0.3;
  if (uSplat > 0.5) {
    c *= 0.8 + 0.4 * nA.r;
    if (up && uKind < 2.5) {
      // Ground: worn-through base, compacted dirt, ash, cracks, sheltered dust.
      float worn = smoothstep(0.6, 0.68, nA.r * 0.7 + nB.g * 0.36);
      vec3 under = vec3(0.19, 0.18, 0.165);
      #ifdef USE_MAP
        if (uQuality > 0.5) under = texture2D(uMap2, w * uTile2).rgb * uTint2;
      #endif
      c = mix(c, under, worn * 0.85);
      float dirt = smoothstep(0.52, 0.74, nA.g * 0.62 + nB.r * 0.44);
      c = mix(c, vec3(0.135, 0.112, 0.088) * (0.7 + 0.6 * nB.g), dirt * 0.62);
      c = mix(c, vec3(0.30, 0.295, 0.285) * (0.75 + 0.5 * nB.r), uAsh * smoothstep(0.42, 0.66, nB.g * 0.5 + nA.r * 0.5));
      c = mix(c, vec3(0.25, 0.23, 0.2), (1.0 - gVis.z) * smoothstep(0.35, 0.75, nB.r) * 0.38);
      float crack = 1.0 - smoothstep(0.03, 0.14, texture2D(uNoise, w * 0.083 + nB.rg * 0.012).b);
      crack *= smoothstep(0.4, 0.56, nA.g);
      c *= 1.0 - 0.62 * crack;
      float moss = smoothstep(0.62, 0.8, nB.g * 0.8 + crack * 0.3 + (0.55 - gVis.w) * 0.5) * gVis.z;
      c = mix(c, vec3(0.085, 0.1, 0.055), moss * 0.55);
      rough = mix(rough, 0.95, max(dirt, worn) * 0.6);
      gMask = max(worn, dirt);
    } else if (uKind < 2.5) {
      // Walls: lost render, rain runs from the top edge, rising damp, soot.
      float run = 0.0;
      if (uQuality > 0.5) run = texture2D(uNoise, vec2(w.x * 0.37, w.y * 0.021 + 0.2)).g;
      if (uKind > 1.5 && vHS.y > 1.5) {
        float render1 = smoothstep(0.565, 0.6, nA.g * 0.72 + nB.r * 0.3 + (foot < 1.1 ? 0.05 : 0.0));
        float rim = render1 * (1.0 - smoothstep(0.6, 0.64, nA.g * 0.72 + nB.r * 0.3));
        c = mix(c, uPlaster * (0.82 + 0.36 * nB.g) * (1.0 - rim * 0.35), render1 * uRender);
        sN = normalize(mix(sN, gN, render1 * uRender * 0.8));
        gMask = render1 * uRender;
      } else if (uKind > 0.5) {
        float spall = smoothstep(0.7, 0.74, nA.g * 0.6 + nB.g * 0.5);
        c = mix(c, vec3(0.22, 0.195, 0.17), spall * 0.6);
        gMask = spall;
      }
      c *= 1.0 - 0.42 * smoothstep(0.46, 0.76, run) * (0.3 + 0.7 * exp(-top * 0.16));
      float damp = sat1(exp(-foot * 1.15) * (0.55 + nB.r));
      c *= mix(vec3(1.0), vec3(0.56, 0.6, 0.53), damp * 0.85);
      c = mix(c, vec3(0.42, 0.42, 0.4), 0.22 * smoothstep(0.62, 0.85, nB.g) * smoothstep(0.9, 1.5, foot) * smoothstep(2.6, 1.6, foot));
      c *= 1.0 - uSoot * 0.6 * smoothstep(0.3, 0.8, nA.r * 0.6 + nB.r * 0.3 + 0.12 * sat1(vWP.y * 0.04));
      if (edge < 0.2) c *= 1.0 + 0.3 * smoothstep(0.05 + 0.08 * nB.g, 0.0, edge) * (1.0 - damp);
    } else if (uKind < 3.5) {
      float run = uQuality > 0.5 ? texture2D(uNoise, vec2(w.x * 0.61, w.y * 0.045)).r : 0.5;
      float rust = smoothstep(0.6, 0.76, nA.r * 0.36 + nB.r * 0.36 + run * 0.3 + uRust * 0.3 + 0.16 * exp(-edge * 14.0) + 0.08 * exp(-foot * 2.0));
      float bare = smoothstep(0.035, 0.0, edge - nB.g * 0.03) * (1.0 - rust);
      c = mix(c, vec3(0.34, 0.35, 0.36), bare * 0.55); metal = mix(metal, 0.75, bare * 0.6);
      c = mix(c, mix(vec3(0.125, 0.062, 0.036), vec3(0.24, 0.13, 0.075), nB.g), rust * 0.9);
      metal *= 1.0 - rust; rough = mix(rough, 0.93, rust);
      c *= 1.0 - uSoot * 0.4 * nA.g;
      c *= 1.0 - 0.3 * exp(-foot * 1.6) * nB.r;
      gMask = rust;
    } else if (uKind > 7.5) {
      // Imported props: settled dust under cover, grime at the foot, edge rust.
      float settle = max(gN.y, 0.0) * (1.0 - gVis.z) * smoothstep(0.3, 0.7, nB.r);
      c = mix(c, vec3(0.24, 0.22, 0.195), settle * 0.4);
      gMask = settle;
    } else c *= 0.75 + 0.5 * nB.r;
  }
  if (uKind > 5.5 && uKind < 6.5) {
    // Oil film: ragged stain inside the authored footprint.
    vec2 q = vLP.xz / max(vHS.xz, vec2(0.01));
    float a = 1.0 - smoothstep(0.25, 0.9, length(q) + (nB.r - 0.5) * 1.3 + (nA.g - 0.5) * 0.7);
    c = vec3(0.045, 0.043, 0.042) + 0.018 * sin(vec3(0.0, 2.1, 4.2) + nB.g * 16.0) * gVis.z; rough = 0.32; metal = 0.0;
    diffuseColor.a *= a * 0.72;
  }
  float wet = uWet * gVis.z * (up ? 1.0 : 0.45 + 0.35 * nB.r);
  if (uKind > 6.5 && uKind < 7.5) { gWater = 1.0; c = vec3(0.05, 0.058, 0.055) * (0.7 + 0.6 * nB.r); }
  else if (gN.y > 0.96 && uKind < 4.5 && vHS.x > 0.9) {
    float low = nA.r * 0.62 + nB.r * 0.24 + dot(diffuseColor.rgb, vec3(0.22));
    float level = uKind < 0.5 ? 0.43 : 0.37;
    gWater = smoothstep(level, level - 0.045, low) * gVis.z * smoothstep(0.25, 0.6, uWet);
    wet *= 0.62 + 0.38 * smoothstep(level + 0.2, level, low);
  }
  c *= 1.0 - wet * porous * 0.62;
  rough = mix(rough, max(0.2, rough * (uKind > 2.5 && uKind < 3.5 ? 0.5 : 0.68)), wet);
  c = mix(c, c * 0.42 + vec3(0.006, 0.007, 0.006), gWater);
  rough = mix(rough, 0.07, gWater); metal *= 1.0 - gWater;
  if (gWater > 0.02) {
    vec3 flow = gN;
    float dist = distance(vWP, cameraPosition);
    if (uQuality > 0.5 && dist < 26.0) {
      vec2 cell = floor(vWP.xz * 2.2), f = fract(vWP.xz * 2.2) - 0.5; float h = hash1(cell), t = fract(uTime * 0.8 + h * 7.0);
      vec2 o = f - (vec2(hash1(cell + 3.1), hash1(cell + 7.7)) - 0.5) * 0.5; float r = length(o);
      float ring = sin((r - t * 0.42) * 52.0) * exp(-abs(r - t * 0.42) * 16.0) * (1.0 - t) * step(h, uRain * 1.2);
      flow.xz += o / max(r, 0.02) * ring * 0.34 * (1.0 - dist / 26.0);
    }
    flow.xz += (texture2D(uNoise, vWP.xz * 0.35 + uTime * 0.02).rg - 0.5) * 0.05;
    sN = normalize(mix(sN, flow, gWater));
  }
  gWetness = wet;
  diffuseColor.rgb = c; roughnessFactor = clamp(rough, 0.05, 1.0); metalnessFactor = metal;
}
`;
/** Standing water on open ground. The HIGH mirror (world.ts) draws the same field. */
export const PUDDLE = /* glsl */ `
float puddleField(vec2 w) {
  vec4 a = texture2D(uNoise, w * 0.041 + 0.13), b = texture2D(uNoise, w * 0.29 + a.rg * 0.06);
  return smoothstep(0.43, 0.375, a.r * 0.62 + b.r * 0.24 + 0.07) * smoothstep(0.25, 0.6, uWet);
}
`;
export const LIGHT_BEGIN = T.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= gShadow;',
);
export const LIGHT_MAPS = /* glsl */ `float gOpen = mix(uAmbientFloor, 1.0, gVis.w);
      vec3 gBent = normalize(sN + vec3(gVis.x, gVis.w * 0.5, gVis.y) * 1.1);
      irradiance = vec3(0.0);
      // Enclosed spaces are lit by light that has already bounced: no direction.
      vec3 gBounce = (uAmbient[0] + uAmbient[1] + uAmbient[4] + uAmbient[5]) * 0.25;
      iblIrradiance = PI * mix(gBounce * uAmbientFloor * vec3(1.38, 1.3, 1.2), ambientCube(gBent), gVis.w) * uAmbientScale * mix(1.0, gPack.a, 0.7);
      reflectedLight.directDiffuse += lampLight(vWP, sN) * material.diffuseColor;
      {
        vec3 v = normalize(vWP - cameraPosition), r = reflect(v, sN);
        r = normalize(mix(r, sN, material.roughness * material.roughness));
        vec3 e = ambientCube(r);
        #ifdef ENVMAP_TYPE_CUBE_UV
          if (material.roughness < (uQuality < 0.5 ? 0.2 : 0.62)) e = textureCubeUV(envMap, r, material.roughness).rgb;
        #endif
        // Streets are walled in: low reflected rays meet buildings, not open sky.
        float gWaterGloss = smoothstep(0.35, 0.1, material.roughness);
        float rise = 0.1 + 0.46 * (1.0 - gVis.w);
        e = mix(mix(uFogColor * mix(0.38, 0.62, gWaterGloss), e, 0.2), e, smoothstep(rise * 0.55, rise * 1.35, r.y));
        radiance += e * uReflect * uAmbientScale * mix(gOpen * 0.55, 1.0, smoothstep(0.1, 0.65, gVis.w));
      }`;
export const DEBUG = /* glsl */ `
if (uDebug > 0.5 && uDebug < 9.5) {
  vec3 o = vec3(0.0);
  if (uDebug < 1.5) o = diffuseColor.rgb;
  else if (uDebug < 2.5) o = sN * 0.5 + 0.5;
  else if (uDebug < 3.5) o = vec3(roughnessFactor);
  else if (uDebug < 4.5) o = vec3(metalnessFactor);
  else if (uDebug < 5.5) o = vec3(gVis.w);
  else if (uDebug < 7.5) o = totalDiffuse / max(diffuseColor.rgb, vec3(0.02)) * 0.5;
  else if (uDebug < 8.5) o = vec3(gMask, gWetness, gWater);
  else if (uDebug < 9.5) o = vec3(gShadow);
  gl_FragColor = vec4(o, 1.0);
}
`;
/** Per-material uniforms. Not in userData: Material.clone() serialises that. */
export const surfaceUniforms = new WeakMap<
  T.Material,
  Record<string, T.IUniform>
>();
export const sharedUniforms = [
  'uNoise',
  'uVis',
  'uShadowMap',
  'uShadowMatrix',
  'uVisMin',
  'uVisInv',
  'uSunDir',
  'uSunColor',
  'uFogColor',
  'uFog',
  'uAmbient',
  'uLampPos',
  'uLampColor',
  'uLampCount',
  'uTime',
  'uQuality',
  'uAmbientScale',
  'uAmbientFloor',
  'uReflect',
  'uVisOn',
  'uShadowTexel',
  'uShadowOn',
  'uWet',
  'uRain',
  'uSplat',
  'uInterior',
  'uScatter',
  'uDebug',
] as const;
/** Turns a MeshStandardMaterial into a world surface: projected maps, layered
 * dirt and wetness, baked sky visibility, sun shadow, lamps and haze. Every
 * world material compiles to a handful of programs; districts and presets
 * differ only in uniforms. */
export function surface(material: T.MeshStandardMaterial, o: SurfaceOptions) {
  const projected = o.projected ?? true,
    body = o.body ?? LAYERS;
  const own: Record<string, T.IUniform> = {
    uKind: { value: KIND[o.kind] },
    uTile: { value: 0.45 },
    uTile2: { value: 0.4 },
    uMap2: { value: material.map },
    uTint2: { value: new T.Color(1, 1, 1) },
    uRust: { value: o.rust ?? 0 },
    uSoot: { value: o.soot ?? 0 },
    uAsh: { value: o.ash ?? 0 },
    uAverage: { value: 0.2 },
    // Photographed contrast kept in the base map, 0-1.
    uKeep: { value: 1 },
    uRender: { value: 0 },
    uPlaster: { value: new T.Color(0.34, 0.33, 0.3) },
    ...o.uniforms,
  };
  own.uBump ??= { value: 1 };
  surfaceUniforms.set(material, own);
  material.onBeforeCompile = (s) => {
    for (const k of sharedUniforms) s.uniforms[k] = lighting[k];
    Object.assign(s.uniforms, own);
    s.vertexShader =
      'varying vec3 vWP; varying vec3 vWN; varying vec3 vLP; varying vec3 vHS;\n' +
      s.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 wp = vec4(transformed, 1.0); vec3 wn = objectNormal; vLP = vec3(0.0); vHS = vec3(0.0);
        #ifdef USE_INSTANCING
          vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          ${projected ? 'vLP = position * sc; vHS = sc * 0.5;' : ''}
          wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * (wn / (sc * sc));
        #endif
        vWP = (modelMatrix * wp).xyz; vWN = normalize(mat3(modelMatrix) * wn);`,
      );
    let f = s.fragmentShader;
    const swap = (chunk: string, code: string) => {
      f = f.replace(`#include <${chunk}>`, code);
    };
    swap(
      'map_fragment',
      projected
        ? PROJECTED_MAP
        : `#include <map_fragment>
        vec3 gN = normalize(vWN); vec4 gPack = vec4(0.5, 0.5, 1.0, 1.0);
        #ifdef DOUBLE_SIDED
          if (!gl_FrontFacing) gN = -gN;
        #endif
        ${
          o.desaturate
            ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), ${o.desaturate.toFixed(2)}) * 1.25 + 0.012;
        // No sun-fresh paint: cap how far any channel stands above the grey.
        diffuseColor.rgb = min(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 1.7 + 0.02));`
            : ''
        }`,
    );
    if (projected) {
      swap(
        'roughnessmap_fragment',
        'float roughnessFactor = roughness * gPack.b;',
      );
      swap('metalnessmap_fragment', 'float metalnessFactor = metalness;');
    }
    swap(
      'normal_fragment_maps',
      `${projected ? '' : '#include <normal_fragment_maps>'}
      vec4 gVis = skyVisibility(vWP, gN);
      vec3 sN = ${
        projected
          ? 'gN'
          : 'normalize(inverseTransformDirection(normal, viewMatrix))'
      };
      ${
        projected
          ? `if (uQuality > 0.5) { vec2 b = (gPack.xy * 2.0 - 1.0) * uBump;
        sN = normalize(gN + (gUp ? vec3(b.x, 0.0, b.y) : gX ? vec3(0.0, b.y, b.x) : vec3(b.x, b.y, 0.0))); }`
          : ''
      }
      ${body}
      normal = normalize((viewMatrix * vec4(sN, 0.0)).xyz);
      float gShadow = dot(gN, uSunDir) > -0.05 ? sunShadow(vWP, gN) : 0.0;`,
    );
    swap('lights_fragment_begin', LIGHT_BEGIN);
    // Diffuse light comes from the ambient cube bent towards the visible sky;
    // rough reflections reuse it, and only smooth ones sample the filtered map.
    swap('lights_fragment_maps', LIGHT_MAPS);
    swap(
      'fog_fragment',
      `gl_FragColor.rgb = aerial(gl_FragColor.rgb, vWP, gVis.w);${DEBUG}`,
    );
    f = f.replace(
      '#include <envmap_physical_pars_fragment>',
      `#include <envmap_physical_pars_fragment>
      ${SURFACE_PARS}
      uniform float uAverage, uKeep, uKind, uTile, uTile2, uRust, uSoot, uAsh, uRender, uBump; uniform vec3 uTint2, uPlaster; uniform sampler2D uMap2;
      ${o.pars ?? ''}`,
    );
    s.fragmentShader = f;
  };
  material.customProgramCacheKey = () =>
    `surface-${projected}-${o.desaturate ?? 0}-${o.key ?? ''}`;
}
