import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'
import { removePolicy } from '@/rules/removePolicy.js'
import { writtenPolicy } from '@/rules/writtenPolicy.js'

/** Folds one policy statement into the effective policies of its table, keyed by name. */
export const applyPolicyChange = (
  policies: Map<string, EffectivePolicy>,
  change: PolicyChange,
  statement: NormalizedStatement,
): void => {
  if (change.kind === 'drop' || change.kind === 'rename') {
    removePolicy(policies, change)
    return
  }
  const replaces = change.kind === 'create' && statement.mayNotRun !== true
  const base = replaces ? undefined : policies.get(change.name)
  policies.set(change.name, writtenPolicy(base, change, statement))
}
