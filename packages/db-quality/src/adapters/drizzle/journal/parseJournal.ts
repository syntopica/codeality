import type { JournalDocument } from '@/adapters/drizzle/journal/JournalDocument.js'
import type { JournalEntry } from '@/adapters/drizzle/journal/JournalEntry.js'

/** The entries of a Drizzle journal; none when the text is not one. */
export const parseJournal = (text: string): JournalEntry[] => {
  try {
    const { entries } = JSON.parse(text) as JournalDocument
    return Array.isArray(entries)
      ? entries.filter(
          (entry: Partial<JournalEntry> | null): entry is JournalEntry =>
            typeof entry?.tag === 'string' && typeof entry.when === 'number',
        )
      : []
  } catch {
    return []
  }
}
