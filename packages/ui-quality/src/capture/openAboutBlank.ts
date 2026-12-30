import type { Page } from 'playwright'

/**
 * Leaves a page on about:blank. Chromium follows a failed navigation with one
 * of its own to an error page, which interrupts the first `goto` that comes
 * after - including this one - so it is tried until a blank page commits.
 */
export const openAboutBlank = async (page: Page): Promise<void> => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const opened = await page
      .goto('about:blank')
      .then(() => true)
      .catch(() => false)
    if (opened && page.url() === 'about:blank') return
    await page.waitForLoadState('load').catch(() => undefined)
  }
}
