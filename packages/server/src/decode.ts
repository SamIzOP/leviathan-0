import {
  CONFIG,
  WEAPONS,
  decodeClient,
  type ClientMessage,
} from '@leviathan/shared';
const whole = (n: unknown, min: number, max: number) =>
  Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
/** True only for inputs the shared schema accepts too (tests/server-memory.test.ts). */
function plainInput(value: unknown) {
  if (typeof value !== 'object' || value === null) return false;
  const i = value as Record<string, unknown>;
  for (const key in i)
    switch (key) {
      case 'seq':
      case 'tick':
      case 'x':
      case 'z':
      case 'yaw':
      case 'pitch':
      case 'buttons':
        break;
      case 'weapon':
        if (!whole(i.weapon, 0, WEAPONS.length - 1)) return false;
        break;
      case 'view':
        if (!Number.isFinite(i.view)) return false;
        break;
      default:
        return false;
    }
  return (
    whole(i.seq, 1, Number.MAX_SAFE_INTEGER) &&
    whole(i.tick, 0, Number.MAX_SAFE_INTEGER) &&
    Number.isFinite(i.x) &&
    Number.isFinite(i.z) &&
    Number.isFinite(i.yaw) &&
    Number.isFinite(i.pitch) &&
    whole(i.buttons, 0, 255)
  );
}
/** decodeClient for the socket. Input batches are nearly all traffic (a dozen inputs
 * per player and tick, mostly repeats) and schema objects for them were most of the
 * server's garbage, so ordinary batches are checked by hand. Anything unusual still
 * goes to the schema, which alone decides what is refused. */
export function decodeMessage(raw: string): ClientMessage | null {
  if (raw.startsWith('{"type":"inputs"'))
    try {
      const m = JSON.parse(raw) as { type: string; inputs?: unknown };
      if (
        m.type === 'inputs' &&
        Array.isArray(m.inputs) &&
        m.inputs.length <= CONFIG.maxBatch &&
        Object.keys(m).length === 2 &&
        m.inputs.every(plainInput)
      )
        return m as ClientMessage;
    } catch {
      return null;
    }
  return decodeClient(raw);
}
