import type { Arch } from '../builder';
/** What was being built here: rails, a bedplate, an engine and its parts. */
export function floor(a: Arch) {
  for (const x of [172.4, 174.9])
    for (const [za, zb] of [
      [-213, -168],
      [-166.5, -106],
    ] as const)
      a.trim('box', x, 0, (za + zb) / 2, 0.14, 0.1, zb - za, 'rust', {
        tier: 0,
      });
  a.model('wagon', 'flat-wagon', 173.65, 0, -133, { tint: 0.35 });
  a.model('wagon', 'flat-wagon', 173.65, 0, -198, { tint: 0.6 });
  a.model('girders', 'girder-stack', 169.8, 0, -124, {});
  a.model('lathe', 'lathe-machine', 169.4, 0, -152, { quarter: 1 });
  a.model('lathe', 'lathe-machine', 169.4, 0, -147, { quarter: 1, tint: 0.7 });
  a.model('hammer', 'power-hammer', 194.6, 0, -132, { quarter: 3 });
  a.model('hammer', 'power-hammer', 194.6, 0, -126, { quarter: 3 });
  a.model('winch', 'winch', 193.4, 0, -206, { quarter: 3 });
  marineEngine(a.at(195.2, 0, -166));
  for (const [x, z, w, d] of [
    [173.6, -163, 7, 9],
    [169.6, -150, 4, 8],
    [194.6, -129, 5, 10],
    [195, -166, 7, 13],
  ] as const)
    a.stain(x, 0, z, w, d, (x + z) % 2 ? 'oilA' : 'oilB');
  a.stain(173.7, 0, -178, 7, 7, 'ring');
  for (const z of [-205, -181, -157, -133, -109])
    a.stain(191.6, 0, z, 1, 1, 'grille');
}
/** Half-erected triple-expansion engine: bedplate, columns, one cylinder on. */
function marineEngine(e: Arch) {
  e.box('bedplate', 0, 0, 0, 3.2, 0.3, 11, 'concrete');
  e.box('bed', 0, 0.3, 0, 2.6, 1.9, 10, 'iron');
  for (const [i, z] of [-3.4, 0, 3.4].entries()) {
    e.mass('frame', 'taper', 0, 2.2, z, 2.4, 3.6, 1.5, 'steel');
    e.box('crank', 0, 2.2, z + 1.4, 1, 0.8, 0.8, 'rust');
    if (i === 2) continue;
    e.trim('cylinder', 0, 5.8, z, 2.6 - i * 0.6, 2.2, 2.6 - i * 0.6, 'plate', {
      tier: 0,
    });
    e.trim('cylinder', 0, 8, z, 2.9 - i * 0.6, 0.18, 2.9 - i * 0.6, 'iron');
  }
  e.pipe(
    [
      [0, 8.1, -3.4],
      [0, 8.9, -3.4],
      [0, 8.9, 0],
      [0, 8.1, 0],
    ],
    0.5,
    'rust',
    { joint: 0 },
  );
  e.stain(0, 0, 0, 8, 14, 'oilB');
}
