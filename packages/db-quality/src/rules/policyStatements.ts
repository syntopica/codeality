import { effectivePolicies } from '@/rules/effectivePolicies.js'
import type { PolicyClause } from '@/rules/PolicyClause.js'
import type { StatementRef } from '@/rules/StatementRef.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The statements that last set a USING or WITH CHECK expression in force that has `defect`. */
export const policyStatements = (
  set: MigrationFile[],
  defect: 'permissive' | 'unwrapped',
): StatementRef[] => {
  const clauses = [...effectivePolicies(set).values()]
    .flatMap((policies) => [...policies.values()])
    .flatMap(({ using, check }) => [using, check])
    .filter((clause): clause is PolicyClause => clause?.[defect] === true)
  return [...new Set(clauses.map((clause) => clause.ref))]
}
