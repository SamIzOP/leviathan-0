import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRE_BUTTON } from '@leviathan/shared';
import type { InputReader as Reader } from '../packages/client/src/input';
/** The page as the input reader sees it: events, a clock and the captured element. */
const page = Object.assign(new EventTarget(), {
  pointerLockElement: null as unknown,
  exitPointerLock() {},
});
const win = new EventTarget();
const canvas = Object.assign(new EventTarget(), { tabIndex: 0, focus() {} });
let now = 0;
let input: Reader;
const send = (type: string, data: object = {}, to: EventTarget = page) => {
  const e = new Event(type, { cancelable: true });
  for (const [k, value] of Object.entries(data))
    Object.defineProperty(e, k, { value });
  to.dispatchEvent(e);
};
const capture = () => {
  page.pointerLockElement = canvas;
  send('pointerlockchange');
};
const fire = () => !!(input.command(0, 0).buttons & FIRE_BUTTON.fire);
const aim = () => !!(input.command(0, 0).buttons & FIRE_BUTTON.ads);

beforeEach(async () => {
  now = 0;
  page.pointerLockElement = null;
  const none = class {};
  vi.stubGlobal('document', page);
  vi.stubGlobal('window', win);
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  vi.stubGlobal('HTMLElement', none);
  vi.stubGlobal('HTMLInputElement', none);
  vi.stubGlobal('HTMLTextAreaElement', none);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const { InputReader } = await import('../packages/client/src/input');
  input = new InputReader(canvas as unknown as HTMLCanvasElement, () => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('weapon input', () => {
  it('ignores the click that captures the mouse, then fires while held', () => {
    capture();
    now = 60;
    send('mousedown', { button: 0 });
    expect(fire()).toBe(false);
    send('mouseup', { button: 0 });
    now = 400;
    send('mousedown', { button: 0 });
    expect([fire(), fire()]).toEqual([true, true]);
    send('mouseup', { button: 0 });
    expect(fire()).toBe(false);
  });
  it('holds nothing after focus loss, pointer-lock loss or a release', () => {
    const hold = () => {
      capture();
      now += 1000;
      send('mousedown', { button: 0 });
      send('mousedown', { button: 2 });
      expect([fire(), aim()]).toEqual([true, true]);
    };
    for (const lose of [
      () => send('blur', {}, win),
      () => {
        page.pointerLockElement = null;
        send('pointerlockchange');
      },
      () => input.releaseWeapon(),
    ]) {
      hold();
      lose();
      capture();
      expect([fire(), aim()]).toEqual([false, false]);
    }
  });
  it('needs a fresh press of F after a release: key repeat is not a trigger', () => {
    capture();
    send('keydown', { code: 'KeyF', repeat: false });
    expect(fire()).toBe(true);
    input.releaseWeapon();
    send('keydown', { code: 'KeyF', repeat: true });
    expect(fire()).toBe(false);
  });
  it('selects with digits and cycles with the wheel through owned weapons', () => {
    capture();
    send('keydown', { code: 'Digit3', repeat: false });
    expect(input.slot).toBe(2);
    send('wheel', { deltaY: 100 });
    expect(input.slot).toBe(0);
    send('wheel', { deltaY: -100 });
    expect(input.slot).toBe(2);
  });
});
