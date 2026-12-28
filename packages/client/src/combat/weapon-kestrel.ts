import { RECESS, type P2 } from './weapon-geometry';
import {
  AMBER,
  BRASS,
  BRIGHT,
  DARK,
  POLYMER,
  RUBBER,
  STEEL,
  barrel,
  slot,
  type WeaponSpec,
} from './weapon-parts';
/** Grip and magazine lean: the bottom sits behind the top. */
const RAKE = 0.27;
const lean = (y: number) => y * Math.tan(RAKE);
/** KESTREL-9: compact slab-sided sidearm. Stepped slide with three raked vents
 * over a bronze barrel, squared guard, ribbed nose weight. */
export const KESTREL: WeaponSpec = {
  id: 'kestrel',
  muzzle: [0, 17, 176],
  eject: [6, 26, 70],
  rear: [0, 40, -8],
  front: [0, 40, 146],
  parts: {
    body: {
      make(s) {
        // Barrel, chamber hood and guide rod seen through the vents and port.
        s.lathe(BRASS, barrel(6.6, 4.4, 40, 173), { at: [0, 17, 0] }, 18);
        s.box(BRIGHT, [15, 14, 36], [0, 20, 71], undefined, 1.4);
        if (!s.low)
          s.lathe(DARK, barrel(3.6, 2, 60, 164), { at: [0, 5, 0] }, 10);
        // Frame: dust cover, rail and beavertail.
        s.profile(
          DARK,
          [
            [-30, -1],
            [-34, -5, 2],
            [-24, -12, 5],
            [24, -16],
            [66, -16],
            [74, -21, 2],
            [118, -21, 2],
            [126, -15],
            [156, -15, 2],
            [160, -10],
            [160, -1],
          ],
          23,
          { bevel: 1.6 },
        );
        s.both((k) => {
          s.box(DARK, [2.4, 3, 172], [k * 12, -1.6, 62], undefined, 0.8);
          if (!s.low)
            for (let i = 0; i < 4; i++)
              s.box(
                RECESS,
                [1.4, 5, 3.4],
                [k * 11.4, -18, 80 + i * 9.5],
                undefined,
                0,
              );
        });
        // Nose weight: three steel ribs under the muzzle.
        for (let i = 0; i < (s.low ? 1 : 3); i++)
          s.profile(
            STEEL,
            [
              [128 + i * 10, -13],
              [135 + i * 10, -13],
              [133.5 + i * 10, -22, 1],
              [128 + i * 10, -22, 1],
            ],
            19,
            { bevel: 1 },
          );
        // Squared trigger guard.
        s.profile(
          DARK,
          [
            [18, -13],
            [80, -13],
            [80, -30, 6],
            [72, -48, 6],
            [28, -48, 7],
            [14, -34, 4],
          ],
          11,
          {
            bevel: 1.4,
            holes: [
              [
                [23, -17],
                [74, -17, 3],
                [74, -31, 5],
                [68, -43, 5],
                [31, -43, 6],
                [21, -32, 4],
              ],
            ],
          },
        );
        // Raked grip: steel core, ribbed rubber panels, painted heel.
        const grip: P2[] = [
          [25, -10],
          [24, -30, 6],
          [lean(-112) + 22, -110, 3],
          [lean(-112) - 27, -113, 4],
          [lean(-60) - 26, -62, 14],
          [-26, -22, 9],
          [-26, -8],
        ];
        s.profile(DARK, grip, 25, { bevel: 3 });
        s.both((k) => {
          s.profile(
            RUBBER,
            [
              [17, -21, 4],
              [lean(-104) + 15, -100, 3],
              [lean(-104) - 21, -103, 4],
              [lean(-60) - 20, -62, 12],
              [-20, -27, 7],
            ],
            4.6,
            { at: [k * 12.6, 0, 0], bevel: 1.5 },
          );
          if (s.low) return;
          for (let i = 0; i < 9; i++) {
            const y = -34 - i * 7.4;
            s.box(
              RUBBER,
              [1.6, 3, 29],
              [k * 15, y, lean(y) - 3],
              [-0.12, 0, 0],
              0.6,
            );
          }
          s.stud(STEEL, 3.2, 1.2, [k * 14.6, -26.5, lean(-26) + 3], k, true);
          s.stud(STEEL, 3.2, 1.2, [k * 14.6, -100, lean(-100) - 3], k, true);
          // Frame pins.
          s.stud(BRIGHT, 2.2, 0.8, [k * 11.4, -8, 46], k);
          s.stud(BRIGHT, 1.8, 0.8, [k * 11.4, -9, 14], k);
        });
        // Backstrap ribs.
        if (!s.low)
          for (let i = 0; i < 8; i++) {
            const y = -36 - i * 8,
              // On the straight stretches of the grip's rear outline.
              back =
                y > -62
                  ? -26 + ((y + 22) / 40) * 16.6
                  : -42.6 + ((y + 62) / 51) * 15.4;
            s.box(RUBBER, [17, 3, 3], [0, y, back + 0.5], [-RAKE, 0, 0], 0.8);
          }
        // Slide stop, magazine catch, safety.
        s.profile(
          STEEL,
          [
            [24, -3, 1],
            [58, -3, 1],
            [58, -7, 1],
            [40, -8],
            [34, -11, 2],
            [24, -10, 2],
          ],
          3,
          { at: [-13, 0, 0], bevel: 0.7 },
        );
        s.lathe(
          STEEL,
          [
            [4.4, 0],
            [4.4, 2.6],
            [3.6, 3.4],
            [0, 3.4],
          ],
          { at: [-11, -24, 16], rot: [0, Math.PI / 2, 0] },
          14,
        );
        s.profile(
          STEEL,
          [
            [-20, -3, 1],
            [-2, -3, 1],
            [-2, -8, 2],
            [-14, -9, 2],
          ],
          3.4,
          { at: [-13, 0, 0], bevel: 0.7 },
        );
        s.label(DARK, 'kestrelSerial', 5, [-11.62, -10.5, 98], 'left');
        s.label(DARK, 'safe', 3.6, [-11.62, -12.4, -9], 'left');
      },
    },
    action: {
      make(s) {
        const top = 33;
        s.profile(
          STEEL,
          [
            [-26, 0],
            [-29, 5],
            [-26, 25],
            [-20, top],
            [50, top],
            [53, 23],
            [89, 23],
            [92, top],
            [118, top],
            [126, top - 4],
            [163, top - 4],
            [168, top - 9],
            [168, 5],
            [163, 0],
          ],
          25,
          {
            bevel: 2.6,
            holes: [
              slot(106, 16, 6, 15, 6),
              slot(120, 16, 6, 15, 6),
              slot(134, 16, 6, 15, 6),
            ],
          },
        );
        // Left wall of the port, so the opening faces up and right.
        s.box(STEEL, [3, 9, 38], [-10.4, 27, 71], undefined, 0.8);
        s.both((k) => {
          // Lower flat stands proud: the slide steps instead of being a slab.
          s.profile(
            STEEL,
            [
              [-25, 0.6],
              [95, 0.6],
              [99, 7],
              [-26, 7],
            ],
            3,
            { at: [k * 12.4, 0, 0], bevel: 1 },
          );
          if (s.low) return;
          for (let i = 0; i < 7; i++)
            s.box(
              DARK,
              [2.2, 17, 2.4],
              [k * 12.4, 16.5, -20 + i * 5.4],
              [-0.3, 0, 0],
              0.6,
            );
          for (let i = 0; i < 3; i++)
            s.box(
              DARK,
              [2, 12, 2.2],
              [k * 12.4, 15, 149 + i * 5],
              [-0.3, 0, 0],
              0.6,
            );
          s.stud(BRIGHT, 2, 0.7, [k * 12.4, 26, 40], k, true);
        });
        // Top flat with longitudinal flutes.
        if (!s.low)
          for (const x of [-4, 0, 4])
            s.box(DARK, [1.4, 1, 40], [x, top, 18], undefined, 0.3);
        // Rear sight: two posts and a base, front post with a painted face.
        s.profile(
          DARK,
          [
            [-20, top - 1],
            [-18, top + 3],
            [2, top + 3],
            [6, top - 1],
          ],
          21,
          { bevel: 1 },
        );
        s.both((k) => {
          s.box(DARK, [6.2, 8, 7], [k * 6.2, 36.2, -7], undefined, 0.8);
          if (!s.low) s.label(DARK, 'pale', 2, [k * 5.6, 37, -10.7], 'back');
        });
        s.profile(
          DARK,
          [
            [136, 28],
            [142, 40],
            [147, 40],
            [152, 28],
          ],
          3.6,
          { bevel: 0.6 },
        );
        if (!s.low) s.label(DARK, 'amber', 2.6, [0, 37, 140.2], 'back');
        s.label(STEEL, 'kestrel', 7.5, [-12.66, 16, 45], 'left');
        s.label(STEEL, 'kestrel', 7.5, [12.66, 16, 45], 'right');
        s.box(AMBER, [1.2, 2.4, 9], [-12.6, 24.5, 88], undefined, 0.3);
      },
    },
    trigger: {
      pivot: [0, -13, 50],
      make(s) {
        s.profile(
          STEEL,
          [
            [-4, 2],
            [5, 2],
            [3, -8, 4],
            [6, -19, 2],
            [1, -21, 1],
            [-3, -11, 5],
          ],
          7,
          { bevel: 1.2 },
        );
      },
    },
    magazine: {
      pivot: [0, -58, lean(-58) - 2],
      rot: [-RAKE, 0, 0],
      make(s) {
        s.box(STEEL, [19, 104, 34], [0, 2, 0], undefined, 2);
        s.profile(
          POLYMER,
          [
            [-26, -50, 1],
            [24, -50, 1],
            [27, -55, 2],
            [25, -61, 2],
            [-24, -61, 3],
            [-28, -56, 2],
          ],
          27,
          { bevel: 1.6 },
        );
        s.box(AMBER, [28, 2.2, 14], [0, -55.4, -8], undefined, 0.4);
        if (s.low) return;
        s.both((k) => {
          s.box(DARK, [1, 78, 3], [k * 9.4, 4, 9], undefined, 0.3);
          for (let i = 0; i < 5; i++)
            s.stud(RECESS, 1.9, 0.3, [k * 9.5, -30 + i * 15, -6], k);
        });
        // Top round between the feed lips.
        s.lathe(
          BRASS,
          [
            [0, -13],
            [4.8, -13],
            [4.8, 6],
            [4.4, 8],
            [0, 8],
          ],
          { at: [0, 56, -2] },
          12,
        );
        s.lathe(
          BRIGHT,
          [
            [4.4, 7],
            [4, 12],
            [2, 15.5],
            [0, 16],
          ],
          { at: [0, 56, -2] },
          12,
        );
      },
    },
  },
  right: {
    contact: [11, -46, -27],
    palm: [-0.8, 0.05, 0.6],
    fingers: [0.6, -0.12, 0.8],
    thumb: [-15, -12, 34],
    trigger: [2, -25, 53],
    solids: [
      {
        at: [0, -62, lean(-62) - 2],
        half: [15.5, 56, 25],
        rot: [-RAKE, 0, 0],
        round: 9,
      },
      { at: [0, 8, 60], half: [13, 26, 100], round: 3 },
    ],
  },
  supportOn: 'body',
  support: {
    contact: [-25, -68, 8],
    palm: [0.82, 0.1, -0.45],
    fingers: [0.42, -0.25, 0.88],
    thumb: [-15, -12, 68],
    solids: [
      {
        at: [2, -64, lean(-62) + 4],
        half: [27, 40, 41],
        rot: [-RAKE, 0, 0],
        round: 18,
      },
      { at: [0, 0, 60], half: [14, 34, 100], round: 3 },
    ],
  },
  load: {
    contact: [-10, -44, -2],
    palm: [1, 0.25, 0.1],
    fingers: [0.05, -0.1, 1],
    thumb: [11, -20, 12],
    solids: [{ at: [0, -24, 0], half: [11, 60, 19], round: 3 }],
  },
  rackOn: 'action',
  rack: {
    contact: [-13, 26, -8],
    palm: [0.55, -0.82, 0.1],
    fingers: [0.75, 0.45, 0.45],
    thumb: [13, 20, 6],
    solids: [{ at: [0, 16, 60], half: [13.5, 18, 90], round: 3 }],
  },
};
