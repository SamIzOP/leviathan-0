import * as T from 'three';
import { graphics, type PresetSettings } from './graphics';
import { lighting } from './world-lighting';
const VERTEX =
  'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = /* glsl */ `
uniform sampler2D tDepth; uniform vec4 lens; // near, far, tan(fov/2)*aspect, tan(fov/2)
float viewZ(vec2 uv) { float d = texture2D(tDepth, uv).r; return lens.x * lens.y / (lens.y - d * (lens.y - lens.x)); }
vec3 viewPos(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2.0 - 1.0) * lens.zw * z, z); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
/** Horizon-based ambient occlusion at half resolution, bounded taps. */
const AO = /* glsl */ `
varying vec2 uv0; uniform vec2 resolution; uniform float samples; ${DEPTH}
void main() {
  vec3 p = viewPos(uv0); float fade = 1.0 - smoothstep(45.0, 80.0, p.z);
  if (fade <= 0.0) { gl_FragColor = vec4(1.0, p.z / 400.0, 0.0, 1.0); return; }
  vec2 px = 1.0 / resolution;
  vec3 r = viewPos(uv0 + vec2(px.x, 0.0)), l = viewPos(uv0 - vec2(px.x, 0.0)), u = viewPos(uv0 + vec2(0.0, px.y)), d = viewPos(uv0 - vec2(0.0, px.y));
  vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
  vec3 n = normalize(cross(dy, dx)); if (n.z > 0.0) n = -n;
  float radius = 1.1, a0 = ign(gl_FragCoord.xy) * 6.2831853, occ = 0.0;
  vec2 scale = min(radius / (p.z * lens.zw) * 0.5, vec2(0.16));
  for (int i = 0; i < 16; i++) {
    if (float(i) >= samples) break;
    float k = (float(i) + 0.5) / samples, a = a0 + float(i) * 2.3999632;
    vec3 v = viewPos(clamp(uv0 + vec2(cos(a), sin(a)) * scale * sqrt(k), px, 1.0 - px)) - p;
    float d2 = dot(v, v);
    occ += max(dot(v, n) - 0.012 * p.z * 0.25 - 0.02, 0.0) / (d2 + 0.06) * max(0.0, 1.0 - d2 / (radius * radius * 1.6));
  }
  gl_FragColor = vec4(mix(1.0, clamp(1.0 - occ * 1.7 / samples, 0.0, 1.0), fade), p.z / 400.0, 0.0, 1.0);
}`;
/** Light shafts: a short dithered march through the baked sun shadow map, so
 * solid walls stop them by construction, plus closed-form lamp glow in dirty
 * air clipped by scene depth. */
