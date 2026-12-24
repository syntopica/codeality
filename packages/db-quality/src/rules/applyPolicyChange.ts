import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'
import { policyClauseFrom } from '@/rules/policyClauseFrom.js'
import { removePolicy } from '@/rules/removePolicy.js'
import type { StatementRef } from '@/rules/StatementRef.js'

/** Folds one policy statement into the effective policies of its table, keyed by name. */
export const applyPolicyChange = (
  policies: Map<string, EffectivePolicy>,
  change: PolicyChange,
  ref: StatementRef,
): void => {
  if (change.kind === 'drop' || change.kind === 'rename') {
    removePolicy(policies, change)
    return
  }
  const base = change.kind === 'create' ? {} : (policies.get(change.name) ?? {})
  const using = policyClauseFrom(ref, change.using) ?? base.using
  const check = policyClauseFrom(ref, change.check) ?? base.check
  policies.set(change.name, {
    ...(using && { using }),
    ...(check && { check }),
  })
}
