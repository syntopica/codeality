import type { Page } from 'playwright'

import { SETTLE_TIMEOUT_MS } from '@/capture/SETTLE_TIMEOUT_MS.js'

/**
 * Waits for the web fonts, within the settling limit. A font server that never
 * answers would otherwise hang the run: `document.fonts.ready` has no timeout
 * of its own, and a screenshot waits for the same fonts.
 */
export const awaitFonts = async (page: Page): Promise<void> => {
  // A string, because this package compiles without the DOM library.
  const pending: string[] = await page.evaluate(`Promise.race([
    document.fonts.ready.then(() => []),
    new Promise((resolve) => setTimeout(() => resolve(
      [...document.fonts].filter((font) => font.status === 'loading').map((font) => font.family),
    ), ${String(SETTLE_TIMEOUT_MS)})),
  ])`)
  if (pending.length > 0)
    throw new Error(
      `web font ${[...new Set(pending)].join(', ')} was still loading after ${String(SETTLE_TIMEOUT_MS / 1000)}s, so the screen cannot be captured; check the address its @font-face requests`,
    )
}
