import { applyRowSecurity } from '@/rules/applyRowSecurity.js'
import { applyTableMoves } from '@/rules/applyTableMoves.js'
import { createdTableName } from '@/rules/createdTableName.js'
import { normalizedStatements } from '@/rules/normalizedStatements.js'
import type { TableState } from '@/rules/TableState.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** Every table the migrations leave in place, by its final qualified name. */
export const tableStates = (set: MigrationFile[]): Map<string, TableState> => {
  const tables = new Map<string, TableState>()
  for (const statement of normalizedStatements(set)) {
    applyTableMoves(tables, statement.text)
    const name = createdTableName(statement.text)
    const state = name === undefined ? undefined : tables.get(name)
    if (name !== undefined && state?.created === undefined)
      tables.set(name, { ...state, created: statement.ref })
    applyRowSecurity(tables, statement)
  }
  return tables
}
