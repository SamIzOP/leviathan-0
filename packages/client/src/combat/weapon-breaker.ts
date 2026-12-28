import { RECESS, type P2 } from './weapon-geometry';
import {
  AMBER,
  BRASS,
  BRIGHT,
  DARK,
  HULL,
  OCHRE,
  POLYMER,
  RUBBER,
  STEEL,
  barrel,
  slot,
  type WeaponSpec,
} from './weapon-parts';
const RAKE = 0.42;
const lean = (y: number) => y * Math.tan(RAKE);
/** Barrel jacket section: heavy shoulders, flat top for the rib. */
const JACKET: P2[] = [
  [-13, 18],
  [-22, 26],
  [-22, 50],
  [-13, 60],
  [13, 60],
  [22, 50],
  [22, 26],
  [13, 18],
];
/** BREAKER-8: slab receiver, caged barrel, exposed magazine tube with a thick
 * ribbed slide handle, and a loading gate on the left where the hand works. */
export const BREAKER: WeaponSpec = {
  id: 'breaker',
  muzzle: [0, 38, 452],
  eject: [26, 40, 66],
  rear: [0, 82, -22],
  front: [0, 82, 430],
  parts: {
    body: {
      make(s) {
        // Receiver slab with a sloped back and chin.
        s.profile(
          OCHRE,
          [
            [-60, 0],
            [-70, 34, 5],
            [-44, 62, 6],
            [116, 62, 3],
            [122, 54],
            [122, -10],
            [112, -18, 3],
            [-20, -18, 4],
          ],
          44,
          { bevel: 4 },
        );
        s.profile(
          DARK,
          [
            [-34, -14],
            [104, -14],
            [96, -25, 3],
            [-14, -25, 3],
          ],
          34,
          { bevel: 2 },
        );
        s.both((k) => {
          // Bolted steel cheek plates.
          s.profile(
            STEEL,
            [
              [-52, 6, 2],
              [-58, 32, 3],
              [-40, 53, 3],
              [22, 53, 3],
              [30, 44, 2],
              [30, 20, 2],
              [18, 8, 2],
            ],
            4,
            { at: [k * 22, 0, 0], bevel: 1.2 },
          );
          if (s.low) return;
          for (const [f, y] of [
            [-47, 12],
            [-50, 32],
            [-34, 46],
            [20, 46],
            [22, 24],
            [10, 13],
          ] as const)
            s.stud(BRIGHT, 3.6, 2, [k * 24, y, f], k, true);
          s.stud(STEEL, 4.2, 2, [k * 22, -10, 110], k, true);
          s.stud(STEEL, 4.2, 2, [k * 22, 54, 112], k, true);
        });
        // Loading gate: a dark throat in a steel collar, on the left.
        s.box(RECESS, [1.4, 25, 62], [-21.6, 4, 70], undefined, 0);
        s.box(STEEL, [6, 4, 70], [-22, 18.6, 70], undefined, 1.4);
        s.box(STEEL, [6, 4, 70], [-22, -10.6, 70], undefined, 1.4);
        s.box(STEEL, [6, 32, 5], [-22, 4, 105], undefined, 1.4);
        // Ejection port on the right.
        s.box(RECESS, [1.4, 22, 62], [21.7, 40, 68], undefined, 0);
        s.box(STEEL, [5, 3.4, 68], [22, 52.6, 68], undefined, 1.2);
        s.box(STEEL, [5, 3.4, 68], [22, 27.4, 68], undefined, 1.2);
        // Caged barrel: bore tube, vented jacket plates, clamping bands.
        s.lathe(STEEL, barrel(15.5, 11, 110, 452), { at: [0, 38, 0] }, 22);
        s.both((k) => {
          s.profile(
            DARK,
            [
              [120, 27],
              [120, 50],
              [404, 50, 2],
              [414, 44, 2],
              [414, 32, 2],
              [404, 27, 2],
            ],
            3.4,
            {
              at: [k * 20, 0, 0],
              bevel: 1,
              holes: Array.from({ length: 9 }, (_, i) =>
                slot(142 + i * 29, 38.5, 13, 12, 7),
              ),
            },
          );
          s.box(
            DARK,
            [13, 3.4, 286],
            [k * 15, 55.4, 262],
            [0, 0, k * -0.86],
            1,
          );
          s.box(DARK, [11, 3.4, 286], [k * 16, 23.4, 262], [0, 0, k * 0.8], 1);
        });
        for (const f of s.low ? [126, 408] : [126, 312, 408])
          s.section(
            STEEL,
            JACKET.map(([x, y]) => [x * 1.07, (y - 39) * 1.07 + 39] as const),
            11,
            {
              at: [0, 0, f],
              bevel: 1.8,
            },
          );
        // Muzzle collar.
        s.lathe(
          DARK,
          [
            [15, 424],
            [19, 424],
            [20.5, 426],
            [20.5, 444],
            [18, 449],
            [15, 449],
          ],
          { at: [0, 38, 0] },
          22,
        );
        // Magazine tube, cap and hanger.
        s.lathe(
          STEEL,
          [
            [0, 100],
            [13, 100],
            [13, 398],
            [15.4, 398],
            [15.4, 416],
            [13, 420],
            [6, 420],
            [6, 423],
            [0, 423],
          ],
          { at: [0, 2, 0] },
          20,
        );
        s.section(
          DARK,
          [
            [-17, -13, 6],
            [-17, 26, 2],
            [17, 26, 2],
            [17, -13, 6],
          ],
          12,
          { at: [0, 0, 384], bevel: 1.6 },
        );
        // Top rib.
        s.box(DARK, [13, 6, 292], [0, 63, 262], undefined, 1.4);
        if (!s.low)
          for (let i = 0; i < 20; i++)
            s.box(RECESS, [9, 0.8, 5], [0, 66.1, 130 + i * 14], undefined, 0);
        // Grip and stock in one heavy sweep.
        s.profile(
          RUBBER,
          [
            [8, -18],
            [2, -40, 6],
            [lean(-104) + 26, -100, 6],
            [lean(-104) - 18, -112, 6],
            [lean(-60) - 34, -58, 16],
            [-46, -14, 6],
            [-50, -2],
          ],
          31,
          { bevel: 5 },
        );
        if (!s.low)
          s.both((k) => {
            for (let i = 0; i < 7; i++) {
              const y = -40 - i * 8.4;
              s.box(
                RUBBER,
                [1.8, 3.8, 28],
                [k * 15.4, y, lean(y) - 6],
                [-0.3, 0, 0],
                0.8,
              );
            }
          });
        s.profile(
          DARK,
          [
            [-56, 40, 3],
            [-52, 0, 3],
            [-96, -20, 10],
            [-236, -70, 4],
            [-236, 26, 4],
            [-100, 40, 8],
          ],
          27,
          { bevel: 4 },
        );
        s.box(POLYMER, [31, 16, 112], [0, 28, -164], [0.09, 0, 0], 4);
        for (let i = 0; i < (s.low ? 1 : 3); i++)
          s.profile(
            RUBBER,
            [
              [-232 - i * 9, 30, 4],
              [-232 - i * 9, -73, 4],
              [-240 - i * 9, -73, 4],
              [-240 - i * 9, 30, 4],
            ],
            33,
            { bevel: 2 },
          );
        // Guard.
        s.profile(
          DARK,
          [
            [2, -18],
            [58, -18],
            [58, -46, 7],
            [48, -56, 7],
            [12, -52, 7],
            [0, -40, 4],
          ],
          13,
          {
            bevel: 1.8,
            holes: [
              [
                [9, -24],
                [52, -24, 2],
                [52, -42, 6],
                [45, -50, 6],
                [16, -46, 6],
                [8, -36, 3],
              ],
            ],
          },
        );
        // Action release and cross-bolt safety.
        s.box(STEEL, [4, 6, 14], [-18, -20, 62], [0.2, 0, 0], 1.2);
        s.stud(AMBER, 4, 3, [-17, -20, 4], -1);
        s.label(STEEL, 'breaker', 11, [-24.02, 34, -13], 'left');
        s.label(STEEL, 'breaker', 11, [24.02, 34, -13], 'right');
        s.label(STEEL, 'breakerSerial', 5.4, [-24.02, 20, -16], 'left');
        s.label(OCHRE, 'hazard', 8, [-22.02, 34, 78], 'left');
        s.label(OCHRE, 'arrow', 8, [-22.02, 47, 74], 'left');
        s.label(OCHRE, 'eight', 9, [-22.02, 47, 98], 'left');
        s.label(DARK, 'caution', 5, [-17.02, -19.4, 30], 'left');
      },
    },
    sight: {
      pivot: [0, 62, -22],
      make(s) {
        // Rear: broad notch on a ramp. Front: thick blade with a pale face.
        s.profile(
          DARK,
          [
            [-20, -3],
            [-12, 9, 2],
            [14, 9, 2],
            [40, -3],
          ],
          26,
          { bevel: 1.8 },
        );
        s.both((k) => {
          s.profile(
            DARK,
            [
              [-8, 6],
              [-6, 21, 2],
              [4, 21, 2],
              [12, 6],
            ],
            7.4,
            { at: [k * 8.6, 0, 0], bevel: 1.1 },
          );
          if (!s.low) s.label(DARK, 'pale', 2.6, [k * 7.2, 16, -7.2], 'back');
        });
        s.profile(
          DARK,
          [
            [432, 2],
            [442, 20],
            [454, 20],
            [460, 2],
          ],
          5,
          { bevel: 0.9 },
        );
        if (!s.low) s.box(AMBER, [3.4, 5, 0.8], [0, 16, 440], [0.4, 0, 0], 0);
      },
    },
    trigger: {
      pivot: [0, -20, 32],
      make(s) {
        s.profile(
          STEEL,
          [
            [-4, 2],
            [6, 2],
            [3, -10, 5],
            [7, -24, 2],
            [1, -26, 1],
            [-4, -13, 6],
          ],
          8,
          { bevel: 1.4 },
        );
      },
    },
    // Slide handle: rubber ribs in a steel frame, twin action bars.
    action: {
      pivot: [0, 2, 246],
      make(s) {
        const tube: P2[] = [
          [-17, -19, 7],
          [-23, -8, 5],
          [-23, 13, 3],
          [-17, 19, 2],
          [17, 19, 2],
          [23, 13, 3],
          [23, -8, 5],
          [17, -19, 7],
        ];
        s.section(RUBBER, tube, 116, { bevel: 2.4 });
        for (const f of [-56, 56])
          s.section(
            STEEL,
            tube.map(([x, y, r]) => [x * 1.07, y * 1.07, r] as const),
            9,
            {
              at: [0, 0, f],
              bevel: 1.6,
            },
          );
        if (!s.low)
          for (let i = 0; i < 8; i++)
            s.section(
              RUBBER,
              tube.map(([x, y, r]) => [x * 1.06, y * 1.06, r] as const),
              6.4,
              {
                at: [0, 0, -42 + i * 12],
                bevel: 1.6,
              },
            );
        s.both((k) =>
          s.box(BRIGHT, [3, 7, 110], [k * 15.4, 9, -100], undefined, 0.8),
        );
      },
    },
    charging: {
      pivot: [0, 40, 70],
      make(s) {
        // Bolt face in the port, driven by the slide handle.
        s.box(BRIGHT, [3, 19, 56], [21, 0, 0], undefined, 1.2);
        if (!s.low) s.box(DARK, [1.6, 5, 20], [22.6, 2, 14], undefined, 0.5);
      },
    },
    shell: {
      make(s) {
        s.lathe(
          HULL,
          [
            [10.2, -16],
            [10.2, 34],
            [8.4, 38],
            [3, 37],
            [0, 36],
          ],
          {},
          16,
        );
        s.lathe(
          BRASS,
          [
            [0, -31],
            [3, -31],
            [3, -30],
            [11.4, -30],
            [11.4, -28],
            [10.5, -27],
            [10.5, -12],
            [10.1, -11],
          ],
          {},
          16,
        );
        if (!s.low)
          s.lathe(
            OCHRE,
            [
              [10.35, 14],
              [10.35, 20],
            ],
            {},
            16,
          );
      },
    },
  },
  right: {
    contact: [14.5, -52, -42],
    palm: [-0.8, 0.12, 0.6],
    fingers: [0.58, -0.24, 0.78],
    thumb: [-22, -4, 24],
    trigger: [2, -34, 35],
    solids: [
      {
        at: [0, -66, lean(-62) - 5],
        half: [17.5, 56, 26],
        rot: [-RAKE, 0, 0],
        round: 9,
      },
      { at: [0, 20, 30], half: [25, 42, 110], round: 4 },
    ],
  },
  supportOn: 'action',
  support: {
    contact: [-5, -21, -6],
    palm: [0.34, 0.94, 0],
    fingers: [0.72, -0.24, 0.64],
    thumb: [-25, 4, 44],
    solids: [{ at: [0, 4, 0], half: [25, 25, 70], round: 8 }],
  },
  load: {
    contact: [-9, -7, -20],
    palm: [0.75, 0.65, 0.1],
    fingers: [0.1, -0.05, 1],
    thumb: [-4, 11, 14],
    solids: [{ at: [0, 0, 2], half: [10.4, 10.4, 34], round: 10 }],
  },
};
