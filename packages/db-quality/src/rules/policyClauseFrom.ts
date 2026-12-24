import type { PolicyClause } from '@/rules/PolicyClause.js'
import type { StatementRef } from '@/rules/StatementRef.js'
import { UNWRAPPED_AUTH_CALL } from '@/rules/UNWRAPPED_AUTH_CALL.js'

export const policyClauseFrom = (
  ref: StatementRef,
  expression: string | undefined,
): PolicyClause | undefined =>
  expression === undefined
    ? undefined
    : {
        ref,
        unwrapped: UNWRAPPED_AUTH_CALL.test(expression),
        permissive: /^[( ]*true[) ]*$/.test(expression),
      }
