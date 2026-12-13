import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'

/** A drop deletes the policy; a rename moves it to its new name. */
export const removePolicy = (
  policies: Map<string, EffectivePolicy>,
  change: PolicyChange,
): void => {
  const key = `${change.table}\0${change.name}`
  const current = policies.get(key)
  policies.delete(key)
  if (current && change.newName !== undefined)
    policies.set(`${change.table}\0${change.newName}`, current)
}
