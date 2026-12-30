import type { Page } from 'playwright'

import { clickThrough } from '@/capture/clickThrough.js'
import type { RouteConfig } from '@/config/RouteConfig.js'

/**
 * Brings an opened sample record to the state its route is measured in: false
 * when the `waitFor` selector or a click target never shows.
 */
export const sampleStateReached = async (
  page: Page,
  { waitFor, click }: RouteConfig,
): Promise<boolean> => {
  if (waitFor)
    try {
      await page.locator(waitFor).first().waitFor()
    } catch {
      return false
    }
  const missed = await clickThrough(page, click)
  return missed.length === 0
}
