import { traversalInput, type Entity, type Input } from '@leviathan/shared';
import { writeFile, mkdir } from 'node:fs/promises';
import { BotClient, health, Session } from './bot-client';
const args = process.argv.slice(2);
function option(key: string, fallback: string) {
  const index = args.indexOf(`--${key}`);
  return index < 0 ? fallback : (args[index + 1] ?? fallback);
}
const count = Number(option('count', '8')),
  duration = Number(option('duration', '600')),
  url = option('url', 'ws://localhost:3000/ws'),
  chaos = args.includes('--chaos'),
  lag = Number(option('lag', '150')),
  loss = Number(option('loss', '3'));
const session = new Session(url, count, lag, loss);
session.code = option('room', '');
const bots: Bot[] = [];
const memories: number[] = [];
const started = Date.now();
// Odd bots run the traversal routine (sprint, slide, slide-jump, air jump); even bots wander.
const statesReached = new Set<string>();
class Bot extends BotClient {
  protected input() {
    const { seq, tick, index } = this;
    return index % 2
      ? { ...traversalInput(seq, index / 8), tick }
      : {
          tick,
          x: Math.sin((seq + 1) / 75 + index),
          z: Math.cos((seq + 1) / 90),
          yaw: index,
          pitch: 0,
          buttons: (seq + 1) % 240 === 0 ? 1 : 0,
        };
  }
  protected step(state: Entity, input: Input) {
    const next = super.step(state, input);
    statesReached.add(next.move?.mode ?? 'GROUND');
    return next;
  }
}
for (let i = 0; i < count; i++) {
  const bot = new Bot(i, session);
  bots.push(bot);
  await bot.join();
}
console.log(
  `Room ${session.code}: ${count} bots, ${duration}s, ${lag}ms RTT / ${loss}% loss, chaos=${chaos}`,
);
const chaosTimer = chaos
  ? setInterval(
      () => bots[Math.floor(Math.random() * bots.length)]?.ws?.terminate(),
      7000,
    )
  : undefined;
while (Date.now() - started < duration * 1000) {
  await new Promise((r) => setTimeout(r, 10000));
  try {
    memories.push((await health(url)).memory);
  } catch {
    session.failure = 'Health endpoint unavailable';
  }
  console.log(
    JSON.stringify({
      seconds: Math.round((Date.now() - started) / 1000),
      players: bots[0]?.room?.players.length,
      reconnects: session.reconnects,
      memoryMiB: Math.round((memories.at(-1) ?? 0) / 1048576),
      snapshots: bots.map((b) => b.snapshots),
    }),
  );
}
if (chaosTimer) clearInterval(chaosTimer);
for (const b of bots) b.stop();
const { failure, reconnects, comparisons: syncComparisons } = session;
const rates = bots.map(
  (b) => b.snapshots / Math.max(1, (b.last - b.first) / 1000),
);
const errors = bots.flatMap((b) => b.errors).sort((a, b) => a - b);
// What the server measured; a bot that has just reconnected has no value yet.
const pings = (bots[0]?.room?.players ?? [])
    .map((p) => p.ping)
    .filter((p) => p > 0)
    .sort((a, b) => a - b),
  ping = pings[pings.length >> 1] ?? 0;
const memoryGrowth = (memories.at(-1) ?? 0) - (memories[0] ?? 0);
const report = {
  durationSeconds: (Date.now() - started) / 1000,
  room: session.code,
  count,
  reconnects,
  syncComparisons,
  rates,
  serverPingMs: ping,
  memoryMiB: memories.map((x) => x / 1048576),
  memoryGrowthMiB: memoryGrowth / 1048576,
  predictionErrorP95: errors[Math.floor(errors.length * 0.95)],
  predictionErrorMax: errors.at(-1),
  statesReached: [...statesReached],
  failure,
  pass:
    !failure &&
    rates.every(
      (r) =>
        r > bots[0]!.snapshotRate * (1 - loss / 100) * 0.8 &&
        r < bots[0]!.snapshotRate * 1.1,
    ) &&
    syncComparisons > 0 &&
    (errors[Math.floor(errors.length * 0.95)] ?? 0) < 0.25 &&
    memoryGrowth < 100 * 1048576 &&
    ping >= lag &&
    ping < lag + 100 &&
    (!chaos || reconnects > 0),
};
await mkdir('test-results', { recursive: true });
await writeFile(
  `test-results/${option('report', 'bots')}.json`,
  JSON.stringify(report, null, 2),
);
console.log(report);
process.exitCode = report.pass ? 0 : 1;
