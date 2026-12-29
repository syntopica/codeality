import { DRIZZLE_JOURNAL_CODE } from '@/adapters/drizzle/journal/DRIZZLE_JOURNAL_CODE.js'
import type { JournalEntry } from '@/adapters/drizzle/journal/JournalEntry.js'
import type { JournalFile } from '@/adapters/drizzle/journal/JournalFile.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'

// Drizzle's migrator applies an entry only when its `when` is later than that of
// the last one applied, and says nothing about the ones it leaves out.
/** BDB340: an unreleased entry dated no later than the newest released one, or than the entry before it. */
export const journalOrderFindings = (
  journal: JournalFile,
  local: JournalEntry[],
  released: JournalEntry[],
  disabled: DisableEntry[],
): Finding[] => {
  if (isDisabled(DRIZZLE_JOURNAL_CODE, disabled)) return []
  // By date as well: another migration can take the name of a released one.
  const known = new Set(
    released.map(({ tag, when }) => `${String(when)} ${tag}`),
  )
  const newest = [...released].sort((a, b) => a.when - b.when).at(-1)
  return local.flatMap((entry, index) => {
    if (known.has(`${String(entry.when)} ${entry.tag}`)) return []
    const previous = local[index - 1]
    const [bound, what] =
      newest !== undefined && entry.when <= newest.when
        ? [newest, 'released']
        : [previous, 'earlier']
    if (bound === undefined || entry.when > bound.when) return []
    const partial = {
      code: DRIZZLE_JOURNAL_CODE,
      severity: 'error' as const,
      path: journal.path,
      line:
        journal.text
          .split('\n')
          .findIndex((line) => line.includes(`"${entry.tag}"`)) + 1,
      message: `new migration "${entry.tag}" (when ${String(entry.when)}) is not dated after the ${what} "${bound.tag}" (when ${String(bound.when)}): Drizzle's migrator would skip it without an error; renumber it after "${bound.tag}" and date it again, by removing it and generating it anew`,
      subject: entry.tag,
    }
    return [
      { ...partial, fingerprint: fingerprintFinding(partial, partial.subject) },
    ]
  })
}
