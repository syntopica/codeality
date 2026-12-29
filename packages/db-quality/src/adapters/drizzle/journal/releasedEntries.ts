import type { JournalEntry } from '@/adapters/drizzle/journal/JournalEntry.js'
import { parseJournal } from '@/adapters/drizzle/journal/parseJournal.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** The journal as the release branch has it; none when it is not there yet. */
export const releasedEntries = (
  runner: CommandRunner,
  root: string,
  ref: string,
  path: string,
): JournalEntry[] => {
  const result = runner('git', ['show', `${ref}:./${path}`], {
    cwd: root,
    systemPathOnly: true,
  })
  return result.status === 0 ? parseJournal(result.stdout) : []
}
