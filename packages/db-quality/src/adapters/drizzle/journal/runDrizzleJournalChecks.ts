import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { journalOrderFindings } from '@/adapters/drizzle/journal/journalOrderFindings.js'
import { journalPaths } from '@/adapters/drizzle/journal/journalPaths.js'
import { parseJournal } from '@/adapters/drizzle/journal/parseJournal.js'
import { releasedEntries } from '@/adapters/drizzle/journal/releasedEntries.js'
import { releaseRefOf } from '@/adapters/drizzle/journal/releaseRefOf.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import type { Finding } from '@/model/Finding.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** Every journal against the release branch; nothing without one, which `drizzleJournalNotice` reports. */
export const runDrizzleJournalChecks = (
  runner: CommandRunner,
  root: string,
  disabled: DisableEntry[],
): Finding[] => {
  const paths = journalPaths(runner, root).filter((path) =>
    existsSync(join(root, path)),
  )
  const ref = paths.length === 0 ? undefined : releaseRefOf(runner, root)
  if (ref === undefined) return []
  return paths.flatMap((path) => {
    const text = readFileSync(join(root, path), 'utf8')
    return journalOrderFindings(
      { path, text },
      parseJournal(text),
      releasedEntries(runner, root, ref, path),
      disabled,
    )
  })
}
