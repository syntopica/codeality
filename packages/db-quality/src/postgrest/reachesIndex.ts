import { EQUALITY_METHODS } from '@/postgrest/EQUALITY_METHODS.js'
import { filteredColumn } from '@/postgrest/filteredColumn.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'
import type { TableIndex } from '@/rules/TableIndex.js'

/** True when `column` leads an index, or follows only columns that `calls` hold to given values. */
export const reachesIndex = (
  indexes: TableIndex[],
  column: string,
  calls: PostgrestCall[],
): boolean => {
  const fixed = new Set(
    calls.filter(({ name }) => EQUALITY_METHODS.has(name)).map(filteredColumn),
  )
  return indexes.some(({ columns }) => {
    const position = columns.indexOf(column)
    return (
      position >= 0 &&
      columns
        .slice(0, position)
        .every((earlier) => earlier !== undefined && fixed.has(earlier))
    )
  })
}
