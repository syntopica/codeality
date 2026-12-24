import { droppedNames } from '@/rules/droppedNames.js'
import type { TableIndexes } from '@/rules/TableIndexes.js'

/** Follows `drop index`; an index lives in the schema of its table. */
export const applyDropIndex = (tables: TableIndexes, text: string): void => {
  const dropped = new Set(droppedNames('index', text))
  if (dropped.size === 0) return
  for (const [table, indexes] of tables) {
    const schema = table.split('.')[0] ?? ''
    tables.set(
      table,
      indexes.filter(({ name }) => !dropped.has(`${schema}.${name}`)),
    )
  }
}
