export type Preset = 'LOW' | 'MEDIUM' | 'HIGH';
export type Quality = Preset | 'AUTO';
export interface PresetSettings {
  scale: number;
  texture: number;
  rain: number;
  smoke: number;
  /** Filtered environment face size (each size is its own set of shader
   * programs, so LOW and MEDIUM share one) and baked sun shadow map size. */
  environment: number;
  shadow: number;
  packedHdr: boolean;
  msaa: number;
  aoSamples: number;
  shaftSteps: number;
  shaftScale: number;
  bloom: boolean;
  sharpen: number;
}
/** Every preset renders at the full canvas resolution (scale 1). */
export const PRESETS: Record<Preset, PresetSettings> = {
  LOW: {
    scale: 1,
    texture: 512,
    rain: 350,
    smoke: 36,
    environment: 128,
    shadow: 2048,
    packedHdr: true,
    msaa: 0,
    aoSamples: 0,
    shaftSteps: 0,
    shaftScale: 0.25,
    bloom: false,
    sharpen: 0,
  },
  MEDIUM: {
    scale: 1,
    texture: 1024,
    rain: 700,
    smoke: 48,
    environment: 128,
    shadow: 4096,
    packedHdr: true,
    msaa: 0,
    aoSamples: 7,
    shaftSteps: 8,
    shaftScale: 0.25,
    bloom: true,
    sharpen: 0.05,
  },
  HIGH: {
    scale: 1,
    texture: 1024,
    rain: 1600,
    smoke: 108,
    environment: 256,
    shadow: 4096,
    packedHdr: false,
    msaa: 2,
    aoSamples: 10,
    shaftSteps: 14,
    shaftScale: 0.25,
    bloom: true,
    sharpen: 0.05,
  },
};
export const graphics = {
  quality: 'AUTO' as Quality,
  grain: 0.018,
  bloom: 0.16,
};
try {
  const saved = JSON.parse(localStorage.getItem('graphics') ?? '{}');
  if (['AUTO', 'LOW', 'MEDIUM', 'HIGH'].includes(saved.quality))
    graphics.quality = saved.quality;
  for (const key of ['grain', 'bloom'] as const)
    if (Number.isFinite(saved[key]))
      graphics[key] = Math.max(0, Math.min(1, saved[key]));
} catch {
  /* defaults */
}
export function saveGraphics() {
  localStorage.setItem('graphics', JSON.stringify(graphics));
  dispatchEvent(new Event('graphicschange'));
}
export function graphicsControls() {
  const section = document.createElement('fieldset'),
    title = document.createElement('legend');
  title.textContent = 'GRAPHICS';
  section.append(title);
  const label = document.createElement('label');
  label.textContent = 'QUALITY';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Graphics quality');
  for (const name of ['AUTO', 'LOW', 'MEDIUM', 'HIGH']) {
    const o = document.createElement('option');
    o.value = name;
    o.textContent = name;
    select.append(o);
  }
  select.value = graphics.quality;
  select.onchange = () => {
    graphics.quality = select.value as Quality;
    saveGraphics();
  };
  label.append(select);
  section.append(label);
  for (const key of ['grain', 'bloom'] as const) {
    const l = document.createElement('label');
    l.textContent = key.toUpperCase();
    const i = document.createElement('input');
    i.type = 'range';
    i.min = '0';
    i.max = '1';
    i.step = '0.01';
    i.value = String(graphics[key]);
    i.setAttribute('aria-label', key + ' intensity');
    i.oninput = () => {
      graphics[key] = Number(i.value);
      saveGraphics();
    };
    l.append(i);
    section.append(l);
  }
  return section;
}
