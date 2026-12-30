import type { Page } from 'playwright'

import { openBlankPage } from '@/capture/openBlankPage.js'
import { restoreSeededStorage } from '@/capture/restoreSeededStorage.js'

/**
 * Leaves a page on about:blank after a failed navigation. Chromium follows the
 * failure with a navigation of its own to an error page, which interrupts the
 * first `goto` that comes after - including this one - so it is tried until a
 * blank page actually commits. Seeded `localStorage` is restored first, while
 * the page still has its origin. A hung page never gives way to about:blank,
 * which its own process would have to show; another site gets a new process.
 */
export const parkPage = async (page: Page): Promise<void> => {
  if (!(await restoreSeededStorage(page)))
    await openBlankPage(page, 'http://codeality-ui.invalid/')
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parked = await page
      .goto('about:blank')
      .then(() => true)
      .catch(() => false)
    if (parked && page.url() === 'about:blank') return
    await page.waitForLoadState('load').catch(() => undefined)
  }
}
