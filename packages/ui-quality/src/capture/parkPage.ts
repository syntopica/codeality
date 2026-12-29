import type { Page } from 'playwright'

import { raceTimeout } from '@/capture/raceTimeout.js'
import { RESTORE_STORAGE_SCRIPT } from '@/capture/RESTORE_STORAGE_SCRIPT.js'

/**
 * Leaves a page on about:blank after a failed navigation. Chromium follows the
 * failure with a navigation of its own to an error page, which interrupts the
 * first `goto` that comes after - including this one - so it is tried until a
 * blank page actually commits. Seeded `localStorage` is restored first, while
 * the page still has its origin; a hung page is not waited for.
 */
export const parkPage = async (page: Page): Promise<void> => {
  await raceTimeout(
    page.evaluate(RESTORE_STORAGE_SCRIPT).catch(() => undefined),
    5000,
    () => undefined,
  )
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parked = await page
      .goto('about:blank')
      .then(() => true)
      .catch(() => false)
    if (parked && page.url() === 'about:blank') return
    await page.waitForLoadState('load').catch(() => undefined)
  }
}
