import type { Locator } from 'playwright'

import type { SortKey } from '@/behaviour/SortKey.js'
import { cellSortReadings } from '@/capture/cellSortReadings.js'
import { sortKeysOfReadings } from '@/capture/sortKeysOfReadings.js'

/**
 * The sort keys of one column, read from its cells in row order. A date
 * written in words ("2 jun 2021") is read by its `<time datetime>`.
 */
export const columnKeys = async (
  table: Locator,
  index: number,
): Promise<SortKey[]> => {
  const readings = await table
    // A spanning cell is a group or summary row, not a value of this column.
    .locator(
      `tbody tr > :nth-child(${String(index + 1)}):not([colspan]:not([colspan="1"]))`,
    )
    .evaluateAll(cellSortReadings)
  return sortKeysOfReadings(readings)
}
