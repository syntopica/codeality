import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'
import type { SourceTarget } from '@/adapters/sqlite/SourceTarget.js'
import type { SqlSource } from '@/adapters/sqlite/SqlSource.js'

/** What a source reads. A CTE name wins over a table of the same name, as it does in SQLite, unless a schema is written before it. */
export const targetOfSource = (
  source: SqlSource,
  ctes: Set<string>,
  names: DatabaseNames,
): SourceTarget => {
  if (!source.qualified && ctes.has(source.target)) return 'derived'
  const table = names.tables.get(source.target)
  if (table !== undefined) return { table }
  return names.views.has(source.target) ? 'derived' : 'unknown'
}
