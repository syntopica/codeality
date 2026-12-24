import { effectiveIndexes } from '@/rules/effectiveIndexes.js'
import type { TableIndexes } from '@/rules/TableIndexes.js'
import { tableStates } from '@/rules/tableStates.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/**
 * Every table the migrations create and leave in place, mapped to its indexes
 * and keys. A table they only index or alter is left out: its other keys,
 * the primary key first, were made where the migrations do not say.
 */
export const indexedColumns = (set: MigrationFile[]): TableIndexes => {
  const states = tableStates(set)
  return new Map(
    [...effectiveIndexes(set)].filter(
      ([table]) => states.get(table)?.created !== undefined,
    ),
  )
}
