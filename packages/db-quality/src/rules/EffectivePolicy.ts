import type { PolicyClause } from '@/rules/PolicyClause.js'

/** A policy in force. A restrictive one only narrows what the permissive ones grant. */
export type EffectivePolicy = {
  restrictive: boolean
  using?: PolicyClause
  check?: PolicyClause
}
