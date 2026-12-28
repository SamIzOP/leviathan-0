import type { Sculptor, V3 } from './weapon-geometry';
import {
  AMBER,
  BRIGHT,
  DARK,
  OCHRE,
  POLYMER,
  RUBBER,
  STEEL,
  barrel,
  type WeaponSpec,
} from './weapon-parts';
/** The two development-room weapons keep their Prompt 4 shapes and dimensions,
 * rebuilt with chamfers, the shared surface and real grip anchors. */
const RAKE = 0.28;
const ring = (
  s: Sculptor,
  r: number,
  length: number,
  at: V3,
  f = STEEL,
  n = 18,
) =>
  s.lathe(
    f,
    [
      [0, -length / 2],
      [r - 1, -length / 2],
      [r, -length / 2 + 1],
      [r, length / 2 - 1],
      [r - 1, length / 2],
      [0, length / 2],
    ],
    { at },
    n,
  );
export const LONGLINE: WeaponSpec = {
  id: 'longline',
  muzzle: [0, 10, 675],
  eject: [24, 14, 60],
  rear: [0, 75, -92],
  front: [0, 75, 230],
  parts: {
    body: {
      make(s) {
        s.profile(
          POLYMER,
          [
            [-90, -22, 3],
            [-90, 28, 4],
            [-60, 36, 3],
            [190, 36, 3],
            [190, -18, 3],
            [120, -26, 3],
          ],
          42,
          { bevel: 3 },
        );
        s.box(DARK, [48, 48, 236], [0, 8, 300], undefined, 5);
        if (!s.low)
          for (let i = 0; i < 6; i++)
            s.both((k) =>
              s.box(
                DARK,
                [3, 16, 20],
                [k * 24, 8, 206 + i * 34],
                [0.2, 0, 0],
                1.2,
              ),
            );
        s.box(OCHRE, [50, 50, 7], [0, 8, 414], undefined, 1.4);
        s.lathe(STEEL, barrel(10.5, 5, 410, 640), { at: [0, 10, 0] }, 16);
        s.box(DARK, [28, 24, 52], [0, 10, 646], undefined, 3);
        s.box(DARK, [18, 32, 22], [0, 46, 120], undefined, 2);
        s.box(DARK, [18, 32, 22], [0, 46, 0], undefined, 2);
        s.profile(
          RUBBER,
          [
            [2, -20],
            [0, -50, 6],
            [-14, -104, 5],
            [-54, -110, 5],
            [-46, -60, 14],
            [-48, -20],
          ],
          30,
          { bevel: 4.5 },
        );
        s.profile(
          DARK,
          [
            [-24, -20],
            [32, -20],
            [32, -48, 6],
            [-10, -52, 6],
          ],
          10,
          {
            bevel: 1.2,
            holes: [
              [
                [-16, -25],
                [27, -25],
                [27, -44, 5],
                [-6, -47, 5],
              ],
            ],
          },
        );
        s.box(POLYMER, [40, 70, 220], [0, -5, -200], undefined, 5);
        s.box(DARK, [36, 20, 100], [0, 38, -200], undefined, 3);
        s.box(RUBBER, [42, 82, 14], [0, -5, -316], undefined, 4);
      },
    },
    sight: {
      pivot: [0, 75, 60],
      make(s) {
        ring(s, 16.5, 220, [0, 0, 0], DARK, 22);
        s.lathe(
          DARK,
          [
            [16.5, 108],
            [26, 140],
            [27, 142],
            [27, 170],
            [24, 172],
            [23, 160],
            [0, 160],
          ],
          {},
          22,
        );
        s.lathe(
          DARK,
          [
            [0, -140],
            [18, -140],
            [18, -152],
            [20, -152],
            [21, -150],
            [21, -108],
            [16.5, -106],
          ],
          {},
          22,
        );
        ring(s, 18, 9, [0, 0, 80], OCHRE);
        s.lathe(
          STEEL,
          [
            [11, 0],
            [11, 20],
            [10, 22],
            [0, 22],
          ],
          { at: [0, 14, 0], rot: [Math.PI / 2, 0, 0] },
          16,
        );
        s.lathe(
          STEEL,
          [
            [10, 0],
            [10, 20],
            [9, 22],
            [0, 22],
          ],
          { at: [13, 0, 0], rot: [0, -Math.PI / 2, 0] },
          16,
        );
      },
    },
    magazine: {
      pivot: [0, -58, 78],
      rot: [0.08, 0, 0],
      make(s) {
        s.box(STEEL, [26, 92, 60], [0, 2, 0], undefined, 2.4);
        s.box(OCHRE, [30, 9, 64], [0, -46, 0], undefined, 1.6);
      },
    },
  },
  right: {
    contact: [12, -56, -50],
    palm: [-0.8, 0.05, 0.6],
    fingers: [0.6, -0.14, 0.8],
    thumb: [-18, -14, 4],
    trigger: [2, -34, 12],
    solids: [
      { at: [0, -72, -28], half: [16, 52, 24], rot: [-RAKE, 0, 0], round: 9 },
      { at: [0, 8, 20], half: [22, 28, 110], round: 3 },
    ],
  },
  supportOn: 'body',
  support: {
    contact: [-4, -17, 260],
    palm: [0.32, 0.94, 0.05],
    fingers: [0.66, -0.2, 0.7],
    thumb: [-26, 16, 300],
    solids: [{ at: [0, 8, 300], half: [25, 25, 118], round: 6 }],
  },
  load: {
    contact: [-14, -26, 0],
    palm: [1, 0.15, 0.1],
    fingers: [0.05, -0.05, 1],
    thumb: [14, 6, 8],
    solids: [{ at: [0, 0, 0], half: [14, 50, 32], round: 3 }],
  },
};
export const SLAG: WeaponSpec = {
  id: 'slag',
  muzzle: [0, 20, 410],
  eject: [0, 20, -120],
  rear: [-60, 93, -64],
  front: [-60, 93, 200],
  parts: {
    body: {
      make(s) {
        s.lathe(
          DARK,
          [
            [0, -140],
            [42, -140],
            [48, -136],
            [48, -90],
            [52, -88],
            [52, 358],
            [59, 360],
            [61, 363],
            [61, 398],
            [58, 403],
            [44, 403],
            [44, 300],
            [0, 300],
          ],
          { at: [0, 20, 0] },
          28,
        );
        for (const f of [260, -30]) ring(s, 53.6, 13, [0, 20, f], OCHRE, 28);
        for (const f of [50, 80, 110, 140])
          s.box(STEEL, [52, 7, 13], [0, 73, f], undefined, 2);
        for (const f of [10, 190]) ring(s, 55, 8, [0, 20, f], STEEL, 28);
        s.profile(
          RUBBER,
          [
            [24, -26],
            [20, -60, 6],
            [6, -118, 5],
            [-36, -122, 5],
            [-26, -60, 14],
            [-26, -26],
          ],
          34,
          { bevel: 5 },
        );
        s.profile(
          DARK,
          [
            [-4, -30],
            [58, -30],
            [58, -62, 7],
            [10, -66, 7],
          ],
          12,
          {
            bevel: 1.4,
            holes: [
              [
                [4, -36],
                [52, -36],
                [52, -57, 5],
                [14, -60, 5],
              ],
            ],
          },
        );
        s.box(RUBBER, [32, 84, 38], [0, -72, 220], undefined, 6);
        s.label(DARK, 'caution', 8, [-52.6, 24, 150], 'left');
      },
    },
    sight: {
      make(s) {
        s.box(DARK, [46, 12, 30], [-40, 66, 200], undefined, 2);
        s.box(AMBER, [2.4, 36, 3], [-74, 92, 200], undefined, 0.4);
        s.box(AMBER, [2.4, 36, 3], [-46, 92, 200], undefined, 0.4);
        s.box(AMBER, [30, 2.4, 3], [-60, 109, 200], undefined, 0.4);
        s.box(AMBER, [2, 18, 2], [-60, 84, 200], undefined, 0.3);
        s.box(DARK, [46, 12, 30], [-40, 66, -60], undefined, 2);
        s.box(DARK, [5, 24, 6], [-66, 83, -62], undefined, 1);
        s.box(DARK, [5, 24, 6], [-54, 83, -62], undefined, 1);
        s.box(DARK, [17, 6, 6], [-60, 73, -62], undefined, 1);
      },
    },
    magazine: {
      pivot: [0, -62, 104],
      make(s) {
        const up = { rot: [Math.PI / 2, 0, 0] as const };
        s.lathe(
          STEEL,
          [
            [0, -58],
            [32, -58],
            [35, -55],
            [35, -46],
            [33, -44],
            [33, 48],
            [28, 54],
            [0, 54],
          ],
          up,
          22,
        );
        s.lathe(
          OCHRE,
          [
            [33.8, -26],
            [33.8, -8],
          ],
          up,
          22,
        );
        s.box(BRIGHT, [24, 5, 7], [0, -60, 0], undefined, 1.4);
      },
    },
  },
  right: {
    contact: [14, -60, -30],
    palm: [-0.8, 0.05, 0.6],
    fingers: [0.6, -0.14, 0.8],
    thumb: [-20, -34, 28],
    trigger: [2, -46, 36],
    solids: [
      { at: [0, -76, -8], half: [18, 48, 25], rot: [-RAKE, 0, 0], round: 9 },
      { at: [0, 20, 60], half: [50, 48, 160], round: 20 },
    ],
  },
  supportOn: 'body',
  support: {
    contact: [-16, -78, 214],
    palm: [0.92, 0.05, 0.38],
    fingers: [-0.36, -0.1, 0.92],
    thumb: [-2, -30, 232],
    solids: [
      { at: [0, -72, 220], half: [16, 44, 19], round: 6 },
      { at: [0, 20, 200], half: [52, 50, 160], round: 30 },
    ],
  },
  load: {
    contact: [-30, -30, -8],
    palm: [0.95, 0.1, 0.2],
    fingers: [-0.15, 0, 1],
    thumb: [20, 20, 24],
    solids: [{ at: [0, 0, 0], half: [33, 58, 33], round: 32 }],
  },
};
