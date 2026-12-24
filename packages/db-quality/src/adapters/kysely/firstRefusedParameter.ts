import type { KyselyStatement } from '@/adapters/kysely/KyselyStatement.js'
import type { RefusedParameter } from '@/adapters/kysely/RefusedParameter.js'
import { shortStatement } from '@/adapters/kysely/shortStatement.js'

// The reason holds the compiled SQL with its placeholders and no value, so a
// date generated on each run does not change the finding's fingerprint.
/** The first statement with a parameter better-sqlite3 throws on, and why; undefined when it binds them all. */
export const firstRefusedParameter = (
  statements: KyselyStatement[],
): RefusedParameter | undefined => {
  for (const [statement, { sql, bindings = {} }] of statements.entries())
    for (const [index, binding] of Object.entries(bindings))
      if ('refused' in binding)
        return {
          statement,
          reason: `better-sqlite3 cannot bind ${binding.refused} (parameter ${String(Number(index) + 1)}) in: ${shortStatement(sql)}`,
        }
  return undefined
}
