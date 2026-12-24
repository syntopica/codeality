import { applyTableMoves } from '@/rules/applyTableMoves.js'
import { createdTableName } from '@/rules/createdTableName.js'
import { functionsAfter } from '@/rules/functionsAfter.js'
import type { FunctionState } from '@/rules/FunctionState.js'
import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import { qualifiedStatement } from '@/rules/qualifiedStatement.js'
import { schemaInPath } from '@/rules/schemaInPath.js'
import type { SearchPath } from '@/rules/SearchPath.js'
import { searchPathAfter } from '@/rules/searchPathAfter.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The statements with their unqualified names placed by the `search_path` in force; each file starts again at `public`. */
export const withSearchPath = (
  statements: NormalizedStatement[],
): NormalizedStatement[] => {
  const initial: SearchPath = { session: ['public'] }
  if (
    statements.every(({ text }) => searchPathAfter(initial, text) === initial)
  )
    return statements
  const tables = new Map<string, true>()
  let functions: FunctionState[] = []
  let file: MigrationFile | undefined
  let path = initial
  return statements.map((statement) => {
    if (statement.ref.file !== file) path = initial
    file = statement.ref.file
    path = searchPathAfter(path, statement.text)
    const schemas = path.local ?? path.session
    const text =
      schemas.join() === 'public'
        ? statement.text
        : qualifiedStatement(statement.text, (use) =>
            schemaInPath(schemas, tables, functions, use),
          )
    const placed = { ...statement, text }
    applyTableMoves(tables, text)
    const created = createdTableName(text)
    if (created !== undefined) tables.set(created, true)
    functions = functionsAfter(functions, placed)
    return placed
  })
}
