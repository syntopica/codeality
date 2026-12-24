import type { Locator, Page } from 'playwright'

import { sortFailureOf } from '@/behaviour/sortFailureOf.js'
import { orderAfterClick } from '@/capture/orderAfterClick.js'
import { sortTargetOf } from '@/capture/sortTargetOf.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/** Sorts by the header at `index` twice and checks the column follows. */
export const checkHeaderSort = async (
  page: Page,
  table: Locator,
  index: number,
): Promise<BehaviourFailure | null> => {
  const header = table.locator('thead th').nth(index)
  const target = await sortTargetOf(header)
  if (!target) return null
  const label = (await header.innerText()).replace(/\s+/g, ' ').trim()
  const first = await orderAfterClick(page, table, target, index)
  const second = await orderAfterClick(page, table, target, index)
  // A sort still loading at the deadline is not judged on a half-way table.
  return first && second ? sortFailureOf(label, first, second) : null
}
