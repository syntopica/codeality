import type { Page } from 'playwright'

import { HELD_REQUEST_WAIT_MS } from '@/capture/HELD_REQUEST_WAIT_MS.js'

/** False once the network has been idle, the answer of a route that reads nothing. */
export const idleWithoutAsking = async (page: Page): Promise<boolean> => {
  await page.waitForLoadState('networkidle', { timeout: HELD_REQUEST_WAIT_MS })
  return false
}
