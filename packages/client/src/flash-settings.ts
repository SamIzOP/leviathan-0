/** Photosensitivity preference, saved per device: muzzle flashes, blasts and
 * strikes keep their shape but lose most of their size and light. */
export const flashSettings = { reduced: false };
try {
  flashSettings.reduced =
    JSON.parse(localStorage.getItem('flashSettings') ?? '{}').reduced === true;
} catch {
  /* defaults */
}
/** Factors every bright, sudden effect applies. */
export const flashFactor = () =>
  flashSettings.reduced ? { size: 0.55, light: 0.25 } : { size: 1, light: 1 };
export function setReducedFlash(reduced: boolean) {
  flashSettings.reduced = reduced;
  localStorage.setItem('flashSettings', JSON.stringify(flashSettings));
}
export function flashControl() {
  const label = document.createElement('label'),
    title = document.createElement('span'),
    box = document.createElement('input');
  label.title =
    'Dims and shrinks muzzle flashes, explosions and lightning strikes.';
  title.textContent = 'REDUCE FLASHES';
  box.type = 'checkbox';
  box.checked = flashSettings.reduced;
  box.setAttribute('aria-label', 'Reduce flashes');
  box.onchange = () => setReducedFlash(box.checked);
  label.append(title, box);
  return label;
}
