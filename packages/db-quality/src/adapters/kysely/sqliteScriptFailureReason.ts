import { shortStatement } from '@/adapters/kysely/shortStatement.js'
import { sqliteScriptStatement } from '@/adapters/kysely/sqliteScriptStatement.js'

// Reading from its input, the shell names the line where the refused
// statement starts instead of the argument.
/** sqlite3's error on a script of `statements` as one line, naming the statement it refused. */
export const sqliteScriptFailureReason = (
  stderr: string,
  statements: string[],
): string => {
  const first = stderr.trim().split('\n')[0] ?? ''
  const match = /^(?:\w+ error|Error:) near line (\d+): (.*)$/.exec(first)
  if (!match) return first.replace(/^Error: /, '')
  const refused = Number(match[1])
  let line = 1
  const statement = statements.find((sql) => {
    line += sqliteScriptStatement(sql).split('\n').length - 1
    return refused < line
  })
  return statement === undefined
    ? (match[2] ?? first)
    : `${match[2] ?? ''} in: ${shortStatement(statement)}`
}
