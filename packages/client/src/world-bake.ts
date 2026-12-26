import * as T from 'three';
import type { Level } from '@leviathan/shared';
import { lighting, SUN_DIRECTION } from './world-lighting';
const CELL = 2,
  FLOOR = -5,
  CEILING = 57;
/** Occlusion baked once from the real world geometry, on the GPU, behind the
 * loading screen. The world and the clouded sun are static, so nothing here is
 * redrawn per frame:
 * - a whole-world sun shadow map (no cascades, transitions or shimmer);
 * - a top-down depth map that keeps rain and ripples out from under roofs;
 * - a 2 m sky-visibility volume, integrated from depth maps rendered along
 *   directions over the sky, which gives large-scale ambient occlusion, bent
 *   light direction and rain exposure from one 3D texture lookup. */
export class WorldBake {
  shadow?: T.WebGLRenderTarget;
  cover: T.WebGLRenderTarget;
  coverMatrix = new T.Matrix4();
  volume: T.WebGL3DRenderTarget;
  bakeMs = 0;
  private center: T.Vector3;
  private radius: number;
  private casterMaterial = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    colorWrite: false,
  });
  constructor(level: Level) {
    const b = level.bounds,
      min = new T.Vector3(b.min.x, FLOOR, b.min.z),
      max = new T.Vector3(b.max.x, CEILING, b.max.z),
      size = max.clone().sub(min);
    this.center = min.clone().add(max).multiplyScalar(0.5);
    // Tall stacks above the volume still have to cast into it.
    this.radius = Math.hypot(size.x, size.z) / 2 + 12;
    this.volume = new T.WebGL3DRenderTarget(
      Math.ceil(size.x / CELL),
      Math.ceil(size.z / CELL),
      Math.ceil(size.y / CELL),
      {
        type: T.HalfFloatType,
        format: T.RGBAFormat,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        depthBuffer: false,
      },
    );
    this.cover = depthTarget(1024);
    lighting.uVis.value = this.volume.texture;
    lighting.uVisMin.value.copy(min);
    lighting.uVisInv.value.set(1 / size.x, 1 / size.y, 1 / size.z);
  }
  private camera(direction: T.Vector3) {
    const r = this.radius,
      camera = new T.OrthographicCamera(-r, r, r, -r, 1, r * 2 + 160);
    camera.position.copy(this.center).addScaledVector(direction, r + 80);
    camera.layers.enableAll();
    if (Math.abs(direction.y) > 0.99) camera.up.set(0, 0, -1);
    camera.lookAt(this.center);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    return camera;
  }
  private depth(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    target: T.WebGLRenderTarget,
    direction: T.Vector3,
  ) {
    const camera = this.camera(direction);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    return new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
  }
  /** Runs `draw` with only the given casters in a bare scene. */
  private withCasters(
    renderer: T.WebGLRenderer,
    root: T.Object3D,
    casters: T.Object3D[],
    draw: (scene: T.Scene) => void,
  ) {
    const scene = new T.Scene(),
      parent = root.parent,
      set = new Set<T.Object3D>(casters),
      visible = root.children.map((o) => [o, o.visible] as const),
      target = renderer.getRenderTarget();
    scene.overrideMaterial = this.casterMaterial;
    for (const [o] of visible) o.visible = set.has(o);
    scene.add(root);
    try {
      draw(scene);
    } finally {
      for (const [o, v] of visible) o.visible = v;
      if (parent) parent.add(root);
      renderer.setRenderTarget(target);
    }
  }
  sun(
    renderer: T.WebGLRenderer,
    root: T.Object3D,
    casters: T.Object3D[],
    size: number,
  ) {
    if (this.shadow?.width === size) return;
    this.shadow?.dispose();
    this.shadow = depthTarget(size);
    this.shadow.depthTexture!.compareFunction = T.LessEqualCompare;
    this.shadow.depthTexture!.minFilter = T.LinearFilter;
    this.shadow.depthTexture!.magFilter = T.LinearFilter;
    this.withCasters(renderer, root, casters, (scene) =>
      lighting.uShadowMatrix.value.copy(
        toTexture(this.depth(renderer, scene, this.shadow!, SUN_DIRECTION)),
      ),
    );
    lighting.uShadowMap.value = this.shadow.depthTexture;
    lighting.uShadowTexel.value = 1 / size;
  }
  async sky(
    renderer: T.WebGLRenderer,
    root: T.Object3D,
    casters: T.Object3D[],
    yieldFrame: () => Promise<boolean>,
  ) {
    const started = performance.now(),
      directions = [new T.Vector3(0, 1, 0)],
      rings: [number, number][] = [
        [68, 5],
        [42, 7],
        [22, 8],
        [8, 6],
      ];
    for (const [elevation, n] of rings)
      for (let i = 0; i < n; i++) {
        const a = ((i + elevation * 0.031) / n) * Math.PI * 2,
          e = (elevation * Math.PI) / 180;
        directions.push(
          new T.Vector3(
            Math.cos(a) * Math.cos(e),
            Math.sin(e),
            Math.sin(a) * Math.cos(e),
          ),
        );
      }
    const work = depthTarget(1024),
      { width, height, depth } = this.volume,
      material = new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        blending: T.CustomBlending,
        blendEquation: T.AddEquation,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        transparent: true,
        uniforms: {
          tDepth: { value: null as T.Texture | null },
          matrix: { value: new T.Matrix4() },
          layer: { value: 0 },
          volume: { value: new T.Vector3(width, height, depth) },
          weight: { value: new T.Vector4() },
          uVisMin: lighting.uVisMin,
          uVisInv: lighting.uVisInv,
        },
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `uniform sampler2D tDepth;uniform mat4 matrix;uniform float layer;uniform vec3 volume,uVisMin,uVisInv;uniform vec4 weight;
        void main(){vec3 g=vec3(gl_FragCoord.x,layer+.5,gl_FragCoord.y)/volume.xzy;vec3 p=uVisMin+g/uVisInv;
          vec4 q=matrix*vec4(p,1.);float lit=0.;
          for(int i=0;i<4;i++){vec2 o=(vec2(float(i&1),float(i>>1))-.5)*.0016;lit+=step(q.z-.0012,texture2D(tDepth,q.xy+o).r)*.25;}
          gl_FragColor=weight*lit;}`,
      }),
      quad = new T.Mesh(new T.PlaneGeometry(2, 2), material),
      pass = new T.Scene(),
      flat = new T.Camera(),
      previous = renderer.getRenderTarget(),
      autoClear = renderer.autoClear;
    quad.frustumCulled = false;
    pass.add(quad);
    const clear = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha();
    renderer.setClearColor(0, 0);
    for (let l = 0; l < depth; l++) {
      renderer.setRenderTarget(this.volume, l);
      renderer.clear();
    }
    const n = directions.length;
    let alive = true;
    for (const [i, d] of directions.entries()) {
      this.withCasters(renderer, root, casters, (scene) => {
        const matrix = toTexture(
          this.depth(renderer, scene, i ? work : this.cover, d),
        );
        if (!i) this.coverMatrix.copy(matrix);
        material.uniforms.matrix!.value.copy(matrix);
      });
      material.uniforms.tDepth!.value = (i ? work : this.cover).depthTexture;
      material.uniforms.weight!.value.set(d.x / n, d.z / n, i ? 0 : 1, 1 / n);
      renderer.autoClear = false;
      for (let l = 0; l < depth; l++) {
        material.uniforms.layer!.value = l;
        renderer.setRenderTarget(this.volume, l);
        renderer.render(pass, flat);
      }
      renderer.autoClear = autoClear;
      renderer.setRenderTarget(previous);
      if (i % 4 === 3 && (await yieldFrame())) {
        alive = false;
        break;
      }
    }
    renderer.setClearColor(clear, alpha);
    work.dispose();
    material.dispose();
    quad.geometry.dispose();
    this.bakeMs = Math.round(performance.now() - started);
    return alive;
  }
  dispose() {
    this.shadow?.dispose();
    this.cover.dispose();
    this.volume.dispose();
    this.casterMaterial.dispose();
    lighting.uVis.value = null;
    lighting.uShadowMap.value = null;
  }
}
function depthTarget(size: number) {
  const depthTexture = new T.DepthTexture(size, size, T.UnsignedShortType);
  depthTexture.minFilter = depthTexture.magFilter = T.NearestFilter;
  return new T.WebGLRenderTarget(size, size, {
    depthTexture,
    format: T.RedFormat,
    generateMipmaps: false,
  });
}
/** Clip space to 0-1 texture space. */
function toTexture(m: T.Matrix4) {
  return new T.Matrix4()
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(m);
}
