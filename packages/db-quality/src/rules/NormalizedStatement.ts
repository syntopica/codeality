import type { StatementRef } from '@/rules/StatementRef.js'

/** A statement with its normalized text beside it; `mayNotRun` when a condition or an exception handler can keep it from taking effect. */
export type NormalizedStatement = {
  ref: StatementRef
  text: string
  mayNotRun?: boolean
}
