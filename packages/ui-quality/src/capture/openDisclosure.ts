import type { Page } from 'playwright'

import { CLICK_TIMEOUT_MS } from '@/capture/CLICK_TIMEOUT_MS.js'
import { DISCLOSURE_BUTTONS } from '@/capture/DISCLOSURE_BUTTONS.js'
import { parkPointer } from '@/capture/parkPointer.js'
import { settlePage } from '@/capture/settlePage.js'

/** Recheck the trigger after replaying the configured route before measuring the expanded state. */
export const openDisclosure = async (
  page: Page,
  main: string,
  selector: string,
): Promise<void> => {
  const trigger = page
    .locator(main)
    .first()
    .locator(selector)
    .and(page.locator(DISCLOSURE_BUTTONS))
  await trigger
    .and(page.locator('[aria-expanded="false"]'))
    .click({ timeout: CLICK_TIMEOUT_MS })
  await trigger
    .and(page.locator('[aria-expanded="true"]'))
    .waitFor({ timeout: CLICK_TIMEOUT_MS })
  await settlePage(page)
  await parkPointer(page)
}
