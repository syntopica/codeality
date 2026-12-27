import type { Page } from 'playwright'

import { HOVER_READ_SCRIPT } from '@/capture/HOVER_READ_SCRIPT.js'
import { HOVER_SETUP_SCRIPT } from '@/capture/HOVER_SETUP_SCRIPT.js'
import type { HoverTarget } from '@/capture/HoverTarget.js'
import { NEXT_FRAMES } from '@/capture/NEXT_FRAMES.js'
import { parkPointer } from '@/capture/parkPointer.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Rests the pointer on one row of the first list whose rows open as a whole,
 * and reports the list when nothing in the row changes: the reader cannot
 * tell which row a click would open. The pointer leaves the page after.
 */
export const checkRowHover = async (
  page: Page,
  main: string,
): Promise<BehaviourFailure[]> => {
  await parkPointer(page)
  const target: HoverTarget | null = await page.evaluate(
    `(${HOVER_SETUP_SCRIPT})(${JSON.stringify(main)})`,
  )
  if (!target) return []
  await page.mouse.move(target.x, target.y)
  await page.evaluate(NEXT_FRAMES)
  const changed: boolean = await page.evaluate(HOVER_READ_SCRIPT)
  await parkPointer(page)
  if (changed) return []
  return [
    {
      rule: 'row-hover-missing',
      subject: target.subject,
      message:
        'the rows of this list open when clicked, but nothing changes under the pointer; shade the row on hover',
    },
  ]
}
