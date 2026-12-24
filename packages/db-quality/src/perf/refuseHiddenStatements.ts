import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/**
 * PostgreSQL nulls the queryid of statements the connecting role may not read.
 * Their text could be anything, so a snapshot without them would pass on
 * traffic nobody looked at.
 */
export const refuseHiddenStatements = (
  rows: Record<string, unknown>[],
): void => {
  const hidden = rows.filter((row) => row['query_id'] === null)
  if (hidden.length === 0) return
  const roles = [...new Set(hidden.map((row) => String(row['role'])))].sort()
  throw new ConfigError(
    `pg_stat_statements hides the statements of ${roles.join(', ')} from the connecting role, so they cannot be judged; run "grant pg_read_all_stats to <connecting role>" or take the roles out of perf.roles`,
  )
}
