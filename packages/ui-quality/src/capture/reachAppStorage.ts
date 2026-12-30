import type { Page } from 'playwright'

import { openBlankPage } from '@/capture/openBlankPage.js'

/**
 * Leaves the page on the app's origin, whose storage no other origin reaches.
 * A route that failed, or that ended on another site, leaves its page
 * elsewhere, with what it was seeded with still to be restored. The scheme is
 * compared as well: about:blank and every file have the same origin, "null".
 */
export const reachAppStorage = async (
  page: Page,
  baseUrl: string,
): Promise<void> => {
  const app = new URL(baseUrl)
  const shown = new URL(page.url())
  if (shown.protocol === app.protocol && shown.origin === app.origin) return
  const root = app.protocol === 'file:' ? 'file://' : app.origin
  await openBlankPage(page, `${root}/codeality-ui-blank`)
}
