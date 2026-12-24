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
    return [...tableStates(set)].flatMap(([table, { rls }]) =>
      rls?.enabled === true && !policies.get(table)?.size
        ? [
            makeSqlFinding(
              rlsEnabledNoPolicy,
              rls.ref,
              table,
              'RLS is enabled but the migrations leave no policy: only the service role can reach this table',
            ),
          ]
        : [],
    )
  },
}
