import type { Page } from 'playwright'

import { FOCUS_READ_SCRIPT } from '@/capture/FOCUS_READ_SCRIPT.js'
import { FOCUS_SETUP_SCRIPT } from '@/capture/FOCUS_SETUP_SCRIPT.js'
import { MAX_FIELD_PARTS } from '@/capture/MAX_FIELD_PARTS.js'
import { MAX_FOCUS_STOPS } from '@/capture/MAX_FOCUS_STOPS.js'
import type { FocusStop } from '@/model/FocusStop.js'

/**
 * Presses Tab through up to 30 stops, as a keyboard user would, and reports for
 * each element reached whether it looked any different focused. Stops when
 * focus comes back round to an element already seen; the presses that move
 * between the parts of one date or time field are not a return. Run after the
 * probe, which leaves its element ids on the page.
 */
export const tabThroughPage = async (page: Page): Promise<FocusStop[]> => {
  await page.mouse.move(0, 0)
  await page.evaluate(FOCUS_SETUP_SCRIPT)
  const stops = new Map<number, FocusStop>()
  let current: number | null = null
  let parts = 0
  for (let reached = 0; reached < MAX_FOCUS_STOPS;) {
    await page.keyboard.press('Tab')
    const stop: FocusStop | null = await page.evaluate(FOCUS_READ_SCRIPT)
    if (stop && stop.element === current && parts < MAX_FIELD_PARTS) {
      parts += 1
      continue
    }
    if (stop && stops.has(stop.element)) break
    if (stop) stops.set(stop.element, stop)
    current = stop?.element ?? null
    parts = 0
    reached += 1
  }
  return [...stops.values()]
}
