import type { Page } from 'playwright'

import { raceTimeout } from '@/capture/raceTimeout.js'

/** Whether the page runs a script within the limit. */
export const pageAnswers = async (
  page: Page,
  limitMs: number,
): Promise<boolean> => {
  const ask = async (): Promise<boolean> => {
    try {
      await page.evaluate('0')
    } catch {
      // Its document was replaced under the question: the page moves on.
    }
    return true
  }
  return raceTimeout(ask(), limitMs, () => false)
}
