import { filteredColumn } from '@/postgrest/filteredColumn.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'
import type { TableIndex } from '@/rules/TableIndex.js'

/**
 * True when `calls` name the values of every column of a unique key, so the
 * query returns no more rows than the values it lists. A partial index is
 * unique only among the rows of its condition: a filter on one of the columns
 * the condition names has to be there too.
 */
export const fixesUniqueKey = (
  indexes: TableIndex[],
  calls: PostgrestCall[],
): boolean => {
  const filtered = new Set(calls.map(filteredColumn))
  const fixed = new Set(
    calls
      .filter(({ name }) => name === 'eq' || name === 'in')
      .map(filteredColumn),
  )
  return indexes.some(
    ({ unique, columns, condition }) =>
      unique &&
      columns.every((column) => column !== undefined && fixed.has(column)) &&
      (condition?.some((word) => filtered.has(word)) ?? true),
  )
}
