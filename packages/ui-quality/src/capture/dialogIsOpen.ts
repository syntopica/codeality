import type { Page } from 'playwright'

import { OPEN_MODALS } from '@/capture/OPEN_MODALS.js'

/** Whether a modal dialog or drawer still shows. */
export const dialogIsOpen = async (page: Page): Promise<boolean> =>
  (await page.evaluate(`${OPEN_MODALS}.length > 0`)) === true
