import type { Dialog, Page } from 'playwright'

import { selectionPartialFailureOf } from '@/behaviour/selectionPartialFailureOf.js'
import { answerWrites } from '@/capture/answerWrites.js'
import { CLICK_TIMEOUT_MS } from '@/capture/CLICK_TIMEOUT_MS.js'
import { confirmDialog } from '@/capture/confirmDialog.js'
import { decodedRequestOf } from '@/capture/decodedRequestOf.js'
import { parkPage } from '@/capture/parkPage.js'
import { SELECTION_WRITE_WAIT_MS } from '@/capture/SELECTION_WRITE_WAIT_MS.js'
import { settlePage } from '@/capture/settlePage.js'
import { tickedRowsOf } from '@/capture/tickedRowsOf.js'
import { visibleTextLines } from '@/capture/visibleTextLines.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Presses one button of the selection with every write answered as accepted in
 * the browser, and compares the ticked rows with what was sent. The page is
 * left on about:blank before writes are let through again.
 */
export const pressSelectionAction = async (
  page: Page,
  action: string,
  index: number,
  ticked: number,
): Promise<BehaviourFailure | null> => {
  const rows = await tickedRowsOf(page, ticked)
  const before = await visibleTextLines(page)
  const accept = (dialog: Dialog): void => {
    void dialog.accept()
  }
  const context = page.context()
  const opened: Page[] = []
  const onOpened = (window: Page): void => {
    opened.push(window)
  }
  const writes = await answerWrites(context, 200, '{}')
  page.on('dialog', accept)
  context.on('page', onOpened)
  try {
    await page
      .locator(`[data-codeality-bar="${String(index)}"]`)
      .click({ timeout: CLICK_TIMEOUT_MS })
    await page.waitForTimeout(SELECTION_WRITE_WAIT_MS)
    await settlePage(page)
    if (!writes.attempted()) {
      await confirmDialog(page)
      await page.waitForTimeout(SELECTION_WRITE_WAIT_MS)
    }
    if (!writes.attempted()) return null
    await settlePage(page)
    return selectionPartialFailureOf(
      action,
      rows,
      writes.sent().map(decodedRequestOf).join('\n'),
      { before, after: await visibleTextLines(page) },
    )
  } finally {
    // Off first: accepting is not wanted for a "leave this page?" prompt.
    page.off('dialog', accept)
    await parkPage(page)
    await Promise.allSettled(opened.map(async (window) => window.close()))
    context.off('page', onOpened)
    await writes.stop()
  }
}
