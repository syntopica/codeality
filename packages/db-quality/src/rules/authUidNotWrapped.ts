import { makeSqlFinding } from '@/rules/makeSqlFinding.js'
import { parsePolicyChange } from '@/rules/parsePolicyChange.js'
import { policyStatements } from '@/rules/policyStatements.js'
import type { SqlRule } from '@/rules/SqlRule.js'

export const authUidNotWrapped: SqlRule = {
  code: 'BDB004',
  name: 'auth-uid-not-wrapped',
  severity: 'error',
  run: (set) =>
    policyStatements(set, 'unwrapped').map((ref) =>
      makeSqlFinding(
        authUidNotWrapped,
        ref,
        parsePolicyChange(ref.statement)?.table ?? '',
        'auth.uid() or auth.jwt() is re-evaluated per row; wrap it as (select auth.uid()) so Postgres caches it as an initplan',
      ),
    ),
}
