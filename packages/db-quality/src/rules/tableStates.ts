import { applyRowSecurity } from '@/rules/applyRowSecurity.js'
import { applyTableMoves } from '@/rules/applyTableMoves.js'
import { createdTableName } from '@/rules/createdTableName.js'
import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import { normalizedStatements } from '@/rules/normalizedStatements.js'
import type { TableState } from '@/rules/TableState.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/**
 * Every table the migrations leave in place, by its final qualified name. The
 * row level security rules read `accessStatements`; the index rules compare
 * lower-case names and keep the default.
 */
export const tableStates = (
  set: MigrationFile[],
  read: (set: MigrationFile[]) => NormalizedStatement[] = normalizedStatements,
): Map<string, TableState> => {
  const tables = new Map<string, TableState>()
  for (const statement of read(set)) {
    applyTableMoves(tables, statement.text)
    const name = createdTableName(statement.text)
    const state = name === undefined ? undefined : tables.get(name)
    if (name !== undefined && state?.created === undefined)
      tables.set(name, { ...state, created: statement.ref })
    applyRowSecurity(tables, statement)
  }
  return tables
}
