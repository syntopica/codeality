import type { Locator, Page } from 'playwright'

import { CLICK_TIMEOUT_MS } from '@/capture/CLICK_TIMEOUT_MS.js'
import { settlePage } from '@/capture/settlePage.js'

/**
 * Presses again each option whose `aria-pressed` is not what it was. Every
 * option is read just before it is judged: in a group where one option is on
 * at a time, pressing that one also puts the others back.
 */
export const restorePressedStates = async (
  page: Page,
  options: Locator,
  before: (string | null)[],
): Promise<void> => {
  for (const [index, state] of before.entries()) {
    const option = options.nth(index)
    if ((await option.getAttribute('aria-pressed')) === state) continue
    await option.click({ timeout: CLICK_TIMEOUT_MS })
    await settlePage(page)
  }
}
