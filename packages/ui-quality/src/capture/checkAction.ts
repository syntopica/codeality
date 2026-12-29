import type { Dialog, Page } from 'playwright'

import { actionFailureOf } from '@/behaviour/actionFailureOf.js'
import { CLICK_TIMEOUT_MS } from '@/capture/CLICK_TIMEOUT_MS.js'
import type { DisruptedReading } from '@/capture/DisruptedReading.js'
import { failWrites } from '@/capture/failWrites.js'
import { feedbackCount } from '@/capture/feedbackCount.js'
import { parkPage } from '@/capture/parkPage.js'
import { sawFeedback } from '@/capture/sawFeedback.js'
import { submitControlOf } from '@/capture/submitControlOf.js'
import { toldFailureOf } from '@/capture/toldFailureOf.js'
import { visibleTextLines } from '@/capture/visibleTextLines.js'

/**
 * Submits the first form of the main region with every write failing, and
 * checks the user is told. A form the browser itself refuses (a required
 * field left empty) is told by the browser, so it passes. The page is left on
 * about:blank: the block on writes is lifted only once nothing is open that
 * could still send one.
 */
export const checkAction = async (
  page: Page,
  main: string,
  enabled: string[] = [],
): Promise<DisruptedReading> => {
  const submit = await submitControlOf(page, main)
  if (!submit) return { behaviour: [] }
  const subject = `form submit "${(await submit.innerText().catch(() => '')).trim() || 'submit'}"`
  const invalidForm = submit
    .locator('xpath=ancestor::form[1]')
    .and(page.locator('form:invalid'))
  if ((await invalidForm.count()) > 0) return { behaviour: [] }
  const before = {
    lines: await visibleTextLines(page),
    feedback: await feedbackCount(page),
    url: page.url(),
  }
  const button = await submit.boundingBox()
  let dialogShown = false
  const onDialog = (dialog: Dialog): void => {
    dialogShown = true
    void dialog.dismiss()
  }
  const opened: Page[] = []
  const onOpened = (window: Page): void => {
    opened.push(window)
  }
  const context = page.context()
  page.on('dialog', onDialog)
  context.on('page', onOpened)
  const writes = await failWrites(context)
  try {
    await submit.click({ timeout: CLICK_TIMEOUT_MS })
    const informed =
      (await sawFeedback(page, before)) || dialogShown || opened.length > 0
    const failure = actionFailureOf(subject, informed, writes.attempted())
    if (failure) return { behaviour: [failure] }
    const form = { subject, before: before.lines, url: before.url, button }
    return await toldFailureOf(page, form, writes.attempted() ? enabled : [])
  } finally {
    // Off first: dismissing a "leave this page?" prompt would keep it open.
    page.off('dialog', onDialog)
    await parkPage(page)
    await Promise.allSettled(opened.map(async (window) => window.close()))
    context.off('page', onOpened)
    await writes.stop()
  }
}
