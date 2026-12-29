import { DRIZZLE_JOURNAL_CODE } from '@/adapters/drizzle/journal/DRIZZLE_JOURNAL_CODE.js'
import { journalPaths } from '@/adapters/drizzle/journal/journalPaths.js'
import { releaseRefOf } from '@/adapters/drizzle/journal/releaseRefOf.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** One line for stderr when journals exist and no release branch can be read; nothing otherwise. */
export const drizzleJournalNotice = (
  runner: CommandRunner,
  root: string,
  config: DbQualityConfig,
): string | undefined =>
  config.drizzle === undefined ||
  isDisabled(DRIZZLE_JOURNAL_CODE, config.disable) ||
  journalPaths(runner, root).length === 0 ||
  releaseRefOf(runner, root) !== undefined
    ? undefined
    : 'no release branch (origin/HEAD, origin/main or origin/master) is in this checkout; BDB340/migration-journal-order was skipped: fetch it to have the Drizzle journal judged'
