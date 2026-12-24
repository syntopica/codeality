import { PLAN_JUDGED_CODES } from '@/check/PLAN_JUDGED_CODES.js'
import { unavailableQueryDatabase } from '@/check/unavailableQueryDatabase.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** One line for stderr when a rule that needs the query plan was configured but could not be judged; nothing otherwise. */
export const sqliteQueriesNotice = (
  runner: CommandRunner,
  root: string,
  config: DbQualityConfig,
): string | undefined => {
  const codes = PLAN_JUDGED_CODES.filter(
    (code) => !isDisabled(code, config.disable),
  )
  if (codes.length === 0) return undefined
  const gap = unavailableQueryDatabase(runner, root, config)
  return gap === undefined
    ? undefined
    : `sqlite.queries.database ${gap}; ${codes.join(' and ')} need its query plans and were not judged`
}
