import { normalizeSqlText } from '@/model/normalizeSqlText.js'
import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** Every statement of the migrations, in the order they run. */
export const normalizedStatements = (
  set: MigrationFile[],
): NormalizedStatement[] =>
  set.flatMap((file) =>
    file.statements.map((statement) => ({
      ref: { file, statement },
      text: normalizeSqlText(statement.text),
    })),
  )
