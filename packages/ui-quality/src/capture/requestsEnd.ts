import type { Page } from 'playwright'

import type { PendingDataRequests } from '@/capture/PendingDataRequests.js'
import { SETTLE_TIMEOUT_MS } from '@/capture/SETTLE_TIMEOUT_MS.js'

/**
 * Waits until no request is left open, or until the settling cap for a page
 * that never goes idle. Two quiet looks in a row: the page needs a moment to
 * draw an answer, or to send the request that follows it.
 */
export const requestsEnd = async (
  page: Page,
  requests: PendingDataRequests,
): Promise<void> => {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS
  let quiet = 0
  while (quiet < 2 && Date.now() < deadline) {
    await page.waitForTimeout(100)
    quiet = requests.size === 0 ? quiet + 1 : 0
  }
}
