/** What each video of combat-capture.ts shows: the level it opens and the input it plays. */
import {
  BUTTON,
  FIRE_BUTTON,
  WEAPONS,
  getLevel,
  loadoutMask,
  missionLevel,
} from '@leviathan/shared';
import {
  FIRING_RANGE_ID,
  registerFiringRange,
} from '../packages/shared/src/firing-range';
import { targets, to, type Driver } from './combat-drive';
import { nearest, vaults, wallChain, wallRuns } from './level-nav';
registerFiringRange();
const { fire: F, ads: A, reload: R } = FIRE_BUTTON,
  { jump: J, sprint: S } = BUTTON,
  range = getLevel(FIRING_RANGE_ID),
  foundry = missionLevel(0),
  arsenal = WEAPONS.map((w, slot) => ({ ...w, slot })).filter(
    (w) => loadoutMask('mission') & (1 << w.slot),
  ),
  [sidearm, rifle, scattergun] = arsenal.map((w) => w.slot) as [
    number,
    number,
    number,
  ];
export const clips: Record<
  string,
  {
    query: string;
    /** Played before the recording starts. */
    before?: (d: Driver) => Promise<unknown>;
    run: (d: Driver) => Promise<void>;
  }
> = {
  'video-automatic-fire': {
    query: '?solo=1&level=range',
    run: async (d) => {
      await d.play(
        { ticks: 60, weapon: rifle, yaw: 0, pitch: 0 },
        { ticks: 260, weapon: rifle, buttons: F },
        { ticks: 200, weapon: rifle },
        { ticks: 30, weapon: rifle, buttons: A },
        { ticks: 120, weapon: rifle, buttons: A | F },
        { ticks: 60, weapon: rifle },
      );
    },
  },
  'video-sidearm-target-hits': {
    query: '?solo=1&level=range',
    run: async (d) => {
      await to(d, range, [-10, 0], 0, sidearm);
      for (const { yaw, pitch } of (await targets(d)).slice(0, 3)) {
        const aim = { weapon: sidearm, yaw, pitch };
        await d.queue({ ...aim, ticks: 40, buttons: A });
        for (let i = 0; i < 3; i++)
          await d.queue(
            { ...aim, ticks: 3, buttons: A | F },
            { ...aim, ticks: 25, buttons: A },
          );
      }
      await d.play({ ticks: 40, weapon: sidearm });
    },
  },
  'video-scattergun': {
    query: '?solo=1&level=range',
    run: async (d) => {
      await to(d, range, [-14, 0], 0, scattergun);
      for (let i = 0; i < 6; i++)
        await d.queue(
          { ticks: 3, weapon: scattergun, pitch: -0.03, buttons: F },
          { ticks: 57, weapon: scattergun, pitch: -0.03 },
        );
      await d.play({ ticks: 300, weapon: scattergun });
    },
  },
  'video-reload-cancel': {
    query: '?solo=1&level=range',
    run: async (d) => {
      await d.play(
        { ticks: 40, weapon: rifle, yaw: 0, pitch: 0 },
        { ticks: 60, weapon: rifle, buttons: F },
        { ticks: 20, weapon: rifle },
        { ticks: 3, weapon: rifle, buttons: R },
        { ticks: 25, weapon: rifle },
        // Before the magazine is in: nothing was loaded.
        { ticks: 60, weapon: scattergun },
        { ticks: 3, weapon: scattergun, buttons: F },
        { ticks: 55, weapon: scattergun },
        { ticks: 3, weapon: scattergun, buttons: F },
        { ticks: 55, weapon: scattergun },
        { ticks: 3, weapon: scattergun, buttons: R },
        { ticks: 60, weapon: scattergun },
        // Interrupted by the trigger.
        { ticks: 3, weapon: scattergun, buttons: F },
        { ticks: 60, weapon: scattergun },
        { ticks: 80, weapon: rifle },
      );
    },
  },
  'video-traversal-switching': {
    query: '?solo=1',
    before: async (d) => {
      const { self } = await d.state(),
        wall = nearest(foundry, self.position, wallRuns(foundry));
      await d.control('combat-infinite-ammo', true);
      await d.go(wall.route, wall.yaw, rifle);
    },
    run: async (d) => {
      const { self } = await d.state(),
        wall = nearest(foundry, self.position, wallRuns(foundry));
      const plan = wallChain(wall.yaw, wall.side).map((step, i) => ({
        ...step,
        input: {
          ...step.input,
          weapon: arsenal[Math.floor(i / 3) % arsenal.length]!.slot,
          buttons: (step.input.buttons ?? 0) | (i % 3 === 1 ? 0 : F),
        },
      }));
      await d.chain(plan);
      const after = await d.state(),
        vault = nearest(foundry, after.self.position, vaults(foundry));
      await d.go(vault.route, vault.yaw, scattergun);
      await d.play(
        { ticks: 20, z: 1, yaw: vault.yaw, weapon: scattergun, buttons: S },
        { ticks: 50, z: 1, yaw: vault.yaw, weapon: scattergun, buttons: S | J },
        { ticks: 40, yaw: vault.yaw, weapon: sidearm, buttons: F },
      );
    },
  },
  'video-multiplayer-firing': {
    query: '?solo=1',
    run: async (d) => {
      await d.click('ADD 7 BOTS');
      await d.click('SPAWN RANGE ROW');
      await d.control('combat-moving-dummies', true);
      await d.control('combat-bots-fire', true);
      for (let i = 0; i < 24; i++)
        await d.queue({
          ticks: 30,
          weapon: arsenal[Math.floor(i / 8)]!.slot,
          yaw: Math.sin(i / 4) * 0.5,
          pitch: -0.03,
          buttons: i % 4 < 2 ? F : 0,
        });
      await d.play({ ticks: 30 });
    },
  },
};
