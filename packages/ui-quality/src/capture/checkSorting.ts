import type { Locator, Page } from 'playwright'

import { checkHeaderSort } from '@/capture/checkHeaderSort.js'
import { MAX_SORT_HEADERS } from '@/capture/MAX_SORT_HEADERS.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Sorts by every sortable header in turn and checks the column follows. A
 * header that cannot be operated is skipped, and what the others showed stays.
 */
export const checkSorting = async (
  page: Page,
  table: Locator,
): Promise<BehaviourFailure[]> => {
  const failures: BehaviourFailure[] = []
  const headers = await table.locator('thead th').count()
  const count = Math.min(headers, MAX_SORT_HEADERS)
  for (let index = 0; index < count; index += 1) {
    const failure = await checkHeaderSort(page, table, index).catch(() => null)
    if (failure) failures.push(failure)
  }
  return failures
}
