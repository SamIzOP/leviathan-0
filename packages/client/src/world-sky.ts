import * as T from 'three';
import { lighting } from './world-lighting';
/** Overcast sky radiance. Rayleigh and Mie optical depths (analytic air mass,
 * no ray march) give the clear-air colour and horizon extinction; two moving
 * noise layers form the cloud deck that hides most of it. */
export const SKY_GLSL = /* glsl */ `
uniform sampler2D uNoise; uniform vec3 uSunDir, uSunColor, uFogColor; uniform float uTime, uCloud, uRain, uScatter; uniform vec2 uWind;
vec3 clearSky(vec3 d) {
  float y = max(d.y, 0.0);
  float airMass = 1.0 / (y + 0.15 * pow(max(3.885 + y * 90.0, 0.1), -1.253) + 0.02);
  vec3 bR = vec3(0.0487, 0.113, 0.278); float bM = 0.14;
  float mu = dot(d, uSunDir);
  float pR = 0.75 * (1.0 + mu * mu);
  float g = 0.72, pM = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
  vec3 ext = exp(-(bR + bM) * airMass);
  return (bR * pR + bM * pM) / (bR + bM) * (1.0 - ext) * 0.9 * uSunColor;
}
vec3 skyRadiance(vec3 d) {
  float y = max(d.y, 0.0);
  vec2 p = d.xz / (y + 0.16), wind = uWind * uTime * 0.0011;
  float a = texture2D(uNoise, p * 0.055 + wind).r,
    b = texture2D(uNoise, p * 0.14 + wind * 1.9 + 0.37 + a * 0.07).g,
    c = texture2D(uNoise, p * 0.021 - wind * 0.4 + 0.71).r;
  float deck = a * 0.45 + b * 0.25 + c * 0.45;
  float detail = smoothstep(0.015, 0.14, y);
  // Lit cloud edges and darker, wetter bellies; brighter towards the horizon.
  float body = mix(1.0, mix(1.16, 0.56, smoothstep(0.43, 0.66, deck)), detail);
  float mu = max(dot(d, uSunDir), 0.0);
  float glow = 0.34 * pow(mu, 3.0) + 0.24 * pow(mu, 14.0);
  vec3 cloud = mix(vec3(1.06, 1.09, 1.11), vec3(0.76, 0.81, 0.86), smoothstep(0.0, 0.75, y));
  cloud *= body * (1.0 + glow * (1.0 - 0.35 * uRain));
  float gaps = (1.0 - smoothstep(0.30, 0.46, deck)) * detail * (1.0 - uCloud) * 4.0;
  vec3 sky = mix(cloud, clearSky(d) * 1.1, clamp(gaps * uScatter, 0.0, 0.5));
  // Industrial pollution and wet haze settle on the horizon.
  float low = exp(-y * 13.0);
  vec3 haze = uFogColor * vec3(1.03, 1.0, 0.955);
  return mix(sky, haze, clamp(low * 0.85 * uScatter, 0.0, 0.92));
}
float skyline(float az, float n, float seed) {
  float c = floor(az * n), h = fract(sin(c * 91.7 + seed) * 4375.5), s = fract(sin(c * 37.3 + seed) * 917.3);
  float x = fract(az * n);
  float tower = s > 0.86 ? step(abs(x - 0.5), 0.09) * (0.06 + 0.07 * h) : 0.0;
  return max(0.018 + 0.05 * h * h, tower);
}
`;
export class WorldSky {
  mesh: T.Mesh<T.SphereGeometry, T.ShaderMaterial>;
  environment?: T.WebGLRenderTarget;
  private envMaterial: T.ShaderMaterial;
  constructor() {
    const uniforms = {
      uNoise: lighting.uNoise,
      uSunDir: lighting.uSunDir,
      uSunColor: lighting.uSunColor,
      uFogColor: lighting.uFogColor,
      uTime: lighting.uTime,
      uCloud: lighting.uCloud,
      uRain: lighting.uRain,
      uScatter: lighting.uScatter,
      uWind: lighting.uWind,
    };
    const vertexShader =
      'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}';
    // Distant works beyond the sealed district: two haze-faded silhouettes.
    const visible = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader: `varying vec3 dir;${SKY_GLSL}
      void main(){vec3 d=normalize(dir);vec3 c=skyRadiance(d);
        if(d.y<.16){float az=atan(d.z,d.x)*.1591549+.5;float w=fwidth(d.y)*1.2;
          float far=1.-smoothstep(-w,w,d.y-skyline(az,150.,3.)*1.05);float near=1.-smoothstep(-w,w,d.y-skyline(az,83.,11.)*.8);
          c=mix(c,uFogColor*.86,far*.75);c=mix(c,uFogColor*.7,near*.75);}
        gl_FragColor=vec4(c,1.);}`,
    });
    this.mesh = new T.Mesh(new T.SphereGeometry(380, 32, 16), visible);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10; // after opaque geometry: hidden sky costs nothing
    // Lighting copy: skyline obstruction and a wet, dim ground hemisphere.
    this.envMaterial = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader: `varying vec3 dir;${SKY_GLSL}
      void main(){vec3 d=normalize(dir);
        vec3 c=skyRadiance(vec3(d.x,abs(d.y),d.z));
        float az=atan(d.z,d.x)*.1591549+.5;
        float line=.17+1.5*skyline(az,26.,5.);
        vec3 ground=vec3(.205,.2,.19)*(1.+.25*dot(normalize(d.xz+1e-4),uSunDir.xz));
        vec3 walls=mix(vec3(.27,.275,.275),uFogColor,.18)*(.85+.3*fract(sin(floor(az*26.)*17.3)*91.7));
        c=mix(c,walls,1.-smoothstep(line-.02,line+.03,d.y));
        c=mix(c,ground,1.-smoothstep(-.22,-.02,d.y));
        gl_FragColor=vec4(c,1.);}`,
    });
  }
  /** Filter the environment once and reduce it to the ambient cube the surface
   * shader uses for diffuse light. `override` is an optional graded HDR. */
  relight(renderer: T.WebGLRenderer, size: number, override?: T.Texture) {
    const pmrem = new T.PMREMGenerator(renderer);
    let next: T.WebGLRenderTarget;
    if (override) next = pmrem.fromEquirectangular(override);
    else {
      const scene = new T.Scene(),
        dome = new T.Mesh(this.mesh.geometry, this.envMaterial);
      scene.add(dome);
      next = pmrem.fromScene(scene, 0, 0.1, 500, { size });
    }
    pmrem.dispose();
    this.environment?.dispose();
    this.environment = next;
    this.readAmbient(renderer, next);
    return next.texture;
  }
  private readAmbient(renderer: T.WebGLRenderer, env: T.WebGLRenderTarget) {
    const h = env.height,
      maxMip = Math.log2(h) - 2,
      target = new T.WebGLRenderTarget(6, 1, {
        type: T.FloatType,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        depthBuffer: false,
      }),
      material = new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        defines: {
          ENVMAP_TYPE_CUBE_UV: '',
          CUBEUV_TEXEL_WIDTH: (1 / env.width).toPrecision(12),
          CUBEUV_TEXEL_HEIGHT: (1 / h).toPrecision(12),
          CUBEUV_MAX_MIP: maxMip.toFixed(1),
        },
        uniforms: { envMap: { value: env.texture } },
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `uniform sampler2D envMap;
        #include <cube_uv_reflection_fragment>
        void main(){int i=int(gl_FragCoord.x);vec3 d=i==0?vec3(1.,0.,0.):i==1?vec3(-1.,0.,0.):i==2?vec3(0.,1.,0.):i==3?vec3(0.,-1.,0.):i==4?vec3(0.,0.,1.):vec3(0.,0.,-1.);
          gl_FragColor=vec4(textureCubeUV(envMap,d,1.).rgb,1.);}`,
      }),
      quad = new T.Mesh(new T.PlaneGeometry(2, 2), material),
      scene = new T.Scene(),
      previous = renderer.getRenderTarget();
    quad.frustumCulled = false;
    scene.add(quad);
    renderer.setRenderTarget(target);
    renderer.render(scene, new T.Camera());
    const out = new Float32Array(24);
    renderer.readRenderTargetPixels(target, 0, 0, 6, 1, out);
    renderer.setRenderTarget(previous);
    for (let i = 0; i < 6; i++)
      lighting.uAmbient.value[i]!.set(
        out[i * 4]!,
        out[i * 4 + 1]!,
        out[i * 4 + 2]!,
      );
    target.dispose();
    material.dispose();
    quad.geometry.dispose();
  }
  dispose() {
    this.environment?.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.envMaterial.dispose();
  }
}
