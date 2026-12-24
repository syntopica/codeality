import { makeSqlFinding } from '@/rules/makeSqlFinding.js'
import { parsePolicyChange } from '@/rules/parsePolicyChange.js'
import { policyStatements } from '@/rules/policyStatements.js'
import type { SqlRule } from '@/rules/SqlRule.js'

export const permissivePolicy: SqlRule = {
  code: 'BDB001',
  name: 'permissive-policy',
  severity: 'error',
  run: (set) =>
    policyStatements(set, 'permissive').map((ref) =>
      makeSqlFinding(
        permissivePolicy,
        ref,
        parsePolicyChange(ref.statement)?.table ?? '',
        'policy is permissive: using (true) or with check (true) lets every row through for the granted role',
      ),
    ),
}
