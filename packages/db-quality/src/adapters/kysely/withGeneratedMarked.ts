import type { CompiledMigration } from '@/adapters/kysely/CompiledMigration.js'
import { markedStatements } from '@/adapters/kysely/markedStatements.js'
import type { KyselyDialect } from '@/config/KyselyDialect.js'

/** The first compilation, with the parameters that the second one gave another value marked as generated. */
export const withGeneratedMarked = (
  first: CompiledMigration[],
  second: CompiledMigration[],
): CompiledMigration[] =>
  first.map((migration, index) => ({
    ...migration,
    dialects: Object.fromEntries(
      Object.entries(migration.dialects).map(([dialect, compilation]) => {
        const again = second[index]?.dialects[dialect as KyselyDialect]
        return [
          dialect,
          {
            ...compilation,
            up: markedStatements(compilation.up, again?.up),
            down: markedStatements(compilation.down, again?.down),
          },
        ]
      }),
    ),
  }))
