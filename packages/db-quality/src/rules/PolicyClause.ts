import type { StatementRef } from '@/rules/StatementRef.js'

/** What an expression amounts to, and the statement that last set it, with the table that statement names. */
export type PolicyClause = {
  ref: StatementRef
  table: string
  unwrapped: boolean
  permissive: boolean
}
