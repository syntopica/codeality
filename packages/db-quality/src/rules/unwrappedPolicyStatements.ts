import { applyPolicyChange } from '@/rules/applyPolicyChange.js'
import type { EffectivePolicy } from '@/rules/EffectivePolicy.js'
import { parsePolicyChange } from '@/rules/parsePolicyChange.js'
import type { StatementRef } from '@/rules/StatementRef.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The statements that last set a policy USING or WITH CHECK expression still holding an unwrapped auth call. */
export const unwrappedPolicyStatements = (
  set: MigrationFile[],
): StatementRef[] => {
  const policies = new Map<string, EffectivePolicy>()
  for (const file of set) {
    for (const statement of file.statements) {
      const change = parsePolicyChange(statement)
      if (change) applyPolicyChange(policies, change, { file, statement })
    }
  }
  const refs = [...policies.values()]
    .flatMap(({ using, check }) => [using, check])
    .flatMap((clause) => (clause?.unwrapped ? [clause.ref] : []))
  return [...new Set(refs)]
}
