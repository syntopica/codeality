import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'
import type { PolicyClause } from '@/rules/PolicyClause.js'
import { policyClauseFrom } from '@/rules/policyClauseFrom.js'
import { standingClause } from '@/rules/standingClause.js'

/** The policy after a `create` or `alter`; `base` is the one it changes, if any. */
export const writtenPolicy = (
  base: EffectivePolicy | undefined,
  change: PolicyChange,
  { ref, mayNotRun = false }: NormalizedStatement,
): EffectivePolicy => {
  const clause = (which: 'using' | 'check'): PolicyClause | undefined =>
    standingClause(
      base?.[which],
      policyClauseFrom(ref, change.table, change[which]),
      mayNotRun,
    )
  const using = clause('using')
  const check = clause('check')
  // `alter policy` cannot change the kind; between two possible policies the
  // permissive one counts.
  const restrictive =
    change.kind === 'alter'
      ? base?.restrictive === true
      : change.restrictive === true && base?.restrictive !== false
  return { restrictive, ...(using && { using }), ...(check && { check }) }
}
