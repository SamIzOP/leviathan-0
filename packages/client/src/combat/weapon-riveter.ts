import { RECESS, type P2 } from './weapon-geometry';
import {
  AMBER,
  BRASS,
  BRIGHT,
  DARK,
  GREEN,
  POLYMER,
  RUBBER,
  STEEL,
  barrel,
  slot,
  type WeaponSpec,
} from './weapon-parts';
const RAKE = 0.3;
const lean = (y: number) => y * Math.tan(RAKE);
/** Handguard section: a flat-bottomed, broad-shouldered octagon. */
const GUARD: P2[] = [
  [-14, 6],
  [-23, 16],
  [-23, 42],
  [-13, 54],
  [13, 54],
  [23, 42],
  [23, 16],
  [14, 6],
];
/** RIVETER-30: angular pressed-steel rifle. Riveted green panels over a steel
 * trunnion, a bolt handle that rides in a long left slot, a bridge sight. */
export const RIVETER: WeaponSpec = {
  id: 'riveter',
  muzzle: [0, 30, 424],
  eject: [24, 36, 92],
  rear: [0, 96, 6],
  front: [0, 96, 318],
  parts: {
    body: {
      make(s) {
        // Upper receiver: wedge nose, sloped back, slot for the bolt handle.
        s.profile(
          GREEN,
          [
            [-72, 6],
            [-72, 44, 3],
            [-52, 60, 4],
            [20, 66],
            [150, 66, 3],
            [168, 56],
            [168, 6],
          ],
          38,
          {
            bevel: 3,
          },
        );
        // Lower receiver and magazine well.
        s.profile(
          DARK,
          [
            [-60, 8],
            [-66, -4, 4],
            [-20, -14, 3],
            [46, -14],
            [50, -40, 2],
            [54, -44, 2],
            [112, -40, 2],
            [116, -30, 3],
            [112, -10, 3],
            [160, -4, 3],
            [160, 8],
          ],
          32,
          { bevel: 2.2 },
        );
        s.both((k) => {
          // Pressed side panel, its frame and rivets.
          s.profile(
            GREEN,
            [
              [-60, 12, 2],
              [-60, 40, 2],
              [-44, 52, 2],
              [30, 56, 2],
              [44, 44, 2],
              [44, 12, 2],
            ],
            3,
            { at: [k * 19.4, 0, 0], bevel: 1 },
          );
          s.box(DARK, [3, 5, 100], [k * 19, 10.5, 108], undefined, 0.8);
          // Magazine well lips and bracing.
          s.box(STEEL, [3, 5, 60], [k * 16, -40, 82], [0.06, 0, 0], 0.9);
          if (s.low) return;
          for (const [f, y] of [
            [-54, 16],
            [-54, 36],
            [-38, 48],
            [-6, 51],
            [26, 52],
            [39, 41],
            [39, 16],
            [-8, 16],
          ] as const)
            s.stud(STEEL, 2.5, 1.3, [k * 20.9, y, f], k);
          for (let i = 0; i < 3; i++)
            s.box(
              DARK,
              [2.4, 18, 4],
              [k * 16.2, -26, 62 + i * 15],
              [-0.2, 0, 0],
              0.8,
            );
          s.stud(BRIGHT, 3.6, 1.6, [k * 16, 0, 146], k, true);
          s.stud(BRIGHT, 3.6, 1.6, [k * 16, -4, -46], k, true);
          s.stud(STEEL, 2, 1, [k * 16, -6, 30], k);
          s.stud(STEEL, 2, 1, [k * 16, -6, 14], k);
          s.label(
            DARK,
            'service',
            5.5,
            [k * 16.12, -4, 100],
            k > 0 ? 'right' : 'left',
          );
        });
        // Bolt track: a real dark channel with steel rails on the left.
        s.box(RECESS, [1.5, 10, 104], [-18.7, 50, 102], undefined, 0);
        s.box(STEEL, [4, 3.4, 110], [-19, 57, 102], undefined, 1);
        s.box(STEEL, [4, 3.4, 110], [-19, 43.4, 102], undefined, 1);
        s.box(STEEL, [4, 17, 4], [-19, 50, 158], undefined, 1);
        // Ejection port and brass deflector on the right.
        s.box(RECESS, [1.5, 17, 46], [18.8, 36, 92], undefined, 0);
        s.box(STEEL, [3.4, 3, 52], [19.4, 46, 92], undefined, 0.8);
        s.box(STEEL, [3.4, 3, 52], [19.4, 26, 92], undefined, 0.8);
        s.profile(
          STEEL,
          [
            [56, 25],
            [66, 25],
            [66, 47],
            [60, 47],
          ],
          9,
          { at: [21, 0, 0], bevel: 1.4 },
        );
        // Barrel, gas block, muzzle brake with ported baffles.
        s.lathe(STEEL, barrel(8.6, 5, 150, 372), { at: [0, 30, 0] }, 18);
        s.section(
          DARK,
          [
            [-11, 18, 2],
            [-11, 42, 2],
            [-6, 50, 2],
            [6, 50, 2],
            [11, 42, 2],
            [11, 18, 2],
          ],
          16,
          { at: [0, 0, 340], bevel: 1.4 },
        );
        s.profile(
          DARK,
          [
            [366, 20, 2],
            [366, 40, 2],
            [418, 40],
            [424, 36],
            [424, 24],
            [416, 18],
          ],
          23,
          {
            bevel: 2.4,
            holes: [
              slot(380, 30, 6, 13, 4),
              slot(393, 30, 6, 13, 4),
              slot(406, 30, 6, 13, 4),
            ],
          },
        );
        s.lathe(
          BRIGHT,
          [
            [9.5, 423],
            [9.5, 425],
            [8, 426],
            [5.6, 426],
            [5.6, 400],
            [0, 400],
          ],
          { at: [0, 30, 0] },
          16,
        );
        // Handguard: riveted shell, raked vents, dark lining, gas tube.
        s.section(GREEN, GUARD, 158, { at: [0, 0, 246], bevel: 2 });
        s.both((k) => {
          for (let i = 0; i < (s.low ? 0 : 6); i++) {
            const f = 190 + i * 22;
            s.profile(RECESS, slot(f, 29, 8, 19, 8), 1.2, {
              at: [k * 22.8, 0, 0],
              bevel: 0,
            });
            s.profile(DARK, slot(f, 29, 10.5, 21.5, 8), 1, {
              at: [k * 22.7, 0, 0],
              bevel: 0.4,
            });
            s.stud(STEEL, 2, 1.2, [k * 22.8, 44 - 5, f + 13], k);
            s.stud(STEEL, 2, 1.2, [k * 22.8, 18.5, f + 5], k);
          }
          // End bands.
        });
        for (const f of [172, 320])
          s.section(
            DARK,
            GUARD.map(([x, y]) => [x * 1.06, (y - 30) * 1.06 + 30] as const),
            9,
            {
              at: [0, 0, f],
              bevel: 1.4,
            },
          );
        // Top rib with cross cuts, from the receiver to the front sight.
        s.box(DARK, [15, 6, 168], [0, 57, 246], undefined, 1.2);
        if (!s.low)
          for (let i = 0; i < 13; i++)
            s.box(RECESS, [11, 0.8, 4], [0, 60, 176 + i * 11.6], undefined, 0);
        // Grip.
        s.profile(
          RUBBER,
          [
            [18, -10],
            [16, -34, 6],
            [lean(-116) + 24, -112, 5],
            [lean(-116) - 20, -118, 5],
            [lean(-60) - 28, -60, 16],
            [-30, -26, 8],
            [-34, -10],
          ],
          28,
          { bevel: 4.5 },
        );
        if (!s.low)
          s.both((k) => {
            for (let i = 0; i < 8; i++) {
              const y = -40 - i * 8;
              s.box(
                RUBBER,
                [1.6, 3.4, 27],
                [k * 13.8, y, lean(y) - 3],
                [-0.14, 0, 0],
                0.7,
              );
            }
            s.stud(STEEL, 3.4, 1, [k * 13.6, -28, -8], k, true);
          });
        // Trigger guard.
        s.profile(
          DARK,
          [
            [8, -12],
            [56, -12],
            [56, -44, 6],
            [44, -50, 5],
            [14, -46, 6],
            [6, -36, 4],
          ],
          11,
          {
            bevel: 1.4,
            holes: [
              [
                [15, -17],
                [51, -17, 2],
                [51, -40, 6],
                [42, -45, 5],
                [18, -41, 5],
                [14, -32, 3],
              ],
            ],
          },
        );
        // Stock: skeleton strut, cheek rail and rubber butt.
        s.profile(
          DARK,
          [
            [-62, 50, 3],
            [-62, 4],
            [-96, -8, 8],
            [-224, -56, 6],
            [-234, -56, 2],
            [-234, 42, 3],
            [-200, 48, 4],
          ],
          22,
          {
            bevel: 3,
            holes: [
              [
                [-88, 30, 6],
                [-92, 8, 6],
                [-206, -34, 8],
                [-208, 24, 6],
              ],
            ],
          },
        );
        s.box(POLYMER, [28, 13, 108], [0, 46, -146], [0.03, 0, 0], 3);
        s.profile(
          RUBBER,
          [
            [-230, 46, 5],
            [-230, -60, 5],
            [-246, -58, 8],
            [-243, 44, 8],
          ],
          28,
          { bevel: 3 },
        );
        // Fire selector.
        s.lathe(
          STEEL,
          [
            [6, 0],
            [6, 2],
            [5, 3],
            [0, 3],
          ],
          { at: [-15.6, -2, -14], rot: [0, Math.PI / 2, 0] },
          14,
        );
        s.box(STEEL, [3, 4, 17], [-19, -2, -8], [0.35, 0, 0], 1);
        s.label(DARK, 'fire', 4, [-16.12, -10, 6], 'left');
        s.label(GREEN, 'riveter', 11, [-21.02, 28, 4], 'left');
        s.label(GREEN, 'riveter', 11, [21.02, 28, 4], 'right');
        s.label(DARK, 'riveterSerial', 5.4, [-20.62, 10.6, 104], 'left');
        s.label(GREEN, 'hazard', 7, [-21.02, 44.5, -8], 'left');
        s.label(GREEN, 'bay', 9, [19.12, 58, 124], 'right');
      },
    },
    // Bridge sight: rear hex aperture, protected front post, common spine.
    sight: {
      pivot: [0, 66, 0],
      make(s) {
        s.profile(
          DARK,
          [
            [-22, -2],
            [-16, 8, 2],
            [22, 8, 2],
            [30, -2],
          ],
          19,
          { bevel: 1.6 },
        );
        const hex = (r: number): P2[] =>
          Array.from({ length: 8 }, (_, i) => {
            const a = ((i + 0.5) / 8) * Math.PI * 2;
            return [Math.cos(a) * r, 30 + Math.sin(a) * r * 0.94] as const;
          });
        s.section(DARK, hex(14.6), 9, {
          at: [0, 0, 6],
          bevel: 1.1,
          holes: [hex(11.4)],
        });
        s.box(DARK, [11, 12, 9], [0, 12.4, 6], undefined, 1.4);
        s.both((k) => {
          s.stud(BRIGHT, 3.4, 1.8, [k * 9.4, 3.4, 4], k, true);
          // Aperture ticks help the eye centre the ring.
          s.box(AMBER, [3.4, 1.1, 2], [k * 10.4, 30, 3], undefined, 0.2);
        });
        // Front post between raked ears.
        s.profile(
          DARK,
          [
            [300, -8],
            [308, 4, 2],
            [328, 4, 2],
            [334, -8],
          ],
          17,
          { bevel: 1.4 },
        );
        s.both((k) =>
          s.profile(
            DARK,
            [
              [306, 0],
              [312, 34, 3],
              [322, 34, 3],
              [330, 0],
            ],
            2.6,
            { at: [k * 10.5, 0, 0], bevel: 0.7 },
          ),
        );
        s.profile(
          STEEL,
          [
            [314, 2],
            [316, 30],
            [320, 30],
            [322, 2],
          ],
          2.6,
          { bevel: 0.5 },
        );
        if (!s.low) s.box(AMBER, [2.8, 4, 0.6], [0, 27.6, 314.9], undefined, 0);
      },
    },
    trigger: {
      pivot: [0, -14, 34],
      make(s) {
        s.profile(
          STEEL,
          [
            [-4, 2],
            [5, 2],
            [2, -9, 5],
            [6, -21, 2],
            [1, -23, 1],
            [-4, -12, 6],
          ],
          7,
          { bevel: 1.2 },
        );
      },
    },
    // Bolt handle and the carrier that shows in both slots.
    charging: {
      pivot: [0, 50, 146],
      make(s) {
        s.box(BRIGHT, [5, 8, 40], [-17, 0, -14], undefined, 1);
        s.box(STEEL, [15, 7.5, 10], [-25, 0, 0], undefined, 1.8);
        s.lathe(
          RUBBER,
          [
            [0, 0],
            [5, 0],
            [6.4, 2],
            [6.8, 22],
            [5.6, 25],
            [0, 25],
          ],
          { at: [-29, 0, 0], rot: [0, Math.PI / 2, 0] },
          14,
        );
      },
    },
    action: {
      pivot: [0, 36, 92],
      make(s) {
        s.box(BRIGHT, [3, 14, 44], [18, 0, 0], undefined, 1);
        if (s.low) return;
        for (let i = 0; i < 4; i++)
          s.box(DARK, [1, 12, 1.6], [19.4, 0, -14 + i * 5], undefined, 0);
      },
    },
    magazine: {
      pivot: [0, -34, 84],
      rot: [0.1, 0, 0],
      make(s) {
        s.profile(
          STEEL,
          [
            [-24, 34],
            [-24, -44],
            [-18, -126, 3],
            [32, -118, 3],
            [25, -42],
            [25, 34],
          ],
          23,
          { bevel: 2.4 },
        );
        s.profile(
          POLYMER,
          [
            [-20, -122, 2],
            [-19, -138, 4],
            [36, -129, 4],
            [36, -113, 2],
          ],
          29,
          { bevel: 2 },
        );
        if (s.low) return;
        s.both((k) => {
          for (const f of [-13, 2, 16])
            s.profile(
              STEEL,
              [
                [f - 2.4, 0],
                [f - 2.4, -44],
                [f + 3.4, -112],
                [f + 8.6, -112],
                [f + 2.8, -44],
                [f + 2.8, 0],
              ],
              2.6,
              { at: [k * 11.2, 0, 0], bevel: 0.9 },
            );
          s.label(
            POLYMER,
            'thirty',
            8,
            [k * 14.62, -126, 8],
            k > 0 ? 'right' : 'left',
          );
          s.box(AMBER, [1, 9, 40], [k * 11.4, -24, 1], undefined, 0.2);
        });
        s.lathe(
          BRASS,
          [
            [0, -22],
            [5, -22],
            [5, 8],
            [3.2, 13],
            [3.2, 16],
            [0, 16],
          ],
          { at: [0, 36, 0] },
          12,
        );
        s.lathe(
          BRIGHT,
          [
            [3.1, 15],
            [2.2, 20],
            [0, 24],
          ],
          { at: [0, 36, 0] },
          12,
        );
      },
    },
    foregrip: {
      pivot: [0, 4, 246],
      make(s) {
        // Rubber-clad lower rail with an angled hand stop.
        s.profile(
          RUBBER,
          [
            [-72, 4],
            [-72, -7, 3],
            [40, -7],
            [50, -22, 5],
            [62, -22, 4],
            [72, -4, 4],
            [72, 4],
          ],
          29,
          { bevel: 3 },
        );
        if (!s.low)
          for (let i = 0; i < 9; i++)
            s.box(
              RUBBER,
              [27, 2.6, 5],
              [0, -7.4, -64 + i * 11.4],
              undefined,
              1,
            );
      },
    },
  },
  right: {
    contact: [12.5, -50, -34],
    palm: [-0.8, 0.05, 0.6],
    fingers: [0.6, -0.14, 0.8],
    thumb: [-20, -8, 26],
    trigger: [2, -27, 37],
    solids: [
      {
        at: [0, -66, lean(-62) - 4],
        half: [16, 56, 24],
        rot: [-RAKE, 0, 0],
        round: 9,
      },
      { at: [0, 22, 40], half: [21, 34, 120], round: 3 },
    ],
  },
  supportOn: 'body',
  support: {
    contact: [-4, -6, 222],
    palm: [0.32, 0.94, 0.05],
    fingers: [0.62, -0.2, 0.76],
    thumb: [-24, 24, 278],
    solids: [{ at: [0, 26, 246], half: [24, 31, 90], round: 9 }],
  },
  load: {
    contact: [-13, -86, -4],
    palm: [1, 0.15, 0.1],
    fingers: [0.08, -0.05, 1],
    thumb: [13, -60, 12],
    solids: [{ at: [0, -60, 4], half: [13, 78, 27], round: 4 }],
  },
  rackOn: 'charging',
  rack: {
    contact: [-69, 11, -30],
    palm: [0.05, -0.96, 0.25],
    fingers: [0.12, 0.24, 0.96],
    thumb: [-27, -8, -16],
    trigger: [-38, -6, 14],
    solids: [
      { at: [-40, 0, 0], half: [16, 6.8, 6.8], round: 5 },
      { at: [0, 20, -40], half: [23, 48, 160], round: 3 },
    ],
  },
};
