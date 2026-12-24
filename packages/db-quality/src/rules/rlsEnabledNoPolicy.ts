import { accessStatements } from '@/rules/accessStatements.js'
import { effectivePolicies } from '@/rules/effectivePolicies.js'
import { makeSqlFinding } from '@/rules/makeSqlFinding.js'
import type { SqlRule } from '@/rules/SqlRule.js'
import { tableStates } from '@/rules/tableStates.js'

export const rlsEnabledNoPolicy: SqlRule = {
  code: 'BDB002',
  name: 'rls-enabled-no-policy',
  severity: 'error',
  run: (set) => {
    const policies = effectivePolicies(set)
    return [...tableStates(set, accessStatements)].flatMap(
      ([table, { rls }]) => {
        const own = [...(policies.get(table)?.values() ?? [])]
        if (rls?.enabled !== true || own.some((policy) => !policy.restrictive))
          return []
        return [
          makeSqlFinding(
            rlsEnabledNoPolicy,
            rls.ref,
            table,
            `RLS is enabled but the migrations leave ${own.length === 0 ? 'no policy' : 'only restrictive policies, which grant nothing'}: only the service role can reach this table`,
          ),
        ]
      },
    )
  },
}
