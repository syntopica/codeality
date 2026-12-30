import type { Page } from 'playwright'

import { openBlankPage } from '@/capture/openBlankPage.js'

/**
 * Leaves the page on the app's origin, whose storage no other origin reaches.
 * A route that failed, or that ended on another site, leaves its page
 * elsewhere, with what it was seeded with still to be restored.
 */
export const reachAppStorage = async (
  page: Page,
  baseUrl: string,
): Promise<void> => {
  const { origin } = new URL(baseUrl)
  if (new URL(page.url()).origin === origin) return
  await openBlankPage(page, `${origin}/codeality-ui-blank`)
}