const SHAFTS = /* glsl */ `
varying vec2 uv0; uniform float steps, uTime, uShaft, uShadowOn, uVisOn; uniform mat4 cameraWorld, uShadowMatrix;
uniform highp sampler2DShadow uShadowMap; uniform highp sampler3D uVis; uniform vec3 uVisMin, uVisInv, uSunDir, uSunColor; uniform vec4 uLampPos[8]; uniform vec3 uLampColor[8]; uniform int uLampCount;
${DEPTH}
void main() {
  vec3 p = viewPos(uv0); vec3 eye = cameraWorld[3].xyz, ray = (cameraWorld * vec4(p.xy, -p.z, 0.0)).xyz;
  float len = length(ray); vec3 v = ray / len; float reach = min(len, 58.0), dt = reach / steps;
  float t = dt * ign(gl_FragCoord.xy + floor(mod(uTime * 20.0, 4.0)) * 5.588), lit = 0.0;
  if (uShadowOn > 0.5) for (int i = 0; i < 20; i++) {
    if (float(i) >= steps) break;
    vec3 q = eye + v * t; vec3 s = (uShadowMatrix * vec4(q, 1.0)).xyz;
    float open = uVisOn > 0.5 ? texture(uVis, ((q - uVisMin) * uVisInv).xzy).w : 1.0;
    // Dust shows against dark, covered air; open sky already carries the haze.
    lit += texture(uShadowMap, vec3(s.xy, s.z - 0.0004)) * mix(1.0, 0.05, smoothstep(0.08, 0.5, open)) * exp(-t * 0.018);
    t += dt;
  }
  float mu = dot(v, uSunDir), g = 0.45, phase = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
  vec3 c = uSunColor * lit * dt * 0.0034 * (0.55 + 0.45 * phase);
  for (int i = 0; i < 8; i++) {
    if (i >= uLampCount) break;
    vec3 o = eye - uLampPos[i].xyz; float b = dot(o, v), h = sqrt(max(dot(o, o) - b * b, 0.05));
    float air = (atan((min(len, 80.0) + b) / h) - atan(b / h)) / h;
    c += uLampColor[i] * air * 0.0032;
  }
  gl_FragColor = vec4(c * uShaft, 1.0);
}`;
const BLOOM = /* glsl */ `
varying vec2 uv0; uniform sampler2D tColor; uniform vec2 texel; uniform float first;
void main() {
  vec3 s = vec3(0.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec3 c = min(texture2D(tColor, uv0 + vec2(float(x), float(y)) * texel).rgb, vec3(6.0));
    if (first > 0.5) c *= smoothstep(1.25, 2.2, max(c.r, max(c.g, c.b)));
    s += c * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
  }
  gl_FragColor = vec4(s / 16.0, 1.0);
}`;
/** Scene-referred light to a graded, encoded image. The only place exposure,
 * tone mapping and the sRGB transfer happen, once each. */
