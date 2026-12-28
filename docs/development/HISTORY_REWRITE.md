# Corrected history, 2026-12-29

Several commits had been recorded under a wrong local Git identity. They belong to SamIzOP and now say so. Correcting a commit changes its id and the id of every commit after it.

**What changed:** the author and committer of nine commits, one sentence in an old version of the handoff, and one commit id quoted in a message. Five later commits changed only because their parents did. Every other file in every commit is identical, and so are all dates, merges and messages.

**What did not:** the first three commits and `movement-stage`. Work by other authors keeps its author.

**Signatures:** the merge of pull request 2 and "Add MIT license" had signatures. These were dropped, because a signature cannot survive a changed id. GitHub no longer shows those two as verified.

## If you cloned before this date

Do not delete the old clone, and **do not pull, merge, rebase or push from it**. That would bring the old history back.

1. **Save your work first, in the old clone.** Commit everything to a branch of its own, then keep a full copy of the repository:

   ```sh
   git switch -c my-work
   git add -A
   git commit -m "My unpublished work"
   git bundle create ../leviathan-old.bundle --all
   ```

   Files that Git ignores, such as `.env`, are not included. Copy those by hand.

2. **Clone again into a new folder:**

   ```sh
   git clone -c core.autocrlf=false https://github.com/SamIzOP/leviathan-0.git leviathan-0-new
   ```

3. **Carry over only your own commits, as patches.** In the old clone, use the old id of the commit you started from (table below):

   ```sh
   git format-patch <old id>..my-work -o ../my-patches
   ```

   In the new clone, start from the same branch in the corrected history:

   ```sh
   git switch graphics-environment-overhaul
   git switch -c my-work
   git am --3way ../my-patches/*.patch
   ```

   If you had no commits of your own, skip this step.

4. Check with `git log --oneline -20` that only your commits sit on top of the new ids. Then work in the new clone and keep the old one until you are sure nothing is missing.

## Old and new ids

| Old          | New          | Commit                                                                  | Reason                          |
| ------------ | ------------ | ----------------------------------------------------------------------- | ------------------------------- |
| `5686a135fc` | `756f0eda6d` | Prompt 3.7: asset pipeline and dressing                                 | identity                        |
| `c17ea83573` | `7b4201ed4f` | Prompt 3.7: CC0 asset pipeline and dressing pass                        | parents only                    |
| `84cfb89aa4` | `4315a4e6ed` | Prompt 4: weapons and combat core                                       | parents only                    |
| `ab2e33ecae` | `cf59d6862c` | Merge pull request #2 from SamIzOP/prompt-3-5                           | parents only, signature dropped |
| `d05fee6fdc` | `a15d11cf6f` | Add MIT license                                                         | parents only, signature dropped |
| `029464d72a` | `60bed084bf` | feat: environment architecture pass for Foundry Row                     | parents only                    |
| `3796a9129a` | `caa7c1c251` | Complete graphics and procedural environment overhaul (Prompts 5 and 6) | identity                        |
| `fc79237c97` | `a488b95200` | Prompt 7 checkpoint: optimisation work (unfinished)                     | identity                        |
| `f407646154` | `9e6507085b` | Experiment: draw the puddle mirror inside the main pass again           | identity                        |
| `c09e154870` | `f57c58cee0` | Add partner handoff and current stage summary                           | identity                        |
| `0e0ad49855` | `85d1ac4822` | Handoff: only SamIzOP has write access                                  | identity                        |
| `b77f434e4a` | `e886d086c5` | Prompt 7 checkpoint: weapons and combat networking (unmerged)           | identity                        |
| `54e06ea03c` | `ba044be7a2` | Add partner handoff and current stage summary                           | identity                        |
| `6e7b5a082c` | `ae73a946f7` | Handoff: only SamIzOP has write access                                  | identity                        |

Unchanged: `6f12af43ae`, `96871ca363`, `c7216e00ca`. Commits made after the correction are not listed.

Old ids may still open on GitHub for some time, for example through the closed pull requests 1 and 2. GitHub manages those pages; do not build on them.
