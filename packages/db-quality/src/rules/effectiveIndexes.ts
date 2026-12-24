import { applyAlterTableKeys } from '@/rules/applyAlterTableKeys.js'
import { applyCreateIndex } from '@/rules/applyCreateIndex.js'
import { applyCreateTableKeys } from '@/rules/applyCreateTableKeys.js'
import { applyDropIndex } from '@/rules/applyDropIndex.js'
import { applyIndexRename } from '@/rules/applyIndexRename.js'
import { applyTableMoves } from '@/rules/applyTableMoves.js'
import { normalizedStatements } from '@/rules/normalizedStatements.js'
import type { TableIndexes } from '@/rules/TableIndexes.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The indexes and keys the migrations leave in place. */
export const effectiveIndexes = (set: MigrationFile[]): TableIndexes => {
  const tables: TableIndexes = new Map()
  for (const { text } of normalizedStatements(set)) {
    applyCreateTableKeys(tables, text)
    applyCreateIndex(tables, text)
    applyAlterTableKeys(tables, text)
    applyDropIndex(tables, text)
    applyIndexRename(tables, text)
    applyTableMoves(tables, text)
  }
  return tables
}
