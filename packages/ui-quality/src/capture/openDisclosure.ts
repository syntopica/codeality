import type { Page } from 'playwright'

import { CLICK_TIMEOUT_MS } from '@/capture/CLICK_TIMEOUT_MS.js'
import { controlledElementsCss } from '@/capture/controlledElementsCss.js'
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
  const controls = await trigger.getAttribute('aria-controls', {
    timeout: CLICK_TIMEOUT_MS,
  })
  const collapsed = trigger.and(page.locator('[aria-expanded="false"]'))
  await collapsed.click({ timeout: CLICK_TIMEOUT_MS })
  await collapsed.waitFor({ state: 'hidden', timeout: CLICK_TIMEOUT_MS })
  // A one-way "Show more" removes itself, so what it controls has to show.
  await trigger
    .and(page.locator('[aria-expanded="true"]'))
    .or(page.locator(controlledElementsCss(controls ?? '')))
    .filter({ visible: true })
    .first()
    .waitFor({ timeout: CLICK_TIMEOUT_MS })
  await settlePage(page)
  await parkPointer(page)
}
