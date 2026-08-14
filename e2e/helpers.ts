import { expect, type Locator } from '@playwright/test';

/**
 * Waits for an element's box to stop moving, and returns it.
 *
 * Windows scale into existence, so anything measured straight after `goto` is
 * caught mid-animation - a 560px window reads 546.4px at 46.8,68.8 before it
 * settles at 560px at 40,62. Tests that then compute a grab point, or compare a
 * before and after, are quietly measuring two different windows.
 *
 * Polling for a stable box rather than awaiting `getAnimations()` is deliberate:
 * the default button pulses forever, so its `finished` never resolves and
 * waiting on the subtree deadlocks.
 */
export async function settledBox(locator: Locator) {
  let previous = '';
  await expect
    .poll(async () => {
      const box = await locator.boundingBox();
      const key = box ? `${box.x},${box.y},${box.width},${box.height}` : '';
      const stable = key !== '' && key === previous;
      previous = key;
      return stable;
    })
    .toBe(true);
  return (await locator.boundingBox())!;
}
