import * as T from 'three';
import type { Vec3 } from '@leviathan/shared';
/** Soft contact shadows under props and tyre tracks behind vehicles: every
 * decal in the district is one instanced, multiply-blended draw. */
export function groundDecals(
  props: { min: Vec3; max: Vec3; yaw: number; key: string }[],
) {
  const items: { matrix: T.Matrix4; kind: number }[] = [];
  for (const p of props) {
    const x = (p.min.x + p.max.x) / 2,
      z = (p.min.z + p.max.z) / 2,
      w = p.max.x - p.min.x,
      d = p.max.z - p.min.z;
    if (Math.max(w, d) < 0.25) continue;
    const grow = Math.min(0.9, 0.25 + (p.max.y - p.min.y) * 0.22);
    items.push({
      matrix: new T.Matrix4()
        .makeScale(w + grow, 1, d + grow)
        .setPosition(x, p.min.y + 0.012, z),
      kind: 0,
    });
    if (/car|van|truck|forklift|sedan|vehicle/.test(p.key) && p.min.y < 0.2) {
      const along = w > d ? Math.PI / 2 : 0;
      items.push({
        matrix: new T.Matrix4()
          .makeRotationY(along)
          .scale(new T.Vector3(Math.min(w, d) * 0.95, 1, 13))
          .setPosition(
            x + (along ? Math.max(w, d) * 0.5 + 5 : 0),
            p.min.y + 0.01,
            z + (along ? 0 : Math.max(w, d) * 0.5 + 5),
          ),
        kind: 1,
      });
    }
  }
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  geometry.setAttribute(
    'kind',
    new T.InstancedBufferAttribute(
      Float32Array.from(items.map((i) => i.kind)),
      1,
    ),
  );
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    // Multiply: darkens whatever light is there, never paints flat black.
    blending: T.CustomBlending,
    blendSrc: T.ZeroFactor,
    blendDst: T.SrcColorFactor,
    vertexShader: `attribute float kind;varying vec2 q,h;varying float k,d;
    void main(){k=kind;h=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz))*.5;q=position.xz*h*2.;
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);d=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 q,h;varying float k,d;
    float n(vec2 p){return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5);}
    void main(){float a;
      if(k<.5){float soft=min(.6,min(h.x,h.y)*.68);a=.62*(1.-smoothstep(0.,1.,length(max(abs(q)-(h-soft),0.))/soft));}
      else{float x=abs(abs(q.x)-h.x*.76);a=(1.-smoothstep(.09,.15,x))*(.2+.16*step(.5,fract(q.y*7.)))*(1.-smoothstep(3.,6.4,abs(q.y)))*(.6+.4*n(q*3.));}
      a*=exp(-d*.018);gl_FragColor=vec4(vec3(1.-a),1.);}`,
  });
  const mesh = new T.InstancedMesh(geometry, material, items.length);
  items.forEach((i, n) => mesh.setMatrixAt(n, i.matrix));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}
