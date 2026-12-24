import { runSqliteQueryChecks } from '@/adapters/sqlite/runSqliteQueryChecks.js'
import type { CheckContext } from '@/check/CheckContext.js'
import { PLAN_JUDGED_CODES } from '@/check/PLAN_JUDGED_CODES.js'
import { unavailableQueryDatabase } from '@/check/unavailableQueryDatabase.js'
import type { Finding } from '@/model/Finding.js'

// Without the database the guard rule reports statements that the machine with
// it clears, so the same commit was green there and red in CI.
/** The query-file findings, less those only the absent query database could confirm. */
export const runQueryFileChecks = ({
  root,
  config,
  runner,
}: CheckContext): Finding[] => {
  const queries = config.sqlite?.queries
  if (queries === undefined) return []
  const findings = runSqliteQueryChecks(runner, root, queries, config.disable)
  return unavailableQueryDatabase(runner, root, config) === undefined
    ? findings
    : findings.filter((finding) => !PLAN_JUDGED_CODES.includes(finding.code))
}
