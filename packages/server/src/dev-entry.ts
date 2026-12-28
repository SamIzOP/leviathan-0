// Only the development command supplies a default; production reads the flag directly.
process.env.DEV_TOOLS ??= 'true';
// The Movement Lab and the firing range exist only in development builds; production bundles index.ts alone.
if (process.env.DEV_TOOLS === 'true') {
  const { registerMovementLab } = await import('../../shared/src/movement-lab');
  registerMovementLab();
  const { registerFiringRange } = await import('../../shared/src/firing-range');
  registerFiringRange();
}
await import('./index');
export {};
