import { makeSqlFinding } from '@/rules/makeSqlFinding.js'
import { policyStatements } from '@/rules/policyStatements.js'
import type { SqlRule } from '@/rules/SqlRule.js'

export const permissivePolicy: SqlRule = {
  code: 'BDB001',
  name: 'permissive-policy',
  severity: 'error',
  run: (set) =>
    policyStatements(set, 'permissive').map(({ ref, table }) =>
      makeSqlFinding(
        permissivePolicy,
        ref,
        table,
        'policy is permissive: using (true) or with check (true) lets every row through for the granted role',
      ),
    ),
}
