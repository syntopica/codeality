import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import { doBlockBody } from '@/sql/doBlockBody.js'
import { foldSqlText } from '@/sql/foldSqlText.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'
import { plpgsqlStatements } from '@/sql/plpgsqlStatements.js'
import type { SqlStatement } from '@/sql/SqlStatement.js'

/**
 * One statement, or those inside it when it is a `do` block. A drop or a move
 * to another schema inside a branch is left out: it may not run, and counting
 * it would hide a policy or a table that is still open.
 */
export const blockStatements = (
  file: MigrationFile,
  statement: SqlStatement,
): NormalizedStatement[] => {
  const body = doBlockBody(statement)
  if (body === undefined)
    return [{ ref: { file, statement }, text: foldSqlText(statement.text) }]
  return plpgsqlStatements(body)
    .map(({ statement: inner, conditional, guarded }) => {
      const text = foldSqlText(inner.text)
      const mayNotRun = conditional || (guarded && text.startsWith('create '))
      return { ref: { file, statement: inner }, text, conditional, mayNotRun }
    })
    .filter(
      ({ text, conditional }) =>
        !(conditional && /^drop |^alter .* set schema \S+$/.test(text)),
    )
    .map(({ ref, text, mayNotRun }) => ({ ref, text, mayNotRun }))
}
