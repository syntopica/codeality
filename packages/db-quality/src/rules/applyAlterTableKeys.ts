import { alteredIndexes } from '@/rules/alteredIndexes.js'
import { parseAlterTable } from '@/rules/parseAlterTable.js'
import type { TableIndexes } from '@/rules/TableIndexes.js'

/** Follows every action of an `alter table` that touches a key or an indexed column. */
export const applyAlterTableKeys = (
  tables: TableIndexes,
  text: string,
): void => {
  const altered = parseAlterTable(text)
  if (!altered) return
  const { table, actions } = altered
  const before = tables.get(table)
  const after = actions.reduce(
    (indexes, action) => alteredIndexes(table, indexes, action),
    before ?? [],
  )
  if (before || after.length > 0) tables.set(table, after)
}
