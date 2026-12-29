import type { Page } from 'playwright'

import { CLICK_TIMEOUT_MS } from '@/capture/CLICK_TIMEOUT_MS.js'
import { DISMISS_NAME } from '@/capture/DISMISS_NAME.js'
import { OPEN_DIALOG } from '@/capture/OPEN_DIALOG.js'
import { settlePage } from '@/capture/settlePage.js'

/** Presses the accepting button of the dialog an action opened, when there is one. */
export const confirmDialog = async (page: Page): Promise<void> => {
  const dialog = page.locator(OPEN_DIALOG).last()
  const buttons = dialog
    .locator('button, input[type="submit"]')
    .filter({ visible: true, hasNotText: DISMISS_NAME })
  if (!(await buttons.count())) return
  const submit = buttons.and(dialog.locator('[type="submit"]'))
  const accept = (await submit.count()) ? submit.last() : buttons.last()
  await accept.click({ timeout: CLICK_TIMEOUT_MS })
  await settlePage(page)
}
