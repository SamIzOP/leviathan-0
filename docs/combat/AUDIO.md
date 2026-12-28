# Weapon audio

All weapon sound is synthesised at run time; the game works with no audio files at all.
The numbers below were measured from offline renders of the shipped code. Nobody has
listened to them, so realism and taste are still to be judged by a person.

    npx tsx scripts/audio-measure.ts weapons docs/combat/audio [folder for full WAV files]

writes `docs/combat/audio/weapons.json` and a sample of the weapons in turn
(`weapons.webm`).

## How it is built

| File                                      | Contents                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| `packages/client/src/combat/synth.ts`     | Pure functions that compute samples: shots, distant shots, handling, impacts, cases, echoes |
| `packages/client/src/combat/mixer.ts`     | Voices, priorities, limiter, echo of the space, clip cache, recordings                      |
| `packages/client/src/combat/audio.ts`     | What the game calls: `fire`, `cue`, `impact`, `casing`, and the older effects               |
| `packages/client/src/combat/acoustics.ts` | Which kind of space the listener is in, from nine rays                                      |

- A shot is a transient, a low body, a mechanical middle, a crack and a tail. Each weapon
  has four takes, computed once and reused; playback speed varies a little.
- Remote shots cross-fade to a distant version, lose level with distance and are placed
  with head-related filtering. Impacts and cases use cheaper panning.
- The space answers through a convolver: street, alley, room, hall or passage. Changing
  space swaps to a second convolver so the old tail rings out.
- Reload sounds follow the simulation's cues, so a cancelled reload goes quiet.
- At most 32 voices. When full, the least important oldest voice goes: cases, impacts,
  remote shots, world sounds, own weapon last. Remote shots are capped at 16, impacts at
  7, cases at 4.
- A limiter on the weapon bus and a soft ceiling on the master output.

## Recordings

Add a key to `audio` in `packages/client/public/asset-manifest.json`; the synthesis is
used until the file is decoded, and whenever it is missing. Examples: `combat.fire.riveter`,
`combat.cue.riveter.rack`, `combat.impact.steel`, `combat.space.hall`.

## Measurements

| Weapon     | One shot (LUFS) | True peak (dBFS) | Sustained (LUFS) | 90 % of the energy within |
| ---------- | --------------- | ---------------- | ---------------- | ------------------------- |
| Kestrel-9  | -24.5           | -10.5            | -21.6            | 30 ms                     |
| Riveter-30 | -29.3           | -12.7            | -20.4            | 35 ms                     |
| Breaker-8  | -19.3           | -9.6             | -19.8            | 115 ms                    |

The rifle's single shot is quietest on purpose: it fires the most often.

| Check                                            | Result                                        |
| ------------------------------------------------ | --------------------------------------------- |
| Third-octave difference, Kestrel / Riveter       | 16.2 dB                                       |
| Third-octave difference, Kestrel / Breaker       | 18.9 dB                                       |
| Third-octave difference, Riveter / Breaker       | 8.2 dB                                        |
| Difference between takes of one weapon           | 1.1 to 1.4 dB                                 |
| Eight rifles at once, 368 shots, default volumes | true peak -8.5 dBFS, 0 clipped samples        |
| The same with every volume slider at full        | true peak -0.6 dBFS, 0 clipped samples        |
| Most voices in that test                         | 31 of 32                                      |
| Most nodes, and nodes left afterwards            | 168, then 14 permanent                        |
| Remote shot at 3, 10, 25, 50, 100, 170 m         | -28.2, -30.9, -37.6, -43.4, -48.4, -53.3 LUFS |
| Shooter to the right / left                      | right ear 3.2 dB louder / 3.3 dB quieter      |
| Echo time, alley / street / hall                 | 300 / 420 / 920 ms                            |
| Level change of quiet sounds through the limiter | 0.01 dB                                       |

The ambience is at least 14.9 LU below sustained fire (`docs/optimization/AMBIENCE.md`).
`tests/combat-fx.test.ts` keeps the voice limit, the priorities and the difference between
the weapons.
