import type { Page } from 'playwright'

import { OPEN_MODALS } from '@/capture/OPEN_MODALS.js'
import { settlePage } from '@/capture/settlePage.js'

/**
 * Does `act`, lets the page settle, and says whether the dialog that was open
 * still shows. The dialog under it, when two are stacked, is another one, so
 * the page keeps hold of the first; a page left behind takes it along.
 */
export const stillOpenAfter = async (
  page: Page,
  act: () => Promise<void>,
): Promise<boolean> => {
  const judged = `window[Symbol.for('codeality-ui.dialog')]`
  await page.evaluate(`void (${judged} = ${OPEN_MODALS}[0])`)
  await act()
  await settlePage(page)
  return (await page.evaluate(`${OPEN_MODALS}.includes(${judged})`)) === true
}
