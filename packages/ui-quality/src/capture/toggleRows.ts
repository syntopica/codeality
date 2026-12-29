import type { Page } from 'playwright'

import { failWrites } from '@/capture/failWrites.js'
import { markRowCheckboxes } from '@/capture/markRowCheckboxes.js'
import { SELECTION_WRITE_WAIT_MS } from '@/capture/SELECTION_WRITE_WAIT_MS.js'
import { settlePage } from '@/capture/settlePage.js'

/**
 * Clicks the checkboxes of the first `rows` rows, which ticks them or, the
 * second time, unticks them. The click goes to the checkbox itself, so nothing
 * lying over it, such as a selection bar, is ever pressed. Writes are kept off
 * the server meanwhile. True when the click did more than select: it sent a
 * write or left the page.
 */
export const toggleRows = async (
  page: Page,
  main: string,
  rows: number,
): Promise<boolean> => {
  const address = page.url()
  const writes = await failWrites(page.context())
  try {
    for (let row = 0; row < rows; row += 1) {
      // Marked again each time: a re-render replaces the rows.
      await markRowCheckboxes(page, main)
      await page
        .locator('[data-codeality-row-check]')
        .nth(row)
        .dispatchEvent('click')
    }
    // A network already idle once says nothing about the requests of a click.
    await page.waitForTimeout(SELECTION_WRITE_WAIT_MS)
    await settlePage(page)
    return writes.attempted() || page.url() !== address
  } finally {
    await writes.stop()
  }
}
