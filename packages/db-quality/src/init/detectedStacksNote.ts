import { noStackNotice } from '@/check/noStackNotice.js'
import type { StackSections } from '@/config/StackSections.js'
import { ignoredSqliteNote } from '@/init/ignoredSqliteNote.js'
import { kyselyMigrationsNote } from '@/init/kyselyMigrationsNote.js'

/** What init says about a new configuration: where its sections come from, and what it left out. */
export const detectedStacksNote = (
  root: string,
  detected: StackSections,
): string => {
  const origin =
    noStackNotice(detected) === undefined
      ? 'from the detected stacks'
      : 'without a stack: none was detected'
  return `${origin}${kyselyMigrationsNote(detected)}${ignoredSqliteNote(root)}`
}
