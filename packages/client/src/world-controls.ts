import type { DevPanel } from './dev-panel';
import type { Renderer } from './renderer';
import type { InputReader } from './input';
import { graphicsControls } from './graphics';
import { lighting, tuning } from './world-lighting';
export function worldControls(
  panel: DevPanel,
  renderer: Renderer,
  input: InputReader,
  close: () => void,
) {
  const section = panel.section('WORLD / LOOK');
  for (const [label, mode] of [
    ['COMPOSITION CAMERA', 'composition'],
    ['PLAYER CAMERA', 'player'],
    ['FREE-FLY CAMERA', 'free'],
  ] as const)
    section.append(
      panel.button(
        label,
        'Inspect the environment; the player stays in place.',
        () => {
          const world = renderer.world;
          if (!world) return;
          world.cameraView(mode, renderer.camera);
          input.yaw = renderer.camera.rotation.y;
          input.pitch = renderer.camera.rotation.x;
          close();
        },
      ),
    );
  panel.slider(
    section,
    'FREE-FLY SPEED',
    'fly-speed',
    2,
    40,
    1,
    12,
    'Metres per second. Space rises; Ctrl descends.',
    (v) => {
      if (renderer.world) renderer.world.speed = v;
    },
  );
  panel.slider(
    section,
    'FOG DENSITY',
    'fog',
    0,
    0.04,
    0.001,
    0.013,
    'Distance fog density.',
    (v) => {
      if (renderer.world) renderer.world.fog = v;
    },
  );
  panel.slider(
    section,
    'RAIN INTENSITY',
    'rain',
    0,
    1,
    0.05,
    0.65,
    'Rain and ripple intensity.',
    (v) => {
      if (renderer.world) renderer.world.rain = v;
    },
  );
  for (const [label, key] of [
    ['SMOKE', 'smoke'],
    ['PUDDLE REFLECTION', 'puddles'],
    ['MARKERS / ROUTES / ENCOUNTERS', 'spawns'],
  ] as const)
    panel.checkbox(
      section,
      label,
      'Local environment preview.',
      key,
      key !== 'spawns',
      (v) => {
        if (renderer.world) renderer.world[key] = v;
      },
    );
  section.append(graphicsControls());
  graphicsInspection(panel, renderer);
  const stats = document.createElement('pre');
  stats.id = 'world-stats';
  section.append(stats);
}
/** GRAPHICS INSPECTION: live lighting controls and diagnostic views. The panel
 * exists only when the server grants dev tools, so players never reach it. */
function graphicsInspection(panel: DevPanel, renderer: Renderer) {
  const section = panel.section('GRAPHICS INSPECTION');
  const look = (key: keyof NonNullable<Renderer['world']>['post']['look']) => {
    return (v: number) => {
      if (renderer.world) renderer.world.post.look[key] = v;
    };
  };
  const uniform = (
    key: 'uAmbientScale' | 'uAmbientFloor' | 'uScatter',
  ): ((v: number) => void) => {
    return (v) => (lighting[key].value = v);
  };
  const slider = (
    label: string,
    key: string,
    max: number,
    value: number,
    title: string,
    change: (v: number) => void,
  ) => panel.slider(section, label, key, 0, max, 0.01, value, title, change);
  slider(
    'EXPOSURE',
    'exposure',
    3,
    renderer.world?.post.look.exposure ?? 1,
    'Fixed exposure before tone mapping.',
    look('exposure'),
  );
  slider(
    'ENVIRONMENT INTENSITY',
    'gfx-environment',
    3,
    1,
    'Filtered sky: diffuse and reflected.',
    uniform('uAmbientScale'),
  );
  slider(
    'DIRECTIONAL LIGHT',
    'gfx-sun',
    4,
    1,
    'Veiled sun multiplier.',
    (v) => (tuning.sun = v),
  );
  slider(
    'AMBIENT FLOOR',
    'gfx-ambient',
    1,
    lighting.uAmbientFloor.value,
    'Bounce light where no sky is visible.',
    uniform('uAmbientFloor'),
  );
  slider(
    'ATMOSPHERIC SCATTERING',
    'gfx-scatter',
    2,
    1,
    'Wavelength split, sun lobe and horizon haze.',
    uniform('uScatter'),
  );
  slider(
    'WETNESS',
    'gfx-wet',
    1.2,
    1,
    'Damp surfaces and puddles.',
    (v) => (tuning.wet = v),
  );
  slider(
    'REFLECTIONS',
    'gfx-reflect',
    2,
    1,
    'Environment and water reflections.',
    (v) => {
      if (renderer.world) renderer.world.reflectionScale = v;
    },
  );
  slider(
    'LIGHT SHAFTS',
    'gfx-shafts',
    4,
    1,
    'Shaft and lamp glow strength.',
    look('shafts'),
  );
  slider(
    'AO STRENGTH',
    'gfx-ao',
    1,
    0.85,
    'Screen-space ambient occlusion.',
    look('ao'),
  );
  slider(
    'CONTRAST',
    'gfx-contrast',
    1,
    0.42,
    'Grade S-curve.',
    look('contrast'),
  );
  slider(
    'SATURATION',
    'gfx-saturation',
    2,
    0.9,
    'Grade saturation.',
    look('saturation'),
  );
  for (const [label, key] of [
    ['TEXTURE SPLATTING', 'uSplat'],
    ['INTERIOR MAPPING', 'uInterior'],
    ['SUN SHADOWS', 'uShadowOn'],
    ['SKY VISIBILITY', 'uVisOn'],
  ] as const)
    panel.checkbox(
      section,
      label,
      'Toggle this shading term.',
      key,
      true,
      (v) => {
        lighting[key].value = Number(v);
      },
    );
  for (const key of [
    'ao',
    'shafts',
    'bloom',
    'grade',
    'antialias',
    'vignette',
    'grain',
  ] as const)
    panel.checkbox(
      section,
      key.toUpperCase(),
      'Post effect.',
      key,
      true,
      (v) => {
        if (renderer.world) renderer.world.post.effects[key] = v;
      },
    );
  const choose = (
    label: string,
    options: readonly string[],
    change: (index: number) => void,
  ) => {
    const row = document.createElement('label'),
      select = document.createElement('select');
    row.textContent = label;
    select.setAttribute('aria-label', label);
    options.forEach((o, i) => select.add(new Option(o, String(i))));
    select.onchange = () => change(Number(select.value));
    row.append(select);
    section.append(row);
  };
  choose('TONE MAPPING', ['AGX', 'ACES FILMIC'], look('tone'));
  choose('DIAGNOSTIC VIEW', DIAGNOSTIC_VIEWS, (i) => {
    lighting.uDebug.value = i;
  });
}
/** Index is uDebug in the surface and composite shaders. */
export const DIAGNOSTIC_VIEWS = [
  'OFF',
  'BASE COLOUR',
  'SURFACE NORMALS',
  'ROUGHNESS',
  'METALNESS',
  'SKY OCCLUSION',
  'DEPTH',
  'LIGHTING ONLY',
  'BLEND MASKS (LAYER / WET / WATER)',
  'SHADOW COVERAGE',
  'SCENE LUMINANCE',
] as const;
