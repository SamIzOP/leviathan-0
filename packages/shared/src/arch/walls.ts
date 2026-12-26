/** Heights (metres above grade) of the structural walls that enforce district
 * order. They only have to beat the highest place a player can reach (18.4 m
 * roofs and galleries plus a mantle); architecture in front of them makes the
 * skyline. tests and the escape search verify confinement. */
export const WALL = { perimeter: 26, partition: 25, divider: 22 } as const;
