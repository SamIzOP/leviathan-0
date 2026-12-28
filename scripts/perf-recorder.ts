/** Page side of optimization-perf.ts: per-frame cost and cause counters, taken at
 * the WebGL and event-loop level so they do not depend on how the game is written. */
export interface Frames {
  /** Milliseconds since the previous frame, one entry per frame. */
  dt: number[];
  /** Animation-frame callbacks, and timers (simulation, prediction). */
  cpu: number[];
  timer: number[];
  /** From the game's own timer query; -1 where no result arrived. */
  gpu: number[];
  draws: number[];
  triangles: number[];
  instances: number[];
  /** Work that causes hitches: programs linked, texture uploads, buffer data. */
  links: number[];
  uploads: number[];
  bufferKiB: number[];
  at: [number, number, number][];
}
export interface Recording {
  frames: Frames;
  /** performance.now() at the start, for lining up traces and long tasks. */
  start: number;
  longTasks: { start: number; ms: number }[];
  heapMiB: [number, number];
  programs: number;
  materials: { visible: number; total: number };
  geometries: number;
  textures: number;
  canvas: string;
  internalResolution: string;
  gpu: string;
  /** Mouse moves kept from the game while recording: a pointer-locked page receives the
   * real mouse of the machine, headless too, and that turns the view. */
  mouseMoves: number;
}
/** Position, then target. */
export type Camera = [number, number, number, number, number, number];
interface V {
  x: number;
  y: number;
  z: number;
}
interface Camera3 {
  isPerspectiveCamera?: boolean;
  matrixWorld: { elements: number[] };
}
type Visit = (o: { material?: object | object[] }) => void;
interface Scene3 {
  traverseVisible(f: Visit): void;
  traverse(f: Visit): void;
}
interface Renderer3 {
  info: { memory: { geometries: number; textures: number } };
}
/** Runs in the page before any game code. */
export function recorder() {
  const zero = () => ({
    cpu: 0,
    timer: 0,
    draws: 0,
    triangles: 0,
    instances: 0,
    links: 0,
    uploads: 0,
    bufferKiB: 0,
  });
  let n = zero(),
    index = -1,
    mouseMoves = 0,
    eye: number[] | undefined,
    renderer: Renderer3 | undefined,
    frames: Frames | undefined;
  const scenes: Scene3[] = [],
    queries = new WeakMap<object, number>(),
    long: { start: number; ms: number }[] = [];
  // Three.js announces its renderer and scenes to this standard devtools hook.
  const hook = new EventTarget();
  hook.addEventListener('observe', (e) => {
    const o = (e as CustomEvent).detail;
    if (o.isScene) scenes.push(o);
    else if (o.domElement) {
      renderer = o;
      const render = o.render;
      o.render = function (scene: unknown, camera: Camera3) {
        if (!eye && camera.isPerspectiveCamera)
          eye = camera.matrixWorld.elements;
        return render.call(this, scene, camera);
      };
    }
  });
  Reflect.set(window, '__THREE_DEVTOOLS__', hook);
  window.addEventListener(
    'mousemove',
    (e) => {
      if (!frames) return;
      mouseMoves++;
      e.stopImmediatePropagation();
    },
    true,
  );
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      const from = performance.now();
      cb(t);
      n.cpu += performance.now() - from;
    });
  const interval = window.setInterval.bind(window);
  Reflect.set(window, 'setInterval', (f: () => void, ms?: number) =>
    interval(() => {
      const from = performance.now();
      f();
      n.timer += performance.now() - from;
    }, ms),
  );
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      long.push({ start: e.startTime, ms: e.duration });
  }).observe({ type: 'longtask', buffered: true });
  type Fn = (...a: unknown[]) => unknown;
  const P = WebGL2RenderingContext.prototype as unknown as Record<string, Fn>;
  const before = (name: string, f: (a: number[]) => void) => {
    const original = P[name]!;
    P[name] = function (this: unknown, ...a: unknown[]) {
      f(a as number[]);
      return original.apply(this, a);
    };
  };
  const draw = (mode: number, count: number, instances: number) => {
    n.draws++;
    n.instances += instances;
    if (mode === 4) n.triangles += (count / 3) * instances;
  };
  before('drawElements', (a) => draw(a[0]!, a[1]!, 1));
  before('drawArrays', (a) => draw(a[0]!, a[2]!, 1));
  before('drawRangeElements', (a) => draw(a[0]!, a[3]!, 1));
  before('drawElementsInstanced', (a) => draw(a[0]!, a[1]!, a[4]!));
  before('drawArraysInstanced', (a) => draw(a[0]!, a[2]!, a[3]!));
  before('linkProgram', () => n.links++);
  for (const name of [
    'texImage2D',
    'texImage3D',
    'texSubImage2D',
    'texSubImage3D',
    'compressedTexSubImage2D',
    'compressedTexSubImage3D',
  ])
    before(name, () => n.uploads++);
  const bytes = (d: unknown) =>
    typeof d === 'number' ? d : ((d as ArrayBufferView)?.byteLength ?? 0);
  before('bufferData', (a) => (n.bufferKiB += bytes(a[1]) / 1024));
  before('bufferSubData', (a) => {
    const view = a[2] as unknown as { BYTES_PER_ELEMENT?: number };
    n.bufferKiB +=
      (a[4] ? a[4] * (view.BYTES_PER_ELEMENT ?? 1) : bytes(view)) / 1024;
  });
  before('beginQuery', (a) =>
    queries.set(a[1] as unknown as object, frames ? index : -1),
  );
  const result = P.getQueryParameter!;
  P.getQueryParameter = function (this: unknown, ...a: unknown[]) {
    const out = result.apply(this, a),
      frame = queries.get(a[0] as object) ?? -1;
    if ((a[1] as number) === 0x8866 && frame >= 0 && frames)
      frames.gpu[frame] = (out as number) / 1e6;
    return out;
  };
  // A multi-draw is one call; its parts still count as instances and triangles.
  const extension = P.getExtension!;
  P.getExtension = function (this: unknown, ...a: unknown[]) {
    const ext = extension.apply(this, a) as Record<string, Fn> | null;
    if ((a[0] as string) !== 'WEBGL_multi_draw' || !ext || '__counted' in ext)
      return ext;
    Reflect.set(ext, '__counted', true);
    for (const [name, countsAt, drawsAt] of [
      ['multiDrawElementsWEBGL', 1, 6],
      ['multiDrawArraysWEBGL', 3, 5],
    ] as const) {
      const original = ext[name]!;
      ext[name] = function (...b: unknown[]) {
        const counts = b[countsAt] as unknown as number[],
          offset = b[countsAt + 1] as number,
          parts = b[drawsAt] as number;
        for (let i = 0; i < parts; i++)
          draw(b[0] as number, counts[offset + i]!, 1);
        n.draws -= parts - 1;
        return original.apply(ext, b);
      };
    }
    return ext;
  };
  const heap = () =>
    ((performance as never as { memory?: { usedJSHeapSize: number } }).memory
      ?.usedJSHeapSize ?? 0) / 1048576;
  const collect = (set: Set<object>): Visit => {
    return (o) => {
      const m = o.material;
      if (Array.isArray(m)) m.forEach((x) => set.add(x));
      else if (m) set.add(m);
    };
  };
  /** Records for `seconds`, moving the review camera through evenly spaced
   * keyframes; without keyframes the player's own camera stays in charge. */
  const record = (seconds: number, cameras?: Camera[]) =>
    new Promise<Recording>((resolve) => {
      const debug = Reflect.get(window, 'leviathan') as {
        worldDebug: { view(p: V, t: V): void };
      };
      const view = debug.worldDebug.view,
        heapStart = heap(),
        longFrom = long.length,
        data: Frames = {
          dt: [],
          cpu: [],
          timer: [],
          gpu: [],
          draws: [],
          triangles: [],
          instances: [],
          links: [],
          uploads: [],
          bufferKiB: [],
          at: [],
        };
      let start = 0,
        last = 0;
      const pose = (t: number) => {
        if (!cameras) return;
        const f = Math.min(1, t) * (cameras.length - 1),
          i = Math.min(cameras.length - 2, Math.floor(f)),
          a = cameras[i]!,
          b = cameras[i + 1]!,
          k = (j: number) => a[j]! + (b[j]! - a[j]!) * (f - i);
        view({ x: k(0), y: k(1), z: k(2) }, { x: k(3), y: k(4), z: k(5) });
      };
      const finish = () => {
        frames = undefined;
        const visible = new Set<object>(),
          total = new Set<object>();
        for (const s of scenes) {
          s.traverseVisible(collect(visible));
          s.traverse(collect(total));
        }
        const canvas = document.querySelector<HTMLCanvasElement>('#arena')!,
          gl = canvas.getContext('webgl2')!,
          ext = gl.getExtension('WEBGL_debug_renderer_info'),
          stats = (
            Reflect.get(window, 'leviathan') as {
              world: { internalResolution?: string; programs: number };
            }
          ).world,
          size = `${canvas.width}x${canvas.height}`;
        data.gpu = Array.from(data.dt, (_, i) => data.gpu[i] ?? -1);
        resolve({
          frames: data,
          start,
          longTasks: long.slice(longFrom).filter((l) => l.start < last),
          heapMiB: [heapStart, heap()],
          programs: stats.programs,
          materials: { visible: visible.size, total: total.size },
          geometries: renderer?.info.memory.geometries ?? 0,
          textures: renderer?.info.memory.textures ?? 0,
          canvas: size,
          internalResolution: String(stats.internalResolution ?? size),
          mouseMoves,
          gpu: ext
            ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
            : 'unknown',
        });
      };
      const tick = () => {
        const now = performance.now();
        if (!start) {
          start = last = now;
          performance.mark('qa-sync');
          frames = data;
          index = 0;
          mouseMoves = 0;
        } else {
          data.dt.push(now - last);
          data.cpu.push(n.cpu);
          data.timer.push(n.timer);
          data.draws.push(n.draws);
          data.triangles.push(n.triangles);
          data.instances.push(n.instances);
          data.links.push(n.links);
          data.uploads.push(n.uploads);
          data.bufferKiB.push(n.bufferKiB);
          data.at.push([eye?.[12] ?? 0, eye?.[13] ?? 0, eye?.[14] ?? 0]);
          index++;
          last = now;
        }
        n = zero();
        eye = undefined;
        if (now - start >= seconds * 1000) {
          // The last few GPU results arrive some frames later.
          setTimeout(finish, 250);
          return;
        }
        pose((now - start) / (seconds * 1000));
        window.requestAnimationFrame(tick);
      };
      pose(0);
      // Let culling and first uploads of the start pose settle.
      setTimeout(() => window.requestAnimationFrame(tick), 700);
    });
  Reflect.set(window, '__perf', { record, longTasks: long });
}
