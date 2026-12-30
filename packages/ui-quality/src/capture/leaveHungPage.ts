import type { Page } from 'playwright'

import { openAboutBlank } from '@/capture/openAboutBlank.js'

/**
 * Takes a page that no longer answers to about:blank. It does not give way to
 * that directly, which its own process would have to show, so an address of
 * another site comes first: Chromium refuses its port without asking the
 * network and shows an error page from a new process. The address is not
 * routed, since the first `page.route` of a page waits for the hung process.
 */
export const leaveHungPage = async (page: Page): Promise<void> => {
  await page.goto('http://codeality-ui.invalid:1/').catch(() => undefined)
  await openAboutBlank(page)
}
