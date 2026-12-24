import { effectivePolicies } from '@/rules/effectivePolicies.js'
import type { PolicyClause } from '@/rules/PolicyClause.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The USING and WITH CHECK clauses in force that have `defect`, one per statement. A restrictive policy grants nothing, so it is never too permissive. */
export const policyStatements = (
  set: MigrationFile[],
  defect: 'permissive' | 'unwrapped',
): PolicyClause[] => {
  const clauses = [...effectivePolicies(set).values()]
    .flatMap((policies) => [...policies.values()])
    .filter(({ restrictive }) => defect !== 'permissive' || !restrictive)
    .flatMap(({ using, check }) => [using, check])
    .filter((clause): clause is PolicyClause => clause?.[defect] === true)
  return [...new Map(clauses.map((clause) => [clause.ref, clause])).values()]
}
