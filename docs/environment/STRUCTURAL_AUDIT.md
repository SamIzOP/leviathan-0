# Structural audit

`npm run level:structural-audit` rebuilds the level, checks it and writes [structural-audit.json](structural-audit.json). It exits with an error if anything fails. Current result: **0 failures**.

| Check                            | What fails it                                             | Now |
| -------------------------------- | --------------------------------------------------------- | --: |
| Unsupported objects              | A piece with no chain of contact to the ground            |   0 |
| Disconnected roofs               | The same, for roofs and vaults                            |   0 |
| Floating buildings               | A building whose lowest solid is above ground             |   0 |
| Unsupported platforms            | A deck point more than 10 m from any support              |   0 |
| Machinery intersecting buildings | Equipment, furniture or scenes sunk into other solids     |   0 |
| Pipes ending unexpectedly        | A line that does not end at its plant, or lacks a support |   0 |
| Stairs without landings          | A flight with no floor at its head or foot                |   0 |
| Bridges without supported ends   | A bridge end that rests on nothing                        |   0 |

Checked: 71,995 pieces, 7,633 solids, 65 buildings, 29 stair flights, 12 bridges, 25 service lines. The same support check found 171 loose pieces in the previous build.

## Service lines

| Line                                          | Length | Longest span | Supports |
| --------------------------------------------- | -----: | -----------: | -------: |
| water/vale-pump-house-vale-filter-house       |   76 m |       16.5 m |        7 |
| water/vale-pump-house-ravel-boiler-house      |  301 m |         21 m |       26 |
| steam/ravel-boiler-house-vesper-blowing-house |  165 m |         30 m |        9 |
| steam/vesper-blowing-house-machine-shop       |   39 m |       16.5 m |        1 |
| steam/machine-shop-erecting-hall              |   24 m |        4.5 m |        1 |
| condensate/machine-shop-vale-cooling-east     |  128 m |         30 m |        6 |
| fuel/gas-producers-vale-booster-house         |  192 m |         33 m |       12 |
| fuel/gas-producers-vesper-cast-house          |   82 m |         48 m |        4 |
| air/compressor-house-pattern-store            |   23 m |       10.5 m |        2 |
| air/compressor-house-branch-offices           |  130 m |         24 m |       10 |
| drainage/slag-ash-breaker-vale-digesters      |   75 m |         33 m |        4 |
| control/vesper-control-vesper-stoves          |  102 m |         18 m |        8 |
| power/rectifier-station-pattern-store         |  103 m |       10.5 m |       11 |
| power/pattern-store-compressor-house          |   23 m |       16.5 m |        0 |
| power/compressor-house-branch-offices         |  124 m |         51 m |        7 |
| power/branch-offices-signal-control           |  159 m |         27 m |       15 |
| power/signal-control-communal-workshop        |   67 m |       10.5 m |        7 |
| power/rectifier-station-gas-producers         |  163 m |         24 m |        9 |
| power/gas-producers-vesper-blowing-house      |   32 m |          9 m |        1 |
| power/vesper-blowing-house-vesper-control     |   78 m |         18 m |        6 |
| power/vesper-control-slag-sinter-shed         |   95 m |         36 m |        5 |
| power/slag-sinter-shed-ravel-gatehouse        |   67 m |       19.5 m |        5 |
| tramway/kainos-goods-shed-slag-junction-house |  483 m |          0 m |        0 |
| tramway/slag-sinter-shed-machine-shop         |   90 m |          0 m |        0 |
| tramway/machine-shop-vesper-cast-house        |  407 m |          0 m |        0 |

Tramways lie on the ground, so they have no supports. Spans over 18 m carry a truss.

## Found and fixed on the way

- The two pit stairs climbed to the middle of the lowered yards instead of their edge. An old bug; they are turned round.
- A basin bridge and the digester bridge ended in the air.
- Two roofs in the merged branch stood level with the gate wall beside them. They cannot be reached, but a jump from there would have skipped a gate, so firewalls now stand on both walls.

## Limits

"Supported" means touching, not calculated load. Trim out of reach is drawn but not solid.
