import type { StatementRef } from '@/rules/StatementRef.js'

/** What an expression amounts to, and the statement that last set it. */
export type PolicyClause = {
  ref: StatementRef
  unwrapped: boolean
  permissive: boolean
}
