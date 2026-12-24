import { hasUnwrappedAuthCall } from '@/rules/hasUnwrappedAuthCall.js'
import type { PolicyClause } from '@/rules/PolicyClause.js'
import type { StatementRef } from '@/rules/StatementRef.js'

export const policyClauseFrom = (
  ref: StatementRef,
  table: string,
  expression: string | undefined,
): PolicyClause | undefined =>
  expression === undefined
    ? undefined
    : {
        ref,
        table,
        unwrapped: hasUnwrappedAuthCall(expression),
        permissive: /^[( ]*true[) ]*$/.test(expression),
      }