const COMPOSITE = /* glsl */ `
varying vec2 uv0; uniform sampler2D tColor, tAO, tShafts, tBloom; uniform vec2 aoTexel, shaftTexel;
uniform float exposure, ao, shafts, bloom, grade, contrast, saturation, tone, debugView; uniform vec3 tint; ${DEPTH}
vec3 aces(vec3 c) {
  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c / 0.6;
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}
vec3 agx(vec3 c) {
  c = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956) * c;
  c = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859) * c;
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
  vec3 x2 = c * c, x4 = x2 * x2;
  c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
  c = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405) * c;
  c = pow(max(c, 0.0), vec3(2.2));
  return clamp(mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187) * c, 0.0, 1.0);
}
void main() {
  vec3 c = texture2D(tColor, uv0).rgb;
  if (debugView > 0.5) {
    if (debugView > 5.5 && debugView < 6.5) c = vec3(sqrt(viewZ(uv0) / 250.0));
    if (debugView > 9.5) {
      // False colour in stops around middle grey: blue under, green mid, red over.
      float ev = log2(max(dot(c, vec3(0.2126, 0.7152, 0.0722)) * exposure, 1e-4) / 0.18);
      c = ev < -3.0 ? vec3(0.1, 0.0, 0.35) : ev < -1.5 ? vec3(0.05, 0.2, 0.8) : ev < 0.0 ? vec3(0.05, 0.55, 0.5) : ev < 1.5 ? vec3(0.2, 0.7, 0.15) : ev < 2.7 ? vec3(0.85, 0.75, 0.1) : vec3(0.9, 0.1, 0.05);
    }
    gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 0.5); return;
  }
  if (ao > 0.0) {
    float z = viewZ(uv0) / 400.0, sum = 0.0, w = 1e-4;
    for (int i = 0; i < 4; i++) {
      vec2 o = (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * aoTexel;
      vec2 s = texture2D(tAO, uv0 + o).rg; float k = 1.0 / (1.0 + abs(s.g - z) * 400.0 * 9.0 / (1.0 + z * 60.0));
      sum += s.r * k; w += k;
    }
    // Occlusion is weakest where light is strongest: no black halos on sky or lamps.
    c *= mix(1.0, sum / w, ao * (1.0 - smoothstep(0.5, 1.4, dot(c, vec3(0.333)))));
  }
  if (shafts > 0.0) {
    vec3 s = vec3(0.0);
    for (int i = 0; i < 4; i++) s += texture2D(tShafts, uv0 + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * shaftTexel).rgb;
    c += s * 0.25;
  }
  if (bloom > 0.0) c += texture2D(tBloom, uv0).rgb * bloom;
  c *= exposure;
  c = tone < 0.5 ? agx(c) : aces(c);
  c = pow(max(c, 0.0), vec3(1.0 / 2.2)); // display space from here on
  if (grade > 0.5) {
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, saturation);
    // Gentle S-curve about mid grey with a lifted toe: shadows keep detail.
    c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
    c = c * 0.972 + vec3(0.014, 0.016, 0.018);
    c *= mix(tint, vec3(1.0), smoothstep(0.15, 0.75, l));
  }
  gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114)));
}`;
/** FXAA 3.11 style edge blend, light sharpening, vignette and display dither. */
const FINISH = /* glsl */ `
varying vec2 uv0; uniform sampler2D tImage; uniform vec2 px; uniform float aa, sharpen, vignette, grain, uTime;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec4 m = texture2D(tImage, uv0); vec3 c = m.rgb;
  float n = texture2D(tImage, uv0 + vec2(0.0, px.y)).a, s = texture2D(tImage, uv0 - vec2(0.0, px.y)).a, e = texture2D(tImage, uv0 + vec2(px.x, 0.0)).a, w = texture2D(tImage, uv0 - vec2(px.x, 0.0)).a;
  float hi = max(m.a, max(max(n, s), max(e, w))), lo = min(m.a, min(min(n, s), min(e, w))), range = hi - lo;
  if (aa > 0.5 && range > max(0.035, hi * 0.11)) {
    float nw = texture2D(tImage, uv0 + vec2(-px.x, px.y)).a, ne = texture2D(tImage, uv0 + px).a, sw = texture2D(tImage, uv0 - px).a, se = texture2D(tImage, uv0 + vec2(px.x, -px.y)).a;
    vec2 dir = vec2(-((nw + ne) - (sw + se)), ((nw + sw) - (ne + se)));
    float r = max((nw + ne + sw + se) * 0.03125, 0.0078);
    dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + r), -8.0, 8.0) * px;
    vec3 a = 0.5 * (texture2D(tImage, uv0 + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tImage, uv0 + dir * (2.0 / 3.0 - 0.5)).rgb);
    vec3 b = a * 0.5 + 0.25 * (texture2D(tImage, uv0 - dir * 0.5).rgb + texture2D(tImage, uv0 + dir * 0.5).rgb);
    float lb = dot(b, vec3(0.299, 0.587, 0.114)); c = lb < lo || lb > hi ? a : b;
  } else c += clamp((m.a * 4.0 - n - s - e - w) * sharpen, -0.04, 0.04);
  c *= 1.0 - vignette * 0.16 * smoothstep(0.35, 0.95, length((uv0 - 0.5) * vec2(1.15, 1.0)));
  // Grain and dither are added to the encoded image, so shadows stay clean.
  c += (hash(gl_FragCoord.xy + fract(floor(uTime * 24.0) * 0.137) * 431.0) - 0.5) * (grain * 0.55 + 1.0 / 255.0);
  gl_FragColor = vec4(c, 1.0);
}`;
export class WorldPost {
  target: T.WebGLRenderTarget;
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** Art-directed exposure and look; the dev panel edits these copies. */
  look = {
    exposure: 1.0,
    contrast: 0.42,
    saturation: 0.9,
    tone: 0,
    ao: 0.85,
    shafts: 1,
    bloom: 1,
  };
  effects = {
    ao: true,
    bloom: true,
    shafts: true,
    grain: true,
    vignette: true,
    antialias: true,
    grade: true,
  };
  /** Colour tint of the shadows, from the level's atmosphere. */
  tint = new T.Color(1, 1, 1);
  private adapt = 1;
  private targets: Record<string, T.WebGLRenderTarget> = {};
  private passes: Record<string, T.ShaderMaterial>;
  private quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private settings?: PresetSettings;
  private size = new T.Vector2(1, 1);
  private lens = new T.Vector4();
  constructor() {
    const pass = (
      fragmentShader: string,
      uniforms: Record<string, T.IUniform>,
    ) =>
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        vertexShader: VERTEX,
        fragmentShader,
        uniforms,
      });
    const v = (value: unknown) => ({ value }),
      lens = v(this.lens);
    this.target = new T.WebGLRenderTarget(1, 1);
    this.passes = {
      ao: pass(AO, {
        tDepth: v(null),
        lens,
        resolution: v(new T.Vector2()),
        samples: v(8),
      }),
      shafts: pass(SHAFTS, {
        tDepth: v(null),
        lens,
        steps: v(8),
        uShaft: v(1),
        cameraWorld: v(new T.Matrix4()),
        uTime: lighting.uTime,
        uShadowOn: lighting.uShadowOn,
        uShadowMap: lighting.uShadowMap,
        uShadowMatrix: lighting.uShadowMatrix,
        uVis: lighting.uVis,
        uVisOn: lighting.uVisOn,
        uVisMin: lighting.uVisMin,
        uVisInv: lighting.uVisInv,
        uSunDir: lighting.uSunDir,
        uSunColor: lighting.uSunColor,
        uLampPos: lighting.uLampPos,
        uLampColor: lighting.uLampColor,
        uLampCount: lighting.uLampCount,
      }),
      bloom: pass(BLOOM, {
        tColor: v(null),
        texel: v(new T.Vector2()),
        first: v(1),
      }),
      composite: pass(COMPOSITE, {
        tColor: v(null),
        tDepth: v(null),
        tAO: v(null),
        tShafts: v(null),
        tBloom: v(null),
        lens,
        aoTexel: v(new T.Vector2()),
        shaftTexel: v(new T.Vector2()),
        exposure: v(1),
        ao: v(1),
        shafts: v(1),
        bloom: v(0.1),
        grade: v(1),
        contrast: v(0),
        saturation: v(1),
        tone: v(0),
        debugView: lighting.uDebug,
        tint: v(this.tint),
      }),
      finish: pass(FINISH, {
        tImage: v(null),
        px: v(new T.Vector2()),
        aa: v(1),
        sharpen: v(0),
        vignette: v(1),
        grain: v(0.02),
        uTime: lighting.uTime,
      }),
    };
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.passes.finish);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  /** Rebuild render targets at the current size; old ones go first. */
  configure(settings: PresetSettings) {
    this.settings = settings;
    this.target.depthTexture?.dispose();
    this.target.dispose();
    for (const t of Object.values(this.targets)) t.dispose();
    this.targets = {};
    // LOW and MEDIUM pack HDR into 32 bits per pixel; HIGH uses half float.
    this.target = new T.WebGLRenderTarget(this.size.x, this.size.y, {
      depthTexture: new T.DepthTexture(this.size.x, this.size.y),
      ...(settings.packedHdr
        ? { format: T.RGBFormat, type: T.UnsignedInt101111Type }
        : { type: T.HalfFloatType }),
      samples: settings.msaa,
    });
    const make = (
      scale: number,
      type: T.TextureDataType = T.UnsignedByteType,
    ) =>
      new T.WebGLRenderTarget(
        Math.max(1, Math.ceil(this.size.x * scale)),
        Math.max(1, Math.ceil(this.size.y * scale)),
        { type, depthBuffer: false },
      );
    this.targets.image = make(1);
    if (settings.aoSamples) this.targets.ao = make(0.5);
    if (settings.shaftSteps)
      this.targets.shafts = make(settings.shaftScale, T.HalfFloatType);
    if (settings.bloom) {
      this.targets.bloom1 = make(0.25, T.HalfFloatType);
      this.targets.bloom2 = make(0.125, T.HalfFloatType);
    }
  }
  resize(w: number, h: number) {
    this.size.set(w, h);
  }
  private pass(
    renderer: T.WebGLRenderer,
    name: string,
    target: T.WebGLRenderTarget | null,
  ) {
    this.quad.material = this.passes[name]!;
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }
  render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    dt: number,
    indoors: boolean,
  ) {
    const s = this.settings!,
      t = this.targets,
      p = this.passes,
      e = this.effects,
      autoClear = renderer.autoClear;
    // Fixed exposure. Inside an authored interior it may open by a third of a
    // stop, over about two seconds; it never reacts to what is on screen.
    this.adapt +=
      ((indoors ? 1.28 : 1) - this.adapt) * (1 - Math.exp(-dt / 0.8));
    const half = Math.tan((camera.fov * Math.PI) / 360);
    this.lens.set(camera.near, camera.far, half * camera.aspect, half);
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.autoClear = false;
    const depth = this.target.depthTexture,
      debug = lighting.uDebug.value > 0,
      useAO = e.ao && !!t.ao && !debug,
      useShafts = e.shafts && !!t.shafts && !debug,
      useBloom = e.bloom && !!t.bloom2 && !debug;
    if (useAO) {
      const u = p.ao!.uniforms;
      u.tDepth!.value = depth;
      u.resolution!.value.set(t.ao!.width, t.ao!.height);
      u.samples!.value = s.aoSamples;
      this.pass(renderer, 'ao', t.ao!);
    }
    if (useShafts) {
      const u = p.shafts!.uniforms;
      u.tDepth!.value = depth;
      u.steps!.value = s.shaftSteps;
      u.uShaft!.value = this.look.shafts;
      u.cameraWorld!.value.copy(camera.matrixWorld);
      this.pass(renderer, 'shafts', t.shafts!);
    }
    if (useBloom) {
      const u = p.bloom!.uniforms;
      u.first!.value = 1;
      u.tColor!.value = this.target.texture;
      u.texel!.value.set(1.4 / t.bloom1!.width, 1.4 / t.bloom1!.height);
      this.pass(renderer, 'bloom', t.bloom1!);
      u.first!.value = 0;
      u.tColor!.value = t.bloom1!.texture;
      u.texel!.value.set(1.3 / t.bloom2!.width, 1.3 / t.bloom2!.height);
      this.pass(renderer, 'bloom', t.bloom2!);
    }
    const c = p.composite!.uniforms;
    c.tColor!.value = this.target.texture;
    c.tDepth!.value = depth;
    c.tAO!.value = t.ao?.texture ?? null;
    c.tShafts!.value = t.shafts?.texture ?? null;
    c.tBloom!.value = t.bloom2?.texture ?? null;
    if (t.ao) c.aoTexel!.value.set(1 / t.ao.width, 1 / t.ao.height);
    if (t.shafts)
      c.shaftTexel!.value.set(1 / t.shafts.width, 1 / t.shafts.height);
    c.exposure!.value = this.look.exposure * this.adapt;
    c.ao!.value = useAO ? this.look.ao : 0;
    c.shafts!.value = useShafts ? 1 : 0;
    c.bloom!.value = useBloom ? graphics.bloom * this.look.bloom : 0;
    c.grade!.value = Number(e.grade);
    c.contrast!.value = this.look.contrast;
    c.saturation!.value = this.look.saturation;
    c.tone!.value = this.look.tone;
    this.pass(renderer, 'composite', t.image!);
    const f = p.finish!.uniforms;
    f.tImage!.value = t.image!.texture;
    f.px!.value.set(1 / this.size.x, 1 / this.size.y);
    f.aa!.value = Number(e.antialias && !debug);
    f.sharpen!.value = debug ? 0 : s.sharpen;
    f.vignette!.value = Number(e.vignette && !debug);
    f.grain!.value = e.grain && !debug ? graphics.grain : 0;
    this.pass(renderer, 'finish', null);
    renderer.autoClear = autoClear;
  }
  get resolution() {
    return `${this.target.width}x${this.target.height}`;
  }
  dispose() {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    for (const t of Object.values(this.targets)) t.dispose();
    for (const m of Object.values(this.passes)) m.dispose();
    this.quad.geometry.dispose();
  }
}
