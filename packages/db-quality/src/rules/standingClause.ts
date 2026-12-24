import { clauseRisk } from '@/rules/clauseRisk.js'
import type { PolicyClause } from '@/rules/PolicyClause.js'

/** The clause in force after a statement sets `next`. One that may not run cannot hide a worse clause already there. */
export const standingClause = (
  current: PolicyClause | undefined,
  next: PolicyClause | undefined,
  mayNotRun: boolean,
): PolicyClause | undefined =>
  mayNotRun && clauseRisk(current) > clauseRisk(next)
    ? current
    : (next ?? current)
