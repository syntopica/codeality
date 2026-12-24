import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'

/** The policies in force, by qualified table and then by policy name. */
export type TablePolicies = Map<string, Map<string, EffectivePolicy>>
