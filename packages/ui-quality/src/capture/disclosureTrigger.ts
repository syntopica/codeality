import type { Locator, Page } from 'playwright'

import { CLICK_TIMEOUT_MS } from '@/capture/CLICK_TIMEOUT_MS.js'
import { DISCLOSURE_BUTTONS } from '@/capture/DISCLOSURE_BUTTONS.js'
import { POSITION_MARK } from '@/capture/POSITION_MARK.js'
import { POSITION_PREFIX } from '@/capture/POSITION_PREFIX.js'
import { setEmptyAttribute } from '@/capture/setEmptyAttribute.js'

/** The button a disclosure name stands for, in the page as it is loaded now. */
export const disclosureTrigger = async (
  page: Page,
  main: string,
  disclosure: string,
): Promise<Locator> => {
  const region = page.locator(main).first()
  const buttons = page.locator(DISCLOSURE_BUTTONS)
  if (!disclosure.startsWith(POSITION_PREFIX))
    return region.locator(disclosure).and(buttons)
  // Marked, so the same button is followed once it changes or leaves and
  // another one takes its position.
  await region
    .locator(DISCLOSURE_BUTTONS)
    .nth(Number(disclosure.slice(POSITION_PREFIX.length)))
    .evaluate(setEmptyAttribute, POSITION_MARK, { timeout: CLICK_TIMEOUT_MS })
  return region.locator(`[${POSITION_MARK}]`).and(buttons)
}
