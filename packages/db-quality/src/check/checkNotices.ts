import { drizzleJournalNotice } from '@/adapters/drizzle/journal/drizzleJournalNotice.js'
import { sqliteQueriesNotice } from '@/check/sqliteQueriesNotice.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** The lines for stderr about configured rules that this run could not judge. */
export const checkNotices = (
  runner: CommandRunner,
  root: string,
  config: DbQualityConfig,
): string[] =>
  [sqliteQueriesNotice, drizzleJournalNotice].flatMap(
    (notice) => notice(runner, root, config) ?? [],
  )
