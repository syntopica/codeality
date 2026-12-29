/** The two fields of a Drizzle `meta/_journal.json` entry the migrator orders by. */
export type JournalEntry = {
  tag: string
  when: number
}
