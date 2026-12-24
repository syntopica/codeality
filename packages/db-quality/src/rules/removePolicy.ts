import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'

/** A drop deletes the policy; a rename moves it to its new name. */
export const removePolicy = (
  policies: Map<string, EffectivePolicy>,
  change: PolicyChange,
): void => {
  const current = policies.get(change.name)
  policies.delete(change.name)
  if (current && change.newName !== undefined)
    policies.set(change.newName, current)
}
