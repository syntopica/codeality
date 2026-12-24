import { blockStatements } from '@/rules/blockStatements.js'
import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import { withSearchPath } from '@/rules/withSearchPath.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/**
 * What the policy, row level security and function rules read: every statement
 * in the order it runs, `do` blocks opened, quoted names in their own case, and
 * names placed in the schema the file's `search_path` gives them.
 */
export const accessStatements = (set: MigrationFile[]): NormalizedStatement[] =>
  withSearchPath(
    set.flatMap((file) =>
      file.statements.flatMap((statement) => blockStatements(file, statement)),
    ),
  )
