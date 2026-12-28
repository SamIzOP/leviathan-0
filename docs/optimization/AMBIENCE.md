# District ambience: measurements and repairs

Every number here was measured from offline renders of the shipped code. Nobody has
listened to it: the measurements can show clipping, loops, masking and leaks, but not
whether the mix is pleasant. A person still has to do that.

Reproduce with a Chromium path in `CHROMIUM_PATH`:

    npx tsx scripts/audio-measure.ts ambience docs/optimization/audio [folder for full WAV files]

It renders each of the seven districts for over a minute at the default volumes, writes
`docs/optimization/audio/ambience.json` and one short sample per district beside it.
`CLIENT_ROOT` points the same script at another checkout, which is how "before" was
measured.

## Results

Loudness is BS.1770 integrated, K-weighted. "Repetition" is the highest correlation of
the signal's envelope with itself at any later time; 1.0 is an exact loop.

| District  | LUFS before | LUFS after | True peak after (dBFS) | Repetition before | Repetition after | Indoors against no walls (dB) |
| --------- | ----------- | ---------- | ---------------------- | ----------------- | ---------------- | ----------------------------- |
| entrance  | -31.0       | -37.2      | -23.3                  | 0.89 at 4 s       | 0.40 at 18.7 s   | -6.9                          |
| tenements | -31.3       | -37.8      | -25.0                  | 0.98 at 8 s       | 0.40 at 28.7 s   | -5.3                          |
| rail      | -31.0       | -37.0      | -27.8                  | 0.93 at 12 s      | 0.36 at 19.7 s   | -8.5                          |
| pumps     | -30.8       | -36.5      | -22.6                  | 0.93 at 4 s       | 0.33 at 18.8 s   | -3.6                          |
| slag      | -31.3       | -38.7      | -22.0                  | 1.00 at 12 s      | 0.38 at 17.8 s   | -3.9                          |
| hall      | -31.3       | -38.6      | -23.6                  | 0.99 at 12 s      | 0.30 at 17.8 s   | -4.8                          |
| core      | -31.2       | -38.2      | -27.1                  | 1.00 at 8 s       | 0.37 at 17.8 s   | -3.2                          |

Clipped samples: 0 before and after.

| Check                                                             | Before                               | After                                   |
| ----------------------------------------------------------------- | ------------------------------------ | --------------------------------------- |
| Difference between two districts' band balance, smallest / median | 0.2 / 1.8 dB                         | 2.3 / 4.5 dB                            |
| Largest level step while crossing a district border               | 0.2 dB (all districts sounded alike) | 0.9 dB                                  |
| Point source, 16 m to 256 m                                       | -58.1 to -84.3 dB                    | -60.8 to -87.1 dB                       |
| Right ear against left, source to one side                        | 2.4 dB, correct side                 | the same                                |
| Nodes while playing                                               | 178 to 236                           | 183 to 241 as single sounds come and go |
| Sources never released after five level replays                   | 335                                  | 0                                       |

## What was wrong and what changed

- **Rain hid everything.** All districts had the same loudness and nearly the same
  spectrum because one rain loop sat above them. Rain and wind are down, and each
  district has its own level.
- **Audible loops.** Rain and wind were a 4 s noise loop. They now read a 17 s noise
  buffer, at a different speed for each ear.
- **Rumble.** District beds go through a 45 Hz high-pass. Below 60 Hz there was energy
  that small speakers turn into distortion and that the scattergun needs.
- **Walls let wind and machines through unfiltered.** They now pass a low-pass that
  closes to 320 Hz indoors, so indoors sounds duller and not only quieter. The drop in
  level was about 5 dB everywhere before; it now depends on the district.
- **A leak.** Sources were unplugged before they ended, so their `ended` event never
  came and each level replay kept 67 of them. They now fade, stop, and are unplugged
  when they end. Only the current and the fading district are connected.

## Room left for weapons

Sustained fire measures -19.8 to -21.6 LUFS for the three main weapons and the loudest
district -36.5 LUFS. **Weapons are at least 14.9 LU above the ambience**, and their true
peaks at least 11 dB above it (`docs/combat/AUDIO.md`).
