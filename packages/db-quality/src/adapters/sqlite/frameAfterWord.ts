import { GUARD_CLAUSES } from '@/adapters/sqlite/GUARD_CLAUSES.js'
import type { GuardFrame } from '@/adapters/sqlite/GuardFrame.js'

/** The frame once a lower-cased word is read: a clause keyword starts a clause, WHEN a condition, THEN, ELSE and END close it. */
export const frameAfterWord = (frame: GuardFrame, word: string): GuardFrame => {
  const filters = GUARD_CLAUSES.get(word)
  if (filters !== undefined) return { filters, inCase: false }
  if (word === 'when') return { ...frame, inCase: true }
  return word === 'then' || word === 'else' || word === 'end'
    ? { ...frame, inCase: false }
    : frame
}
