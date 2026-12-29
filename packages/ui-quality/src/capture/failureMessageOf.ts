import type { Page } from 'playwright'

import { FAILURE_WORD } from '@/behaviour/FAILURE_WORD.js'
import { newLinesOf } from '@/behaviour/newLinesOf.js'
import type { FailureMessage } from '@/capture/FailureMessage.js'
import { MESSAGE_PLACE } from '@/capture/MESSAGE_PLACE.js'
import { visibleTextLines } from '@/capture/visibleTextLines.js'
import type { ElementRect } from '@/model/ElementRect.js'
import type { FailurePlace } from '@/model/FailurePlace.js'

/** The new line that tells of the failure, a line that says so first. */
export const failureMessageOf = async (
  page: Page,
  before: string[],
  button: ElementRect,
): Promise<FailureMessage | null> => {
  const news = newLinesOf(before, await visibleTextLines(page), '')
  const line = news.find((text) => FAILURE_WORD.test(text)) ?? news[0]
  if (!line) return null
  const place = await page.evaluate<FailurePlace | null>(
    `(${MESSAGE_PLACE})(${JSON.stringify(line)}, ${JSON.stringify(button)})`,
  )
  return place && { line, place }
}
