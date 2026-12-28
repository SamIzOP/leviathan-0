import * as THREE from 'three';
/** Small instanced props of the combat effects. */
/** Give a whole part one vertex colour. */
export function tinted(g: THREE.BufferGeometry, hex: string) {
  const c = new THREE.Color(hex),
    n = g.getAttribute('position').count,
    colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}
export function crateMesh() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (w: number, h: number, d: number, y: number, hex: string) =>
    parts.push(tinted(new THREE.BoxGeometry(w, h, d).translate(0, y, 0), hex));
  add(0.7, 0.4, 0.46, 0, '#3b4348');
  add(0.72, 0.06, 0.48, 0.2, '#262c30');
  add(0.715, 0.07, 0.475, 0.02, '#d3d9db');
  add(0.08, 0.3, 0.485, -0.02, '#2a3034');
  const geometry = mergeColored(parts);
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
      metalness: 0.3,
    }),
    48,
  );
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}
export function bottleMesh() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, hex: string) =>
    parts.push(tinted(g, hex));
  add(new THREE.CylinderGeometry(0.065, 0.07, 0.18, 10), '#1c1813');
  add(
    new THREE.CylinderGeometry(0.025, 0.04, 0.08, 8).translate(0, 0.12, 0),
    '#1c1813',
  );
  add(
    new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8).translate(0, 0.175, 0),
    '#d3d9db',
  );
  const mesh = new THREE.InstancedMesh(
    mergeColored(parts),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.18,
      metalness: 0.1,
    }),
    16,
  );
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}
export function mergeColored(parts: THREE.BufferGeometry[]) {
  const geometry = new THREE.BufferGeometry();
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    index: number[] = [];
  let base = 0;
  for (const g of parts) {
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      c = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      normal.push(n.getX(i), n.getY(i), n.getZ(i));
      color.push(c.getX(i), c.getY(i), c.getZ(i));
    }
    const idx = g.getIndex()!;
    for (let i = 0; i < idx.count; i++) index.push(idx.getX(i) + base);
    base += p.count;
    g.dispose();
  }
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(position, 3),
  );
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}
