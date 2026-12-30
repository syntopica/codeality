import type { Page } from 'playwright'

import { leaveHungPage } from '@/capture/leaveHungPage.js'
import { openAboutBlank } from '@/capture/openAboutBlank.js'
import { restoreSeededStorage } from '@/capture/restoreSeededStorage.js'

/**
 * Leaves a page on about:blank after a failed navigation. Seeded
 * `localStorage` is restored first, while the page still has its origin.
 */
export const parkPage = async (page: Page): Promise<void> => {
  if (await restoreSeededStorage(page)) await openAboutBlank(page)
  else await leaveHungPage(page)
}
