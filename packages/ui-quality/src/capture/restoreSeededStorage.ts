import type { Page } from 'playwright'

import { raceTimeout } from '@/capture/raceTimeout.js'
import { RESTORE_STORAGE_SCRIPT } from '@/capture/RESTORE_STORAGE_SCRIPT.js'

/**
 * Restores the `localStorage` a route was seeded with. A page that is still
 * redirecting destroys the document under the script, which then never ran, so
 * it is tried again on the document that follows. A hung page is not waited
 * for, and nothing is tried after the limit: it would reach the next route.
 */
export const restoreSeededStorage = async (page: Page): Promise<void> => {
  const limitMs = 5000
  const deadline = Date.now() + limitMs
  const restore = async (): Promise<void> => {
    for (let attempt = 0; attempt < 3 && Date.now() < deadline; attempt += 1) {
      const restored = await page
        .evaluate(RESTORE_STORAGE_SCRIPT)
        .then(() => true)
        .catch(() => false)
      if (restored) return
    }
  }
  await raceTimeout(restore(), limitMs, () => undefined)
}
